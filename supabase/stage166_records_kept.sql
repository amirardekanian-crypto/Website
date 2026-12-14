-- ============================================================================
--  STAGE 166 — EVERY CONFIRMED PERSONAL RECORD IN get_profile() (Amir, 2026-12-14: "Make confirmed personal records available beyond
--  14 days, using the existing career facts. Keep Cycle Bests at 14 days.")
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage164. Create or replace only: no table, column, row, fact, XP or award is made or
--  changed. Safe to re-run. Take the usual complete backup before applying and the snapshot after (scripts/restore/README.md).
--
--  get_profile() copied whole from supabase/schema_snapshot.sql (as stage164 left it). Its `records` list changes in three ways only:
--    1. a live personal_best fact is listed whatever its day (it was the last 14 days): the athlete's confirmed records, the old rule's (before
--       the rulebook 18 cutoff, value { lift, kg }) and the record engine's (value { lift, kinds, w, n, u?, est?, was, ... }) alike. cycle_best
--       facts keep the 14 days. On 2026-12-14 the live project held 14 live personal_best facts over 14 athletes (11 at most for one athlete),
--       each under 0.5 kB: the growth is one small object per record.
--    2. `kg` is passed through, so an old-rule record names the estimated max it filed (its value has no `est`).
--    3. `xp` is given only inside the last 14 days, the window v_paid covers (an older record read 0 before, a number it never earned).
--       Within the 14 days every entry is exactly as before; nothing else in the profile changes.
--  The phone (program.html) counts and shows Personal records from this list and the career's count; it works out no record of its own.
--
--  APPLIED to the live project 2026-12-14 (Amir: "Approved. Proceed with the complete documented release sequence"), after a complete backup
--  (aa-backup-2026-12-14.json, 17:30 UTC: 66 tables, 16,995 rows, program_versions 688, every count matching the live tables), in one call with an
--  md5 guard on the function's text; its verify block passed, and every athlete's list matched their live personal_best facts (68). Snapshot
--  made again (the diff is this stage's three lines), restore rehearsal 49/49.
--  ROLLBACK: re-run get_profile() as it is in the schema snapshot taken before this stage. No data to undo.
-- ============================================================================

begin;

CREATE OR REPLACE FUNCTION public.get_profile(p_athlete_id text DEFAULT NULL::text)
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
                                                             'was', cf.value -> 'was', 'assisted', cf.value -> 'assisted', 'kg', cf.value -> 'kg',
                                                             'cycle_best', case when cf.kind = 'cycle_best' then true end,
                                                             'xp', case when cf.day >= current_date - 14 then coalesce(pp.xp, 0) end, 'retest', coalesce(cf.value -> 'retest' = 'true'::jsonb, false)))
                                         order by cf.day desc, public.career_num(cf.value -> 'plan_day') desc nulls last, (cf.kind = 'cycle_best'), cf.ref)
                           from public.career_facts cf
                           left join jsonb_to_recordset(v_paid) as pp(kind text, ref text, day date, xp numeric) on pp.kind = cf.kind and pp.ref = cf.ref
                          where cf.athlete_id = v_id and cf.kind in ('personal_best', 'cycle_best') and cf.void_at is null
                            and (cf.kind = 'personal_best' or cf.day >= current_date - 14)), '[]'::jsonb),   -- stage166: a record is kept, a cycle best 14 days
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

-- Verify, inside the transaction: for the athlete with the oldest live record, the list holds every live personal_best, and no cycle best is
-- older than 14 days. get_profile() runs career_derive() as it always does (the same work every profile read does).
do $v$
declare v_a text; v_p jsonb; v_n integer; v_l integer;
begin
  select athlete_id into v_a from public.career_facts where kind = 'personal_best' and void_at is null order by day limit 1;
  if v_a is null then raise notice 'stage166: no personal_best yet, nothing to compare'; return; end if;
  v_p := public.get_profile(v_a);
  select count(*) into v_n from public.career_facts where athlete_id = v_a and kind = 'personal_best' and void_at is null;
  select count(*) into v_l from jsonb_array_elements(coalesce(v_p -> 'records', '[]'::jsonb)) r where coalesce((r ->> 'cycle_best')::boolean, false) = false;
  if v_l <> v_n then raise exception 'stage166: records lists % personal records, career_facts holds %', v_l, v_n; end if;
  if exists (select 1 from jsonb_array_elements(coalesce(v_p -> 'records', '[]'::jsonb)) r
              where coalesce((r ->> 'cycle_best')::boolean, false) and (r ->> 'day')::date < current_date - 14) then
    raise exception 'stage166: a cycle best older than 14 days is listed';
  end if;
  raise notice 'stage166: % personal records listed for the oldest record holder', v_l;
end $v$;

commit;
