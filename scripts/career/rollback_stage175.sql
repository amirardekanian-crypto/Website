-- rollback_stage175.sql — takes supabase/stage175_session_refresh.sql off, on Amir's word only: the two observers, career_compare() and the Library trigger
-- get their text from before the stage back (the trigger's is copied from supabase/schema_snapshot.sql of 2026-12-18), and the two new functions go.
-- Facts the refreshes wrote stay, and so does every award (GAME-1). Safe to re-run.

begin;

do $rollback175$
declare d text; f text;
begin
  foreach f in array array['public.career_observe_session(text,integer,date)', 'public.career_observe_library(text,text,date)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('career_proof_safe' in d) > 0 then
      execute replace(d, '  perform public.career_proof_safe(p_athlete);   /* stage175: the day''s Steps and habit facts, then the Move minutes (stage127, stage174) */',
                         '  perform public.career_move_safe(p_athlete);   -- stage127');
    end if;
  end loop;
  d := pg_get_functiondef('public.career_compare(date)'::regprocedure);
  if position('career_compare_perfect' in d) > 0 then
    execute replace(d, chr(10) || '    v_probe := jsonb_set(v_probe, ''{perfect}'', to_jsonb(public.career_compare_perfect(v_log, v_cfg, v_s, v_t, v_x)));   /* stage175: the rest-day rule (stage151) */', '');
  end if;
end $rollback175$;

CREATE OR REPLACE FUNCTION public.career_on_library()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  begin
    if tg_op in ('UPDATE', 'DELETE') then
      perform public.career_observe_library(old.athlete_id, old.slug, old.completed_on);
    end if;
    if tg_op in ('INSERT', 'UPDATE') then
      perform public.career_observe_library(new.athlete_id, new.slug, new.completed_on);
    end if;
  exception when others then
    raise warning 'Career Mode (shadow) could not read a Library session of %: % (%). The save itself went through.',
                  coalesce(new.athlete_id, old.athlete_id), sqlerrm, sqlstate;
  end;
  return null;
end $function$;

drop function if exists public.career_compare_perfect(jsonb, jsonb, date, date, jsonb);
drop function if exists public.career_proof_safe(text);

commit;
