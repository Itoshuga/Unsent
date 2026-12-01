-- Processed images are immutable owner objects with independent per-story links.
create table public.media_objects (
  id uuid primary key, owner_id uuid not null references auth.users(id) on delete restrict,
  sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
  state text not null check(state in ('pending','ready','deleting')),
  width integer not null check(width between 1 and 4096), height integer not null check(height between 1 and 4096),
  bytes integer not null check(bytes between 1 and 10485760), thumbnail_bytes integer not null check(thumbnail_bytes between 1 and 262144),
  storage_path text generated always as (owner_id::text||'/'||id::text||'/image.webp') stored unique,
  thumbnail_path text generated always as (owner_id::text||'/'||id::text||'/thumbnail.webp') stored unique,
  created_at timestamptz not null default now(), unique(owner_id,sha256)
);
create index media_objects_owner_state_idx on public.media_objects(owner_id,state);
create table public.story_assets (
  story_id uuid not null references public.stories(id) on delete cascade,
  asset_id uuid not null references public.media_objects(id) on delete cascade,
  label text not null check(char_length(btrim(label)) between 1 and 200),
  alt_text text not null check(char_length(btrim(alt_text)) between 1 and 500),
  rights_basis text not null check(rights_basis in ('original','licensed','public-domain')),
  source text not null default '' check(char_length(source)<=2000),
  state text not null check(state in ('pending','ready','deleting')),
  created_at timestamptz not null default now(), primary key(story_id,asset_id)
);
create index story_assets_object_idx on public.story_assets(asset_id,story_id);
alter table public.media_objects enable row level security;
alter table public.story_assets enable row level security;
revoke all on public.media_objects,public.story_assets from anon,authenticated;
grant select on public.media_objects,public.story_assets to authenticated;
grant all on public.media_objects,public.story_assets to service_role;
create policy "Read own media objects" on public.media_objects for select to authenticated using(owner_id=(select auth.uid()));
create policy "Read own story assets" on public.story_assets for select to authenticated using(exists(select 1 from public.stories s where s.id=story_id and s.owner_id=(select auth.uid())));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('story-images','story-images',false,10485760,array['image/webp']) on conflict(id) do nothing;
do $$ begin if exists(select 1 from storage.buckets where id='story-images' and public) then raise exception 'story-images must be private'; end if; end $$;
create policy "Read owned processed images" on storage.objects for select to authenticated
using(bucket_id='story-images' and exists(select 1 from public.media_objects m where m.owner_id=(select auth.uid()) and m.state='ready' and name in (m.storage_path,m.thumbnail_path)));
-- Restrictive policies keep this bucket private even if another bucket later gets a broad policy.
create policy "Keep processed images owner only" on storage.objects as restrictive for select to authenticated
using(bucket_id<>'story-images' or exists(select 1 from public.media_objects m where m.owner_id=(select auth.uid()) and m.state='ready' and name in (m.storage_path,m.thumbnail_path)));
create policy "No anonymous processed images" on storage.objects as restrictive for select to anon using(bucket_id<>'story-images');
create policy "Processed image uploads are server only" on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id<>'story-images');
create policy "Processed image replacements are server only" on storage.objects as restrictive for update to anon,authenticated using(bucket_id<>'story-images') with check(bucket_id<>'story-images');
create policy "Processed image deletion is server only" on storage.objects as restrictive for delete to anon,authenticated using(bucket_id<>'story-images');

create function app_private.asset_is_referenced(p_story_id uuid,p_asset_id uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from public.story_drafts where story_id=p_story_id and metadata->>'coverAssetId'=p_asset_id::text)
 or exists(select 1 from public.draft_characters where story_id=p_story_id and definition->>'avatarAssetId'=p_asset_id::text)
 or exists(select 1 from public.draft_scenes where story_id=p_story_id and jsonb_path_exists(graph,'$.blocks[*].config.**.assetId ? (@ == $asset)',jsonb_build_object('asset',p_asset_id::text)));
$$;
revoke all on function app_private.asset_is_referenced(uuid,uuid) from public,anon,authenticated;

