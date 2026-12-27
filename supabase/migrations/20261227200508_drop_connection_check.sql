do $$ begin
  lock table public.todos in access exclusive mode;
  if (select count(*) from public.todos) <> 1 or not exists(select 1 from public.todos where title = 'Italiano Learner connection test') then
    raise exception 'Test table has changed. Stopping.';
  end if;
  drop table public.todos;
end $$;
