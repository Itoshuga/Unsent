-- Phase 4: a scene graph and its independent canvas placement share one CAS.
create table public.draft_scene_layouts (
  story_id uuid not null,
  scene_id text not null,
  layout jsonb not null,
  primary key(story_id,scene_id),
  foreign key(story_id,scene_id) references public.draft_scenes(story_id,scene_id) on delete cascade,
  check(coalesce(jsonb_typeof(layout)='object' and layout->'version'='1'::jsonb
    and jsonb_typeof(layout->'nodes')='array' and jsonb_array_length(layout->'nodes')<=20000,false)),
  check(octet_length(layout::text)<=2097152)
);
alter table public.draft_scene_layouts enable row level security;
revoke all on public.draft_scene_layouts from anon,authenticated;
grant select on public.draft_scene_layouts to authenticated;
grant all on public.draft_scene_layouts to service_role;
create policy "Read own scene placement" on public.draft_scene_layouts for select to authenticated
using(exists(select 1 from public.stories s where s.id=story_id and s.owner_id=(select auth.uid())));

-- Structured qualified addresses only; prose and identifiers in text are untouched.
create function app_private.scene_addresses(p_graph jsonb) returns setof jsonb
language sql immutable set search_path='' as $$
 select distinct value from jsonb_path_query(p_graph,'$.blocks[*].config.** ? (@.chapterId != null && @.sceneId != null && @.blockId != null)') value;
$$;
revoke all on function app_private.scene_addresses(jsonb) from public,anon;
grant execute on function app_private.scene_addresses(jsonb) to authenticated;

-- One MVCC snapshot. Other scenes expose an ID manifest, never their configurations.
create function public.load_studio_scene(p_story_id uuid,p_scene_id text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'chapterId',sc.chapter_id,'scene',jsonb_build_object('id',sc.scene_id,'title',sc.title,'graph',sc.graph),
 'layout',coalesce(l.layout,jsonb_build_object('version',1,'nodes','[]'::jsonb,'viewport',null)),
 'incomingBlockIds',coalesce((select jsonb_agg(distinct a->>'blockId') from public.draft_scenes other cross join lateral app_private.scene_addresses(other.graph) a where other.story_id=s.id and other.scene_id<>sc.scene_id and a->>'sceneId'=sc.scene_id),'[]'::jsonb),
 'context',jsonb_build_object('storyId',s.id,'revision',d.revision,'metadata',d.metadata,'settings',d.settings,
 'chapters',coalesce((select jsonb_agg(jsonb_build_object('id',c.chapter_id,'title',c.title,'scenes',coalesce((select jsonb_agg(jsonb_build_object('id',scene.scene_id,'title',scene.title,'blockIds',coalesce((select jsonb_agg(b->>'id') from jsonb_array_elements(scene.graph->'blocks') b),'[]'::jsonb)) order by scene.position) from public.draft_scenes scene where scene.story_id=s.id and scene.chapter_id=c.chapter_id),'[]'::jsonb)) order by c.position) from public.draft_chapters c where c.story_id=s.id),'[]'::jsonb),
 'characters',coalesce((select jsonb_agg(c.definition order by c.character_id) from public.draft_characters c where c.story_id=s.id),'[]'::jsonb),
 'conversations',coalesce((select jsonb_agg(jsonb_build_object('id',c.conversation_id,'title',c.title,'kind',c.kind,'participantIds',coalesce((select jsonb_agg(m.character_id order by m.position) from public.draft_conversation_members m where m.story_id=s.id and m.conversation_id=c.conversation_id),'[]'::jsonb)) order by c.conversation_id) from public.draft_conversations c where c.story_id=s.id),'[]'::jsonb),
 'variables',coalesce((select jsonb_agg(v.definition order by v.variable_key) from public.draft_variables v where v.story_id=s.id),'[]'::jsonb),
 'assets',coalesce((select jsonb_agg(jsonb_build_object('id',a.asset_id,'label',a.label,'altText',a.alt_text,'rightsBasis',a.rights_basis,'source',a.source,'mimeType','image/webp','state',a.state,'width',m.width,'height',m.height,'bytes',m.bytes+m.thumbnail_bytes) order by a.created_at,a.asset_id) from public.story_assets a join public.media_objects m on m.id=a.asset_id where a.story_id=s.id),'[]'::jsonb)
 )) from public.stories s join public.story_drafts d on d.story_id=s.id
 join public.draft_scenes sc on sc.story_id=s.id and sc.scene_id=p_scene_id
 left join public.draft_scene_layouts l on l.story_id=s.id and l.scene_id=sc.scene_id
 where s.id=p_story_id and s.owner_id=(select auth.uid()) and s.state='active';
