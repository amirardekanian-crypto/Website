-- rollback_stage170.sql — the way back from supabase/stage170_within_reach.sql (Within reach: now / best / shape / now_d). ON AMIR'S WORD ONLY.
--
-- Puts career_measure_more(), career_measures() and get_achievements() back as supabase/schema_snapshot.sql holds them (the text before stage170), by
-- running those three definitions again. It changes no award, XP, record, fact or table: stage170 only added fields to what these functions answer.
-- After it get_achievements() sends no shape, now, best or now_d, and the app reads a streak or a month as unknown (it never shows the best as the present).
-- Safe to re-run.


CREATE OR REPLACE FUNCTION public.career_measure_more(p_athlete text, p_ctx jsonb, p_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  v_pre text := split_part(p_key, ':', 1); v_a text := split_part(p_key, ':', 2); v_b text := substr(p_key, length(split_part(p_key, ':', 1)) + length(split_part(p_key, ':', 2)) + 3);
  v_t numeric; v_out jsonb;
  c_empty constant jsonb := '{"have": 0, "now": null, "steps": []}'::jsonb;
begin
  if v_pre = 'fsum' then
    with x as (select f.day as d, f.ref, coalesce(public.career_num(f.value -> v_b), 0) as val from public.career_facts f
                where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null),
    acc as (select x.d, x.ref, x.val, sum(x.val) over (order by x.d, x.ref) as tot from x)
    select jsonb_build_object('have', coalesce((select sum(x.val) from x), 0), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(acc.d, acc.tot, v_a, acc.ref) order by acc.d, acc.ref) from acc where acc.val > 0), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'kind' then
    with x as (select f.day as d, f.ref, (row_number() over (order by f.day, f.ref))::int as n from public.career_facts f
                where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null and (f.value ->> 'kind') = any (string_to_array(v_b, ',')))
    select jsonb_build_object('have', (select count(*) from x), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(x.d, x.n, v_a, x.ref) order by x.n) from x), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'kcyc' then
    with cyc as (select distinct w.cstart as cs, w.cend as ce from public.career_weeks(p_athlete) w where w.cstart is not null and w.cend is not null),
    x as (select c.cs, f.day as d, f.ref, f.value ->> 'kind' as k from cyc c join public.career_facts f
             on f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null and f.day between c.cs and c.ce and f.value ->> 'kind' is not null),
    firsts as (select distinct on (x.cs, x.k) x.cs, x.k, x.d, x.ref from x order by x.cs, x.k, x.d, x.ref),
    run as (select firsts.cs, firsts.d, firsts.ref, (row_number() over (partition by firsts.cs order by firsts.d, firsts.ref))::int as n from firsts),
    mx as (select run.*, coalesce(max(run.n) over (order by run.d, run.ref rows between unbounded preceding and 1 preceding), 0) as prev from run)
    select jsonb_build_object('have', coalesce((select max(run.n) from run), 0), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.n, v_a, mx.ref) order by mx.d, mx.ref) from mx where mx.n > mx.prev), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'wrun' then
    with cw as (select w.wfrom, w.wto from public.career_weeks(p_athlete) w where w.wfrom is not null and w.wto is not null),
    x as (select f.day as d, f.ref,
                 case when v_a = 'move_week' then f.day
                      else coalesce((select cw.wfrom from cw where f.day between cw.wfrom and cw.wto order by cw.wfrom desc limit 1),
                                    date_trunc('week', f.day)::date) end as wk
            from public.career_facts f where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null),
    w as (select x.wk, min(x.d) as fd, (array_agg(x.ref order by x.d, x.ref))[1] as ref from x group by x.wk),
    isl as (select w.*, w.wk - (7 * row_number() over (order by w.wk))::int as grp from w),
    rl as (select isl.*, (row_number() over (partition by isl.grp order by isl.wk))::int as run from isl),
    mx as (select rl.*, coalesce(max(rl.run) over (order by rl.wk rows between unbounded preceding and 1 preceding), 0) as prev from rl)
    select jsonb_build_object('have', coalesce((select max(rl.run) from rl), 0),
             'now', coalesce((select rl.run from rl where rl.wk >= current_date - 13 order by rl.wk desc limit 1), 0),
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.fd, mx.run, v_a, mx.ref) order by mx.wk) from mx where mx.run > mx.prev), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'drun' then
    with x as (select f.day as d, min(f.ref) as ref from public.career_facts f where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null group by f.day),
    isl as (select x.*, x.d - (row_number() over (order by x.d))::int as grp from x),
    rl as (select isl.*, (row_number() over (partition by isl.grp order by isl.d))::int as run from isl),
    mx as (select rl.*, coalesce(max(rl.run) over (order by rl.d rows between unbounded preceding and 1 preceding), 0) as prev from rl)
    select jsonb_build_object('have', coalesce((select max(rl.run) from rl), 0),
             'now', coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0),
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.run, v_a, mx.ref) order by mx.d) from mx where mx.run > mx.prev), '[]'::jsonb))
      into v_out;

  elsif v_pre in ('msum', 'msumh', 'mdays', 'mcnt') then
    if v_pre in ('msumh', 'mdays') and v_a not like '@%' then
      v_t := coalesce(public.career_num(p_ctx -> 'targets' -> v_a), case when coalesce(p_ctx -> 'custom', '[]'::jsonb) ? v_a then 1 end);
      if v_t is null then return c_empty; end if;
    end if;
    with x as (
      select f.day as d, f.ref, f.kind,
             case when v_pre = 'msum' then coalesce(public.career_num(f.value -> v_b), 0)
                  when v_pre = 'msumh' then coalesce(public.career_num(coalesce(f.value -> 'raw', f.value -> 'v')), 0)
                  else 1 end as val
        from public.career_facts f
       where f.athlete_id = p_athlete and f.void_at is null
         and case when v_pre in ('msum', 'mcnt') then f.kind = v_a
                  when v_a like '@%' then f.kind = substr(v_a, 2)
                  else f.kind = 'habit_done' and substr(f.ref, 12) = v_a and jsonb_typeof(f.value -> 'v') = 'number'
                       and (v_pre = 'msumh' or (f.value ->> 'v')::numeric >= v_t) end),
    acc as (select x.*, sum(x.val) over (partition by date_trunc('month', x.d) order by x.d, x.ref) as tot from x where x.val > 0),
    mx as (select acc.*, coalesce(max(acc.tot) over (order by acc.d, acc.ref rows between unbounded preceding and 1 preceding), 0) as prev from acc)
    select jsonb_build_object('have', coalesce((select max(acc.tot) from acc), 0),
             'now', coalesce((select max(acc.tot) from acc where date_trunc('month', acc.d) = date_trunc('month', current_date::timestamp)), 0),
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.tot, mx.kind, mx.ref) order by mx.d, mx.ref) from mx where mx.tot > mx.prev), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'mall' then          -- stage131: calendar months, once over, whose plan weeks (4 or more) all hold the fact on their first day
    with wk as (select date_trunc('month', w.wto)::date as m0,
                       exists (select 1 from public.career_facts f where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null and f.day = w.wfrom) as hit
                  from public.career_weeks(p_athlete) w
                 where w.wto is not null and w.wfrom is not null and coalesce(array_length(w.plan, 1), 0) > 0),
    ms as (select wk.m0 from wk group by wk.m0
            having count(*) >= 4 and bool_and(wk.hit) and (wk.m0 + interval '1 month')::date <= current_date),
    n as (select ((ms.m0 + interval '1 month')::date - 1) as d, (row_number() over (order by ms.m0))::int as n from ms)
    select jsonb_build_object('have', (select count(*) from n), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(n.d, n.n, v_a, null) order by n.n) from n), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'wchk' then          -- stage131: plan weeks in a row in which every finished session has its check-in (and there is one)
    with cw as (select distinct w.wfrom, w.wto from public.career_weeks(p_athlete) w where w.wfrom is not null and w.wto is not null and w.wfrom <= current_date),
    wk as (select cw.wfrom, cw.wto,
                  (select count(*) from public.career_facts s where s.athlete_id = p_athlete and s.void_at is null
                      and s.kind in ('session_finished', 'session_finished_early') and s.day between cw.wfrom and cw.wto) as sess,
                  (select count(*) from public.career_facts s where s.athlete_id = p_athlete and s.void_at is null
                      and s.kind in ('session_finished', 'session_finished_early') and s.day between cw.wfrom and cw.wto
                      and not exists (select 1 from public.career_facts c where c.athlete_id = p_athlete and c.kind = 'checkin_done' and c.void_at is null and c.ref = s.ref)) as miss
             from cw),
    ok as (select wk.wfrom, wk.wto from wk where wk.sess > 0 and wk.miss = 0),
    isl as (select ok.*, ok.wfrom - (7 * row_number() over (order by ok.wfrom))::int as grp from ok),
    rl as (select isl.*, (row_number() over (partition by isl.grp order by isl.wfrom))::int as run from isl),
    mx as (select rl.*, coalesce(max(rl.run) over (order by rl.wfrom rows between unbounded preceding and 1 preceding), 0) as prev from rl)
    select jsonb_build_object('have', coalesce((select max(rl.run) from rl), 0),
             'now', coalesce((select rl.run from rl where rl.wto >= current_date - 7 order by rl.wfrom desc limit 1), 0),
             'steps', coalesce((select jsonb_agg(jsonb_build_array(least(mx.wto, current_date), mx.run, 'checkin_done', null) order by mx.wfrom) from mx where mx.run > mx.prev), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'crun' then          -- stage131: cycles in a row (by cycle_index), each holding the fact inside its dates
    with cyc as (select distinct w.cycle_index as ci, w.cstart as cs, w.cend as ce from public.career_weeks(p_athlete) w where w.cstart is not null and w.cend is not null),
    hit as (select cyc.ci, (select f.day from public.career_facts f where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null
                              and f.day between cyc.cs and cyc.ce order by f.day, f.ref limit 1) as d,
                   (select f.ref from public.career_facts f where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null
                              and f.day between cyc.cs and cyc.ce order by f.day, f.ref limit 1) as ref
              from cyc),
    ok as (select * from hit where hit.d is not null),
    isl as (select ok.*, ok.ci - (row_number() over (order by ok.ci))::int as grp from ok),
    rl as (select isl.*, (row_number() over (partition by isl.grp order by isl.ci))::int as run from isl),
    mx as (select rl.*, coalesce(max(rl.run) over (order by rl.ci rows between unbounded preceding and 1 preceding), 0) as prev from rl)
    select jsonb_build_object('have', coalesce((select max(rl.run) from rl), 0), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.run, v_a, mx.ref) order by mx.ci) from mx where mx.run > mx.prev), '[]'::jsonb))
      into v_out;
  elsif v_pre = 'wpart' then        -- stage132: plan weeks where plan, Court Log and walking or the Library each add v_a Move minutes
    v_t := coalesce(nullif(v_a, '')::numeric, 30);
    with cw as (select distinct w.wfrom, w.wto from public.career_weeks(p_athlete) w
                 where w.wfrom is not null and w.wto is not null and w.wfrom >= public.move_full_from() - 6 and w.wfrom <= current_date),
    x as (select cw.wfrom, cw.wto, public.move_week(p_athlete, cw.wfrom, cw.wto) as j from cw),
    ok as (select x.wfrom, x.wto from x
            where coalesce(public.career_num(x.j -> 'plan'), 0) >= v_t
              and coalesce(public.career_num(x.j -> 'court'), 0) + coalesce(public.career_num(x.j -> 'other'), 0) >= v_t
              and coalesce(public.career_num(x.j -> 'walk'), 0) + coalesce(public.career_num(x.j -> 'lib'), 0) >= v_t),
    n as (select least(ok.wto, current_date) as d, (row_number() over (order by ok.wfrom))::int as n from ok)
    select jsonb_build_object('have', (select count(*) from n), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(n.d, n.n, 'move_week', null) order by n.n) from n), '[]'::jsonb))
      into v_out;
  end if;
  return coalesce(v_out, c_empty);
