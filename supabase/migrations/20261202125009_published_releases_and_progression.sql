-- Phase 6. Immutable releases and owner-scoped, revision-checked progress.
create table public.story_releases (
 id uuid primary key, story_id uuid not null references public.stories(id) on delete restrict,
 owner_id uuid not null references auth.users(id) on delete restrict,
 command_id uuid not null, request_hash text not null,
 number integer not null check(number>0), draft_revision bigint not null check(draft_revision>=0),
 content_hash text not null check(content_hash ~ '^[0-9a-f]{64}$'),
 source jsonb not null check(jsonb_typeof(source)='object' and octet_length(source::text)<=16777216),
 continuations jsonb not null default '{}' check(jsonb_typeof(continuations)='object'),
 visibility text not null check(visibility in ('private','unlisted','withdrawn','blocked')),
 created_at timestamptz not null default now(), unique(owner_id,command_id), unique(story_id,number)
);
create index releases_story_created_idx on public.story_releases(story_id,created_at desc);
create index releases_owner_idx on public.story_releases(owner_id);
create table public.release_assets (
 release_id uuid not null references public.story_releases(id) on delete cascade,
 asset_id uuid not null references public.media_objects(id) on delete restrict,
 primary key(release_id,asset_id)
);
create index release_assets_object_idx on public.release_assets(asset_id);
create table public.player_runs (
 id uuid primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 release_id uuid not null references public.story_releases(id) on delete restrict,
 parent_id uuid references public.player_runs(id) on delete set null,
 head bigint not null check(head>=0), control jsonb not null,
 updated_at timestamptz not null default now(),
 check(jsonb_typeof(control)='object' and octet_length(control::text)<=4194304)
);
create index player_runs_owner_updated_idx on public.player_runs(owner_id,updated_at desc,id);
create index player_runs_release_idx on public.player_runs(release_id);
create index player_runs_parent_idx on public.player_runs(parent_id);
create table public.player_messages (
 run_id uuid not null references public.player_runs(id) on delete cascade,
 sequence bigint not null check(sequence>0), conversation_id text not null, message jsonb not null,
 primary key(run_id,sequence), check(octet_length(message::text)<=50000)
);
create table public.player_batches (
 run_id uuid not null references public.player_runs(id) on delete cascade,
 batch_id uuid not null, request_hash text not null, head bigint not null,
 events jsonb not null, created_at timestamptz not null default now(),
 primary key(run_id,batch_id), unique(run_id,head), check(octet_length(events::text)<=2097152)
);
create table public.player_checkpoints (
 run_id uuid not null references public.player_runs(id) on delete cascade,
 head bigint not null, control jsonb not null, created_at timestamptz not null default now(),
 primary key(run_id,head)
);
-- All writes go through the server after domain validation. No client can publish
-- unchecked source data or replace another device's progress using direct DML.
alter table public.story_releases enable row level security;
alter table public.release_assets enable row level security;
alter table public.player_runs enable row level security;
alter table public.player_messages enable row level security;
alter table public.player_batches enable row level security;
alter table public.player_checkpoints enable row level security;
revoke all on public.story_releases,public.release_assets,public.player_runs,public.player_messages,public.player_batches,public.player_checkpoints from public,anon,authenticated;
grant select on public.story_releases,public.release_assets,public.player_runs,public.player_messages,public.player_batches,public.player_checkpoints to authenticated;
grant all on public.story_releases,public.release_assets,public.player_runs,public.player_messages,public.player_batches,public.player_checkpoints to service_role;
create policy "Own saved games" on public.player_runs for select to authenticated using(owner_id=(select auth.uid()));
create policy "Accessible immutable release" on public.story_releases for select to authenticated using(
 owner_id=(select auth.uid()) or visibility='unlisted' or (visibility<>'blocked' and exists(select 1 from public.player_runs r where r.release_id=story_releases.id and r.owner_id=(select auth.uid())))
);
create policy "Accessible release media" on public.release_assets for select to authenticated using(exists(select 1 from public.story_releases r where r.id=release_id));
create policy "Own messages" on public.player_messages for select to authenticated using(exists(select 1 from public.player_runs r where r.id=run_id and r.owner_id=(select auth.uid())));
create policy "Own batches" on public.player_batches for select to authenticated using(exists(select 1 from public.player_runs r where r.id=run_id and r.owner_id=(select auth.uid())));
create policy "Own checkpoints" on public.player_checkpoints for select to authenticated using(exists(select 1 from public.player_runs r where r.id=run_id and r.owner_id=(select auth.uid())));

create function app_private.protect_release_content() returns trigger language plpgsql set search_path='' as $$ begin
 if (new.id,new.story_id,new.owner_id,new.command_id,new.request_hash,new.number,new.draft_revision,new.content_hash,new.source,new.continuations,new.created_at)
 is distinct from (old.id,old.story_id,old.owner_id,old.command_id,old.request_hash,old.number,old.draft_revision,old.content_hash,old.source,old.continuations,old.created_at)
 then raise exception using errcode='23514',message='release_immutable'; end if; return new;
end $$;
revoke all on function app_private.protect_release_content() from public,anon,authenticated;
create trigger immutable_release before update on public.story_releases for each row execute function app_private.protect_release_content();
create function app_private.protect_published_media() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.state<>'ready' and exists(select 1 from public.release_assets where asset_id=new.id)
 then raise exception using errcode='23503',message='asset_published'; end if; return new;
end $$;
revoke all on function app_private.protect_published_media() from public,anon,authenticated;
create trigger preserve_published_media before update on public.media_objects for each row execute function app_private.protect_published_media();

