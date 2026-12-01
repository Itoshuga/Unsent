-- Phase 3: private owner drafts. All writes are atomic, revision checked RPCs.
create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to authenticated, service_role;

create function app_private.valid_identifier(value text) returns boolean
language sql immutable strict set search_path = '' as $$
  select value ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$' and value not in ('constructor','prototype');
$$;
revoke all on function app_private.valid_identifier(text) from public, anon, authenticated;

create table public.stories (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  state text not null default 'active' check (state in ('active','deleting')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index stories_owner_updated_idx on public.stories(owner_id, updated_at desc, id);
create table public.story_drafts (
  story_id uuid primary key references public.stories(id) on delete cascade,
  revision bigint not null default 0 check (revision between 0 and 9007199254740991),
  draft_version integer not null default 1 check (draft_version = 1),
  metadata jsonb not null check (coalesce(jsonb_typeof(metadata) = 'object' and char_length(btrim(metadata->>'title')) between 1 and 200 and char_length(metadata->>'language') between 2 and 64, false)),
  settings jsonb not null check (jsonb_typeof(settings) = 'object'),
  player_character_id text generated always as (settings->>'playerCharacterId') stored not null,
  entry_scene_id text,
  updated_at timestamptz not null default now(),
  check (octet_length(metadata::text) <= 50000 and octet_length(settings::text) <= 10000)
);
create table public.draft_chapters (
  story_id uuid not null references public.story_drafts(story_id) on delete cascade,
  chapter_id text not null check (app_private.valid_identifier(chapter_id)),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  position integer not null check (position >= 0),
  primary key(story_id, chapter_id), unique(story_id, position) deferrable initially deferred
);
create table public.draft_scenes (
  story_id uuid not null, scene_id text not null check (app_private.valid_identifier(scene_id)), chapter_id text not null,
  title text not null check (char_length(btrim(title)) between 1 and 200), position integer not null check(position >= 0),
  graph jsonb not null check (coalesce(jsonb_typeof(graph) = 'object' and graph->>'sceneId' = scene_id and jsonb_typeof(graph->'blocks') = 'array' and jsonb_typeof(graph->'edges') = 'array',false)),
  primary key(story_id, scene_id),
  foreign key(story_id, chapter_id) references public.draft_chapters(story_id, chapter_id) on delete cascade deferrable initially deferred,
  unique(story_id, chapter_id, position) deferrable initially deferred,
  check (octet_length(graph::text) <= 2097152 and jsonb_array_length(graph->'blocks') <= 20000 and jsonb_array_length(graph->'edges') <= 100000)
);
create index draft_scenes_chapter_idx on public.draft_scenes(story_id, chapter_id, position);
create table public.draft_characters (
  story_id uuid not null references public.story_drafts(story_id) on delete cascade,
  character_id text not null check(app_private.valid_identifier(character_id)),
  definition jsonb not null check(coalesce(jsonb_typeof(definition) = 'object' and definition->>'id' = character_id and char_length(btrim(definition->>'displayName')) between 1 and 80,false)),
  primary key(story_id, character_id), check(octet_length(definition::text) <= 16000)
);
create table public.draft_conversations (
  story_id uuid not null references public.story_drafts(story_id) on delete cascade,
  conversation_id text not null check(app_private.valid_identifier(conversation_id)),
  title text not null check(char_length(btrim(title)) between 1 and 120),
  kind text not null check(kind in ('private','group')), primary key(story_id, conversation_id)
);
create table public.draft_conversation_members (
  story_id uuid not null, conversation_id text not null, character_id text not null,
  position integer not null check(position >= 0), primary key(story_id,conversation_id,character_id),
  foreign key(story_id,conversation_id) references public.draft_conversations(story_id,conversation_id) on delete cascade,
  foreign key(story_id,character_id) references public.draft_characters(story_id,character_id) deferrable initially deferred,
  unique(story_id,conversation_id,position)
);
create index draft_members_character_idx on public.draft_conversation_members(story_id,character_id);
create table public.draft_variables (
  story_id uuid not null references public.story_drafts(story_id) on delete cascade,
  variable_key text not null check(char_length(variable_key) between 1 and 400),
  definition jsonb not null check(jsonb_typeof(definition) = 'object' and octet_length(definition::text) <= 20000),
  primary key(story_id,variable_key)
);
alter table public.story_drafts add constraint draft_player_fk foreign key(story_id,player_character_id)
  references public.draft_characters(story_id,character_id) deferrable initially deferred;
alter table public.story_drafts add constraint draft_entry_scene_fk foreign key(story_id,entry_scene_id)
  references public.draft_scenes(story_id,scene_id) deferrable initially deferred;
create table public.story_write_receipts (
  owner_id uuid not null references auth.users(id) on delete cascade,
  command_id uuid not null, request_hash text not null, story_id uuid not null,
  result jsonb not null, created_at timestamptz not null default now(), primary key(owner_id,command_id)
);
create index story_receipts_story_idx on public.story_write_receipts(story_id);

alter table public.stories enable row level security;
revoke all on public.stories from anon, authenticated;
grant select on public.stories to authenticated;
grant all on public.stories to service_role;
create policy "Read own stories" on public.stories for select to authenticated using(owner_id = (select auth.uid()));
alter table public.story_write_receipts enable row level security;
revoke all on public.story_write_receipts from anon, authenticated;
grant select on public.story_write_receipts to authenticated;
grant all on public.story_write_receipts to service_role;
create policy "Read own draft receipts" on public.story_write_receipts for select to authenticated using(owner_id = (select auth.uid()));
do $$ declare relation_name text; begin
  foreach relation_name in array array['story_drafts','draft_chapters','draft_scenes','draft_characters','draft_conversations','draft_conversation_members','draft_variables'] loop
    execute format('alter table public.%I enable row level security',relation_name);
    execute format('revoke all on public.%I from anon, authenticated',relation_name);
    execute format('grant select on public.%I to authenticated',relation_name);
    execute format('grant all on public.%I to service_role',relation_name);
    execute format('create policy "Read own draft content" on public.%I for select to authenticated using (exists(select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())))',relation_name);
  end loop;
end $$;

create function app_private.assert_draft_integrity(p_story_id uuid) returns void
language plpgsql set search_path = '' as $$
declare item record; v jsonb; graph jsonb; begin
  if (select count(*) from public.draft_chapters where story_id=p_story_id)>1000
    or (select count(*) from public.draft_scenes where story_id=p_story_id)>1000
    or (select count(*) from public.draft_characters where story_id=p_story_id) not between 1 and 1000
    or (select count(*) from public.draft_conversations where story_id=p_story_id)>1000
    or (select count(*) from public.draft_variables where story_id=p_story_id)>10000 then
    raise exception using errcode='23514', message='draft_limit';
  end if;
  if exists(select 1 from public.draft_conversations c left join public.draft_conversation_members m using(story_id,conversation_id)
    where c.story_id=p_story_id group by c.conversation_id,c.kind having count(m.character_id)<2 or count(m.character_id)>100 or (c.kind='private' and count(m.character_id)<>2)) then
    raise exception using errcode='23514',message='conversation_participants';
  end if;
  for item in select variable_key,definition from public.draft_variables where story_id=p_story_id loop
    v:=item.definition;
    if not coalesce(app_private.valid_identifier(v->>'id') and char_length(btrim(v->>'name')) between 1 and 80
      and v->>'scope' in ('global','character','scene') and v->>'type' in ('boolean','integer','decimal','string','enum')
      and item.variable_key = case when v->>'scope'='global' then 'global:'||(v->>'id') else (v->>'scope')||':'||(v->>'ownerId')||':'||(v->>'id') end,false) then
      raise exception using errcode='23514',message='variable_definition';
    end if;
    if (v->>'scope'='global' and v ? 'ownerId')
      or (v->>'scope'='character' and not exists(select 1 from public.draft_characters where story_id=p_story_id and character_id=v->>'ownerId'))
      or (v->>'scope'='scene' and not exists(select 1 from public.draft_scenes where story_id=p_story_id and scene_id=v->>'ownerId')) then
      raise exception using errcode='23514',message='variable_owner';
    end if;
    if not coalesce(case v->>'type'
      when 'boolean' then jsonb_typeof(v->'initialValue')='boolean'
      when 'integer' then jsonb_typeof(v->'initialValue')='number' and (v->>'initialValue')::numeric=trunc((v->>'initialValue')::numeric) and abs((v->>'initialValue')::numeric)<=9007199254740991
      when 'decimal' then jsonb_typeof(v->'initialValue')='number' and abs((v->>'initialValue')::numeric)<=1e308::numeric
      when 'string' then jsonb_typeof(v->'initialValue')='string' and char_length(v->>'initialValue')<=8000
      when 'enum' then jsonb_typeof(v->'values')='array' and jsonb_array_length(v->'values') between 1 and 100 and (v->'values') @> jsonb_build_array(v->'initialValue')
      else false end,false) then raise exception using errcode='23514',message='variable_value'; end if;
  end loop;
  for graph in select s.graph from public.draft_scenes s where story_id=p_story_id loop
    if exists(select 1 from jsonb_array_elements(graph->'blocks') b group by b->>'id' having count(*)>1)
      or exists(select 1 from jsonb_array_elements(graph->'edges') e where not exists(select 1 from jsonb_array_elements(graph->'blocks') b where b->>'id'=e->>'fromBlockId') or not exists(select 1 from jsonb_array_elements(graph->'blocks') b where b->>'id'=e->>'toBlockId'))
      or (graph->>'entryBlockId' is not null and not exists(select 1 from jsonb_array_elements(graph->'blocks') b where b->>'id'=graph->>'entryBlockId')) then
      raise exception using errcode='23514',message='graph_reference';
    end if;
  end loop;
end $$;
revoke all on function app_private.assert_draft_integrity(uuid) from public,anon,authenticated;

create function app_private.apply_draft_patch(p_story_id uuid,p_patch jsonb) returns void
language plpgsql set search_path = '' as $$
declare item jsonb; participant jsonb; ordinal integer; begin
  if jsonb_typeof(p_patch)<>'object' or octet_length(p_patch::text)>5242880 or exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('metadata','settings','entrySceneId','chapters','scenes','characters','conversations','variables','intentHash')) then
    raise exception using errcode='23514',message='invalid_patch';
  end if;
  if p_patch ? 'intentHash' and not coalesce(p_patch->>'intentHash' ~ '^[0-9a-f]{64}$',false) then raise exception using errcode='23514',message='invalid_intent'; end if;
  if p_patch ? 'metadata' then update public.story_drafts set metadata=p_patch->'metadata' where story_id=p_story_id; end if;
  if p_patch ? 'settings' then update public.story_drafts set settings=p_patch->'settings' where story_id=p_story_id; end if;
  if p_patch ? 'entrySceneId' then update public.story_drafts set entry_scene_id=p_patch->>'entrySceneId' where story_id=p_story_id; end if;
  delete from public.draft_conversations where story_id=p_story_id and conversation_id in(select jsonb_array_elements_text(coalesce(p_patch#>'{conversations,remove}','[]')));
  delete from public.draft_conversation_members where story_id=p_story_id and conversation_id in(select x->>'id' from jsonb_array_elements(coalesce(p_patch#>'{conversations,upsert}','[]')) x);
  delete from public.draft_scenes where story_id=p_story_id and scene_id in(select jsonb_array_elements_text(coalesce(p_patch#>'{scenes,remove}','[]')));
  delete from public.draft_chapters where story_id=p_story_id and chapter_id in(select jsonb_array_elements_text(coalesce(p_patch#>'{chapters,remove}','[]')));
  delete from public.draft_characters where story_id=p_story_id and character_id in(select jsonb_array_elements_text(coalesce(p_patch#>'{characters,remove}','[]')));
  delete from public.draft_variables where story_id=p_story_id and variable_key in(select jsonb_array_elements_text(coalesce(p_patch#>'{variables,remove}','[]')));
  for item in select jsonb_array_elements(coalesce(p_patch#>'{chapters,upsert}','[]')) loop
    insert into public.draft_chapters(story_id,chapter_id,title,position) values(p_story_id,item->>'id',item->>'title',(item->>'position')::integer)
    on conflict(story_id,chapter_id) do update set title=excluded.title,position=excluded.position;
  end loop;
  for item in select jsonb_array_elements(coalesce(p_patch#>'{scenes,upsert}','[]')) loop
    insert into public.draft_scenes(story_id,scene_id,chapter_id,title,position,graph) values(p_story_id,item->>'id',item->>'chapterId',item->>'title',(item->>'position')::integer,item->'graph')
    on conflict(story_id,scene_id) do update set chapter_id=excluded.chapter_id,title=excluded.title,position=excluded.position,graph=excluded.graph;
  end loop;
  for item in select jsonb_array_elements(coalesce(p_patch#>'{characters,upsert}','[]')) loop
    insert into public.draft_characters(story_id,character_id,definition) values(p_story_id,item->>'id',item)
    on conflict(story_id,character_id) do update set definition=excluded.definition;
  end loop;
  for item in select jsonb_array_elements(coalesce(p_patch#>'{conversations,upsert}','[]')) loop
    insert into public.draft_conversations(story_id,conversation_id,title,kind) values(p_story_id,item->>'id',item->>'title',item->>'kind')
    on conflict(story_id,conversation_id) do update set title=excluded.title,kind=excluded.kind;
    ordinal:=0;
    for participant in select jsonb_array_elements(item->'participantIds') loop
      insert into public.draft_conversation_members(story_id,conversation_id,character_id,position) values(p_story_id,item->>'id',participant#>>'{}',ordinal); ordinal:=ordinal+1;
    end loop;
  end loop;
  for item in select jsonb_array_elements(coalesce(p_patch#>'{variables,upsert}','[]')) loop
    insert into public.draft_variables(story_id,variable_key,definition) values(p_story_id,item->>'key',item->'definition')
    on conflict(story_id,variable_key) do update set definition=excluded.definition;
  end loop;
  perform app_private.assert_draft_integrity(p_story_id);
end $$;
revoke all on function app_private.apply_draft_patch(uuid,jsonb) from public,anon,authenticated;

create function app_private.save_story_draft(p_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_patch jsonb,p_create boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); request_hash text; receipt public.story_write_receipts%rowtype; revision bigint; result jsonb; begin
  if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','save','storyId',p_story_id,'revision',p_expected_revision,'patch',p_patch,'create',p_create)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
  if found then
    if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if;
    return receipt.result;
  end if;
  if p_create then
    if p_expected_revision<>0 or exists(select 1 from public.stories where id=p_story_id) then raise exception using errcode='23514',message='story_unavailable'; end if;
    insert into public.stories(id,owner_id) values(p_story_id,actor);
    insert into public.story_drafts(story_id,metadata,settings) values(p_story_id,p_patch->'metadata',p_patch->'settings');
    revision:=0;
  else
    select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=actor and s.state='active' for update of d,s;
    if not found then raise insufficient_privilege using message='story_unavailable'; end if;
    if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  end if;
  perform app_private.apply_draft_patch(p_story_id,p_patch);
  update public.story_drafts d set revision=d.revision+1,updated_at=now() where story_id=p_story_id returning d.revision into revision;
  update public.stories set updated_at=now() where id=p_story_id;
  result:=jsonb_build_object('storyId',p_story_id,'revision',revision) || case when p_patch ? 'intentHash' then jsonb_build_object('intentHash',p_patch->>'intentHash') else '{}'::jsonb end;
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_story_id,result);
  return result;
end $$;
revoke all on function app_private.save_story_draft(uuid,uuid,bigint,jsonb,boolean) from public,anon,authenticated;
grant execute on function app_private.save_story_draft(uuid,uuid,bigint,jsonb,boolean) to authenticated;
create function public.save_story_draft(p_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_patch jsonb,p_create boolean default false) returns jsonb
language sql security invoker set search_path='' as $$ select app_private.save_story_draft(p_story_id,p_command_id,p_expected_revision,p_patch,p_create); $$;
revoke all on function public.save_story_draft(uuid,uuid,bigint,jsonb,boolean) from public,anon;
grant execute on function public.save_story_draft(uuid,uuid,bigint,jsonb,boolean) to authenticated;

create function app_private.duplicate_story(p_story_id uuid,p_new_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_title text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); request_hash text; receipt public.story_write_receipts%rowtype; current_revision bigint; result jsonb; begin
  if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  request_hash:=encode(extensions.digest(jsonb_build_object('operation','duplicate','source',p_story_id,'target',p_new_story_id,'revision',p_expected_revision,'title',p_title)::text,'sha256'),'hex');
  select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
  if found then
    if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if; return receipt.result;
  end if;
  select d.revision into current_revision from public.story_drafts d join public.stories s on s.id=d.story_id where s.id=p_story_id and s.owner_id=actor and s.state='active' for update of s,d;
  if not found then raise insufficient_privilege using message='story_unavailable'; end if;
  if current_revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
  insert into public.stories(id,owner_id) values(p_new_story_id,actor);
  insert into public.story_drafts(story_id,revision,metadata,settings,entry_scene_id)
    select p_new_story_id,1,jsonb_set(metadata,'{title}',to_jsonb(p_title)),settings,entry_scene_id from public.story_drafts where story_id=p_story_id;
  insert into public.draft_chapters select p_new_story_id,chapter_id,title,position from public.draft_chapters where story_id=p_story_id;
  insert into public.draft_scenes select p_new_story_id,scene_id,chapter_id,title,position,graph from public.draft_scenes where story_id=p_story_id;
  insert into public.draft_characters select p_new_story_id,character_id,definition from public.draft_characters where story_id=p_story_id;
  insert into public.draft_conversations select p_new_story_id,conversation_id,title,kind from public.draft_conversations where story_id=p_story_id;
  insert into public.draft_conversation_members select p_new_story_id,conversation_id,character_id,position from public.draft_conversation_members where story_id=p_story_id;
  insert into public.draft_variables select p_new_story_id,variable_key,definition from public.draft_variables where story_id=p_story_id;
  result:=jsonb_build_object('storyId',p_new_story_id,'revision',1);
  insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_new_story_id,result);
  return result;
end $$;
revoke all on function app_private.duplicate_story(uuid,uuid,uuid,bigint,text) from public,anon,authenticated;
grant execute on function app_private.duplicate_story(uuid,uuid,uuid,bigint,text) to authenticated;
create function public.duplicate_story(p_story_id uuid,p_new_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_title text) returns jsonb
language sql security invoker set search_path='' as $$ select app_private.duplicate_story(p_story_id,p_new_story_id,p_command_id,p_expected_revision,p_title); $$;
revoke all on function public.duplicate_story(uuid,uuid,uuid,bigint,text) from public,anon;
grant execute on function public.duplicate_story(uuid,uuid,uuid,bigint,text) to authenticated;

-- One MVCC snapshot for the whole draft; independent REST reads could mix revisions.
create function public.load_story_draft(p_story_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
  'draftVersion',d.draft_version,'storyId',s.id,'revision',d.revision,'metadata',d.metadata,'settings',d.settings,'entrySceneId',d.entry_scene_id,
  'chapters',coalesce((select jsonb_agg(jsonb_build_object('id',c.chapter_id,'title',c.title,'scenes',coalesce((select jsonb_agg(jsonb_build_object('id',sc.scene_id,'title',sc.title,'graph',sc.graph) order by sc.position) from public.draft_scenes sc where sc.story_id=s.id and sc.chapter_id=c.chapter_id),'[]'::jsonb)) order by c.position) from public.draft_chapters c where c.story_id=s.id),'[]'::jsonb),
  'characters',coalesce((select jsonb_agg(c.definition order by c.character_id) from public.draft_characters c where c.story_id=s.id),'[]'::jsonb),
  'conversations',coalesce((select jsonb_agg(jsonb_build_object('id',c.conversation_id,'title',c.title,'kind',c.kind,'participantIds',coalesce((select jsonb_agg(m.character_id order by m.position) from public.draft_conversation_members m where m.story_id=s.id and m.conversation_id=c.conversation_id),'[]'::jsonb)) order by c.conversation_id) from public.draft_conversations c where c.story_id=s.id),'[]'::jsonb),
  'variables',coalesce((select jsonb_agg(v.definition order by v.variable_key) from public.draft_variables v where v.story_id=s.id),'[]'::jsonb), 'assets','[]'::jsonb
 ) from public.stories s join public.story_drafts d on d.story_id=s.id where s.id=p_story_id and s.state='active' and s.owner_id=(select auth.uid());
$$;
revoke all on function public.load_story_draft(uuid) from public,anon;
grant execute on function public.load_story_draft(uuid) to authenticated;

create function public.list_owned_stories(p_before timestamptz default null,p_before_id uuid default null,p_limit integer default 51)
returns table(id uuid,title text,language text,revision bigint,state text,updated_at timestamptz,cover_asset_id text,chapter_count bigint)
language sql stable security invoker set search_path='' as $$
 select s.id,d.metadata->>'title',d.metadata->>'language',d.revision,s.state,s.updated_at,d.metadata->>'coverAssetId',(select count(*) from public.draft_chapters c where c.story_id=s.id)
 from public.stories s join public.story_drafts d on d.story_id=s.id
 where s.owner_id=(select auth.uid()) and (p_before is null or (s.updated_at,s.id)<(p_before,p_before_id))
 order by s.updated_at desc,s.id desc limit greatest(1,least(p_limit,51));
$$;
revoke all on function public.list_owned_stories(timestamptz,uuid,integer) from public,anon;
grant execute on function public.list_owned_stories(timestamptz,uuid,integer) to authenticated;