end $function$;

CREATE OR REPLACE FUNCTION public.career_measures(p_athlete text, p_ctx jsonb, p_keys text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  v_out jsonb := '{}'::jsonb; v_k text; v_h text; v_t numeric; v_v jsonb; v_kinds text[]; r record;
  v_best integer; v_run integer; v_steps jsonb; v_walk jsonb; v_custom text[]; v_capped text[]; v_pats text[];
  c_empty constant jsonb := '{"have": 0, "now": null, "steps": []}'::jsonb;
begin
  v_custom := array(select jsonb_array_elements_text(coalesce(p_ctx -> 'custom', '[]'::jsonb)));
  for v_k in select distinct x from unnest(coalesce(p_keys, '{}'::text[])) x where x is not null order by 1 loop
    v_v := null;
    if v_k like 'run:%' or v_k like 'hits:%' or v_k like 'sum:%' then
      v_h := substr(v_k, strpos(v_k, ':') + 1);
      v_t := coalesce(public.career_num(p_ctx -> 'targets' -> v_h), case when v_h = any (v_custom) then 1 end);
      if v_k = 'run:custom' then
        with dn as (
          select substr(f.ref, 12) as hid, f.day as d from public.career_facts f
           where f.athlete_id = p_athlete and f.kind = 'habit_done' and f.void_at is null
             and substr(f.ref, 12) = any (v_custom)
             and jsonb_typeof(f.value -> 'v') = 'number' and (f.value ->> 'v')::numeric >= 1
        ),
        isl as (select dn.hid, dn.d, dn.d - (row_number() over (partition by dn.hid order by dn.d))::int as grp from dn),
        rl as (select isl.hid, isl.d, (row_number() over (partition by isl.hid, isl.grp order by isl.d))::int as run from isl),
        lastd as (select distinct on (rl.hid) rl.hid, rl.d, rl.run from rl order by rl.hid, rl.d desc),
        perday as (select rl.d, max(rl.run) as run, (array_agg(rl.hid order by rl.run desc, rl.hid))[1] as hid from rl group by rl.d),
        mx as (select p.d, p.run, p.hid,
                      coalesce(max(p.run) over (order by p.d rows between unbounded preceding and 1 preceding), 0) as prev from perday p)
        select jsonb_build_object(
                 'have', coalesce((select max(perday.run) from perday), 0),
                 'now', coalesce((select max(l.run) from lastd l where l.d >= current_date - 1), 0),
                 'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.run, 'habit_done', mx.d::text || '|' || mx.hid) order by mx.d)
                                      from mx where mx.run > mx.prev), '[]'::jsonb))
          into v_v;
      elsif v_t is null then
        v_v := c_empty;
      elsif v_k like 'run:%' then
        with dn as (
          select f.day as d from public.career_facts f
           where f.athlete_id = p_athlete and f.kind = 'habit_done' and f.void_at is null and substr(f.ref, 12) = v_h
             and jsonb_typeof(f.value -> 'v') = 'number' and (f.value ->> 'v')::numeric >= v_t
        ),
        isl as (select dn.d, dn.d - (row_number() over (order by dn.d))::int as grp from dn),
        rl as (select isl.d, (row_number() over (partition by isl.grp order by isl.d))::int as run from isl),
        mx as (select rl.d, rl.run, coalesce(max(rl.run) over (order by rl.d rows between unbounded preceding and 1 preceding), 0) as prev from rl)
        select jsonb_build_object(
                 'have', coalesce((select max(rl.run) from rl), 0),
                 'now', coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0),
                 'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.run, 'habit_done', mx.d::text || '|' || v_h) order by mx.d)
                                      from mx where mx.run > mx.prev), '[]'::jsonb))
          into v_v;
      elsif v_k like 'hits:%' then
        with dn as (
          select f.day as d, f.ref from public.career_facts f
           where f.athlete_id = p_athlete and f.kind = 'habit_done' and f.void_at is null and substr(f.ref, 12) = v_h
             and jsonb_typeof(f.value -> 'v') = 'number' and (f.value ->> 'v')::numeric >= v_t
        ),
        hn as (select dn.d, dn.ref, (row_number() over (order by dn.d))::int as n from dn)
        select jsonb_build_object('have', (select count(*) from dn), 'now', null,
                 'steps', coalesce((select jsonb_agg(jsonb_build_array(hn.d, hn.n, 'habit_done', hn.ref) order by hn.d) from hn), '[]'::jsonb))
          into v_v;
      else      -- sum: every number logged for the habit, as hab_bonus_xp()'s quest totals add them
        with x as (
          select f.day as d, f.ref, coalesce(f.value ->> 'raw', f.value ->> 'v')::numeric as val from public.career_facts f
           where f.athlete_id = p_athlete and f.kind = 'habit_done' and f.void_at is null and substr(f.ref, 12) = v_h
             and jsonb_typeof(f.value -> 'v') = 'number'
        ),
        acc as (select x.d, x.ref, x.val, sum(x.val) over (order by x.d) as tot from x)
        select jsonb_build_object('have', coalesce((select sum(x.val) from x), 0), 'now', null,
                 'steps', coalesce((select jsonb_agg(jsonb_build_array(acc.d, acc.tot, 'habit_done', acc.ref) order by acc.d)
                                      from acc where acc.val > 0), '[]'::jsonb))
          into v_v;
      end if;
    elsif v_k = 'with3' then
      with w3 as (select hd.d, (row_number() over (order by hd.d))::int as n from public.career_habit_days(p_athlete) hd where hd.ndone >= 3)
      select jsonb_build_object('have', (select count(*) from w3), 'now', null,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(w3.d, w3.n, 'habit_day', w3.d::text) order by w3.d) from w3), '[]'::jsonb))
        into v_v;
    elsif v_k in ('perfect', 'qualify', 'stuck') or v_k like 'count:%' then
      v_kinds := case v_k when 'perfect' then array['perfect_day'] when 'qualify' then array['day_on_target']
                          when 'stuck' then array['comeback_stuck'] else string_to_array(substr(v_k, 7), ',') end;
      -- D19 (career/CAREER_MODE.md, round 4): a count over a kind the rulebook caps (limit_per: a session, one per plan day per training
      -- week; a Library session, two a week; an effort win, three a cycle) counts only the facts career_facts_paid() pays, the cap GAME-4
      -- puts on XP, so a plan day repeated in its week never moves Century. Every other kind is counted as it was. A finished and an early
      -- session share one cap, which pays the higher XP: count them together, as Century does. The early kind counted alone would lose
      -- one when a full finish of the same plan day in the same week replaces it; the finished kind alone holds while it out-earns an early one.
      v_capped := case when v_k like 'count:%'
                       then array(select k from unnest(v_kinds) k
                                   where public.career_rules_now() -> 'fact' -> k ->> 'limit_per' is not null
                                     and k not in ('session_finished', 'session_finished_early'))   /* stage106: every session counts */
                       else '{}'::text[] end;
      if cardinality(v_capped) = 0 then
      with x as (
        select f.day as d, f.kind, f.ref, (row_number() over (order by f.day, f.ref, f.kind))::int as n from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = any (v_kinds) and f.void_at is null
      )
      select jsonb_build_object('have', (select count(*) from x), 'now', null,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(x.d, x.n, x.kind, x.ref) order by x.n) from x), '[]'::jsonb))
        into v_v;
      else
      with y as (
        select f.day as d, f.kind, f.ref from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = any (v_kinds) and not (f.kind = any (v_capped)) and f.void_at is null
        union all
        select p.day, p.kind, p.ref from public.career_facts_paid(p_athlete) p where p.kind = any (v_capped)
      ),
      x as (select y.d, y.kind, y.ref, (row_number() over (order by y.d, y.ref, y.kind))::int as n from y)
      select jsonb_build_object('have', (select count(*) from x), 'now', null,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(x.d, x.n, x.kind, x.ref) order by x.n) from x), '[]'::jsonb))
        into v_v;
      end if;
    elsif v_k in ('daystreak', 'cbrun') then
      with q as (
        select f.day as d from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = 'day_on_target' and f.void_at is null
      ),
      isl as (select q.d, q.d - (row_number() over (order by q.d))::int as grp from q),
      rl as (select isl.d, isl.grp, (row_number() over (partition by isl.grp order by isl.d))::int as run from isl),
      st as (select isl.grp, min(isl.d) as s from isl group by isl.grp),
      cb as (
        select f.day as c, f.ref from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = 'comeback' and f.void_at is null
      ),
      pts as (    -- the day streak: every on-target day with its run; after a comeback: the days of the run that starts on it
        select rl.d, rl.run, 'day_on_target'::text as kind, rl.d::text as ref from rl where v_k = 'daystreak'
        union all
        select i.d, (i.d - cb.c + 1)::int, 'comeback', cb.ref from cb join st on st.s = cb.c join isl i on i.grp = st.grp where v_k = 'cbrun'
      ),
      mx as (select pts.*, coalesce(max(pts.run) over (order by pts.d rows between unbounded preceding and 1 preceding), 0) as prev from pts)
      select jsonb_build_object(
               'have', coalesce((select max(pts.run) from pts), 0),
               'now', case when v_k = 'daystreak'
                           then coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0) end,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.run, mx.kind, mx.ref) order by mx.d) from mx where mx.run > mx.prev),
                                 '[]'::jsonb))
        into v_v;
    elsif v_k = 'weeks' then
      -- held weeks in a row, walked as get_profile() walks them: a held week adds one, a broken week ends the run (a week between
      -- cycles, or one Amir paused, has no fact and is no week at all). The walk is kept for All the Way Back.
      v_best := 0; v_run := 0; v_steps := '[]'::jsonb; v_walk := '[]'::jsonb;
      for r in select f.kind, f.day, f.ref, public.career_num(f.value -> 'sessions') as sess from public.career_facts f
                where f.athlete_id = p_athlete and f.void_at is null and f.kind in ('week_held', 'week_broken')
                order by f.day, f.ref loop
        if r.kind = 'week_held' then
          v_run := v_run + 1;
          if v_run > v_best then
            v_best := v_run;
            v_steps := v_steps || jsonb_build_array(jsonb_build_array(r.day, v_run, r.kind, r.ref));
          end if;
        else
          v_run := 0;
        end if;
        v_walk := v_walk || jsonb_build_array(jsonb_build_array(r.day, case when r.kind = 'week_held' then 'h' else 'b' end, r.sess, r.ref));
      end loop;
      v_v := jsonb_build_object('have', v_best, 'now', v_run, 'steps', v_steps, 'walk', v_walk);
    elsif v_k like 'iso:%' then
      v_h := substr(v_k, 5);
      with x as (
        select f.day, f.ref from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = v_h and f.void_at is null
      ),
      w as (select date_trunc('week', x.day)::date as wk, min(x.day) as fd, (array_agg(x.ref order by x.day, x.ref))[1] as ref from x group by 1),
      isl as (select w.wk, w.fd, w.ref, w.wk - (7 * row_number() over (order by w.wk))::int as grp from w),
      rl as (select isl.wk, isl.fd, isl.ref, (row_number() over (partition by isl.grp order by isl.wk))::int as run from isl),
      mx as (select rl.*, coalesce(max(rl.run) over (order by rl.wk rows between unbounded preceding and 1 preceding), 0) as prev from rl)
      select jsonb_build_object(
               'have', coalesce((select max(rl.run) from rl), 0),
               'now', coalesce((select rl.run from rl where rl.wk >= date_trunc('week', current_date)::date - 7 order by rl.wk desc limit 1), 0),
               'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.fd, mx.run, v_h, mx.ref) order by mx.wk) from mx where mx.run > mx.prev),
                                 '[]'::jsonb))
        into v_v;
    elsif v_k = 'maxpct' then
      -- a lift_gain keeps only its latest high, so earlier history is lost (accepted, spec §3.3)
      with x as (
        select f.day as d, f.ref, public.career_num(f.value -> 'pct') as pct from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = 'lift_gain' and f.void_at is null and public.career_num(f.value -> 'pct') is not null
      ),
      mx as (select x.*, max(x.pct) over (order by x.d, x.ref rows between unbounded preceding and 1 preceding) as prev from x)
      select jsonb_build_object('have', coalesce((select max(x.pct) from x), 0), 'now', null,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.pct, 'lift_gain', mx.ref) order by mx.d, mx.ref)
                                    from mx where mx.prev is null or mx.pct > mx.prev), '[]'::jsonb))
        into v_v;
    elsif v_k like 'maxpct:%' or v_k like 'maxpct|%' then
      -- maxpct over the lifts the entry names (GAME-10; D18 as amended 2026-10-18; the key is career_maxpct_key()'s). A lift_gain counts when
      -- an approved Spine entry whose name or alias it is (compared as career_norm() compares lifts; the All-Court test's placing) is on one of
      -- the patterns (maxpct:<patterns>; a key without them takes any pattern), carries one of the qualities (|q:, when the key has it) and is
      -- not one of the ids left out (|x:, when the key has it). An empty list of patterns or qualities matches no lift. A lift the Spine cannot
      -- place counts for nothing. For The Upgrade and Double Up: the seven main patterns, the strength quality, and the four accessories Amir
      -- left out (45° Back Extension, Cable Face Pull, Machine Reverse Fly, Cable Straight-Arm Pulldown).
      -- A lift is placed by value.lift, the exercise name as logged. Under stage72 that name carries no measure (|lb or |plates is on the ref,
      -- the series key), so a main lift logged in pounds or plates is placed as one in kilograms is. Each measure is its own series with its
      -- own lift_gain; the best is the number. Nothing here calls a function the weight units add or change, so their ways back leave this
      -- working.
      -- Fail closed: while any |x: id names no row of public.exercises (a typo in the list, the entry given a new id, or deleted), the key
      -- counts no lift at all (ks is empty), and says so in the database log (the warning below), until the list or the Spine is put right.
      -- Otherwise the list would silently exclude nothing, the entry it names could count again under its new id, and a mint is never taken
      -- back (GAME-1); a crossing held back is minted, on its own day, at the first full evaluate after the fix. A draft is no reason to stop:
      -- a draft places no lift (sp reads approved entries only), and its id is still on the list when it is approved again.
      v_pats := case when v_k like 'maxpct:%' then string_to_array(substr(split_part(v_k, '|', 1), 8), ',') end;
      with kp as (select (select string_to_array(substr(p.x, 3), ',') from unnest((string_to_array(v_k, '|'))[2:]) p(x) where p.x like 'q:%' limit 1) as qs,
                         (select string_to_array(substr(p.x, 3), ',') from unnest((string_to_array(v_k, '|'))[2:]) p(x) where p.x like 'x:%' limit 1) as xs),
      ks as (select kp.qs, kp.xs from kp
              where kp.xs is null or not exists (select 1 from unnest(kp.xs) i(id)
                                                  where not exists (select 1 from public.exercises e where e.id = i.id))),
      sp as (select public.career_norm(n.x) as nm
               from public.exercises e cross join ks cross join unnest(array[e.name] || e.aliases) n(x)
              where e.status = 'approved' and (v_pats is null or e.pattern = any (v_pats))
                and (ks.qs is null or e.qualities && ks.qs) and (ks.xs is null or e.id <> all (ks.xs))),
      x as (
        select f.day as d, f.ref, public.career_num(f.value -> 'pct') as pct from public.career_facts f
         where f.athlete_id = p_athlete and f.kind = 'lift_gain' and f.void_at is null and public.career_num(f.value -> 'pct') is not null
           and public.career_norm(f.value ->> 'lift') in (select sp.nm from sp)
      ),
      mx as (select x.*, max(x.pct) over (order by x.d, x.ref rows between unbounded preceding and 1 preceding) as prev from x)
      select jsonb_build_object('have', coalesce((select max(x.pct) from x), 0), 'now', null,
               'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.pct, 'lift_gain', mx.ref) order by mx.d, mx.ref)
                                    from mx where mx.prev is null or mx.pct > mx.prev), '[]'::jsonb))
        into v_v;
      -- Failing closed is silent otherwise (the rewards just stop moving): a warning in the database log names the key and every |x: id that
      -- has no row in public.exercises. A warning never stops a save. Keys without |x: skip the look-up.
      if v_k like '%|x:%' then
        declare
          v_gone text;
        begin
          select string_agg(i.id, ', ' order by i.id) into v_gone
            from unnest((select string_to_array(substr(p.x, 3), ',') from unnest((string_to_array(v_k, '|'))[2:]) p(x) where p.x like 'x:%' limit 1)) i(id)
           where not exists (select 1 from public.exercises e where e.id = i.id);
          if v_gone is not null then
            raise warning 'Career Mode: % counts no lift while % in its exclude list is not in the Spine (no row in public.exercises; fail closed). Put the list (career/*.toml, then a re-seed) or the Spine right.', v_k, v_gone;
          end if;
        end;
      end if;
    elsif v_k ~ '^(fsum|kind|kcyc|wrun|drun|msum|msumh|mdays|mcnt|mall|wchk|crun|wpart):' then
      v_v := public.career_measure_more(p_athlete, p_ctx, v_k);   /* stage130 */
    end if;
    v_out := v_out || jsonb_build_object(v_k, coalesce(v_v, c_empty));
  end loop;
  return v_out;
