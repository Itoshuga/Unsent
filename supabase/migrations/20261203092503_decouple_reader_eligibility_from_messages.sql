-- A started published run is enough; no narrative messages or choices are inspected.
create index player_runs_release_owner_idx on public.player_runs(release_id,owner_id);
create or replace view public.community_catalog with (security_invoker=true) as
select l.*,p.handle,p.display_name,r.number as release_number,
 coalesce(rt.average,0) as rating,coalesce(rt.amount,0) as rating_count,
 coalesce(f.amount,0) as favorite_count,coalesce(g.amount,0) as player_count
from public.community_listings l
join public.story_releases r on r.id=l.release_id and r.visibility='unlisted'
join public.community_profiles p on p.user_id=l.owner_id and p.enabled
join public.community_members m on m.user_id=l.owner_id
left join lateral(select round(avg(value),2) as average,count(*) as amount from public.community_ratings where story_id=l.story_id) rt on true
left join lateral(select count(*) as amount from public.community_shelves where story_id=l.story_id and favorite) f on true
left join lateral(select count(distinct g.owner_id) as amount from public.player_runs g join public.story_releases gr on gr.id=g.release_id where gr.story_id=l.story_id and g.owner_id<>l.owner_id) g on true
where l.enabled;
revoke all on public.community_catalog from public,anon,authenticated;
grant select on public.community_catalog to service_role;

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
   if p_request->>'value' is not null and (exists(select 1 from public.community_listings where story_id=sid and owner_id=p_actor) or not exists(select 1 from public.player_runs g join public.story_releases r on r.id=g.release_id where g.owner_id=p_actor and r.story_id=sid)) then raise exception using errcode='23514',message='rating_requires_play'; end if;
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


-- Avoid ambiguity between the detail row and catalog table aliases.
create or replace function public.read_community(p_actor uuid,p_request jsonb) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare kind text:=p_request->>'kind'; answer jsonb; person public.community_profiles%rowtype;
 detail_row public.community_catalog%rowtype; sort text:=coalesce(p_request->>'sort','new');
