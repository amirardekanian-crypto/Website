-- ============================================================================
--  STAGE 164 — THE RECORD ENGINE PAYS (records Phase 2C: the personal_best fact comes from career_record_events())
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage161, 162 and 163. Create or replace only: no table, column or row is made or changed.
--  Safe to re-run. Nothing to back up (no data changes here). Take the snapshot afterwards as always (scripts/restore/README.md).
--
--  Records 2C (Amir and Codex, 2026-12-13; forward only, D20). Two functions, both copied whole from supabase/schema_snapshot.sql:
--
--  1. career_derive(): the personal_best part only. THE CUTOFF is the starts_on of the earliest rulebook version whose
--     fact.personal_best.xp_from = 'value' (career/rulebook.toml version 18; no new rulebook key). With no such version the function is exactly
--     today's. With one, from the cutoff on:
--       · the old rule (an `auto` entry of the Personal Records list) builds no personal_best row;
--       · the want rows come ONLY from career_record_events(athlete) rows with counts = true and d >= cutoff: ref = ex_key || '|' || d || '|' || plan_day
--         (one per exercise per session), day = d, value = { lift, kinds, w, n, rpe?, est?, prev, u? (when not kg), exId?, plan_day, retest? , xp };
--       · price (value.xp, read by career_facts_paid() through xp_from = 'value'): in a session (d, plan_day) the records that are not retests are
--         ranked by the engine's session order then ex_key: 150, 125, 100, 75, 50, then 0. A retest record is 0 (retest_beaten pays 300);
--       · personal_best is synced AFTER retest_beaten (the engine reads the retest_beaten fact to flag a retest) with p_settled_before = the cutoff:
--         every personal_best fact dated before the cutoff is neither updated nor voided, and no row before it is wanted, so none is inserted.
--     retest_beaten keeps its own sync as today (one call, same list minus personal_best).
--  2. get_profile(): ONE key added, `records`: the live personal_best facts with day >= current_date - 14, each
--     { day, plan_day, lift, exId, kinds, xp, retest } (xp as career_facts_paid() prices it), newest first. Nothing else changes.
--
--  3. The finish card (2026-12-14, Amir and Codex; the after-Done redesign), from the same single engine pass:
--       · every personal_best value also carries `was` { w, n, est }: the earlier result it beat (a strength record's previous best estimate; a
--         performance record's beaten set, the weight as help for an assisted lift, the reps alone for bodyweight) and `assisted`;
--       · cycle_best facts (ref ex_key|d|plan_day|measure, day d, value { lift, w, n, u?, est, exId, plan_day, assisted? }): the engine's cycle bests
--         (better than the cycle's own earlier results, where the exercise set no lifetime record that session). No [fact.cycle_best] in the
--         rulebook, so career_facts_paid() prices them 0; no achievement reads them and crew_push_fact does not fire for the kind. Same cutoff rule;
--       · get_profile(): `records` adds w, n, u, est, was, assisted and the session's cycle bests (cycle_best: true, xp 0); NEW `session_xp`, what each
--         finished session of the last fortnight earned, the server's own number: { day, plan_day, xp, parts: [{ kind, xp }] } summed from the
--         paid facts of that day and plan day, the day's own week_held, bounce_back and retest_beaten going to the day's last session (latest finish
--         time, then the highest plan day), so nothing counts twice and no habit XP is in it. The phone never subtracts career totals again.
--       The paid facts are worked out once per get_profile() call (v_paid) for both lists.
--
--  crew_push_fact is an AFTER INSERT trigger on career_facts: a record queues ONE push when its fact is first inserted. Hiding a session voids the
--  fact; showing it again un-voids it by UPDATE (career_sync's upsert), which never fires the INSERT trigger: no second push.
--
--  ROLLBACK: re-run career_derive() and get_profile() as they are in the schema snapshot taken before this stage (the snapshot's own text, no
--  records key, one sync of the list that holds 'personal_best'). personal_best facts made by this stage stay (their value.xp is only read when
--  the rulebook says xp_from = 'value'); void them only on Amir's word.
--  Rehearsed on PGlite: node scripts/career/rehearse_records_switch.mjs
-- ============================================================================

begin;

create or replace FUNCTION public.career_derive(p_athlete text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_rules jsonb := public.career_rules_now();
  v_close integer; v_share numeric; v_away integer; v_window integer;
  v_paused date; v_want jsonb := '[]'::jsonb; w record; c record; x record;
  v_ref text; v_closed boolean; v_run integer := 0; v_armed boolean := false; v_prev_broken boolean := false; v_prev_to date;
  v_done integer; v_planned integer; v_recs jsonb; v_raw text; v_first date; v_status text;
  v_cut date; v_pb jsonb; v_cb jsonb;   -- stage164: the day the record engine takes over the personal_best fact (null = never)
begin
  if v_rules is null or p_athlete is null then return; end if;
  perform pg_advisory_xact_lock(hashtext('career:' || p_athlete));
  v_close := coalesce(public.career_num(v_rules #> '{week,close_after_days}')::int, 1);
  v_share := coalesce(public.career_num(v_rules #> '{fact,cycle_finished,min_share}'), 0.8);
  v_away := coalesce(public.career_num(v_rules #> '{fact,training_return,weeks_away}')::int, 2);
  v_window := coalesce(public.career_num(v_rules #> '{fact,retest_done,window_days}')::int, 7);
  -- stage164 (records 2C): the cutoff is the starts_on of the earliest rulebook version that prices personal_best from its own value
  select min(r.starts_on) into v_cut from public.career_rules r where r.starts_on is not null and r.rules #>> '{fact,personal_best,xp_from}' = 'value';
  select s.since, s.status into v_paused, v_status from public.athlete_status s where s.athlete_id = p_athlete;
  select min(sh.completed_on) into v_first from public.session_history sh where sh.athlete_id = p_athlete and sh.hidden_at is null;

  -- ── weeks, in the order they happened, from the week of the athlete's first session ──
  for w in
    with wk as (select * from public.career_weeks(p_athlete)),
    s as (select sh.day::text as pday, sh.completed_on as d, 'd' || sh.day || '|' || sh.completed_on::text as ref
            from public.session_history sh where sh.athlete_id = p_athlete and sh.hidden_at is null)
    select wk.*,
           (select count(*) from s where s.d between wk.wfrom and wk.wto and s.pday = any (wk.plan))::int as nsess,
           (select bool_and(exists (select 1 from s where s.d between wk.wfrom and wk.wto and s.pday = pd)
                            or (wk.wfrom >= date '2026-10-18'   /* stage106: the spare, from Season 1 */
                                and (select count(*) from s join wk pw on pw.cycle_index = wk.cycle_index and pw.week = wk.week - 1
                                      where s.d between pw.wfrom and pw.wto and s.pday = pd) >= 2)) from unnest(wk.plan) pd) as held,
           coalesce((select max(z.fd) from (select min(s.d) as fd from s where s.d between wk.wfrom and wk.wto and s.pday = any (wk.plan)
                                    group by s.pday) z), wk.wfrom) as held_on,   /* stage106 */
           (select bool_and(exists (select 1 from public.career_facts f where f.athlete_id = p_athlete and f.kind = 'full_log'
                                       and f.ref = s.ref and f.void_at is null)
                            and exists (select 1 from public.career_facts f where f.athlete_id = p_athlete and f.kind = 'checkin_done'
                                           and f.ref = s.ref and f.void_at is null))
              from s where s.d between wk.wfrom and wk.wto and s.pday = any (wk.plan)) as by_book
      from wk
     order by wk.wfrom, wk.cycle_index
  loop
    if v_first is null or w.wto < v_first then
      continue;              -- before their first session: a week they never started is neither held nor broken
    end if;
    v_ref := 'c' || w.cycle_num || '|w' || w.week;
    v_closed := current_date > w.wto + v_close;
    if w.held then
      if v_armed then
        v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'training_return', 'ref', v_ref, 'day', w.held_on,
                    'value', jsonb_build_object('cycle', w.cycle_num, 'week', w.week)));
        v_armed := false;
      end if;
      if v_prev_broken and w.wfrom - v_prev_to <= 8 then
        v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'bounce_back', 'ref', v_ref, 'day', w.held_on,
                    'value', jsonb_build_object('cycle', w.cycle_num, 'week', w.week)));
      end if;
      v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'week_held', 'ref', v_ref, 'day', w.held_on,
                  'value', jsonb_build_object('cycle', w.cycle_num, 'week', w.week, 'sessions', w.nsess, 'plan', cardinality(w.plan))));
      if w.by_book then         -- every session that week fully logged and checked in first
        v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'week_by_the_book', 'ref', v_ref, 'day', w.held_on,
                    'value', jsonb_build_object('cycle', w.cycle_num, 'week', w.week)));
      end if;
      v_run := 0; v_prev_broken := false; v_prev_to := w.wto;
    elsif v_closed then
      if v_paused is not null and w.wto >= v_paused then
        continue;            -- a week Amir paused the athlete for (or one after they left) is neither broken nor away (P2)
      end if;
      v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'week_broken', 'ref', v_ref, 'day', w.wto,
                  'value', jsonb_build_object('cycle', w.cycle_num, 'week', w.week, 'sessions', w.nsess, 'plan', cardinality(w.plan))));
      if w.nsess = 0 then
        v_run := v_run + 1;
        if v_run >= v_away then v_armed := true; end if;
      else
        v_run := 0;
      end if;
      v_prev_broken := true; v_prev_to := w.wto;
    end if;
    -- a week still running and not yet held: nothing yet
  end loop;

  -- ── cycles that have ended: finished, the roadmap, the effort wins ──
  for c in
    select distinct on (cw.cycle_index) cw.cycle_index, cw.cycle_num, cw.weeks, cw.cstart, cw.cend, cw.plan, cw.is_last
      from public.career_weeks(p_athlete) cw
     order by cw.cycle_index
  loop
    if current_date <= c.cend + v_close then continue; end if;
    select count(*) into v_done from public.session_history s
     where s.athlete_id = p_athlete and s.hidden_at is null and s.completed_on between c.cstart and c.cend and s.day::text = any (c.plan);
    v_planned := cardinality(c.plan) * c.weeks;
    if v_planned > 0 and v_done::numeric / v_planned >= v_share then
      v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'cycle_finished', 'ref', 'c' || c.cycle_num, 'day', c.cend + 1,
                  'value', jsonb_build_object('cycle', c.cycle_num, 'done', v_done, 'planned', v_planned)));
      if c.is_last then
        v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'roadmap_finished', 'ref', 'roadmap', 'day', c.cend + 1,
                    'value', jsonb_build_object('cycle', c.cycle_num)));
      end if;
    end if;
    for x in select * from public.career_cycle_wins(p_athlete, c.cstart, c.cend, c.plan, v_rules) loop
      v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'effort_win', 'ref', 'c' || c.cycle_num || '|' || x.lift,
                  'day', c.cend + 1, 'value', jsonb_build_object('cycle', c.cycle_num, 'lift', x.name, 'gain', round(x.gain, 4))));
    end loop;
  end loop;

  -- ── every whole month since the first session (month_with_amir); none while a former athlete ──
  if v_first is not null then
    for x in
      select g as n, (v_first + make_interval(months => g))::date as on_day
        from generate_series(1, 1200) g
       where (v_first + make_interval(months => g))::date <= case when v_status = 'former' then least(current_date, v_paused) else current_date end
    loop
      v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'month_with_amir', 'ref', x.n::text, 'day', x.on_day,
                  'value', jsonb_build_object('month', x.n)));
    end loop;
  end if;

  -- ── each lift's best gain over its first session (lift_gain) ──
  for x in select * from public.career_lift_gains(p_athlete) loop
    v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'lift_gain', 'ref', x.lift, 'day', x.d,
                'value', jsonb_build_object('lift', x.name, 'pct', x.pct)));
  end loop;

  -- ── the Personal Records: a new best (personal_best), a retest (retest_done, retest_beaten) ──
  select a.data -> (p_athlete || '_1rm') into v_recs from public.athlete_progress a where a.athlete_id = p_athlete;
  if jsonb_typeof(v_recs) = 'string' then
    v_raw := v_recs #>> '{}';
    begin
      v_recs := v_raw::jsonb;
    exception when others then
      v_recs := '[]'::jsonb;
    end;
  end if;
  if jsonb_typeof(v_recs) is distinct from 'array' then v_recs := '[]'::jsonb; end if;

  -- A Personal Records entry says its measure in `u` ('lb' or 'plates'; absent = kg), and its `kg` is the estimate in THAT measure (program.html:
  -- saveCeilingEntry(), fillRecords()). A lift's records are kept per measure, never compared across: one entry speaks for each day of a lift
  -- IN A MEASURE, and a lift's first number in a measure is not a best (the bar to beat is that measure's own).
  if v_cut is null then   -- stage164: with a cutoff the old rule builds no personal_best row at all (the engine below does, from the cutoff on)
  with rec as (
    select r0.e ->> 'lift' as lift, public.career_rec_unit(r0.e) as u, public.career_day(r0.e ->> 'd') as d, r0.e, r0.ord,
           coalesce(public.career_js_num(r0.e -> 't'), 0) as t
      from jsonb_array_elements(v_recs) with ordinality r0(e, ord)
     where jsonb_typeof(r0.e) = 'object' and public.career_truthy(r0.e -> 'lift') and public.career_truthy(r0.e -> 'd')
  ),
  eff as (     -- one entry speaks for each day of a lift and measure: the newest write (ceilingLifts(), fillRecords())
    select distinct on (rec.lift, rec.d, rec.u) rec.* from rec where rec.d is not null order by rec.lift, rec.d, rec.u, rec.t desc, rec.ord
  ),
  kept as (select eff.* from eff where not public.career_truthy(eff.e -> 'del') and coalesce(public.career_num(eff.e -> 'kg'), 0) > 0)
  select v_want || coalesce(jsonb_agg(jsonb_build_object('kind', 'personal_best',
                                                         'ref', k.lift || '|' || k.d::text || case when k.u = 'kg' then '' else '|' || k.u end, 'day', k.d,
                                                         'value', jsonb_build_object('lift', k.lift, 'kg', public.career_num(k.e -> 'kg'))
                                                                  || case when k.u = 'kg' then '{}'::jsonb else jsonb_build_object('u', k.u) end)), '[]'::jsonb)
    into v_want
    from kept k
   where public.career_truthy(k.e -> 'auto')
     and exists (select 1 from kept k2 where k2.lift = k.lift and k2.u = k.u and k2.d < k.d);   -- a lift's first number in a measure is not a best: nothing to beat
  end if;

  -- retests: a test-flagged lift (exTestSpec(): true, or "<n>RM" up to 10) logged in its cycle's test week, the last [fact.retest_done]
  -- window_days of the cycle (inRetestWindow()) and after its end while it is still the current cycle, judged on its best estimate that
  -- week; beaten when that tops the lift's previous test, or its best earlier record when there was none. All of it per lift AND measure
  -- (kg, lb, plates): a retest in pounds is judged against pounds only, and the first one in a measure beats nothing.
  for x in
    with cyc as (select distinct on (cw.cycle_index) cw.* from public.career_weeks(p_athlete) cw order by cw.cycle_index),
    src as (
      select cyc.cycle_index, cyc.cycle_num, cyc.cend, cyc.is_current, cyc.plan,
             case when cyc.is_current then (select pr.data from public.programs pr where pr.athlete_id = p_athlete)
                  else (select v.data from public.program_versions v
                         where v.athlete_id = p_athlete and jsonb_typeof(v.data -> 'currentCycleIndex') = 'number'
                           and public.career_num(v.data -> 'currentCycleIndex') = cyc.cycle_index
                         order by v.saved_at desc limit 1) end as data
        from cyc
    ),
    flagged as (
      select distinct src.cycle_index, src.cycle_num, src.cend, src.is_current, ex.v ->> 'name' as name,
             public.career_norm(ex.v ->> 'name') as lift
        from src,
             jsonb_array_elements(case when jsonb_typeof(src.data -> 'workouts' -> 'days') = 'array'
                                       then src.data -> 'workouts' -> 'days' else '[]'::jsonb end) as dd(v),
             jsonb_array_elements(case when jsonb_typeof(dd.v -> 'blocks') = 'array' then dd.v -> 'blocks' else '[]'::jsonb end) as bb(v),
             jsonb_array_elements(case when jsonb_typeof(bb.v -> 'exercises') = 'array' then bb.v -> 'exercises' else '[]'::jsonb end) as ex(v)
       where ex.v ->> 'type' = 'standard' and public.career_truthy(ex.v -> 'name')
         and (ex.v -> 'test' = 'true'::jsonb
              or ((ex.v ->> 'test') ~* '^\d+\s*rm$' and (substring(ex.v ->> 'test' from '^(\d+)'))::int between 1 and 10))
    ),
    evidence as (
      select f.cycle_index, f.cycle_num, f.name, es.lift, public.career_lift_unit(es.lift) as u, es.d, es.best_est as est
        from flagged f
        join lateral public.career_entry_sets(p_athlete, f.cend - v_window, case when f.is_current then current_date else f.cend end, null) es
          on public.career_lift_base(es.lift) = f.lift
      union all
      select f.cycle_index, f.cycle_num, f.name, public.career_lift_key(r.e ->> 'lift', public.career_rec_unit(r.e)), public.career_rec_unit(r.e),
             public.career_day(r.e ->> 'd'), public.career_num(r.e -> 'kg')
        from flagged f, jsonb_array_elements(v_recs) r(e)
       where jsonb_typeof(r.e) = 'object' and public.career_truthy(r.e -> 'test') and not public.career_truthy(r.e -> 'del')
         and public.career_norm(r.e ->> 'lift') = f.lift
         and public.career_day(r.e ->> 'd') between f.cend - v_window and case when f.is_current then current_date else f.cend end
    )
    select distinct on (ev.lift, ev.cycle_index) ev.*
      from evidence ev
     order by ev.lift, ev.cycle_index, ev.est desc nulls last, ev.d
  loop
    v_want := v_want || jsonb_build_array(jsonb_build_object('kind', 'retest_done', 'ref', x.lift || '|c' || x.cycle_num, 'day', x.d,
                'value', jsonb_strip_nulls(jsonb_build_object('lift', x.name, 'cycle', x.cycle_num, 'est', x.est)
                                           || case when x.u = 'kg' then '{}'::jsonb else jsonb_build_object('u', x.u) end)));
  end loop;
  -- beaten: against this lift's previous retest, else its best record before the retest day
  with t as (
    select (e.v ->> 'ref') as ref, (e.v ->> 'day')::date as d, e.v -> 'value' as v,
           public.career_lift_key(e.v #>> '{value,lift}', e.v #>> '{value,u}') as lift,
           (e.v #>> '{value,cycle}')::int as cyc, public.career_num(e.v #> '{value,est}') as est
      from jsonb_array_elements(v_want) as e(v) where e.v ->> 'kind' = 'retest_done'
  ),
  recs as (
    select public.career_lift_key(r1.e ->> 'lift', public.career_rec_unit(r1.e)) as lift, public.career_day(r1.e ->> 'd') as d,
           public.career_num(r1.e -> 'kg') as kg
      from jsonb_array_elements(v_recs) r1(e)
     where jsonb_typeof(r1.e) = 'object' and not public.career_truthy(r1.e -> 'del') and coalesce(public.career_num(r1.e -> 'kg'), 0) > 0
  ),
  judged as (
    select t.*,
           (select t2.est from t t2 where t2.lift = t.lift and t2.cyc < t.cyc and t2.est is not null order by t2.cyc desc limit 1) as prev_test,
           (select max(r.kg) from recs r where r.lift = t.lift and r.d < t.d) as prev_best
      from t
  )
  select v_want || coalesce(jsonb_agg(jsonb_build_object('kind', 'retest_beaten', 'ref', j.ref, 'day', j.d,
                                                         'value', j.v || jsonb_build_object('beat', coalesce(j.prev_test, j.prev_best)))), '[]'::jsonb)
    into v_want
    from judged j
   where j.est is not null and coalesce(j.prev_test, j.prev_best) is not null and j.est > coalesce(j.prev_test, j.prev_best);

  if v_cut is null then
    perform public.career_sync(p_athlete, array['week_held', 'week_broken', 'bounce_back', 'training_return', 'week_by_the_book',
                                                'cycle_finished', 'roadmap_finished', 'effort_win', 'month_with_amir', 'lift_gain',
                                                'personal_best', 'retest_beaten'], v_want, 'server');
  else
    perform public.career_sync(p_athlete, array['week_held', 'week_broken', 'bounce_back', 'training_return', 'week_by_the_book',
                                                'cycle_finished', 'roadmap_finished', 'effort_win', 'month_with_amir', 'lift_gain',
                                                'retest_beaten'], v_want, 'server');
    -- stage164: personal_best from the record engine, AFTER retest_beaten is synced (the engine reads it to flag a retest). One fact per exercise per
    -- session, from the cutoff on; p_settled_before = the cutoff keeps every earlier fact exactly as it is (no update, no void) and the want holds none.
    -- Price: in a session the records that are not retests are ranked by the engine's session order then ex_key: 150, 125, 100, 75, 50, then 0.
    -- A retest record is 0 (the retest_beaten fact pays it).
    -- ONE engine pass feeds both lists (2026-12-14): the records (personal_best) and the cycle bests (cycle_best, 0 XP, the finish card's quieter rows).
    with ev0 as materialized (
      select e.* from public.career_record_events(p_athlete) e
       where e.d >= v_cut and e.kind in ('strength', 'performance', 'cycle_best')
    ),
    ev as materialized (select e.* from ev0 e where e.lifetime and e.kind in ('strength', 'performance')),
    cnt as (
      select e.*,
             row_number() over (partition by e.d, e.plan_day, e.retest order by e.session_order, e.ex_key) as rn
        from ev e where e.counts
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'kind', 'personal_best',
             'ref', pe.ex_key || '|' || pe.d::text || '|' || coalesce(pe.plan_day::text, ''),
             'day', pe.d,
             'value', jsonb_strip_nulls(jsonb_build_object(
                        'lift', coalesce(pe.ex_name, ''),
                        'kinds', (select jsonb_agg(k.kind order by k.kind desc) from ev k
                                   where k.d = pe.d and k.plan_day is not distinct from pe.plan_day and k.ex_key = pe.ex_key and k.measure = pe.measure),
                        'w', pe.set_w, 'n', pe.set_n, 'rpe', pe.set_rpe, 'est', pe.est, 'prev', pe.prev,
                        -- the comparable earlier result as numbers, for the finish card (2026-12-14): the counted row's own (a strength row's previous best
                        -- estimate) and, when the same set is also a performance record, that row's beaten point
                        'was', nullif(jsonb_strip_nulls(jsonb_build_object(
                                 'est', pe.prev_est,
                                 'w', coalesce(pe.prev_w, (select k.prev_w from ev k where k.kind = 'performance' and k.d = pe.d and k.plan_day is not distinct from pe.plan_day
                                                            and k.ex_key = pe.ex_key and k.measure = pe.measure limit 1)),
                                 'n', coalesce(pe.prev_n, (select k.prev_n from ev k where k.kind = 'performance' and k.d = pe.d and k.plan_day is not distinct from pe.plan_day
                                                            and k.ex_key = pe.ex_key and k.measure = pe.measure limit 1)))), '{}'::jsonb),
                        'assisted', case when public.career_assisted(pe.ex_name) then true end,
                        'exId', pe.ex_id, 'plan_day', pe.plan_day,
                        'xp', case when pe.retest then 0 else coalesce((array[150, 125, 100, 75, 50])[pe.rn::int], 0) end)
                      || case when pe.measure = 'kg' then '{}'::jsonb else jsonb_build_object('u', pe.measure) end
                      || case when pe.retest then jsonb_build_object('retest', true) else '{}'::jsonb end))), '[]'::jsonb),
           -- a cycle best: better than this cycle's earlier results, not a lifetime record (the engine gives one only where the exercise set none). 0 XP
           -- (no [fact.cycle_best] price), read by no achievement and no crew push; the finish card shows it quieter than a record.
           (select coalesce(jsonb_agg(jsonb_build_object(
                     'kind', 'cycle_best',
                     'ref', cb.ex_key || '|' || cb.d::text || '|' || coalesce(cb.plan_day::text, '') || '|' || cb.measure,
                     'day', cb.d,
                     'value', jsonb_strip_nulls(jsonb_build_object('lift', coalesce(cb.ex_name, ''), 'w', cb.set_w, 'n', cb.set_n, 'est', cb.est,
                                'exId', cb.ex_id, 'plan_day', cb.plan_day, 'assisted', case when public.career_assisted(cb.ex_name) then true end))
                               || case when cb.measure = 'kg' then '{}'::jsonb else jsonb_build_object('u', cb.measure) end)), '[]'::jsonb)
              from ev0 cb where cb.kind = 'cycle_best')
      into v_pb, v_cb
      from cnt pe;
    perform public.career_sync(p_athlete, array['personal_best'], v_pb, 'server', null, v_cut);
    perform public.career_sync(p_athlete, array['cycle_best'], v_cb, 'server', null, v_cut);
  end if;
  perform public.career_sync(p_athlete, array['retest_done'], v_want, 'training');