create function public.commit_story_release(p_actor uuid,p_release_id uuid,p_story_id uuid,p_command_id uuid,p_revision bigint,p_hash text,p_source jsonb,p_continuations jsonb,p_visibility text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare previous public.story_releases%rowtype; request_hash text; current_revision bigint; asset jsonb; begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_story_id::text,6));
 request_hash:=encode(extensions.digest(jsonb_build_array(p_story_id,p_revision,p_hash,p_source,p_continuations,p_visibility)::text,'sha256'),'hex');
 select * into previous from public.story_releases where owner_id=p_actor and command_id=p_command_id;
 if found then if previous.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if; return previous.id; end if;
 select d.revision into current_revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=p_actor and s.state='active' for update of d,s;
 if not found then raise insufficient_privilege; end if;
 if current_revision<>p_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
 if p_visibility not in ('private','unlisted') or p_source->'story'->>'storyId'<>p_story_id::text then raise check_violation; end if;
 -- Lock all immutable objects before checking readiness; removal uses the same rows.
 perform 1 from public.media_objects m where m.id in(select (a->>'id')::uuid from jsonb_array_elements(p_source->'assets') a) order by m.id for update;
 for asset in select * from jsonb_array_elements(p_source->'assets') loop
  if not exists(select 1 from public.story_assets a join public.media_objects m on m.id=a.asset_id where a.story_id=p_story_id and a.asset_id=(asset->>'id')::uuid and a.state='ready' and m.state='ready' and m.owner_id=p_actor) then raise exception using errcode='23514',message='media_unavailable'; end if;
 end loop;
 insert into public.story_releases(id,story_id,owner_id,command_id,request_hash,number,draft_revision,content_hash,source,continuations,visibility)
 values(p_release_id,p_story_id,p_actor,p_command_id,request_hash,coalesce((select max(number) from public.story_releases where story_id=p_story_id),0)+1,p_revision,p_hash,p_source,p_continuations,p_visibility);
 insert into public.release_assets select p_release_id,(a->>'id')::uuid from jsonb_array_elements(p_source->'assets') a;
 return p_release_id;
end $$;
revoke all on function public.commit_story_release(uuid,uuid,uuid,uuid,bigint,text,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.commit_story_release(uuid,uuid,uuid,uuid,bigint,text,jsonb,jsonb,text) to service_role;

create function public.commit_player_batch(p_actor uuid,p_run_id uuid,p_release_id uuid,p_parent_id uuid,p_batch_id uuid,p_expected bigint,p_control jsonb,p_messages jsonb,p_events jsonb) returns bigint
language plpgsql security invoker set search_path='' as $$
declare r public.player_runs%rowtype; prior public.player_batches%rowtype; request_hash text; next_head bigint; item jsonb; begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_run_id::text,6));
 request_hash:=encode(extensions.digest(jsonb_build_array(p_release_id,p_parent_id,p_expected,p_control,p_messages,p_events)::text,'sha256'),'hex');
 select * into r from public.player_runs where id=p_run_id for update;
 if found and (r.owner_id<>p_actor or r.release_id<>p_release_id) then raise insufficient_privilege; end if;
 select * into prior from public.player_batches where run_id=p_run_id and batch_id=p_batch_id;
 if found then if prior.request_hash<>request_hash then raise exception using errcode='23514',message='batch_reused'; end if; return prior.head; end if;
 if (r.id is null and p_expected<>-1) or (r.id is not null and r.head<>p_expected) then raise exception using errcode='40001',message='run_conflict'; end if;
 if not exists(select 1 from public.story_releases rel where rel.id=p_release_id and rel.visibility<>'blocked' and (rel.owner_id=p_actor or rel.visibility='unlisted' or r.id is not null)) then raise insufficient_privilege; end if;
 if p_parent_id is not null and not exists(select 1 from public.player_runs where id=p_parent_id and owner_id=p_actor) then raise insufficient_privilege; end if;
 if p_control->'state'->>'runId'<>p_run_id::text or p_control->'state'->>'releaseId'<>p_release_id::text or p_control->'state'->>'mode'<>'play' or p_control->'state' ? 'conversations' then raise check_violation; end if;
 if jsonb_typeof(p_messages)<>'array' or jsonb_typeof(p_events)<>'array' or octet_length(p_messages::text)>4194304 then raise check_violation; end if;
 next_head:=p_expected+1;
 if r.id is null then insert into public.player_runs(id,owner_id,release_id,parent_id,head,control) values(p_run_id,p_actor,p_release_id,p_parent_id,next_head,p_control);
 else
  if (p_control->'state'->>'lastSequence')::bigint < (r.control->'state'->>'lastSequence')::bigint then raise check_violation; end if;
  update public.player_runs set head=next_head,control=p_control,updated_at=now() where id=p_run_id;
 end if;
 for item in select * from jsonb_array_elements(p_messages) loop
  insert into public.player_messages(run_id,sequence,conversation_id,message) values(p_run_id,(item->'message'->>'sequence')::bigint,item->>'conversationId',item->'message');
 end loop;
 insert into public.player_batches(run_id,batch_id,request_hash,head,events) values(p_run_id,p_batch_id,request_hash,next_head,p_events);
 if next_head%50=0 or p_control->'state'->>'status' in ('completed','awaiting-content') then
  insert into public.player_checkpoints(run_id,head,control) values(p_run_id,next_head,p_control);
 end if;
 return next_head;
end $$;
revoke all on function public.commit_player_batch(uuid,uuid,uuid,uuid,uuid,bigint,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.commit_player_batch(uuid,uuid,uuid,uuid,uuid,bigint,jsonb,jsonb,jsonb) to service_role;