end $function$;

CREATE OR REPLACE FUNCTION public.get_achievements(p_athlete_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_me text := public.current_athlete_id();
  v_id text := coalesce(nullif(btrim(coalesce(p_athlete_id, '')), ''), v_me);
  v_rules jsonb; v_S date; v_hr jsonb; v_ctx jsonb; v_owned jsonb; v_free boolean;
  v_keys text[] := '{}'::text[]; v_m jsonb := '{}'::jsonb; c record; g jsonb; v_items jsonb := '[]'::jsonb; v_next jsonb;
  v_test text; v_k text; v_have numeric; v_need numeric; v_day date; v_met integer; v_n integer;
  v_mw integer; v_mh integer; v_spoilt boolean; v_done jsonb; v_xpw jsonb; v_times integer; v_sy jsonb;   /* stage99 */
begin
  if v_id is null then
    raise exception 'not signed in';
  end if;
  if not (public.is_coach() or v_id is not distinct from v_me or coalesce(auth.jwt() ->> 'role', '') in ('', 'service_role')) then
    raise exception 'not your profile';
  end if;
  v_rules := public.career_rules_now();
  v_S := case when v_rules is not null then public.career_switch_day(v_rules, 'catalogue') end;
  if v_S is null then
    return jsonb_build_object('athlete_id', v_id, 'ready', false, 'items', '[]'::jsonb, 'next', null);
  end if;
  v_hr := public.career_habit_rules();
  v_ctx := jsonb_build_object(        -- as career_evaluate() builds it, for the measures a Proof goal reads
    'S', v_S, 'hr', v_hr, 'targets', coalesce(v_hr -> 'targets', '{}'::jsonb),
    'custom', coalesce((select f.value -> 'custom' from public.career_facts f
                         where f.athlete_id = v_id and f.kind = 'habit_day' and f.void_at is null and jsonb_typeof(f.value -> 'custom') = 'array'
                         order by f.day desc limit 1), '[]'::jsonb));
  select coalesce(jsonb_object_agg(a.item, a.day), '{}'::jsonb) into v_owned
    from public.career_awards a where a.athlete_id = v_id and a.kind = 'achievement';
  -- stage99: the day the work was done (earned_on) and the XP the award was minted with (0 for a D21 back-fill), by achievement
  select coalesce(jsonb_object_agg(a.item, a.earned_on), '{}'::jsonb), coalesce(jsonb_object_agg(a.item, case when a.pays then a.xp else 0 end), '{}'::jsonb)
    into v_done, v_xpw from public.career_awards a where a.athlete_id = v_id and a.kind = 'achievement';
  v_free := coalesce((select p.data #>> '{athlete,tier}' = 'free' from public.programs p where p.athlete_id = v_id), false);

  -- the measures the unearned ones read, in one pass
  for c in select cc.id, cc.body from public.career_catalogue cc where cc.kind = 'achievement' loop
    if not (v_owned ? c.id) and public.career_achievement_test(c.body) in ('total', 'best_run', 'proof', 'goals', 'best_value', 'sum', 'kind_first', 'kinds_in_cycle', 'weeks_running', 'days_running', 'month_sum', 'month_days', 'month_count', 'month_all', 'weeks_checked_in', 'cycles_running', 'week_parts') then
      v_keys := v_keys || public.career_entry_keys('achievement', c.body, v_ctx);
    end if;
  end loop;
  if cardinality(v_keys) > 0 then
    v_m := public.career_measures(v_id, v_ctx, v_keys);
  end if;

  -- this calendar month's training weeks (Full Month, stage79's rule): those ending in it; spoilt once one has ended unheld
  select count(*)::int, count(*) filter (where h.held)::int, coalesce(bool_or(not h.held and h.wto < current_date), false)
    into v_mw, v_mh, v_spoilt
    from (select w.wto,
                 exists (select 1 from public.career_facts f where f.athlete_id = v_id and f.kind = 'week_held' and f.void_at is null
                           and f.ref = 'c' || w.cycle_num || '|w' || w.week) as held
            from public.career_weeks(v_id) w
           where w.wto is not null and coalesce(array_length(w.plan, 1), 0) > 0
             and date_trunc('month', w.wto) = date_trunc('month', current_date::timestamp)) h;

  for c in select cc.id, cc.body from public.career_catalogue cc where cc.kind = 'achievement' order by cc.id loop
    v_day := (v_owned ->> c.id)::date;
    if v_day is null and (c.body ? 'retire_at' or c.body ->> 'reads' = 'mission_sweep' or c.body ->> 'meaning' = 'chosen') then
      continue;                                       -- nothing left to earn it by
    end if;
    if v_day is null and v_free and coalesce(c.body ->> 'free', 'false') <> 'true' then continue; end if;
    v_test := public.career_achievement_test(c.body);
    v_have := null; v_need := null; v_times := null;
    if v_day is not null and c.body ->> 'repeats' is not null then      -- stage99: how many times it came ("Won 11 times"), display only
      select count(*)::int into v_times from public.career_facts f
       where f.athlete_id = v_id and f.kind = c.body ->> 'repeats' and f.void_at is null;
    end if;
    if v_day is null then
      if v_test in ('total', 'proof', 'best_value', 'sum', 'kind_first', 'kinds_in_cycle', 'weeks_running', 'days_running', 'month_sum', 'month_days', 'month_count', 'month_all', 'weeks_checked_in', 'cycles_running', 'week_parts') then   /* stage130 */
        v_k := (public.career_entry_keys('achievement', c.body, v_ctx))[1];
        v_have := coalesce(public.career_num(v_m -> v_k -> 'have'), 0);
        v_need := public.career_num(case when v_test = 'proof' then c.body -> 'proof_need' else c.body -> 'at' end);
      elsif v_test = 'best_run' then
        v_have := coalesce(public.career_num(v_m -> 'weeks' -> 'now'), 0);
        v_need := public.career_num(c.body -> 'at');
      elsif v_test = 'goals' then
        v_met := 0; v_n := 0;
        for g in select e from jsonb_array_elements(case when jsonb_typeof(c.body -> 'goals') = 'array' then c.body -> 'goals' else '[]'::jsonb end) e loop
          v_n := v_n + 1;
          if coalesce(public.career_num(v_m -> public.career_proof_key(g ->> 'kind') -> 'have'), 0) >= coalesce(public.career_num(g -> 'need'), 1) then
            v_met := v_met + 1;
          end if;
        end loop;
        v_have := v_met; v_need := v_n;
      elsif v_test = 'month_held' then
        v_need := greatest(coalesce(public.career_num(c.body -> 'weeks'), 4), v_mw);
        v_have := case when v_spoilt then 0 else v_mh end;
      elsif v_test = 'slam_year' then      -- stage99: windows hit in the best calendar year, of all the windows there are
        v_sy := public.career_slam_year(v_id, c.body -> 'of');
        v_have := coalesce((v_sy ->> 'have')::numeric, 0); v_need := (v_sy ->> 'need')::numeric;
      else
        v_have := 0; v_need := 1;
      end if;
      if v_need is null or v_need <= 0 then v_need := 1; end if;
      v_have := least(greatest(v_have, 0), v_need);
    end if;
    v_items := v_items || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', c.id, 'name', coalesce(c.body ->> 'name', c.id), 'meaning', c.body ->> 'meaning', 'test', v_test, 'reads', c.body -> 'reads',
      'caption', c.body ->> 'caption', 'rule', c.body ->> 'rule', 'size', c.body ->> 'size', 'xp', c.body -> 'xp', 'origin', c.body ->> 'origin',
      'day', v_day, 'done_on', case when v_day is not null then (v_done ->> c.id)::date end,
      'xp_won', case when v_day is not null then (v_xpw ->> c.id)::int end, 'times', case when v_times >= 2 then v_times end,
      'have', v_have, 'need', v_need,
      'spoilt', case when v_day is null and v_test = 'month_held' and v_spoilt then true end)));
  end loop;

  -- Next up: with some progress, the furthest along, then the nearest to done; with none, never a resilience one (nobody aims to miss a week),
  -- then consistency, commitment, progress, the smallest size, the least XP (the easiest first step: Held, Back to Back, Every Rep Counted)
  select z.e into v_next from (
    select e, (e ->> 'have')::numeric as h, (e ->> 'need')::numeric as n from jsonb_array_elements(v_items) e
     where e ->> 'day' is null and not coalesce((e ->> 'spoilt')::boolean, false)
        and coalesce(e ->> 'test', '') not in ('on_dates', 'slam_year', 'clock')) z   /* stage99: nobody can work on a date or a time of day */
   where z.h > 0 or z.e ->> 'meaning' is distinct from 'resilience'
   order by case when z.h > 0 then 0 else 1 end,
            case when z.h > 0 then z.h / z.n end desc nulls last,
            case when z.h > 0 then z.n - z.h end,
            array_position(array['consistency', 'commitment', 'progress', 'resilience'], z.e ->> 'meaning'),
            array_position(array['tick', 'win', 'highlight', 'milestone', 'legend'], z.e ->> 'size'),
            coalesce(public.career_num(z.e -> 'xp'), 0), z.e ->> 'id'
   limit 1;

  return jsonb_build_object('athlete_id', v_id, 'ready', true, 'items', v_items, 'next', v_next,
                            'month', jsonb_build_object('weeks', v_mw, 'held', v_mh, 'spoilt', v_spoilt));
end $function$;
