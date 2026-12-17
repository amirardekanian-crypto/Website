-- rollback_stage171.sql — puts the live project back as it was before stage171 (Exercise records), exactly. Written 2026-12-17 from the live
-- function text read just before the stage was applied (movement_json() md5 f7b264924339096163d0360555273bd7). Stage171 adds three functions and changes ONE
-- existing one (movement_json(): `'goal', 150` becomes `'goal', public.movement_goal()`); it has no table, column, trigger or row, so nothing else needs undoing.
begin;
CREATE OR REPLACE FUNCTION public.movement_json(p_athlete text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'from', public.movement_from(), 'share', public.movement_share(), 'goal', 150,
    'per', public.move_rule('per', 4), 'floor', public.move_rule('met_floor', 3), 'pref', public.movement_pref(p_athlete),
    'rates', (select jsonb_object_agg(k.k, public.overlap_rate(k.k)) from unnest(public.activity_kinds() || array['gym']) k(k)),
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', m.day, 'rec', m.recorded, 'cap', m.captured, 'out', m.outside, 'cr', m.credit,
                                                          'sp', m.sport, 'pr', m.progress, 't', m.target, 'ex', round(m.exercise, 4),
                                                          'tot', round(m.total, 4), 'est', m.est, 'over', m.over, 'unk', m.unk) order by m.day)
                        from public.movement_day(p_athlete, current_date - 83, current_date) m), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('day', i.day, 'src', i.src, 'ref', i.ref, 'kind', i.kind, 'mins', i.mins, 'met', i.met,
                                                           'm', round(i.m, 4), 'cr', i.credit, 'on', i.counted, 'rate', i.rate, 'in', i.steps_in)
                                         order by i.day, i.src, i.ref)
                         from public.movement_items(p_athlete, current_date - 83, current_date) i), '[]'::jsonb))
$function$;
drop function if exists public.exercise_records(text, date);
drop function if exists public.exercise_records_from();
drop function if exists public.movement_goal();
commit;