$$;
revoke all on function public.load_studio_scene(uuid,text) from public,anon;
grant execute on function public.load_studio_scene(uuid,text) to authenticated;

create function app_private.save_studio_scene(p_story_id uuid,p_scene_id text,p_command_id uuid,p_expected_revision bigint,p_graph jsonb,p_layout jsonb,p_intent_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); request_hash text; receipt public.story_write_receipts%rowtype;
 revision bigint; graph jsonb; result jsonb; ids text[]; begin
 if actor is null then raise insufficient_privilege using message='authentication_required'; end if;
 if p_command_id is null or p_expected_revision is null or not coalesce(p_intent_hash ~ '^[0-9a-f]{64}$',false) then raise exception using errcode='23514',message='studio_request_invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
 request_hash:=encode(extensions.digest(jsonb_build_object('operation','studio.save','storyId',p_story_id,'sceneId',p_scene_id,'revision',p_expected_revision,'graph',p_graph,'layout',p_layout,'intentHash',p_intent_hash)::text,'sha256'),'hex');
 select * into receipt from public.story_write_receipts where owner_id=actor and command_id=p_command_id;
 if found then
   if receipt.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if;
   return receipt.result;
 end if;
 select d.revision into revision from public.story_drafts d join public.stories s on s.id=d.story_id
 where s.id=p_story_id and s.owner_id=actor and s.state='active' for update of d,s;
 if not found then raise insufficient_privilege using message='story_unavailable'; end if;
 if revision<>p_expected_revision then raise exception using errcode='40001',message='draft_conflict'; end if;
 select sc.graph into graph from public.draft_scenes sc where sc.story_id=p_story_id and sc.scene_id=p_scene_id;
 if not found then raise insufficient_privilege using message='scene_unavailable'; end if;
 graph:=coalesce(p_graph,graph);
 if not coalesce(jsonb_typeof(graph)='object' and graph->>'sceneId'=p_scene_id and jsonb_typeof(graph->'blocks')='array' and jsonb_typeof(graph->'edges')='array',false)
 or octet_length(graph::text)>2097152 or jsonb_array_length(graph->'blocks')>20000 or jsonb_array_length(graph->'edges')>100000 then raise exception using errcode='23514',message='studio_graph_limit'; end if;
 select coalesce(array_agg(b->>'id'),'{}'::text[]) into ids from jsonb_array_elements(graph->'blocks') b;
 if exists(select 1 from jsonb_array_elements(graph->'blocks') b where not coalesce(app_private.valid_identifier(b->>'id'),false))
 or cardinality(ids)<>(select count(distinct value) from unnest(ids) value)
 or (graph->>'entryBlockId' is not null and not (graph->>'entryBlockId'=any(ids)))
 or exists(select 1 from jsonb_array_elements(graph->'edges') e where not coalesce(e->>'fromBlockId'=any(ids) and e->>'toBlockId'=any(ids) and app_private.valid_identifier(e->>'id') and app_private.valid_identifier(e->>'fromPortId'),false))
 or exists(select 1 from jsonb_array_elements(graph->'edges') e group by e->>'id' having count(*)>1)
 or exists(select 1 from jsonb_array_elements(graph->'edges') e group by e->>'fromBlockId',e->>'fromPortId' having count(*)>1)
 then raise exception using errcode='23514',message='studio_graph_invalid'; end if;
 if not coalesce(jsonb_typeof(p_layout)='object' and p_layout->'version'='1'::jsonb and jsonb_typeof(p_layout->'nodes')='array' and jsonb_array_length(p_layout->'nodes')<=20000,false) or octet_length(p_layout::text)>2097152 then raise exception using errcode='23514',message='studio_layout_limit'; end if;
 if exists(select 1 from jsonb_array_elements(p_layout->'nodes') n where not coalesce(n->>'id'=any(ids) and jsonb_typeof(n->'x')='number' and jsonb_typeof(n->'y')='number',false))
 or exists(select 1 from jsonb_array_elements(p_layout->'nodes') n group by n->>'id' having count(*)>1)
 then raise exception using errcode='23514',message='studio_layout_invalid'; end if;
 -- A stale tab cannot delete a destination used by a different scene.
 if exists(select 1 from public.draft_scenes other cross join lateral app_private.scene_addresses(other.graph) a where other.story_id=p_story_id and other.scene_id<>p_scene_id and a->>'sceneId'=p_scene_id and not(a->>'blockId'=any(ids))) then raise exception using errcode='23503',message='studio_incoming_reference'; end if;
 if exists(select 1 from app_private.scene_addresses(graph) a where not exists(
   select 1 from public.draft_scenes target where target.story_id=p_story_id and target.scene_id=a->>'sceneId' and target.chapter_id=a->>'chapterId' and
   case when target.scene_id=p_scene_id then a->>'blockId'=any(ids) else exists(select 1 from jsonb_array_elements(target.graph->'blocks') b where b->>'id'=a->>'blockId') end)) then raise exception using errcode='23503',message='studio_target_invalid'; end if;
 -- Placement changes alone never rewrite the narrative row.
 if p_graph is not null then update public.draft_scenes sc set graph=p_graph where sc.story_id=p_story_id and sc.scene_id=p_scene_id and sc.graph is distinct from p_graph; end if;
 insert into public.draft_scene_layouts(story_id,scene_id,layout) values(p_story_id,p_scene_id,p_layout)
 on conflict(story_id,scene_id) do update set layout=excluded.layout;
 update public.story_drafts d set revision=d.revision+1,updated_at=now() where d.story_id=p_story_id returning d.revision into revision;
 update public.stories set updated_at=now() where id=p_story_id;
 result:=jsonb_build_object('storyId',p_story_id,'sceneId',p_scene_id,'revision',revision,'intentHash',p_intent_hash);
 insert into public.story_write_receipts(owner_id,command_id,request_hash,story_id,result) values(actor,p_command_id,request_hash,p_story_id,result);
 return result;
