-- One journal shared by the signed-in learner's devices. No anonymous access.
create table public.italiano_events (
  seq bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null,
  payload jsonb not null,
  unique(owner_id,event_id),
  check (jsonb_typeof(payload)='object' and payload ?& array['id','type','at']
    and payload->>'id' = event_id::text
    and jsonb_typeof(payload->'at')='number'
    and payload->>'type' in ('start','words','tag','attempt','record','settings','reset'))
);
create index italiano_events_owner_seq on public.italiano_events(owner_id,seq);
alter table public.italiano_events enable row level security;
revoke all on public.italiano_events from public,anon,authenticated;
grant select,insert on public.italiano_events to authenticated;
create policy learner_read on public.italiano_events for select to authenticated
  using (owner_id=(select auth.uid()));
create policy learner_append on public.italiano_events for insert to authenticated
  with check (owner_id=(select auth.uid()));

-- Serialize concurrent uploads for a given account before allocating sequence IDs.
create function public.italiano_append(batch jsonb) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or jsonb_array_length(batch)>50 then raise exception 'Invalid batch'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  insert into public.italiano_events(event_id,payload)
    select (item->>'id')::uuid,item from jsonb_array_elements(batch) with ordinality as b(item,n)
    order by n on conflict (owner_id,event_id) do nothing;
end;
$$;
revoke all on function public.italiano_append(jsonb) from public,anon,authenticated;
grant execute on function public.italiano_append(jsonb) to authenticated;
alter publication supabase_realtime add table public.italiano_events;
