-- rollback_stage174.sql — takes supabase/stage174_rewards.sql off, on Amir's word only. Every patched function gets back its text from before the stage
-- (each reverse patch checks it finds exactly what stage174 wrote, and raises otherwise), and the new functions go. The facts the stage wrote
-- (exercise_week, balanced_week, activity_day) stay in career_facts, and every award they won stays (GAME-1): to stop them, seed a rulebook that has
-- no [fact.exercise_week] and no [fact.activity_day] first (the sync returns early without them). Safe to re-run.

begin;

create or replace function public.career_move_safe(p_athlete text)
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
  perform public.career_move_sync(p_athlete);
exception when others then
  raise warning 'Career Mode could not work out the Move minutes of %: % (%). The save itself went through.', p_athlete, sqlerrm, sqlstate;
end $function$;

do $rollback174$
declare d text; a text; b text; n integer;
  c_old constant text := '''cycles_running'', ''week_parts'')';
  c_new constant text := '''cycles_running'', ''week_parts'', ''kind_sum'', ''week_best'')';
  function_list text[] := array['public.career_entry_keys(text,jsonb,jsonb)', 'public.career_achievement_eval(text,text,jsonb,jsonb,jsonb)'];
begin
  d := pg_get_functiondef('public.career_more_key(jsonb)'::regprocedure);
  if position('ksum:' in d) > 0 then
    a := chr(10)
      || '           when ''kind_sum'' then ''ksum:'' || coalesce(p_body ->> ''reads'', '''') || '':''   /* stage174 */' || chr(10)
      || '                                || coalesce((select string_agg(x, '','' order by x) from jsonb_array_elements_text(' || chr(10)
      || '                                               case when jsonb_typeof(p_body -> ''kinds'') = ''array'' then p_body -> ''kinds'' else ''[]''::jsonb end) x), '''')' || chr(10)
      || '           when ''week_best'' then ''wbest:'' || coalesce(p_body ->> ''reads'', '''') || '':'' || coalesce(p_body ->> ''field'', ''mins'')';
    if position(a in d) = 0 then raise exception 'rollback174: career_more_key() is not what stage174 wrote. Nothing was changed.'; end if;
    execute replace(d, a, '');
  end if;

  d := pg_get_functiondef('public.career_more_kinds(jsonb)'::regprocedure);
  if position('kind_sum' in d) > 0 then
    execute replace(d, ', ''cycles_running'', ''kind_sum'', ''week_best'')', ', ''cycles_running'')');
  end if;

  d := pg_get_functiondef('public.career_measures(text,jsonb,text[])'::regprocedure);
  if position('career_measure_reward' in d) > 0 then
    a := '    elsif v_k ~ ''^(ksum|wbest):'' then' || chr(10) || '      v_v := public.career_measure_reward(p_athlete, p_ctx, v_k);   /* stage174 */' || chr(10);
    if position(a in d) = 0 then raise exception 'rollback174: career_measures() is not what stage174 wrote. Nothing was changed.'; end if;
    execute replace(d, a, '');
  end if;

  foreach b in array function_list loop
    d := pg_get_functiondef(b::regprocedure);
    if position(c_new in d) > 0 then d := replace(d, c_new, c_old); end if;
    if b like '%career_achievement_eval%' then
      d := replace(d, '  if p_body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and v_day >= (p_body ->> ''closes_on'')::date then return c_none; end if;   /* stage174: closed from that day on */' || chr(10), '');
    end if;
    execute d;
  end loop;

  d := pg_get_functiondef('public.career_entry_kinds(text,jsonb)'::regprocedure);
  if position('''kind_sum''' in d) > 0 then
    execute replace(d, '''cycles_running'', ''week_parts'', ''kind_sum'', ''week_best'' then return', '''cycles_running'', ''week_parts'' then return');
  end if;

  d := pg_get_functiondef('public.get_achievements(text)'::regprocedure);
  if position('kind_sum' in d) > 0 then
    d := replace(d, c_new, c_old);
    d := replace(d, '(c.body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and (c.body ->> ''closes_on'')::date <= current_date) or   /* stage174 */ ', '');
    d := replace(d, '    if v_day is null and v_test = ''kind_sum'' and coalesce(v_have, 0) <= 0 then continue; end if;   /* stage174: a sport never played */' || chr(10), '');
    d := replace(d, '''closed'', case when c.body ->> ''closes_on'' ~ ''^\d{4}-\d{2}-\d{2}$'' and (c.body ->> ''closes_on'')::date <= current_date then true end, ', '');
    if position('kind_sum' in d) > 0 or position('closes_on' in d) > 0 then raise exception 'rollback174: get_achievements() is not what stage174 wrote. Nothing was changed.'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.career_facts_paid(text)'::regprocedure);
  if position('plan_week' in d) > 0 then
    a := chr(10)
      || '             when ''plan_week'' then coalesce(   /* stage174: the training week */' || chr(10)
      || '               (select ''pw:'' || w.wfrom::text from weeks w where p.day between w.wfrom and w.wto order by w.cstart desc, w.wfrom desc limit 1),' || chr(10)
      || '               (select ''pw:'' || (z.cs + (floor((p.day - z.cs)::numeric / 7) * 7)::int)::text' || chr(10)
      || '                  from (select coalesce((select max(x.cstart) from weeks x where x.cstart <= p.day), (select min(x.cstart) from weeks x)) as cs) z where z.cs is not null),' || chr(10)
      || '               ''iso:'' || to_char(p.day, ''IYYY-IW''))';
    if position(a in d) = 0 then raise exception 'rollback174: career_facts_paid() is not what stage174 wrote. Nothing was changed.'; end if;
    execute replace(d, a, '');
  end if;
  d := pg_get_functiondef('public.get_bell(text)'::regprocedure);
  if position('stage174' in d) > 0 then
    execute replace(d, ' and coalesce(public.career_num(public.career_rules_on(f.day) #> ''{fact,move_week,xp}''), 0) > 0 /* stage174: retired with its reward */', '');
  end if;
  d := pg_get_functiondef('public.get_profile(text)'::regprocedure);
  if position('''activity_day''' in d) > 0 then
    execute replace(d, '''perfect_day'', ''move_week'', ''activity_day''])', '''perfect_day'', ''move_week''])');
  end if;
end $rollback174$;

drop function if exists public.career_reward_backfill(text);
drop function if exists public.career_reward_safe(text);
drop function if exists public.career_reward_sync(text);
drop function if exists public.career_reward_weeks(text, jsonb);
drop function if exists public.career_measure_reward(text, jsonb, text);
drop function if exists public.activity_dups(uuid);
drop function if exists public.activity_dups(text);

commit;
