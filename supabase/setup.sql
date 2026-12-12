-- 摇一杯：家庭共享酒柜。在 Supabase → SQL Editor 里整段粘贴，点 Run。可以重复运行。

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default '我家酒柜',
  invite_code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  created_at timestamptz not null default now()
);
create table if not exists public.household_members (
  household_id uuid not null references public.households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create table if not exists public.cabinets (
  household_id uuid primary key references public.households on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.cabinets enable row level security;

create or replace function public.is_member(h uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from household_members where household_id = h and user_id = auth.uid())
$$;

drop policy if exists "members read household" on public.households;
create policy "members read household" on public.households for select to authenticated using (public.is_member(id));
drop policy if exists "members read members" on public.household_members;
create policy "members read members" on public.household_members for select to authenticated using (user_id = auth.uid() or public.is_member(household_id));
drop policy if exists "members read cabinet" on public.cabinets;
create policy "members read cabinet" on public.cabinets for select to authenticated using (public.is_member(household_id));
drop policy if exists "members update cabinet" on public.cabinets;
create policy "members update cabinet" on public.cabinets for update to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));

create or replace function public.touch_cabinet() returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists touch_cabinet on public.cabinets;
create trigger touch_cabinet before update on public.cabinets for each row execute function public.touch_cabinet();

create or replace function public.create_household(p_name text, p_data jsonb) returns public.households
language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into households(name) values (coalesce(nullif(trim(p_name),''),'我家酒柜')) returning * into h;
  insert into household_members(household_id,user_id) values (h.id, auth.uid());
  insert into cabinets(household_id,data,updated_by) values (h.id, coalesce(p_data,'{}'::jsonb), auth.uid());
  return h;
end $$;

create or replace function public.join_household(p_code text) returns public.households
language plpgsql security definer set search_path = public as $$
declare h households;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into h from households where invite_code = upper(trim(p_code));
  if not found then raise exception 'invalid code'; end if;
  insert into household_members(household_id,user_id) values (h.id, auth.uid()) on conflict do nothing;
  return h;
end $$;

create or replace function public.leave_household(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from household_members where household_id = p_id and user_id = auth.uid()
$$;

revoke all on function public.create_household(text,jsonb), public.join_household(text), public.leave_household(uuid), public.is_member(uuid) from public, anon;
grant execute on function public.create_household(text,jsonb), public.join_household(text), public.leave_household(uuid), public.is_member(uuid) to authenticated;
grant select on public.households, public.household_members to authenticated;
grant select, update on public.cabinets to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.cabinets;
exception when duplicate_object then null; end $$;