create function app_private.check_story_asset_references() returns trigger
language plpgsql set search_path='' as $$
declare target uuid:=new.story_id; begin
  if exists(select 1 from public.stories where id=target and state='deleting') then return new; end if;
  if exists(select 1 from public.story_drafts d where d.story_id=target and d.metadata ? 'coverAssetId' and not exists(select 1 from public.story_assets a join public.media_objects m on m.id=a.asset_id join public.stories s on s.id=a.story_id where a.story_id=target and a.asset_id::text=d.metadata->>'coverAssetId' and a.state='ready' and m.state='ready' and m.owner_id=s.owner_id))
  or exists(select 1 from public.draft_characters c where c.story_id=target and c.definition ? 'avatarAssetId' and not exists(select 1 from public.story_assets a join public.media_objects m on m.id=a.asset_id join public.stories s on s.id=a.story_id where a.story_id=target and a.asset_id::text=c.definition->>'avatarAssetId' and a.state='ready' and m.state='ready' and m.owner_id=s.owner_id)) then
    raise exception using errcode='23503',message='asset_reference';
  end if;
  return new;
end $$;
revoke all on function app_private.check_story_asset_references() from public,anon,authenticated;
create constraint trigger draft_cover_reference after insert or update on public.story_drafts deferrable initially deferred for each row execute function app_private.check_story_asset_references();
create constraint trigger draft_avatar_reference after insert or update on public.draft_characters deferrable initially deferred for each row execute function app_private.check_story_asset_references();

