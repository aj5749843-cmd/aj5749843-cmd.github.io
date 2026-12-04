-- عدّاد الاستخدام اليومي لمترجم الاجتماعات
create table if not exists public.mt_usage (
  day  date not null default current_date,
  code text not null,
  n    int  not null default 0,
  primary key (day, code)
);
alter table public.mt_usage enable row level security;

create or replace function public.mt_hit(p_code text) returns int
language sql security definer set search_path = public as $$
  insert into mt_usage (day, code, n) values (current_date, p_code, 1)
  on conflict (day, code) do update set n = mt_usage.n + 1
  returning n;
$$;
revoke all on function public.mt_hit(text) from public;
grant execute on function public.mt_hit(text) to anon, authenticated, service_role;