end $$;
revoke all on function app_private.save_studio_scene(uuid,text,uuid,bigint,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function app_private.save_studio_scene(uuid,text,uuid,bigint,jsonb,jsonb,text) to authenticated;
create function public.save_studio_scene(p_story_id uuid,p_scene_id text,p_command_id uuid,p_expected_revision bigint,p_graph jsonb,p_layout jsonb,p_intent_hash text) returns jsonb
language sql security invoker set search_path='' as $$ select app_private.save_studio_scene(p_story_id,p_scene_id,p_command_id,p_expected_revision,p_graph,p_layout,p_intent_hash); $$;
revoke all on function public.save_studio_scene(uuid,text,uuid,bigint,jsonb,jsonb,text) from public,anon;
grant execute on function public.save_studio_scene(uuid,text,uuid,bigint,jsonb,jsonb,text) to authenticated;

create function app_private.copy_scene_layouts(p_source uuid,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null or not exists(select 1 from public.stories where id=p_source and owner_id=(select auth.uid()) and state='active')
 or not exists(select 1 from public.stories where id=p_target and owner_id=(select auth.uid()) and state='active') then raise insufficient_privilege using message='story_unavailable'; end if;
 insert into public.draft_scene_layouts select p_target,scene_id,layout from public.draft_scene_layouts where story_id=p_source;
end $$;
revoke all on function app_private.copy_scene_layouts(uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.copy_scene_layouts(uuid,uuid) to authenticated;
create or replace function public.duplicate_story(p_story_id uuid,p_new_story_id uuid,p_command_id uuid,p_expected_revision bigint,p_title text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare committed boolean; result jsonb; begin
 if auth.uid() is null then raise insufficient_privilege using message='authentication_required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 committed:=exists(select 1 from public.story_write_receipts where command_id=p_command_id and owner_id=(select auth.uid()));
 result:=app_private.duplicate_story(p_story_id,p_new_story_id,p_command_id,p_expected_revision,p_title);
 if not committed then
   perform app_private.copy_story_media(p_story_id,p_new_story_id);
   perform app_private.copy_scene_layouts(p_story_id,p_new_story_id);
 end if;
 return result;
end $$;