create function app_private.begin_story_image(p_actor uuid,p_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_object_id uuid,p_sha256 text,p_width integer,p_height integer,p_bytes integer,p_thumbnail_bytes integer,p_label text,p_alt_text text,p_rights_basis text,p_source text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare request_hash text; receipt public.story_write_receipts%rowtype; object public.media_objects%rowtype; link public.story_assets%rowtype; revision bigint; result jsonb; begin
  if p_actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','image','story',p_story_id,'revision',p_expected_revision,'sha',p_sha256,'width',p_width,'height',p_height,'bytes',p_bytes,'thumbnailBytes',p_thumbnail_bytes,'label',p_label,'alt',p_alt_text,'rights',p_rights_basis,'source',p_source)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=p_actor and command_id=p_command_id;
  if found then
    if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if;
    select m.* into object from public.media_objects m join public.story_assets a on a.asset_id=m.id where a.story_id=p_story_id and m.id=(receipt.result->>'assetId')::uuid and m.owner_id=p_actor;
    if not found then raise insufficient_privilege using message='asset_unavailable'; end if;
    if object.state='deleting' then raise exception using errcode='23514',message='media_pending'; end if;
    return receipt.result||jsonb_build_object('state',object.state,'imagePath',object.storage_path,'thumbnailPath',object.thumbnail_path);
  end if;
  select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=p_actor and s.state='active' for update of d,s;
  if not found then raise insufficient_privilege using message='story_unavailable'; end if;
  if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  select * into object from public.media_objects where owner_id=p_actor and sha256=p_sha256 for update;
  if found and object.state='deleting' then raise exception using errcode='23514',message='media_pending'; end if;
  if not found then
    if coalesce((select sum(bytes+thumbnail_bytes) from public.media_objects where owner_id=p_actor),0)+p_bytes+p_thumbnail_bytes>262144000 then raise exception using errcode='23514',message='media_quota'; end if;
    insert into public.media_objects(id,owner_id,sha256,state,width,height,bytes,thumbnail_bytes)
      values(p_object_id,p_actor,p_sha256,'pending',p_width,p_height,p_bytes,p_thumbnail_bytes) returning * into object;
  end if;
  select * into link from public.story_assets where story_id=p_story_id and asset_id=object.id;
  if found and link.state='deleting' then raise exception using errcode='23514',message='media_pending'; end if;
  if not found then
    if (select count(*) from public.story_assets where story_id=p_story_id)>=500 then raise exception using errcode='23514',message='media_quota'; end if;
    if coalesce((select sum(m.bytes+m.thumbnail_bytes) from public.story_assets a join public.media_objects m on m.id=a.asset_id where a.story_id=p_story_id),0)+object.bytes+object.thumbnail_bytes>262144000 then raise exception using errcode='23514',message='media_quota'; end if;
    insert into public.story_assets(story_id,asset_id,label,alt_text,rights_basis,source,state) values(p_story_id,object.id,p_label,p_alt_text,p_rights_basis,p_source,object.state);
    update public.story_drafts d set revision=d.revision+1,updated_at=now() where story_id=p_story_id returning d.revision into revision;
    update public.stories set updated_at=now() where id=p_story_id;
  end if;
  result:=jsonb_build_object('storyId',p_story_id,'assetId',object.id,'revision',revision);
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(p_actor,p_command_id,request_hash,p_story_id,result);
  return result||jsonb_build_object('state',object.state,'imagePath',object.storage_path,'thumbnailPath',object.thumbnail_path);
end $$;
revoke all on function app_private.begin_story_image(uuid,uuid,uuid,bigint,uuid,text,integer,integer,integer,integer,text,text,text,text) from public,anon,authenticated;
grant execute on function app_private.begin_story_image(uuid,uuid,uuid,bigint,uuid,text,integer,integer,integer,integer,text,text,text,text) to service_role;
create function public.begin_story_image(p_actor uuid,p_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_object_id uuid,p_sha256 text,p_width integer,p_height integer,p_bytes integer,p_thumbnail_bytes integer,p_label text,p_alt_text text,p_rights_basis text,p_source text) returns jsonb
language sql security invoker set search_path='' as $$ select app_private.begin_story_image(p_actor,p_story_id,p_command_id,p_expected_revision,p_object_id,p_sha256,p_width,p_height,p_bytes,p_thumbnail_bytes,p_label,p_alt_text,p_rights_basis,p_source); $$;
revoke all on function public.begin_story_image(uuid,uuid,uuid,bigint,uuid,text,integer,integer,integer,integer,text,text,text,text) from public,anon,authenticated;
grant execute on function public.begin_story_image(uuid,uuid,uuid,bigint,uuid,text,integer,integer,integer,integer,text,text,text,text) to service_role;

create function app_private.complete_story_image(p_actor uuid,p_asset_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare object public.media_objects%rowtype; target uuid; begin
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
  select * into object from public.media_objects where id=p_asset_id and owner_id=p_actor for update;
  if not found then raise insufficient_privilege using message='asset_unavailable'; end if;
  if object.state='ready' then return; end if;
  if object.state<>'pending' then raise exception using errcode='23514',message='media_pending'; end if;
  if not exists(select 1 from storage.objects where bucket_id='story-images' and name=object.storage_path and (metadata->>'size')::bigint=object.bytes and metadata->>'mimetype'='image/webp')
   or not exists(select 1 from storage.objects where bucket_id='story-images' and name=object.thumbnail_path and (metadata->>'size')::bigint=object.thumbnail_bytes and metadata->>'mimetype'='image/webp') then raise exception using errcode='23514',message='media_incomplete'; end if;
  for target in select story_id from public.story_assets where asset_id=p_asset_id and state='pending' order by story_id loop
    update public.story_drafts set revision=revision+1,updated_at=now() where story_id=target;
    update public.stories set updated_at=now() where id=target;
  end loop;
  update public.media_objects set state='ready' where id=p_asset_id;
  update public.story_assets set state='ready' where asset_id=p_asset_id and state='pending';
end $$;
revoke all on function app_private.complete_story_image(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.complete_story_image(uuid,uuid) to service_role;
create function public.complete_story_image(p_actor uuid,p_asset_id uuid) returns void language sql security invoker set search_path='' as $$ select app_private.complete_story_image(p_actor,p_asset_id); $$;
revoke all on function public.complete_story_image(uuid,uuid) from public,anon,authenticated;
grant execute on function public.complete_story_image(uuid,uuid) to service_role;

create function app_private.update_story_asset(p_story_id uuid,p_asset_id uuid,p_command_id uuid,p_expected_revision bigint,p_label text,p_alt_text text,p_rights_basis text,p_source text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); revision bigint; request_hash text; receipt public.story_write_receipts%rowtype; result jsonb; begin
  if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','asset_metadata','story',p_story_id,'asset',p_asset_id,'revision',p_expected_revision,'label',p_label,'alt',p_alt_text,'rights',p_rights_basis,'source',p_source)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
  if found then if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if; return receipt.result; end if;
  select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=actor and s.state='active' for update of d,s;
  if not found then raise insufficient_privilege using message='story_unavailable'; end if;
  if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  update public.story_assets set label=p_label,alt_text=p_alt_text,rights_basis=p_rights_basis,source=p_source where story_id=p_story_id and asset_id=p_asset_id and state='ready';
  if not found then raise insufficient_privilege using message='asset_unavailable'; end if;
  update public.story_drafts d set revision=d.revision+1,updated_at=now() where story_id=p_story_id returning d.revision into revision;
  update public.stories set updated_at=now() where id=p_story_id;
  result:=jsonb_build_object('storyId',p_story_id,'revision',revision);
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_story_id,result);return result;
end $$;
revoke all on function app_private.update_story_asset(uuid,uuid,uuid,bigint,text,text,text,text) from public,anon,authenticated;
grant execute on function app_private.update_story_asset(uuid,uuid,uuid,bigint,text,text,text,text) to authenticated;
create function public.update_story_asset(p_story_id uuid,p_asset_id uuid,p_command_id uuid,p_expected_revision bigint,p_label text,p_alt_text text,p_rights_basis text,p_source text) returns jsonb language sql security invoker set search_path='' as $$ select app_private.update_story_asset(p_story_id,p_asset_id,p_command_id,p_expected_revision,p_label,p_alt_text,p_rights_basis,p_source); $$;
revoke all on function public.update_story_asset(uuid,uuid,uuid,bigint,text,text,text,text) from public,anon;
grant execute on function public.update_story_asset(uuid,uuid,uuid,bigint,text,text,text,text) to authenticated;

create function app_private.prepare_story_asset_removal(p_story_id uuid,p_asset_id uuid,p_command_id uuid,p_expected_revision bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); revision bigint; request_hash text; receipt public.story_write_receipts%rowtype; result jsonb; needs_cleanup boolean; begin
  if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','asset_delete','story',p_story_id,'asset',p_asset_id,'revision',p_expected_revision)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
  if found then if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if; return receipt.result; end if;
  select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=actor and s.state='active' for update of d,s;
  if not found then raise insufficient_privilege using message='story_unavailable'; end if;
  if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  if not exists(select 1 from public.story_assets where story_id=p_story_id and asset_id=p_asset_id) then raise insufficient_privilege using message='asset_unavailable'; end if;
  if app_private.asset_is_referenced(p_story_id,p_asset_id) then raise exception using errcode='23503',message='asset_referenced'; end if;
  needs_cleanup:=not exists(select 1 from public.story_assets where asset_id=p_asset_id and story_id<>p_story_id);
  if needs_cleanup then
    update public.story_assets set state='deleting' where story_id=p_story_id and asset_id=p_asset_id;
    update public.media_objects set state='deleting' where id=p_asset_id and owner_id=actor;
  else delete from public.story_assets where story_id=p_story_id and asset_id=p_asset_id; end if;
  update public.story_drafts d set revision=d.revision+1,updated_at=now() where story_id=p_story_id returning d.revision into revision;
  update public.stories set updated_at=now() where id=p_story_id;
  result:=jsonb_build_object('storyId',p_story_id,'assetId',p_asset_id,'revision',revision,'needsCleanup',needs_cleanup);
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_story_id,result);return result;
end $$;
revoke all on function app_private.prepare_story_asset_removal(uuid,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function app_private.prepare_story_asset_removal(uuid,uuid,uuid,bigint) to authenticated;
create function public.prepare_story_asset_removal(p_story_id uuid,p_asset_id uuid,p_command_id uuid,p_expected_revision bigint) returns jsonb language sql security invoker set search_path='' as $$ select app_private.prepare_story_asset_removal(p_story_id,p_asset_id,p_command_id,p_expected_revision); $$;
revoke all on function public.prepare_story_asset_removal(uuid,uuid,uuid,bigint) from public,anon;
grant execute on function public.prepare_story_asset_removal(uuid,uuid,uuid,bigint) to authenticated;

create function app_private.complete_image_removal(p_actor uuid,p_asset_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare target uuid; begin
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
  if not exists(select 1 from public.media_objects where id=p_asset_id and owner_id=p_actor and state='deleting') then return; end if;
  if exists(select 1 from public.story_assets where asset_id=p_asset_id and state<>'deleting') then raise exception using errcode='23503',message='asset_referenced'; end if;
  if exists(select 1 from storage.objects o join public.media_objects m on o.name in (m.storage_path,m.thumbnail_path) where o.bucket_id='story-images' and m.id=p_asset_id) then raise exception using errcode='23514',message='media_pending'; end if;
  for target in select story_id from public.story_assets where asset_id=p_asset_id order by story_id loop
    update public.story_drafts set revision=revision+1,updated_at=now() where story_id=target;
    update public.stories set updated_at=now() where id=target;
  end loop;
  delete from public.media_objects where id=p_asset_id and owner_id=p_actor;
end $$;
revoke all on function app_private.complete_image_removal(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.complete_image_removal(uuid,uuid) to service_role;
create function public.complete_image_removal(p_actor uuid,p_asset_id uuid) returns void language sql security invoker set search_path='' as $$ select app_private.complete_image_removal(p_actor,p_asset_id); $$;
revoke all on function public.complete_image_removal(uuid,uuid) from public,anon,authenticated;
grant execute on function public.complete_image_removal(uuid,uuid) to service_role;

-- Keep immutable image objects shared; metadata and lifecycle belong to each draft.
create function app_private.copy_story_media(p_source uuid,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.stories where id=p_source and owner_id=(select auth.uid()) and state='active')
   or not exists(select 1 from public.stories where id=p_target and owner_id=(select auth.uid()) and state='active') then raise insufficient_privilege using message='story_unavailable'; end if;
  if exists(select 1 from public.story_assets where story_id=p_source and state<>'ready') then raise exception using errcode='23514',message='media_pending'; end if;
  insert into public.story_assets(story_id,asset_id,label,alt_text,rights_basis,source,state)
  select p_target,a.asset_id,a.label,a.alt_text,a.rights_basis,a.source,a.state from public.story_assets a join public.media_objects m on m.id=a.asset_id where a.story_id=p_source and a.state='ready' and m.state='ready' and m.owner_id=(select auth.uid());
end $$;
revoke all on function app_private.copy_story_media(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.copy_story_media(uuid,uuid) to authenticated;
create or replace function public.duplicate_story(p_story_id uuid,p_new_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_title text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare committed boolean; result jsonb; begin
  if auth.uid() is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
  committed:=exists(select 1 from public.story_write_receipts where command_id=p_command_id and owner_id=(select auth.uid()));
  result:=app_private.duplicate_story(p_story_id,p_new_story_id,p_command_id,p_expected_revision,p_title);
  if not committed then perform app_private.copy_story_media(p_story_id,p_new_story_id); end if;
  return result;
end $$;

create function app_private.prepare_story_deletion(p_story_id uuid,p_command_id uuid,p_expected_revision bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); revision bigint; request_hash text; receipt public.story_write_receipts%rowtype; result jsonb; asset uuid; begin
  if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','story_delete','story',p_story_id,'revision',p_expected_revision)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
  if found then if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if; return receipt.result; end if;
  select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=actor for update of d,s;
  if not found then raise insufficient_privilege using message='story_unavailable'; end if;
  if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  update public.stories set state='deleting',updated_at=now() where id=p_story_id;
  for asset in select asset_id from public.story_assets where story_id=p_story_id order by asset_id loop
    if exists(select 1 from public.story_assets where asset_id=asset and story_id<>p_story_id) then
      delete from public.story_assets where story_id=p_story_id and asset_id=asset;
    else
      update public.story_assets set state='deleting' where story_id=p_story_id and asset_id=asset;
      update public.media_objects set state='deleting' where id=asset and owner_id=actor;
    end if;
  end loop;
  update public.story_drafts d set revision=d.revision+1,updated_at=now() where story_id=p_story_id returning d.revision into revision;
  result:=jsonb_build_object('storyId',p_story_id,'revision',revision);
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_story_id,result);return result;
end $$;
revoke all on function app_private.prepare_story_deletion(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function app_private.prepare_story_deletion(uuid,uuid,bigint) to authenticated;
create function public.prepare_story_deletion(p_story_id uuid,p_command_id uuid,p_expected_revision bigint) returns jsonb language sql security invoker set search_path='' as $$ select app_private.prepare_story_deletion(p_story_id,p_command_id,p_expected_revision); $$;
revoke all on function public.prepare_story_deletion(uuid,uuid,bigint) from public,anon;
grant execute on function public.prepare_story_deletion(uuid,uuid,bigint) to authenticated;

create function app_private.complete_story_deletion(p_actor uuid,p_story_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
  if not exists(select 1 from public.stories where id=p_story_id and owner_id=p_actor) then return; end if;
  if not exists(select 1 from public.stories where id=p_story_id and owner_id=p_actor and state='deleting') or exists(select 1 from public.story_assets where story_id=p_story_id) then raise exception using errcode='23514',message='media_pending'; end if;
  delete from public.stories where id=p_story_id and owner_id=p_actor;
end $$;
revoke all on function app_private.complete_story_deletion(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.complete_story_deletion(uuid,uuid) to service_role;
create function public.complete_story_deletion(p_actor uuid,p_story_id uuid) returns void language sql security invoker set search_path='' as $$ select app_private.complete_story_deletion(p_actor,p_story_id); $$;
revoke all on function public.complete_story_deletion(uuid,uuid) from public,anon,authenticated;
grant execute on function public.complete_story_deletion(uuid,uuid) to service_role;

create or replace function public.load_story_draft(p_story_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'draftVersion',d.draft_version,'storyId',s.id,'revision',d.revision,'metadata',d.metadata,'settings',d.settings,'entrySceneId',d.entry_scene_id,
  'chapters',coalesce((select jsonb_agg(jsonb_build_object('id',c.chapter_id,'title',c.title,'scenes',coalesce((select jsonb_agg(jsonb_build_object('id',sc.scene_id,'title',sc.title,'graph',sc.graph) order by sc.position) from public.draft_scenes sc where sc.story_id=s.id and sc.chapter_id=c.chapter_id),'[]'::jsonb)) order by c.position) from public.draft_chapters c where c.story_id=s.id),'[]'::jsonb),
  'characters',coalesce((select jsonb_agg(c.definition order by c.character_id) from public.draft_characters c where c.story_id=s.id),'[]'::jsonb),
  'conversations',coalesce((select jsonb_agg(jsonb_build_object('id',c.conversation_id,'title',c.title,'kind',c.kind,'participantIds',coalesce((select jsonb_agg(m.character_id order by m.position) from public.draft_conversation_members m where m.story_id=s.id and m.conversation_id=c.conversation_id),'[]'::jsonb)) order by c.conversation_id) from public.draft_conversations c where c.story_id=s.id),'[]'::jsonb),
  'variables',coalesce((select jsonb_agg(v.definition order by v.variable_key) from public.draft_variables v where v.story_id=s.id),'[]'::jsonb), 'assets',coalesce((select jsonb_agg(jsonb_build_object('id',a.asset_id,'label',a.label,'altText',a.alt_text,'rightsBasis',a.rights_basis,'source',a.source,'mimeType','image/webp','state',a.state,'width',m.width,'height',m.height,'bytes',m.bytes+m.thumbnail_bytes) order by a.created_at,a.asset_id) from public.story_assets a join public.media_objects m on m.id=a.asset_id where a.story_id=s.id),'[]'::jsonb)
 ) from public.stories s join public.story_drafts d on d.story_id=s.id where s.id=p_story_id and s.state='active' and s.owner_id=(select auth.uid());
$$;