end $function$;

create or replace FUNCTION public.get_profile(p_athlete_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_me text := public.current_athlete_id();
  v_id text := coalesce(nullif(btrim(coalesce(p_athlete_id, '')), ''), v_me);
  v_rules jsonb; v_score jsonb; v_now integer := 0; v_best integer := 0; f record; v_xp date; v_rw jsonb; v_rp jsonb; v_out jsonb; v_paid jsonb;
begin
  if v_id is null then
    raise exception 'not signed in';
  end if;
  -- the athlete reads their own, the coach anyone's, and so does the SQL editor or the service role (no sign-in claims: a report)
  if not (public.is_coach() or v_id is not distinct from v_me or coalesce(auth.jwt() ->> 'role', '') in ('', 'service_role')) then
    raise exception 'not your profile';
  end if;
  v_rules := public.career_rules_now();
  if v_rules is null then
    return jsonb_build_object('athlete_id', v_id, 'ready', false);
  end if;
  perform public.career_derive(v_id);
  begin
    v_rw := public.career_evaluate(v_id, null, 'live');
  exception when others then
    raise warning 'Career Mode could not work out the awards of %: % (%). The profile is answered from the stored cache.', v_id, sqlerrm, sqlstate;
    v_rw := null;
  end;
  v_score := coalesce(public.career_scored(v_id), '{}'::jsonb);
  v_xp := public.career_switch_day(v_rules, 'xp');
  -- the paid facts of the last fortnight, worked out once for records and session_xp (2026-12-14)
  select coalesce(jsonb_agg(to_jsonb(pp)), '[]'::jsonb) into v_paid from public.career_facts_paid(v_id) pp where pp.day >= current_date - 14;
  -- weeks held in a row: only a broken week ends a run (a week between cycles, or one Amir paused, is no week at all)
  for f in select cf.kind from public.career_facts cf
            where cf.athlete_id = v_id and cf.void_at is null and cf.kind in ('week_held', 'week_broken')
            order by cf.day, cf.ref loop
    if f.kind = 'week_held' then v_now := v_now + 1; v_best := greatest(v_best, v_now); else v_now := 0; end if;
  end loop;
  v_out := jsonb_build_object(
    'athlete_id', v_id,
    'ready', true,
    'shadow', v_xp is null,
    'switch', jsonb_build_object('xp', v_xp, 'catalogue', public.career_switch_day(v_rules, 'catalogue')),
    'rules_version', (select max(r.version) from public.career_rules r),
    'career', (v_score -> 'career') - 'rank',   -- stage78: no rank name
    'season', v_score -> 'season',
    'week', v_score -> 'week',
    'since', (select min(cf.day) from public.career_facts cf
               where cf.athlete_id = v_id and cf.void_at is null
                 and cf.kind in ('habit_day', 'session_finished', 'session_finished_early', 'library_session')),
    'kept', (select cf.value from public.career_facts cf
              where cf.athlete_id = v_id and cf.kind = 'level_kept' and cf.ref = 'xp-switch' and cf.void_at is null),
    'numbers', (select jsonb_build_object(
                  'weeks_held', jsonb_build_object('now', v_now, 'best', v_best),
                  'sessions_with_amir', count(*) filter (where cf.kind in ('session_finished', 'session_finished_early')),
                  'personal_bests', count(*) filter (where cf.kind = 'personal_best'),
                  'comebacks', count(*) filter (where cf.kind = 'comeback'),
                  'days_on_target', count(*) filter (where cf.kind = 'day_on_target'),
                  'perfect_days', count(*) filter (where cf.kind = 'perfect_day'))
                  from public.career_facts cf where cf.athlete_id = v_id and cf.void_at is null),
    'rules', jsonb_build_object(
      'version', (select max(r.version) from public.career_rules r),
      'level', jsonb_build_object('base', v_rules #> '{level,base}', 'growth', v_rules #> '{level,growth}',
                                  'levels_per_rank', v_rules #> '{level,levels_per_rank}', 'prestige_after', v_rules #> '{level,prestige_after}'),   -- stage78: no rank names
      'season', '{}'::jsonb,   -- stage78: no season title
      'prices', coalesce((select jsonb_object_agg(k.key, public.career_num(v_rules #> array['fact', k.key, 'xp']))
                            from unnest(array['session_finished', 'session_finished_early', 'full_log', 'checkin_done', 'week_held',
                                              'bounce_back', 'training_return', 'library_session', 'retest_done', 'day_on_target', 'perfect_day', 'move_week']) as k(key)
                           where public.career_num(v_rules #> array['fact', k.key, 'xp']) is not null), '{}'::jsonb)),
    -- stage164: the personal records of the last fortnight (live facts), newest first: the phone matches a finished session by day and plan_day.
    -- 2026-12-14 (the finish card): each with the set (w, n, u), its estimate, the earlier result it beat (was: w, n, est) and assisted; and the
    -- session's cycle bests in the same list (cycle_best: true, xp 0). Read from v_paid, the paid facts worked out once below.
    'records', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('day', cf.day, 'plan_day', cf.value -> 'plan_day', 'lift', cf.value ->> 'lift',
                                                             'exId', cf.value -> 'exId', 'kinds', coalesce(cf.value -> 'kinds', '[]'::jsonb),
                                                             'w', cf.value -> 'w', 'n', cf.value -> 'n', 'u', cf.value -> 'u', 'est', cf.value -> 'est',
                                                             'was', cf.value -> 'was', 'assisted', cf.value -> 'assisted',
                                                             'cycle_best', case when cf.kind = 'cycle_best' then true end,
                                                             'xp', coalesce(pp.xp, 0), 'retest', coalesce(cf.value -> 'retest' = 'true'::jsonb, false)))
                                         order by cf.day desc, public.career_num(cf.value -> 'plan_day') desc nulls last, (cf.kind = 'cycle_best'), cf.ref)
                           from public.career_facts cf
                           left join jsonb_to_recordset(v_paid) as pp(kind text, ref text, day date, xp numeric) on pp.kind = cf.kind and pp.ref = cf.ref
                          where cf.athlete_id = v_id and cf.kind in ('personal_best', 'cycle_best') and cf.void_at is null and cf.day >= current_date - 14), '[]'::jsonb),
    -- 2026-12-14 (the finish card): what each finished session of the last fortnight earned, the server's own number, never a difference of career
    -- totals. A session is its session_finished(_early) fact (day, plan_day); its parts are the paid facts of that day and plan day (the session, the
    -- full log, the check-in, its records), and the day's own facts (a week held, a bounce back, a retest beaten) go to the day's last session
    -- (the latest finish time, then the highest plan day), so nothing is counted twice.
    'session_xp', coalesce((
      with pf as (select pp.kind, pp.ref, pp.day, pp.xp, cf.value from jsonb_to_recordset(v_paid) as pp(kind text, ref text, day date, xp numeric)
                    join public.career_facts cf on cf.athlete_id = v_id and cf.kind = pp.kind and cf.ref = pp.ref and cf.void_at is null
                   where pp.day >= current_date - 14),
      ss as (select distinct on (sf.day, public.career_num(sf.value -> 'plan_day')) sf.day, public.career_num(sf.value -> 'plan_day') as pd, sf.value ->> 'fin' as fin
               from public.career_facts sf
              where sf.athlete_id = v_id and sf.void_at is null and sf.kind in ('session_finished', 'session_finished_early') and sf.day >= current_date - 14
              order by sf.day, public.career_num(sf.value -> 'plan_day'), sf.updated_at desc),
      lastof as (select distinct on (ss.day) ss.day, ss.pd from ss order by ss.day, ss.fin desc nulls last, ss.pd desc),
      parts as (
        select ss.day, ss.pd, pf.kind, sum(pf.xp) as xp
          from ss join pf on pf.day = ss.day
         where pf.xp > 0
           and (public.career_num(pf.value -> 'plan_day') = ss.pd
                or (pf.kind in ('week_held', 'bounce_back', 'retest_beaten') and exists (select 1 from lastof l where l.day = ss.day and l.pd = ss.pd)))
         group by ss.day, ss.pd, pf.kind)
      select jsonb_agg(jsonb_build_object('day', ss.day, 'plan_day', ss.pd,
                                          'xp', coalesce((select sum(p.xp) from parts p where p.day = ss.day and p.pd = ss.pd), 0),
                                          'parts', coalesce((select jsonb_agg(jsonb_build_object('kind', p.kind, 'xp', p.xp) order by p.xp desc, p.kind)
                                                               from parts p where p.day = ss.day and p.pd = ss.pd), '[]'::jsonb))
                       order by ss.day desc, ss.pd desc)
        from ss), '[]'::jsonb),
    'badges', '[]'::jsonb, 'achievements', '[]'::jsonb, 'missions', '[]'::jsonb, 'quest', null, 'moments', '[]'::jsonb
  );
  v_rp := public.career_rewards_profile(v_id, v_rw);
  return v_out || (v_rp - 'numbers' - 'slam' - 'title_worn' - 'titles_owned')   -- stage78
         || case when v_rp ? 'numbers' then jsonb_build_object('numbers', (v_out -> 'numbers') || (v_rp -> 'numbers')) else '{}'::jsonb end;
end $function$;

revoke all on function public.career_derive(p_athlete text) from public, anon, authenticated, service_role;
grant execute on function public.career_derive(p_athlete text) to service_role;
revoke all on function public.get_profile(p_athlete_id text) from public, anon, authenticated, service_role;
grant execute on function public.get_profile(p_athlete_id text) to authenticated, service_role;

commit;
