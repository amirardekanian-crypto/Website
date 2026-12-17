-- stage170_within_reach.sql — Within reach: what a streak or a month stands at NOW, apart from its best (2026-12-17)
--
-- Progress → Achievements → Within reach (Amir and Codex, the approved within-reach mockup). get_achievements() gave an unearned run or month only
-- its `have`, and for weeks_running, days_running, month_*, and the Proof goals that read a habit's streak, `have` is the BEST ever
-- (career_measures() keeps both: `have` the best, `now` the one still going). So a streak broken last week still read "6 of 7" and a month
-- that was over still read as this month's. This stage gives the app what it needs to tell them apart. It changes NO award, XP, record,
-- threshold or scoring rule, and no existing field: the items only gain fields.
--
--   shape   'run' (days, weeks or cycles in a row) · 'month' (inside one calendar month) · 'cycle' (inside one cycle: kinds_in_cycle) · 'total' (everything else)
--   now     where a run or a month stands now, capped at `need`; left out when the measure has no current figure
--   best    the best ever of the same, capped at `need` (what `have` already was for these)
--   now_d   a DAY run only: the day the run was last counted (today or yesterday), so the app can say "finishable today" only when today is open
--
-- Guarded textual patches, as stage130: each raises, and changes nothing, when a function is not the text it expects. Safe to re-run.
-- APPLIED to the live project 2026-12-17 (the three functions were byte-identical to scripts/career/rollback_stage170.sql first, which is their exact backup; the
-- row count of all 86 public tables was the same before and after). Undo with scripts/career/rollback_stage170.sql. The app reads items without these fields as unknown, never as zero.

do $stage170_guard$
begin
  if to_regprocedure('public.career_measure_more(text,jsonb,text)') is null or to_regprocedure('public.career_measures(text,jsonb,text[])') is null
     or to_regprocedure('public.get_achievements(text)') is null then
    raise exception 'stage170: Career Mode or the cabinet is missing. Nothing was changed.';
  end if;
end $stage170_guard$;

