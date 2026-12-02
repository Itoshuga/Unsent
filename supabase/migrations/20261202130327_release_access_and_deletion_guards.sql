-- Ordinary withdrawal preserves existing games; private access remains owner-only.
drop policy "Accessible immutable release" on public.story_releases;
create policy "Accessible immutable release" on public.story_releases for select to authenticated using(
 owner_id=(select auth.uid()) or visibility='unlisted' or (visibility='withdrawn' and exists(select 1 from public.player_runs r where r.release_id=story_releases.id and r.owner_id=(select auth.uid())))
);
create function app_private.protect_published_story() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.state='deleting' and exists(select 1 from public.story_releases where story_id=new.id)
 then raise exception using errcode='23503',message='story_published'; end if; return new;
end $$;
revoke all on function app_private.protect_published_story() from public,anon,authenticated;
create trigger preserve_published_story before update on public.stories for each row execute function app_private.protect_published_story();

create or replace function public.commit_player_batch(p_actor uuid,p_run_id uuid,p_release_id uuid,p_parent_id uuid,p_batch_id uuid,p_expected bigint,p_control jsonb,p_messages jsonb,p_events jsonb) returns bigint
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
 if not exists(select 1 from public.story_releases rel where rel.id=p_release_id and rel.visibility<>'blocked' and (rel.owner_id=p_actor or rel.visibility='unlisted' or (rel.visibility='withdrawn' and (r.id is not null or exists(select 1 from public.player_runs parent where parent.id=p_parent_id and parent.owner_id=p_actor and parent.release_id=p_release_id))))) then raise insufficient_privilege; end if;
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
