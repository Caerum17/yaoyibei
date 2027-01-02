-- 摇一杯：匿名使用统计 + 分享图上「自己写的一句」。在 Supabase → SQL Editor 里整段粘贴，点 Run。可以重复运行。
-- 统计只记事件和这台设备的随机编号（不是账号、不含姓名邮箱），用来数人数；不能反推是谁。

-- ---------- 使用统计 ----------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  vid text not null,           -- 这台设备的随机编号（浏览器里生成）
  ev text not null,            -- 事件名
  drink text,                  -- 相关酒款 ID
  lang text,                   -- zh / en / th
  props jsonb not null default '{}'::jsonb
);
create index if not exists events_ts on public.events (ts);
create index if not exists events_ev_ts on public.events (ev, ts);
alter table public.events enable row level security;   -- 不开任何读写策略：只能通过下面的函数写入、由管理员函数读汇总

-- 能看统计的人（用 Google 登录摇一杯时的邮箱）
create table if not exists public.stats_admins (email text primary key);
alter table public.stats_admins enable row level security;

-- 网页批量上报：最多 50 条；事件名、长度都做检查，不合格的直接丢掉
-- 这是 log_events 唯一的定义（insights.sql 不再重复定义）。加新事件名只改这里，改完在 SQL Editor 里重新运行本文件
create or replace function public.log_events(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare e jsonb;
begin
  if jsonb_typeof(p) <> 'array' then return; end if;
  for e in select * from jsonb_array_elements(p) limit 50 loop
    continue when coalesce(e->>'vid','') !~ '^[a-z0-9]{8,24}$';
    continue when coalesce(e->>'ev','') not in ('open','shake','make','share_open','share_done','line_next','line_own','land_shake','land_recipe','scan','add_bottle','login','home_create','home_join','send_try','send_ok','send_cancel','send_error','download_try','qr_open');
    insert into events(vid, ev, drink, lang, props)
    values (e->>'vid', e->>'ev', left(nullif(e->>'drink',''), 40), left(nullif(e->>'lang',''), 5),
            case when jsonb_typeof(e->'props') = 'object' and length((e->'props')::text) <= 500 then e->'props' else '{}'::jsonb end);
  end loop;
end $$;

-- 统计汇总（只给 stats_admins 里的邮箱）：最近 p_days 天
create or replace function public.get_stats(p_days int default 30) returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days,30), 365)));
        r jsonb;
begin
  if not exists (select 1 from stats_admins where email = lower(coalesce(auth.jwt()->>'email',''))) then
    raise exception 'not allowed';
  end if;
  select jsonb_build_object(
    'since', since,
    'totals', (select jsonb_build_object(
        'visitors', count(distinct vid),
        'opens', count(*) filter (where ev='open'),
        'shakes', count(*) filter (where ev='shake'),
        'makes', count(*) filter (where ev='make'),
        'share_opens', count(*) filter (where ev='share_open'),
        'shares', count(*) filter (where ev='share_done'),
        'from_share', count(distinct vid) filter (where ev='open' and props->>'src'='share'),
        'land_shakes', count(distinct vid) filter (where ev='land_shake'),
        'own_lines', count(*) filter (where ev='line_own'),
        'bottles_added', count(*) filter (where ev='add_bottle'),
        'logins', count(*) filter (where ev='login'))
      from events where ts >= since),
    'daily', (select coalesce(jsonb_agg(d order by d->>'day'), '[]'::jsonb) from (
        select jsonb_build_object('day', d0,
          'visitors', count(distinct vid), 'shakes', count(*) filter (where ev='shake'),
          'makes', count(*) filter (where ev='make'), 'shares', count(*) filter (where ev='share_done')) d
        from (select to_char(ts at time zone 'Asia/Bangkok','YYYY-MM-DD') as d0, vid, ev from events where ts >= since) e group by d0) x),
    'langs', (select coalesce(jsonb_object_agg(coalesce(lang,'?'), n), '{}'::jsonb) from (
        select lang, count(distinct vid) n from events where ts >= since and ev='open' group by lang) x),
    'returning', (select count(*) from (select vid from events where ts >= since and ev='open'
        group by vid having count(distinct (ts at time zone 'Asia/Bangkok')::date) >= 2) x),
    'top_shaken', (select coalesce(jsonb_agg(jsonb_build_array(drink, n) order by n desc), '[]'::jsonb) from (
        select drink, count(*) n from events where ts >= since and ev='shake' and drink is not null group by drink order by n desc limit 15) x),
    'top_made', (select coalesce(jsonb_agg(jsonb_build_array(drink, n) order by n desc), '[]'::jsonb) from (
        select drink, count(*) n from events where ts >= since and ev='make' and drink is not null group by drink order by n desc limit 15) x),
    'top_shared', (select coalesce(jsonb_agg(jsonb_build_array(drink, n) order by n desc), '[]'::jsonb) from (
        select drink, count(*) n from events where ts >= since and ev='share_done' and drink is not null group by drink order by n desc limit 15) x),
    'share_how', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (
        select coalesce(props->>'line','preset') || case when props->>'photo'='1' then '+photo' else '' end k, count(*) n
        from events where ts >= since and ev='share_done' group by 1) x)
  ) into r;
  return r;
end $$;

create or replace function public.is_stats_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from stats_admins where email = lower(coalesce(auth.jwt()->>'email','')))
$$;

-- ---------- 分享图上「自己写的一句」 ----------
-- 存起来换一个 6 位短码放进二维码，朋友扫码在落地页也能看到同一句
create table if not exists public.shared_lines (
  id text primary key,
  body text not null check (char_length(body) between 1 and 60),
  lang text,
  drink text,
  created_at timestamptz not null default now()
);
alter table public.shared_lines enable row level security;

create or replace function public.save_line(p_body text, p_lang text, p_drink text) returns text
language plpgsql security definer set search_path = public as $$
declare b text := btrim(coalesce(p_body,'')); k text; i int := 0;
begin
  if char_length(b) < 1 or char_length(b) > 60 then raise exception 'bad length'; end if;
  -- 同一句同一款酒不重复存
  select id into k from shared_lines where body = b and drink is not distinct from left(p_drink,40) limit 1;
  if k is not null then return k; end if;
  loop
    k := substr(replace(gen_random_uuid()::text,'-',''),1,6);   -- 6 位十六进制，1600 多万种
    begin
      insert into shared_lines(id, body, lang, drink) values (k, b, left(p_lang,5), left(p_drink,40));
      return k;
    exception when unique_violation then
      i := i + 1; if i > 5 then raise; end if;
    end;
  end loop;
end $$;

create or replace function public.get_line(p_id text) returns text
language sql security definer stable set search_path = public as $$
  select body from shared_lines where id = lower(p_id)
$$;

revoke all on function public.log_events(jsonb), public.get_stats(int), public.is_stats_admin(), public.save_line(text,text,text), public.get_line(text) from public;
grant execute on function public.log_events(jsonb), public.save_line(text,text,text), public.get_line(text) to anon, authenticated;
grant execute on function public.get_stats(int), public.is_stats_admin() to authenticated;
revoke execute on function public.get_stats(int), public.is_stats_admin() from anon;  -- Supabase 默认会给新函数开 anon 权限，这里收回
