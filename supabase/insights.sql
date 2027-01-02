-- Run after stats.sql. Keep the existing administrator list and all historic rows.
begin;
create table if not exists public.party_events(
 ts timestamptz not null default now(), sid uuid not null, event text not null,
 mode text not null, game text not null, seats smallint not null, langs text not null,
 card text, seconds integer);
alter table public.party_events enable row level security;
revoke all on public.party_events from public,anon,authenticated;
create index if not exists party_events_time on public.party_events(ts);
create or replace function public.party_event(p jsonb) returns void
language plpgsql security definer set search_path=pg_catalog as $$
begin
 if p is null or pg_column_size(p)>1024 or not (p ?& array['sid','event','mode','game','seats','langs'])
 or jsonb_typeof(p) <> 'object' then return; end if;
 if (p->>'event' in ('start','round','show','swap','next')
 and p->>'mode' in ('ice','flirt','adult')
 and p->>'game' in ('pressure','balance','timing','duel','wheel')
 and p->>'seats' ~ '^([2-9]|1[0-2])$'
 and p->>'langs' in ('zh','th','en','zh-th','zh-en','th-en','zh-th-en')
 and p->>'sid' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
 and (p->>'event' in ('start','round') or p->>'card' ~ '^(i(0[1-9]|1[0-9]|2[0-2])|[fa](0[1-9]|1[0-9]|20))$')) then
 insert into public.party_events(sid,event,mode,game,seats,langs,card,seconds)
 values ((p->>'sid')::uuid,p->>'event',p->>'mode',p->>'game',(p->>'seats')::int,p->>'langs',
 case when p->>'event' in ('show','swap','next') then p->>'card' end,
 case when p->>'event' in ('swap','next') and p->>'seconds' ~ '^[0-9]{1,3}$' then least(300,(p->>'seconds')::int) end);
 end if;
end $$;
revoke all on function public.party_event(jsonb) from public;
grant execute on function public.party_event(jsonb) to anon,authenticated;
create or replace function public.usage_report(p_days int default 30) returns jsonb
language plpgsql security definer stable set search_path=pg_catalog as $$
declare since timestamptz:=now()-make_interval(days=>least(90,greatest(1,p_days)));
begin
 if public.is_stats_admin() is not true then raise exception 'not allowed'; end if;
 return (with g as (select * from public.party_events where ts>=since),
 d as (select * from public.events where ts>=since),
 groups as (select dimension, label,count(*) n from g cross join lateral
 (values ('game',game),('mode',mode),('seats',seats::text),('langs',langs)) a(dimension,label)
 where event='start' group by 1,2 union all
 select 'pick',props->>'pick',count(*) from d where ev='shake' and props ? 'pick' group by 2),
 cards as (select card,count(*) filter(where event='show') shown,count(*) filter(where event='swap') swaps,
 round(avg(seconds)) seconds from g where card is not null group by card)
 select jsonb_build_object(
 'ten',(select count(*) from (select sid from g where event='round' group by sid having count(*)>=10) t),
 'starts',(select count(*) from g where event='start'),
 'rounds',(select count(*) from g where event='round'),
 'multi',(select count(*) from g where event='start' and langs like '%-%'),
 'groups',(select jsonb_agg(groups order by n desc) from groups),
 'cards',(select jsonb_agg(cards order by shown desc,card) from cards where shown>0),
 'actions',(select jsonb_object_agg(ev,n) from (select ev,count(*) n from d where ev in
 ('send_try','send_ok','send_cancel','send_error','download_try','qr_open') group by ev) a)
 ));
end $$;
revoke all on function public.usage_report(int) from public,anon;
grant execute on function public.usage_report(int) to authenticated;
-- log_events 只在 stats.sql 里定义一次（已包含 send_try 等分享事件），这里不再重复，免得两份互相覆盖
commit;