begin
 if p_actor is null or not exists(select 1 from public.community_members where user_id=p_actor) then raise insufficient_privilege using message='community_closed'; end if;
 if octet_length(p_request::text)>16384 then raise check_violation; end if;
 if kind='manage' then
  return jsonb_build_object(
   'profile',(select to_jsonb(p) from public.community_profiles p where user_id=p_actor),
   'listings',coalesce((select jsonb_agg(to_jsonb(l) - 'search_doc') from public.community_listings l where owner_id=p_actor),'[]'::jsonb),
   'releases',coalesce((select jsonb_agg(to_jsonb(t)) from(select id,story_id,number,visibility,source->'story'->'metadata' as metadata,jsonb_array_length(source->'story'->'chapters') as chapter_count from public.story_releases where owner_id=p_actor order by created_at desc,id desc limit 100) t),'[]'::jsonb)
  );
 elsif kind='browse' then
  with filtered as (
   select c.*,case sort when 'updated' then extract(epoch from c.release_created_at) when 'popular' then c.player_count+c.favorite_count when 'rating' then c.rating else extract(epoch from c.created_at) end as score
   from public.community_catalog c
   where (coalesce(p_request->>'q','')='' or c.search_doc @@ websearch_to_tsquery('simple'::regconfig,p_request->>'q'))
    and (coalesce(p_request->>'language','')='' or c.metadata->>'language'=p_request->>'language')
    and (coalesce(p_request->>'genre','')='' or c.metadata @> jsonb_build_object('genres',jsonb_build_array(p_request->>'genre')))
    and (coalesce(p_request->>'tag','')='' or c.metadata @> jsonb_build_object('tags',jsonb_build_array(p_request->>'tag')))
    and (coalesce(p_request->>'age','')='' or c.metadata->>'ageRating'=p_request->>'age')
    and (coalesce(p_request->>'completion','')='' or c.completion=p_request->>'completion')
    and (p_request->>'authorId' is null or c.owner_id=(p_request->>'authorId')::uuid)
  ), paged as (
   select * from filtered where p_request->>'cursor' is null or
    (score,release_created_at,story_id)<((p_request->'cursor'->>'score')::numeric,(p_request->'cursor'->>'at')::timestamptz,(p_request->'cursor'->>'id')::uuid)
   order by score desc,release_created_at desc,story_id desc limit 25
  )
  select jsonb_build_object('items',coalesce(jsonb_agg(app_private.community_card(c) || jsonb_build_object('score',p.score) order by p.score desc,p.release_created_at desc,p.story_id desc),'[]'::jsonb)) into answer
  from paged p join public.community_catalog c on c.story_id=p.story_id;
  return answer || jsonb_build_object(
   'genres',coalesce((select jsonb_agg(v order by v) from(select distinct jsonb_array_elements_text(metadata->'genres') as v from public.community_catalog order by v limit 100) g),'[]'::jsonb),
   'tags',coalesce((select jsonb_agg(v order by v) from(select distinct jsonb_array_elements_text(metadata->'tags') as v from public.community_catalog order by v limit 100) g),'[]'::jsonb),
   'languages',coalesce((select jsonb_agg(v order by v) from(select distinct metadata->>'language' as v from public.community_catalog order by v limit 100) g),'[]'::jsonb),
   'featured',coalesce((select jsonb_agg(app_private.community_card(c)) from(select * from public.community_catalog where featured order by release_created_at desc,story_id desc limit 3) c),'[]'::jsonb)
  );
 elsif kind='detail' then
  select * into detail_row from public.community_catalog where story_id=(p_request->>'storyId')::uuid;
  if not found then return null; end if;
  return jsonb_build_object('card',app_private.community_card(detail_row),
   'shelf',(select to_jsonb(s) from public.community_shelves s where user_id=p_actor and story_id=detail_row.story_id),
   'rating',(select value from public.community_ratings where user_id=p_actor and story_id=detail_row.story_id),
   'hasPlayed',exists(select 1 from public.player_runs g join public.story_releases r on r.id=g.release_id where g.owner_id=p_actor and r.story_id=detail_row.story_id),
   'resume',(select jsonb_build_object('runId',g.id,'releaseId',g.release_id,'status',g.control->'state'->>'status') from public.player_runs g join public.story_releases r on r.id=g.release_id where g.owner_id=p_actor and r.story_id=detail_row.story_id and r.visibility<>'blocked' and (r.owner_id=p_actor or r.visibility in ('unlisted','withdrawn')) order by g.updated_at desc,g.id desc limit 1)
  );
 elsif kind='creator' then
  select p.* into person from public.community_profiles p join public.community_members m on m.user_id=p.user_id where p.handle=p_request->>'handle' and p.enabled;
  if not found then return null; end if;
  return jsonb_build_object('profile',jsonb_build_object('handle',person.handle,'displayName',person.display_name,'biography',person.biography),
   'catalog',public.read_community(p_actor,(p_request-'handle') || jsonb_build_object('kind','browse','authorId',person.user_id)));
 elsif kind='library' then
  with identities as (
   select story_id from public.community_shelves where user_id=p_actor and (favorite or read_later)
   union select r.story_id from public.player_runs g join public.story_releases r on r.id=g.release_id where g.owner_id=p_actor
  ), data as (
   select i.story_id,s.favorite,s.read_later,g.id as run_id,g.release_id,g.control->'state'->>'status' as status,
    greatest(coalesce(g.updated_at,'epoch'::timestamptz),coalesce(s.updated_at,'epoch'::timestamptz)) as touched,
    case when r.visibility<>'blocked' and (r.owner_id=p_actor or r.visibility='unlisted' or (r.visibility='withdrawn' and g.id is not null)) then r.source->'story'->'metadata' else null end as metadata,
    r.id as display_release_id,
    (c.release_number>r.number and c.chapter_count>jsonb_array_length(r.source->'story'->'chapters')) as new_chapters
   from identities i
   left join public.community_shelves s on s.story_id=i.story_id and s.user_id=p_actor
   left join lateral(select g.* from public.player_runs g join public.story_releases gr on gr.id=g.release_id where g.owner_id=p_actor and gr.story_id=i.story_id order by g.updated_at desc,g.id desc limit 1) g on true
   left join public.community_listings l on l.story_id=i.story_id
   left join public.story_releases r on r.id=coalesce(g.release_id,l.release_id)
   left join public.community_catalog c on c.story_id=i.story_id
  ), paged as (
   select * from data d where
    (coalesce(p_request->>'filter','recent')='recent' or (p_request->>'filter'='favorites' and favorite) or (p_request->>'filter'='later' and read_later) or (p_request->>'filter'='playing' and run_id is not null and status<>'completed') or (p_request->>'filter'='completed' and status='completed'))
    and (p_request->>'cursor' is null or (touched,story_id)<((p_request->'cursor'->>'at')::timestamptz,(p_request->'cursor'->>'id')::uuid))
   order by touched desc,story_id desc limit 25
  ) select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('storyId',story_id,'favorite',coalesce(favorite,false),'readLater',coalesce(read_later,false),'runId',run_id,'releaseId',display_release_id,'status',status,'updatedAt',touched,'metadata',metadata,'newChapters',coalesce(new_chapters,false)) order by touched desc,story_id desc),'[]'::jsonb)) into answer from paged;
  return answer;
 else raise check_violation; end if;
end $$;
revoke all on function public.read_community(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.read_community(uuid,jsonb) to service_role;
