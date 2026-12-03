-- Clearing a hidden preference requires an already owned preference.
create or replace function public.write_community(p_actor uuid,p_request jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare kind text:=p_request->>'kind'; command uuid:=(p_request->>'commandId')::uuid;
 request_hash text; previous public.community_commands%rowtype; answer jsonb;
 current_revision bigint; rel public.story_releases%rowtype; sid uuid; expected bigint;
begin
 if p_actor is null or not exists(select 1 from public.community_members where user_id=p_actor) then raise insufficient_privilege using message='community_closed'; end if;
 if command is null or jsonb_typeof(p_request)<>'object' or octet_length(p_request::text)>16384 then raise check_violation; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,7));
 request_hash:=encode(extensions.digest(p_request::text,'sha256'),'hex');
 select * into previous from public.community_commands where user_id=p_actor and command_id=command;
 if found then
  if previous.request_hash<>request_hash then raise exception using errcode='23514',message='command_reused'; end if;
  return previous.response;
 end if;
 if (select count(*) from public.community_commands where user_id=p_actor and created_at>now()-interval '1 minute')>=60 then raise exception using errcode='P0001',message='rate_limited'; end if;
 if kind='profile' then
  expected:=(p_request->>'revision')::bigint;
  select revision into current_revision from public.community_profiles where user_id=p_actor for update;
  if expected is null or expected<>coalesce(current_revision,0) then raise exception using errcode='40001',message='community_conflict'; end if;
  insert into public.community_profiles(user_id,handle,display_name,biography,enabled,revision)
  values(p_actor,p_request->>'handle',p_request->>'displayName',p_request->>'biography',(p_request->>'enabled')::boolean,expected+1)
  on conflict(user_id) do update set handle=excluded.handle,display_name=excluded.display_name,biography=excluded.biography,enabled=excluded.enabled,revision=excluded.revision,updated_at=now();
  answer:=jsonb_build_object('revision',expected+1);
 elsif kind='listing' then
  sid:=(p_request->>'storyId')::uuid; expected:=(p_request->>'revision')::bigint;
  select * into rel from public.story_releases where id=(p_request->>'releaseId')::uuid and story_id=sid and owner_id=p_actor for share;
  if not found then raise insufficient_privilege; end if;
  if (p_request->>'enabled')::boolean and (rel.visibility<>'unlisted' or not exists(select 1 from public.community_profiles where user_id=p_actor and enabled)) then raise exception using errcode='23514',message='listing_not_ready'; end if;
  select revision into current_revision from public.community_listings where story_id=sid for update;
  if expected is null or expected<>coalesce(current_revision,0) then raise exception using errcode='40001',message='community_conflict'; end if;
  insert into public.community_listings(story_id,owner_id,release_id,metadata,chapter_count,completion,duration_minutes,enabled,revision,release_created_at)
  values(sid,p_actor,rel.id,rel.source->'story'->'metadata',jsonb_array_length(rel.source->'story'->'chapters'),p_request->>'completion',(p_request->>'durationMinutes')::integer,(p_request->>'enabled')::boolean,expected+1,rel.created_at)
  on conflict(story_id) do update set release_id=excluded.release_id,metadata=excluded.metadata,chapter_count=excluded.chapter_count,completion=excluded.completion,duration_minutes=excluded.duration_minutes,enabled=excluded.enabled,revision=excluded.revision,release_created_at=excluded.release_created_at;
  answer:=jsonb_build_object('revision',expected+1);
 elsif kind in ('shelf','rating') then
  sid:=(p_request->>'storyId')::uuid;
  if not exists(select 1 from public.community_catalog where story_id=sid) then
   if kind='shelf' then
    if (p_request->>'value')::boolean or not exists(select 1 from public.community_shelves where user_id=p_actor and story_id=sid) then raise insufficient_privilege; end if;
   else
    if p_request->>'value' is not null or not exists(select 1 from public.community_ratings where user_id=p_actor and story_id=sid) then raise insufficient_privilege; end if;
   end if;
  end if;
  if kind='shelf' then
   if p_request->>'field' not in ('favorite','readLater') then raise check_violation; end if;
   insert into public.community_shelves(user_id,story_id,favorite,read_later)
   values(p_actor,sid,case when p_request->>'field'='favorite' then (p_request->>'value')::boolean else false end,case when p_request->>'field'='readLater' then (p_request->>'value')::boolean else false end)
   on conflict(user_id,story_id) do update set favorite=case when p_request->>'field'='favorite' then excluded.favorite else community_shelves.favorite end,read_later=case when p_request->>'field'='readLater' then excluded.read_later else community_shelves.read_later end,updated_at=now();
  else
   if p_request->>'value' is not null and (exists(select 1 from public.community_listings where story_id=sid and owner_id=p_actor) or not exists(select 1 from public.player_runs g join public.story_releases r on r.id=g.release_id where g.owner_id=p_actor and r.story_id=sid and (g.control->'state'->>'lastSequence')::bigint>0)) then raise exception using errcode='23514',message='rating_requires_play'; end if;
   if p_request->>'value' is null then delete from public.community_ratings where user_id=p_actor and story_id=sid;
   else insert into public.community_ratings(user_id,story_id,value) values(p_actor,sid,(p_request->>'value')::smallint)
    on conflict(user_id,story_id) do update set value=excluded.value,updated_at=now(); end if;
  end if;
  answer:=jsonb_build_object('saved',true);
 else raise check_violation; end if;
 insert into public.community_commands(user_id,command_id,request_hash,response) values(p_actor,command,request_hash,answer);
 return answer;
end $$;
revoke all on function public.write_community(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.write_community(uuid,jsonb) to service_role;

