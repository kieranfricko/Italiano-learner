-- Run only on a confirmed empty project, with permission, before the app migration.
do $$ begin
if exists (select from pg_tables where schemaname='public') then
  raise exception 'The public schema already contains tables. Stop and inspect existing data.';
end if;
end $$;
create table public.todos(title text not null);
alter table public.todos enable row level security;
revoke all on public.todos from public,anon,authenticated;
grant select on public.todos to anon,authenticated;
create policy demo_read on public.todos for select to anon,authenticated using(true);
insert into public.todos(title) values ('Italiano Learner connection test');