do $stage170_patch$
declare d text; a text; b text; n int;
begin
  -- 1. days in a row (drun), career_measure_more(): the day the run was last counted
  d := pg_get_functiondef('public.career_measure_more(text,jsonb,text)'::regprocedure);
  if position('now_d' in d) = 0 then
    a := '''now'', coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0),';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: career_measure_more() is not the function this stage expects (% anchors). Nothing was changed.', n; end if;
    d := replace(d, a, a || chr(10) || '             ''now_d'', (select rl.d from rl where rl.d >= current_date - 1 order by rl.d desc limit 1),   /* stage170 */');
    execute d;
  end if;

  -- 1b. cycles in a row (crun) and the kinds inside one cycle (kcyc): where they stand NOW (their `have` is the best ever)
  d := pg_get_functiondef('public.career_measure_more(text,jsonb,text)'::regprocedure);
  if position('stage170 now' in d) = 0 then
    a := 'select jsonb_build_object(''have'', coalesce((select max(rl.run) from rl), 0), ''now'', null,';
    b := 'select jsonb_build_object(''have'', coalesce((select max(run.n) from run), 0), ''now'', null,';
    n := (length(d) - length(replace(d, a, ''))) / length(a) * 10 + (length(d) - length(replace(d, b, ''))) / length(b);
    if n <> 11 then raise exception 'stage170: career_measure_more() cycles are not the text this stage expects (% anchors). Nothing was changed.', n; end if;
    -- crun: the run that holds the latest cycle that has begun; while that cycle is still going and has no fact yet, the run that ends the cycle before it
    d := replace(d, a, 'select jsonb_build_object(''have'', coalesce((select max(rl.run) from rl), 0),' || chr(10)
      || '             ''now'', (select case when exists (select 1 from rl where rl.ci = lc.ci) then (select rl.run from rl where rl.ci = lc.ci)' || chr(10)
      || '                                   when lc.ce >= current_date then coalesce((select rl.run from rl where rl.ci = (select max(c2.ci) from cyc c2 where c2.ci < lc.ci)), 0)' || chr(10)
      || '                                   else 0 end' || chr(10)
      || '                          from (select cyc.ci, cyc.ce from cyc where cyc.cs <= current_date order by cyc.ci desc limit 1) lc),   /* stage170 now */');
    -- kcyc: the different kinds inside the cycle that is going now (0 between cycles)
    d := replace(d, b, 'select jsonb_build_object(''have'', coalesce((select max(run.n) from run), 0),' || chr(10)
      || '             ''now'', coalesce((select max(run.n) from run where run.cs = (select cc.cs from cyc cc where cc.cs <= current_date and cc.ce >= current_date order by cc.cs desc limit 1)), 0),   /* stage170 now */');
    execute d;
  end if;

  -- 2. a habit's days in a row (run:<habit>), custom habits (run:custom) and the day streak, career_measures()
  d := pg_get_functiondef('public.career_measures(text,jsonb,text[])'::regprocedure);
  if position('now_d' in d) = 0 then
    a := '''now'', coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0),';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    b := '''now'', coalesce((select max(l.run) from lastd l where l.d >= current_date - 1), 0),';
    if n <> 1 or (length(d) - length(replace(d, b, ''))) / length(b) <> 1 then raise exception 'stage170: career_measures() is not the function this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, a || chr(10) || '                 ''now_d'', (select rl.d from rl where rl.d >= current_date - 1 order by rl.d desc limit 1),   /* stage170 */');
    d := replace(d, b, b || chr(10) || '                 ''now_d'', (select max(l.d) from lastd l where l.d >= current_date - 1),   /* stage170 */');
    a := 'then coalesce((select rl.run from rl where rl.d >= current_date - 1 order by rl.d desc limit 1), 0) end,';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: career_measures() day streak is not the text this stage expects (% anchors). Nothing was changed.', n; end if;
    d := replace(d, a, a || chr(10) || '               ''now_d'', case when v_k = ''daystreak'' then (select rl.d from rl where rl.d >= current_date - 1 order by rl.d desc limit 1) end,   /* stage170 */');
    execute d;
  end if;

  -- 3. get_achievements(): shape, now, best, now_d on an item not yet won
  d := pg_get_functiondef('public.get_achievements(text)'::regprocedure);
  if position('stage170' in d) = 0 then
    a := '      v_have := least(greatest(v_have, 0), v_need);' || chr(10) || '    end if;';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: get_achievements() is not the function this stage expects (% anchors). Nothing was changed.', n; end if;
    d := replace(d, a, '      v_have := least(greatest(v_have, 0), v_need);' || chr(10)
      || '      -- stage170: a run or a month, its figure now apart from its best' || chr(10)
      || '      v_shape := case when v_test in (''best_run'', ''weeks_running'', ''days_running'', ''weeks_checked_in'', ''cycles_running'') then ''run'' when v_test in (''month_sum'', ''month_days'', ''month_count'', ''month_held'') then ''month'' when v_test = ''kinds_in_cycle'' then ''cycle''' || chr(10)
      || '                      when v_test = ''proof'' and (c.body ->> ''proof_measure'' is null or c.body ->> ''proof_measure'' in (''dayStreak'', ''comebackRun'') or c.body ->> ''proof_measure'' like ''streak:%'') then ''run'' else ''total'' end;' || chr(10)
      || '      if v_shape <> ''total'' then' || chr(10)
      || '        if v_test in (''best_run'', ''month_held'') then v_now := v_have; v_best := null;' || chr(10)
      || '        else' || chr(10)
      || '          v_k := (public.career_entry_keys(''achievement'', c.body, v_ctx))[1];' || chr(10)
      || '          v_now := public.career_num(v_m -> v_k -> ''now''); v_best := public.career_num(v_m -> v_k -> ''have'');' || chr(10)
      || '          v_nowd := nullif(v_m -> v_k ->> ''now_d'', '''')::date;' || chr(10)
      || '          if v_now is not null then v_now := least(greatest(v_now, 0), v_need); end if;' || chr(10)
      || '          if v_best is not null then v_best := least(greatest(v_best, 0), v_need); end if;' || chr(10)
      || '        end if;' || chr(10)
      || '      end if;' || chr(10) || '    end if;');
    a := '    v_have := null; v_need := null; v_times := null;';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: get_achievements() start of loop is not the text this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, a || ' v_shape := null; v_now := null; v_best := null; v_nowd := null;   /* stage170 */');
    a := 'v_sy jsonb;   /* stage99 */';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: get_achievements() declarations are not the text this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, 'v_sy jsonb; v_shape text; v_now numeric; v_best numeric; v_nowd date;   /* stage99, stage170 */');
    a := '''have'', v_have, ''need'', v_need,';
    n := (length(d) - length(replace(d, a, ''))) / length(a);
    if n <> 1 then raise exception 'stage170: get_achievements() item is not the text this stage expects. Nothing was changed.'; end if;
    d := replace(d, a, a || ' ''shape'', v_shape, ''now'', v_now, ''best'', v_best, ''now_d'', v_nowd,');
    execute d;
  end if;
end $stage170_patch$;
