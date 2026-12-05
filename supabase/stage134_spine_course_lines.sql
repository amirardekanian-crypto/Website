-- stage134 — the course's two exercise lines join the Spine (2026-12-05; course move step 7, Amir: "Build A"). Safe to re-run.
--
-- Why: the TPS course gave every exercise a no-equipment swap ("no barbell? do this") and an under-16 line ("allowed", or
-- "capped: RPE 7 at most, 6 reps at least", or a swap). The Spine had neither, so the athlete app could not show them and the
-- course kept its own copy. Now each entry holds them (one source, CUE-7):
--
-- 1. public.exercises: no_equip text[] (Spine ids to do instead when there is no equipment, like alts: one name, the Spine's),
--    teen text (the under-16 line in English) and teen_fa (its Farsi).
-- 2. get_exercises(): adds noEquip and teen. get_exercises_fa(): adds teen (its Farsi), and an entry with only a teen_fa counts.
-- 3. coach_save_spine(): the three columns join the editor's list (stage65's function otherwise unchanged).
--
-- No new table: nothing changes in BACKUP_TABLES or coach_erase_person(); the snapshot is made again in the same commit.
-- Apply with the Supabase MCP apply_migration, name stage134_spine_course_lines. Check after:
--   select count(*) from information_schema.columns where table_name='exercises' and column_name in ('no_equip','teen','teen_fa');  -- 3
--   select jsonb_typeof(public.get_exercises()->0->'noEquip');   -- 'array'

-- ── 1. The columns ────────────────────────────────────────────────────────────
alter table public.exercises add column if not exists no_equip text[] not null default '{}';
alter table public.exercises add column if not exists teen text;
alter table public.exercises add column if not exists teen_fa text;
comment on column public.exercises.no_equip is 'stage134: Spine ids to do instead with no equipment (the course''s noEquipment), shown on the About sheet.';
comment on column public.exercises.teen is 'stage134: the under-16 line (the course''s u16), shown only on an under-16 account. teen_fa is its Farsi.';

-- ── 2. What the apps read ─────────────────────────────────────────────────────
create or replace function public.get_exercises()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'name', e.name, 'aliases', e.aliases, 'pattern', e.pattern,
           'qualities', e.qualities, 'purpose', e.purpose, 'tennis', e.tennis,
           'cues', e.cues, 'equipment', e.equipment, 'loads', e.loads, 'impact', e.impact,
           'easier', e.easier, 'harder', e.harder, 'alts', e.alts, 'video', e.video,
           -- stage64: How to do it, [] when none
           'steps', to_jsonb(coalesce(e.steps, '{}'::text[])),
           -- stage42: muscle names and 1/0.5 only. Never cost, sfr or flags.
           'muscles', coalesce(nullif(c.credits, '{}'::jsonb), e.muscles),
           -- stage134: the course's two lines
           'noEquip', to_jsonb(coalesce(e.no_equip, '{}'::text[])),
           'teen', e.teen
         ) order by e.name), '[]'::jsonb)
  from public.exercises e
  left join public.exercise_coach c on c.id = e.id
  where e.status = 'approved';
$function$;

create or replace function public.get_exercises_fa()
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'name', e.name, 'video', e.video,
           'steps', to_jsonb(coalesce(e.steps_fa, '{}'::text[])), 'cues', e.cues_fa,
           'purpose', e.purpose_fa, 'tennis', e.tennis_fa,
           'teen', e.teen_fa) order by e.id), '[]'::jsonb)
  from public.exercises e
  where e.status = 'approved'
    and (cardinality(e.steps_fa) > 0 or e.cues_fa is not null or e.purpose_fa is not null or e.tennis_fa is not null
         or e.teen_fa is not null);
$function$;
revoke all on function public.get_exercises_fa() from public;
grant execute on function public.get_exercises_fa() to anon, authenticated;

-- ── 3. The editor's save: the same function, three more columns in c_entry ────
do $do$
declare
  d text := pg_get_functiondef('public.coach_save_spine(text,jsonb,jsonb,jsonb,jsonb)'::regprocedure);
begin
  if position('''teen_fa''' in d) = 0 then
    d := replace(d, '''purpose_fa'',''tennis_fa''];', '''purpose_fa'',''tennis_fa'',''no_equip'',''teen'',''teen_fa''];');
    if position('''teen_fa''' in d) = 0 then
      raise exception 'stage134: coach_save_spine''s column list was not where stage65 left it; add no_equip, teen, teen_fa by hand';
    end if;
    execute d;
  end if;
end;
$do$;
