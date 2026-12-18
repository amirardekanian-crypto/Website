-- stage174_rewards.sql — the approved Steps, Exercise, Balanced Week and sport rewards, and the legacy transition (2026-12-18). LOCAL ONLY: not applied.
--
-- Amir and Codex, the combined achievements handoff of 2026-12-17 (option A: one-off milestones only). Rulebook version 19 (career/rulebook.toml,
-- career/achievements.toml) brings the catalogue rows and the prices; this stage gives the server what they read. Forward only (D20); every new entry
-- carries paid_from (D21), so anything already reached is won at 0 XP and nobody's XP moves on the day.
--
--   1. THREE NEW FACTS, written by career_reward_sync(), which career_move_safe() now calls after the Move minutes (so every save that already works out
--      the 300 Move-minute week works these out too: a session, a Library workout, a habit or Steps save, a Court Log row). Each is in its own exception
--      block: a save never fails because of it.
--        exercise_week  a plan week (five_week_windows(), the weeks on Your weeks, from exercise_records_from() = 2026-11-24) whose Exercise minutes,
--                       movement_day().exercise added up, reach movement_goal() (150). ref xw|<first day>, dated the week's first day, value { mins }.
--        balanced_week  the same week with the Steps goal reached on goal_days (5) days or more: a habit_done steps value at the global target (the
--                       day's own goal is already scaled to it, eligible exercise credit included). ref bw|<first day>, value { mins, days }.
--        activity_day   a day with 30 or more ACTUAL minutes logged in Court Log (every kind at 3 MET or more except gym, which repeats a programme
--                       session; programme and Library sessions never count: they pay for themselves). ref ad|<day>, value { mins }. The only one
--                       that pays: +25 (rulebook), five per TRAINING week (limit_per plan_week, below). Every Court Log row counts: a double submission
--                       is stopped where it starts (log_activity() takes a row's id once, and the app keeps a failed save's id for its retry), so two
--                       genuinely separate sessions logged close together, even identical ones, both count.
--      A week is open until it has been over for career_settled_before() (4 days): until then its fact follows the minutes (up, down, gone); after it the
--      week is settled and never rewritten. An award a fact won stays (GAME-1). career_reward_backfill() writes the complete plan weeks of the history
--      (career_weeks(), from 2026-11-24) once, at release, before the silent batch.
--   2. TWO NEW ACHIEVEMENT TESTS, measure keys career_measure_reward() works out in career_measures()'s shape (the first step that reaches `at`):
--        kind_sum   reads activity_done, adds value.mins of the facts whose value.kind is one of `kinds`                          key ksum:<reads>:<kinds>
--        week_best  reads a week fact, the best value.<field> so far (exercise_week, mins)                                          key wbest:<reads>:<field>
--   3. closes_on: an achievement crossed on or after its closes_on is not won (career_achievement_eval()), and get_achievements() leaves an unwon closed
--      one out. Won ones stay, with 'closed': true. Used by the eight Full Week badges and the 10, 25 and 100 combined Hours.
--   4. get_achievements() leaves out an unwon sport ladder (kind_sum) the athlete has never logged a minute of: the cabinet shows the sports they play.
--   5. get_profile() sends the activity day's price with the others (rules.prices), for the app's "What training pays".
--   6. limit_per = "plan_week" in career_facts_paid(): a cap per TRAINING week, the athlete's plan week (career_weeks(), the latest cycle when two overlap);
--      a day outside every cycle week falls in a 7-day block on the weekday of the nearest cycle start before it (the first cycle's if none), as
--      exercise_records() lays them; with no cycle at all, the ISO week. Only activity_day reads it; every other cap is untouched.
--   7. Over the line retires with the 300 Move-minute reward: get_bell() draws a move_week fact only when the rulebook in force on its day priced it
--      (above 0). Every one before the boundary still shows; the facts themselves, Your weeks and the count-up are unchanged.
--
-- No new table, column or trigger: the facts live in career_facts (in BACKUP_TABLES, the snapshot and coach_erase_person()). Guarded textual patches, as
-- stage130: each raises, and changes nothing, when a function is not the text it expects. Safe to re-run. The way back: scripts/career/rollback_stage174.sql.
--
-- RELEASE ORDER (career/PROCEDURES.md → Stage 174): a fresh, verified full backup; this file; the seed of rulebook version 19 with starts_on, paid_from and
-- closes_on all set to the seed day; select public.career_reward_backfill(null); then career_rewards_batch(o, 5, 'silent') from 0 until n = 0.

begin;

do $stage174_guard$
begin
  if to_regprocedure('public.career_measures(text,jsonb,text[])') is null or to_regprocedure('public.career_entry_kinds(text,jsonb)') is null
     or to_regprocedure('public.career_entry_keys(text,jsonb,jsonb)') is null or to_regprocedure('public.career_achievement_eval(text,text,jsonb,jsonb,jsonb)') is null
     or to_regprocedure('public.career_more_key(jsonb)') is null or to_regprocedure('public.career_more_kinds(jsonb)') is null
     or to_regprocedure('public.career_move_safe(text)') is null or to_regprocedure('public.get_achievements(text)') is null
     or to_regprocedure('public.movement_day(text,date,date,jsonb)') is null or to_regprocedure('public.five_week_windows(text)') is null
     or to_regprocedure('public.exercise_records_from()') is null or to_regprocedure('public.movement_goal()') is null
     or to_regprocedure('public.activity_met(text,text)') is null or to_regprocedure('public.steps_global_target()') is null
     or to_regclass('public.activity_log') is null then
    raise exception 'stage174: Career Mode, the movement stages (169, 171) or Court Log is missing. Nothing was changed.';
  end if;
end $stage174_guard$;

-- ── 1. The facts ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- The weeks and days of the new facts. p_weeks: the weeks to work out (null = the open ones of five_week_windows()); p_refs_all: void what is not wanted
-- among them. Days of activity are worked out whole, and settled days are never rewritten (career_sync()'s p_settled_before).
create or replace function public.career_reward_weeks(p_athlete text, p_weeks jsonb)
returns void
language plpgsql
set search_path to 'public'
as $function$
declare
  v_rules jsonb := public.career_rules_now(); v_goal numeric := public.movement_goal(); v_tg numeric := public.steps_global_target();
  v_days integer; v_want jsonb; v_refs text[];
begin
  if v_rules is null or p_athlete is null or v_rules #> '{fact,exercise_week}' is null then return; end if;   -- a rulebook before version 19
  v_days := greatest(coalesce(public.career_num(v_rules #> '{fact,balanced_week,goal_days}'), 5), 1)::int;
  with w as (select (e ->> 'wfrom')::date as wfrom, (e ->> 'wto')::date as wto from jsonb_array_elements(coalesce(p_weeks, '[]'::jsonb)) e),
  x as (
    select w.wfrom,
           (select coalesce(sum(m.exercise), 0) from public.movement_day(p_athlete, w.wfrom, least(w.wto, current_date)) m) as mins,
           (select count(distinct f.day)::int from public.career_facts f
             where f.athlete_id = p_athlete and f.kind = 'habit_done' and f.void_at is null and substr(f.ref, 12) = 'steps'
               and f.day between w.wfrom and least(w.wto, current_date)
               and jsonb_typeof(f.value -> 'v') = 'number' and (f.value ->> 'v')::numeric >= v_tg) as gd
      from w where w.wfrom is not null and w.wto is not null and w.wfrom <= current_date)
  select coalesce(jsonb_agg(z.j) filter (where z.j is not null), '[]'::jsonb), coalesce(array_agg(z.r), '{}'::text[])
    into v_want, v_refs
    from (select case when x.mins >= v_goal then jsonb_build_object('kind', 'exercise_week', 'ref', 'xw|' || x.wfrom::text, 'day', x.wfrom,
                                                                   'value', jsonb_build_object('mins', round(x.mins, 1))) end as j,
                 'xw|' || x.wfrom::text as r from x
          union all
          select case when x.mins >= v_goal and x.gd >= v_days then jsonb_build_object('kind', 'balanced_week', 'ref', 'bw|' || x.wfrom::text, 'day', x.wfrom,
                                                                                       'value', jsonb_build_object('mins', round(x.mins, 1), 'days', x.gd)) end,
                 'bw|' || x.wfrom::text from x) z;
  if cardinality(v_refs) = 0 then return; end if;
  perform public.career_sync(p_athlete, array['exercise_week', 'balanced_week'], v_want, 'server', v_refs, null);
end $function$;
revoke all on function public.career_reward_weeks(text, jsonb) from public, anon, authenticated;
grant execute on function public.career_reward_weeks(text, jsonb) to service_role;

create or replace function public.career_reward_sync(p_athlete text)
returns void
language plpgsql
set search_path to 'public'
as $function$
declare
  v_rules jsonb := public.career_rules_now(); v_settle date; v_from date := public.exercise_records_from(); v_weeks jsonb; v_want jsonb;
  v_line numeric; v_floor numeric;
begin
  if v_rules is null or p_athlete is null then return; end if;
  v_settle := public.career_settled_before(v_rules);
  -- the open weeks: those on Your weeks that have not been over for long (a settled week is never rewritten)
  if v_rules #> '{fact,exercise_week}' is not null then
    select coalesce(jsonb_agg(jsonb_build_object('wfrom', w.wfrom, 'wto', w.wto)), '[]'::jsonb) into v_weeks
      from public.five_week_windows(p_athlete) w
     where w.wfrom >= v_from and w.wfrom <= current_date and (v_settle is null or w.wto >= v_settle);
    perform public.career_reward_weeks(p_athlete, v_weeks);
  end if;
  -- the days with 30 actual minutes of Court Log
  if v_rules #> '{fact,activity_day}' is not null then
    v_line := coalesce(public.career_num(v_rules #> '{fact,activity_day,line}'), 30);
    v_floor := coalesce(public.career_num(v_rules #> '{fact,move_week,met_floor}'), 3);
    select coalesce(jsonb_agg(jsonb_build_object('kind', 'activity_day', 'ref', 'ad|' || d.day::text, 'day', d.day,
                                                 'value', jsonb_build_object('mins', d.mins))) filter (where d.mins >= v_line), '[]'::jsonb)
      into v_want
      from (select a.day, sum(a.minutes)::int as mins from public.activity_log a
             where a.athlete_id = p_athlete and a.kind <> 'gym' and a.day between v_from and current_date
               and coalesce(public.activity_met(a.kind, a.effort), 0) >= v_floor
             group by a.day) d;
    perform public.career_sync(p_athlete, array['activity_day'], v_want, 'server', null, v_settle);
  end if;
end $function$;
revoke all on function public.career_reward_sync(text) from public, anon, authenticated;
grant execute on function public.career_reward_sync(text) to service_role;

create or replace function public.career_reward_safe(p_athlete text)
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
  perform public.career_reward_sync(p_athlete);
exception when others then
  raise warning 'Career Mode could not work out the reward weeks of %: % (%). The save itself went through.', p_athlete, sqlerrm, sqlstate;
end $function$;
revoke all on function public.career_reward_safe(text) from public, anon, authenticated;
grant execute on function public.career_reward_safe(text) to service_role;

-- Once, at release: every complete plan week of the history (career_weeks(), from 2026-11-24, ended before today) and today's open ones. null = everyone.
create or replace function public.career_reward_backfill(p_athlete text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_id text; v_n integer := 0; v_weeks jsonb;
begin
  if public.career_rules_now() #> '{fact,exercise_week}' is null then
    raise exception 'career_reward_backfill: the rulebook has no [fact.exercise_week]: seed rulebook version 19 first';
  end if;
  for v_id in select distinct z.id from (select f.athlete_id as id from public.career_facts f union select p.athlete_id from public.programs p
                                         union select a.athlete_id from public.activity_log a) z
               where p_athlete is null or z.id = p_athlete order by 1 loop
    perform pg_advisory_xact_lock(hashtext('career:' || v_id));
    select coalesce(jsonb_agg(jsonb_build_object('wfrom', w.wfrom, 'wto', w.wto)), '[]'::jsonb) into v_weeks
      from (select distinct on (c.wfrom) c.wfrom, c.wto from public.career_weeks(v_id) c
             where c.wfrom >= public.exercise_records_from() and c.wto < current_date
               and not exists (select 1 from public.career_facts f where f.athlete_id = v_id and f.kind = 'exercise_week' and f.ref = 'xw|' || c.wfrom::text)
             order by c.wfrom, c.cstart desc) w;
    perform public.career_reward_weeks(v_id, v_weeks);
    perform public.career_reward_sync(v_id);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('athletes', v_n,
           'facts', coalesce((select jsonb_object_agg(x.kind, x.n) from (select f.kind, count(*) as n from public.career_facts f
                               where f.void_at is null and f.kind in ('exercise_week', 'balanced_week', 'activity_day')
                                 and (p_athlete is null or f.athlete_id = p_athlete) group by f.kind) x), '{}'::jsonb));
end $function$;
revoke all on function public.career_reward_backfill(text) from public, anon, authenticated;
grant execute on function public.career_reward_backfill(text) to service_role;

-- career_move_safe() calls it after the Move minutes, each in its own exception block (the old body, unchanged, then the new line)
do $stage174_move$
declare d text;
begin
  d := pg_get_functiondef('public.career_move_safe(text)'::regprocedure);
  if position('career_reward_safe' in d) > 0 then return; end if;     -- already patched
  if (length(d) - length(replace(d, 'perform public.career_move_sync(p_athlete);', ''))) / length('perform public.career_move_sync(p_athlete);') <> 1
     or position('raise warning ''Career Mode could not work out the Move minutes of %: % (%). The save itself went through.''' in d) = 0 then
    raise exception 'stage174: career_move_safe() is not the function this stage expects. Nothing was changed.';
  end if;
end $stage174_move$;

create or replace function public.career_move_safe(p_athlete text)
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
  begin
    perform public.career_move_sync(p_athlete);
  exception when others then
    raise warning 'Career Mode could not work out the Move minutes of %: % (%). The save itself went through.', p_athlete, sqlerrm, sqlstate;
  end;
  perform public.career_reward_safe(p_athlete);   /* stage174: Exercise, the Balanced Week and the activity day */
end $function$;

-- ── 2. The new tests ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.career_measure_reward(p_athlete text, p_ctx jsonb, p_key text)
returns jsonb
language plpgsql
stable
set search_path to 'public'
as $function$
declare
  v_pre text := split_part(p_key, ':', 1); v_a text := split_part(p_key, ':', 2); v_b text := split_part(p_key, ':', 3); v_out jsonb;
  c_empty constant jsonb := '{"have": 0, "now": null, "steps": []}'::jsonb;
begin
  if v_pre = 'ksum' then
    -- the minutes of the kinds named, every fact once (a Court Log row is one fact); the steps: the running total
    with x as (select f.day as d, f.ref, coalesce(public.career_num(f.value -> 'mins'), 0) as val from public.career_facts f
           where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null and (f.value ->> 'kind') = any (string_to_array(v_b, ','))),
    acc as (select x.d, x.ref, x.val, sum(x.val) over (order by x.d, x.ref) as tot from x)
    select jsonb_build_object('have', coalesce((select sum(x.val) from x), 0), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(acc.d, acc.tot, v_a, acc.ref) order by acc.d, acc.ref) from acc where acc.val > 0), '[]'::jsonb))
      into v_out;

  elsif v_pre = 'wbest' then
    -- the best value.<field> of a week fact so far; the steps: each new best, on its week's day
    with x as (select f.day as d, f.ref, coalesce(public.career_num(f.value -> v_b), 0) as val from public.career_facts f
                where f.athlete_id = p_athlete and f.kind = v_a and f.void_at is null),
    mx as (select x.*, coalesce(max(x.val) over (order by x.d, x.ref rows between unbounded preceding and 1 preceding), 0) as prev from x)
    select jsonb_build_object('have', coalesce((select max(x.val) from x), 0), 'now', null,
             'steps', coalesce((select jsonb_agg(jsonb_build_array(mx.d, mx.val, v_a, mx.ref) order by mx.d, mx.ref) from mx where mx.val > mx.prev), '[]'::jsonb))
      into v_out;
  end if;
  return coalesce(v_out, c_empty);
end $function$;
revoke all on function public.career_measure_reward(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.career_measure_reward(text, jsonb, text) to service_role;

do $stage174_patch$
declare d text; a text; b text; n integer;
  c_old constant text := '''cycles_running'', ''week_parts'')';
  c_new constant text := '''cycles_running'', ''week_parts'', ''kind_sum'', ''week_best'')';
begin
  -- career_more_key(): the measure each reads
  d := pg_get_functiondef('public.career_more_key(jsonb)'::regprocedure);
  if position('ksum:' in d) = 0 then
    a := 'when ''week_parts'' then ''wpart:'' || coalesce(p_body ->> ''each'', ''30'')   /* stage132 */';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_more_key() is not the function this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, a || chr(10)
      || '           when ''kind_sum'' then ''ksum:'' || coalesce(p_body ->> ''reads'', '''') || '':''   /* stage174 */' || chr(10)
      || '                                || coalesce((select string_agg(x, '','' order by x) from jsonb_array_elements_text(' || chr(10)
      || '                                               case when jsonb_typeof(p_body -> ''kinds'') = ''array'' then p_body -> ''kinds'' else ''[]''::jsonb end) x), '''')' || chr(10)
      || '           when ''week_best'' then ''wbest:'' || coalesce(p_body ->> ''reads'', '''') || '':'' || coalesce(p_body ->> ''field'', ''mins'')');
    execute d;
  end if;

  -- career_more_kinds(): what wakes them (the fact they read)
  d := pg_get_functiondef('public.career_more_kinds(jsonb)'::regprocedure);
  if position('kind_sum' in d) = 0 then
    a := 'in (''sum'', ''kind_first'', ''kinds_in_cycle'', ''weeks_running'', ''days_running'', ''month_count'', ''month_all'', ''cycles_running'')';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_more_kinds() is not the function this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, 'in (''sum'', ''kind_first'', ''kinds_in_cycle'', ''weeks_running'', ''days_running'', ''month_count'', ''month_all'', ''cycles_running'', ''kind_sum'', ''week_best'')');
    execute d;
  end if;

  -- career_measures(): the new keys
  d := pg_get_functiondef('public.career_measures(text,jsonb,text[])'::regprocedure);
  if position('career_measure_reward' in d) = 0 then
    a := '    elsif v_k ~ ''^(fsum|kind|kcyc|wrun|drun|msum|msumh|mdays|mcnt|mall|wchk|crun|wpart):'' then';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_measures() is not the function this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, '    elsif v_k ~ ''^(ksum|wbest):'' then' || chr(10)
                    || '      v_v := public.career_measure_reward(p_athlete, p_ctx, v_k);   /* stage174 */' || chr(10) || a);
    execute d;
  end if;

  -- career_entry_keys(), career_achievement_eval(): the lists of tests that read a measure
  foreach b in array array['public.career_entry_keys(text,jsonb,jsonb)', 'public.career_achievement_eval(text,text,jsonb,jsonb,jsonb)'] loop
    d := pg_get_functiondef(b::regprocedure);
    if position('''kind_sum''' in d) = 0 then
      n := (length(d) - length(replace(d, c_old, ''))) / length(c_old);
      if n <> 1 then raise exception 'stage174: % is not the function this stage expects (% anchors). Nothing was changed.', b, n; end if;
      execute replace(d, c_old, c_new);
    end if;
  end loop;

  -- career_entry_kinds(): the case list
  d := pg_get_functiondef('public.career_entry_kinds(text,jsonb)'::regprocedure);
  if position('''kind_sum''' in d) = 0 then
    a := '''cycles_running'', ''week_parts'' then return public.career_more_kinds(p_body);';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_entry_kinds() is not the function this stage expects. Nothing was changed.'; end if;
    execute replace(d, a, '''cycles_running'', ''week_parts'', ''kind_sum'', ''week_best'' then return public.career_more_kinds(p_body);');
  end if;

  -- ── 3. closes_on: a crossing on or after it is no win (career_achievement_eval()) ──
  d := pg_get_functiondef('public.career_achievement_eval(text,text,jsonb,jsonb,jsonb)'::regprocedure);
  if position('closes_on' in d) = 0 then
    a := '  if v_day is null then return c_none; end if;' || chr(10) || '  return jsonb_build_object(''crossed''';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_achievement_eval() has no single end to patch. Nothing was changed.'; end if;
    execute replace(d, a, '  if v_day is null then return c_none; end if;' || chr(10)
      || '  if p_body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and v_day >= (p_body ->> ''closes_on'')::date then return c_none; end if;   /* stage174: closed from that day on */' || chr(10)
      || '  return jsonb_build_object(''crossed''');
  end if;

  -- get_achievements(): the measures of the new tests, an unwon closed entry left out, an unwon sport never played left out, a won closed one says so
  d := pg_get_functiondef('public.get_achievements(text)'::regprocedure);
  if position('kind_sum' in d) = 0 then
    n := (length(d) - length(replace(d, c_old, ''))) / length(c_old);
    a := '    if v_day is null and (c.body ? ''retire_at'' or ';
    b := '    v_items := v_items || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(';
    if n <> 2 or (length(d) - length(replace(d, a, ''))) / length(a) <> 1 or (length(d) - length(replace(d, b, ''))) / length(b) <> 1
       or position('''have'', v_have, ''need'', v_need, ' in d) = 0 then
      raise exception 'stage174: get_achievements() is not the function this stage expects (% list anchors). Nothing was changed.', n;
    end if;
    d := replace(d, c_old, c_new);
    d := replace(d, a, '    if v_day is null and (c.body ? ''retire_at'' or (c.body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and (c.body ->> ''closes_on'')::date <= current_date) or   /* stage174 */ ');
    d := replace(d, b, '    if v_day is null and v_test = ''kind_sum'' and coalesce(v_have, 0) <= 0 then continue; end if;   /* stage174: a sport never played */' || chr(10) || b);
    d := replace(d, '''have'', v_have, ''need'', v_need, ',
                 '''have'', v_have, ''need'', v_need, ''closed'', case when c.body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and (c.body ->> ''closes_on'')::date <= current_date then true end, ');
    execute d;
  end if;
  -- get_profile(): the price of the activity day goes to the phone with the others (rules.prices: the app's "What training pays")
  d := pg_get_functiondef('public.get_profile(text)'::regprocedure);
  if position('''activity_day''' in d) = 0 then
    a := '''library_session'', ''retest_done'', ''day_on_target'', ''perfect_day'', ''move_week''])';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: get_profile() is not the function this stage expects. Nothing was changed.'; end if;
    execute replace(d, a, '''library_session'', ''retest_done'', ''day_on_target'', ''perfect_day'', ''move_week'', ''activity_day''])');
  end if;

  -- career_facts_paid(): limit_per = 'plan_week', the athlete's training week
  d := pg_get_functiondef('public.career_facts_paid(text)'::regprocedure);
  if position('plan_week' in d) = 0 then
    a := '             when ''week'' then ''iso:'' || to_char(p.day, ''IYYY-IW'')';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: career_facts_paid() is not the function this stage expects. Nothing was changed.'; end if;
    execute replace(d, a, a || chr(10)
      || '             when ''plan_week'' then coalesce(   /* stage174: the training week */' || chr(10)
      || '               (select ''pw:'' || w.wfrom::text from weeks w where p.day between w.wfrom and w.wto order by w.cstart desc, w.wfrom desc limit 1),' || chr(10)
      || '               (select ''pw:'' || (z.cs + (floor((p.day - z.cs)::numeric / 7) * 7)::int)::text' || chr(10)
      || '                  from (select coalesce((select max(x.cstart) from weeks x where x.cstart <= p.day), (select min(x.cstart) from weeks x)) as cs) z where z.cs is not null),' || chr(10)
      || '               ''iso:'' || to_char(p.day, ''IYYY-IW''))');
  end if;

  -- get_bell(): Over the line only for a week its day's rulebook paid for
  d := pg_get_functiondef('public.get_bell(text)'::regprocedure);
  if position('stage174' in d) = 0 then
    a := 'and f.kind = ''move_week'' and f.created_at >= v_from';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'stage174: get_bell() is not the function this stage expects. Nothing was changed.'; end if;
    execute replace(d, a, a || ' and coalesce(public.career_num(public.career_rules_on(f.day) #> ''{fact,move_week,xp}''), 0) > 0 /* stage174: retired with its reward */');
  end if;
end $stage174_patch$;

do $stage174_check$
begin
  if position('career_reward_safe' in pg_get_functiondef('public.career_move_safe(text)'::regprocedure)) = 0
     or position('career_measure_reward' in pg_get_functiondef('public.career_measures(text,jsonb,text[])'::regprocedure)) = 0
     or position('closes_on' in pg_get_functiondef('public.career_achievement_eval(text,text,jsonb,jsonb,jsonb)'::regprocedure)) = 0
     or position('kind_sum' in pg_get_functiondef('public.get_achievements(text)'::regprocedure)) = 0
     or position('''activity_day''' in pg_get_functiondef('public.get_profile(text)'::regprocedure)) = 0
     or position('plan_week' in pg_get_functiondef('public.career_facts_paid(text)'::regprocedure)) = 0
     or position('stage174' in pg_get_functiondef('public.get_bell(text)'::regprocedure)) = 0 then
    raise exception 'stage174: a patch did not take. Nothing was changed.';
  end if;
  raise notice 'stage174: applied (the facts start once rulebook version 19 is seeded)';
end $stage174_check$;

commit;
