-- stage135 — the public course demo (2026-12-05; course move step 8a, Amir: direction A, "Locked in place"). Safe to re-run.
--
-- Why: the TPS course had a public demo (/tennis/app/?demo=1, supabase/tps_02_demo.sql). The course now lives in program.html (course move), so the demo
-- must be the REAL course edition of program.html, opened with no sign-in at program.html?course=demo. What the old demo opened stays open (week 1, the
-- broad jump test, three lessons, the start page, the block names and goals, the add-on guide); everything else is a locked card in place.
--
-- The lock is real, as it was in tps_02: a locked item has nothing behind it to find, not on the phone and not in the network tab. Never let a stub carry
-- a body field: the app would render it, and the demo would give that part of the course away.
--
-- What it adds (no new table: nothing for BACKUP_TABLES or coach_erase_person(); the snapshot is made again in the same commit):
--   1. public.course_demo_from(p_prog jsonb, p_version text) — PURE (no table read): a master programme in, the demo payload out.
--   2. public.course_demo(p_version text default 'adult') — reads the ONE master row (public.programs, athlete_id = 'tps-master', made at step 9, holding
--      both versions in `versions`) and returns course_demo_from(data, p_version), or {"ready": false} while the row does not exist yet.
--   (3. small helpers, course_demo_keep / _rx_week / _day / _lesson / _cycle_weeks: pure, not granted to anyone.)
--
-- The free picks are ONE place: the `declare` block at the top of course_demo_from (pick_week, pick_tests, pick_lessons). To change a pick edit them and
-- apply the whole function again. A pick that no longer exists is not an error: the demo opens one item fewer and names it:
--   select public.course_demo()->'demo'->'missing';
--
-- What the payload keeps (a WHITELIST, so a field added to the master later is NOT in the demo until it is added here):
--   athlete   a demo header: { id: 'course-demo', firstName: 'Demo', lastName: '', version }. Nothing personal.
--   versions  as the master has them. start (the start page), tests.day and tests.why (the test-day rules), the add-on guide: whole.
--   cycles    num, id, name, tagline, art, weeks (the label), focuses, baseline, addonGuide, versions, each with its _fa twin. NO dates (the app dates the demo
--             itself so that today is course week 1), NO message / teaser, and weekNotes only for week 1 (keys "1" and "first").
--   days      the cycle holding course week 1: a day that exists in week 1 stays WHOLE, its rx.weeks cut to week 1's entry (week 2's dose is not sent).
--             Every other day, and every day of every other cycle (a baseline week-0 day, a test day in week 4 ...), is a STUB.
--   STUB KEYS A locked day keeps ONLY: id, title, focusTag, subtitle, art, optional, forWhom, place, minutes, versions, weeks, testDay (+ the _fa twin of each
--             text) and `locked: true`. Never blocks, exercises, rx, notes, cues or steps. A locked test keeps id, name, optional (+ name_fa) and locked.
--             A locked lesson keeps slug, id, title, summary, audience, readMins (+ _fa) and locked; a library lesson picked by key alone is {slug, locked}.
--             A course-only lesson's blocks and blocks_fa are dropped. A free lesson (a free key) stays exactly as the master has it.
--   demo      { weeks:[1], tests:[...], lessons:[...], missing:[...], open:{weeks,lessons,tests}, total:{weeks,lessons,tests}, cycleWeeks:[n per cycle],
--               openCycle: index of the cycle holding the free week, openWeek: its number in that cycle }
-- currentCycleIndex is the free week's cycle, and workouts.days are its days, so the app opens on week 1 as a new athlete's does.
--
-- Honest about one thing: the Playbook articles behind the course's library lessons are public through get_library() anyway. A locked library lesson is locked
-- in the demo's track (it does not open there); the article itself is as public as it was before.
--
-- Apply with the Supabase MCP apply_migration, name stage135_course_demo. Check after:
--   select public.course_demo();                                    -- {"ready": false} until step 9 makes the master
--   select public.course_demo()->'demo'->'missing';                  -- []
--   select public.course_demo()->'demo'->'open', public.course_demo()->'demo'->'total';
-- Locally, never on the live project: node scripts/headless/course-demo-sql.mjs (PGlite, a made-up master; it is the parity check `parity:demo-locks`).

-- ── helpers (pure) ───────────────────────────────────────────────────────────
create or replace function public.course_demo_keep(o jsonb, keys text[])
  returns jsonb language sql immutable
as $$
  select coalesce(jsonb_object_agg(e.k, e.v), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(o) = 'object' then o else '{}'::jsonb end) as e(k, v)
  where e.k = any(keys)
$$;

-- Every rx in j (walked all the way down) keeps only week `wk` of its rx.weeks (none left if that week has no entry).
create or replace function public.course_demo_rx_week(j jsonb, wk text)
  returns jsonb language plpgsql immutable
as $$
declare
  out jsonb;
  r record;
  rx jsonb;
begin
  if jsonb_typeof(j) = 'array' then
    select coalesce(jsonb_agg(public.course_demo_rx_week(e.v, wk) order by e.n), '[]'::jsonb)
      into out from jsonb_array_elements(j) with ordinality as e(v, n);
    return out;
  elsif jsonb_typeof(j) = 'object' then
    out := '{}'::jsonb;
    for r in select e.k, e.v from jsonb_each(j) as e(k, v) loop
      if r.k = 'rx' and jsonb_typeof(r.v) = 'object' and r.v ? 'weeks' then
        rx := r.v - 'weeks';
        if jsonb_typeof(r.v->'weeks') = 'object' and (r.v->'weeks') ? wk then
          rx := rx || jsonb_build_object('weeks', jsonb_build_object(wk, r.v->'weeks'->wk));
        end if;
        out := out || jsonb_build_object('rx', rx);
      else
        out := out || jsonb_build_object(r.k, public.course_demo_rx_week(r.v, wk));
      end if;
    end loop;
    return out;
  end if;
  return j;
end
$$;

-- One day: whole (rx.weeks cut to week `wk`) when `open_it` and the day exists in that week, else a stub.
create or replace function public.course_demo_day(d jsonb, open_it boolean, wk int)
  returns jsonb language sql immutable
as $$
  select case
    when open_it and (coalesce(jsonb_typeof(d->'weeks'), '') <> 'array' or (d->'weeks') @> to_jsonb(wk))
      then public.course_demo_rx_week(d, wk::text)
    else public.course_demo_keep(d, array['id','title','title_fa','focusTag','focusTag_fa','subtitle','subtitle_fa','art','optional',
                                          'forWhom','forWhom_fa','place','minutes','versions','weeks','testDay'])
         || jsonb_build_object('locked', true)
  end
$$;

-- One lesson of a group: a free key stays as it is, any other becomes a stub.
create or replace function public.course_demo_lesson(l jsonb, picks text[])
  returns jsonb language sql immutable
as $$
  select case
    when jsonb_typeof(l) = 'string' then
      case when (l #>> '{}') = any(picks) then l
           else jsonb_build_object('slug', l #>> '{}', 'locked', true) end
    when jsonb_typeof(l) = 'object' then
      case when (l->>'slug') = any(picks) or (l->>'id') = any(picks) then l
           else public.course_demo_keep(l, array['slug','id','title','title_fa','summary','summary_fa','audience','audience_fa','readMins'])
                || jsonb_build_object('locked', true) end
    else l
  end
$$;

-- How many weeks a cycle has: the label's numbers ("Weeks 1–5" is 5, "Week 0" is 1), else the days' own week lists, else 1.
create or replace function public.course_demo_cycle_weeks(c jsonb, days jsonb)
  returns int language plpgsql immutable
as $$
declare
  nums int[];
  lo int; hi int;
begin
  select array_agg((m[1])::int order by n) into nums
    from regexp_matches(coalesce(c->>'weeks', ''), '[0-9]+', 'g') with ordinality as t(m, n);
  if nums is not null and array_length(nums, 1) >= 2 then return greatest(1, nums[array_length(nums, 1)] - nums[1] + 1); end if;
  if nums is not null then return 1; end if;
  if jsonb_typeof(days) = 'array' then
    select min(w::int), max(w::int) into lo, hi
      from jsonb_array_elements(days) as d(v)
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(d.v->'weeks') = 'array' then d.v->'weeks' else '[]'::jsonb end) as w(w);
    if hi is not null then return hi - lo + 1; end if;
  end if;
  return 1;
end
$$;

-- ── 1. the pure transform ────────────────────────────────────────────────────
create or replace function public.course_demo_from(p_prog jsonb, p_version text default 'adult')
  returns jsonb
  language plpgsql
  immutable
  security definer
  set search_path = public
as $$
declare
  -- ── THE PICKS (Amir, 2026-09-15 for the old demo, kept) ──
  pick_week    int    := 1;                                                       -- the course week that is open
  pick_tests   text[] := array['broad-jump'];
  -- A lesson pick may name the same lesson more than one way, split by '|': its course id and the library key the master may use instead
  -- (the library holds rpe-weights' twin as training/rpe-explained and tennis-demands' as training/what-tennis-demands; stage138's slugs lost their articles/ prefix on 2026-12-06).
  pick_lessons text[] := array['read-your-card', 'rpe-weights|training/rpe-explained', 'tennis-demands|training/what-tennis-demands'];
  -- ───────────────────────────────────────────────────────────────────────────
  pick_keys text[] := (select coalesce(array_agg(x), '{}') from unnest(pick_lessons) p, unnest(string_to_array(p, '|')) x);
  prog      jsonb := coalesce(p_prog, '{}'::jsonb);
  vers      jsonb := case when jsonb_typeof(prog->'versions') = 'array' then prog->'versions' else null end;
  ver       text;
  cycles    jsonb := case when jsonb_typeof(prog->'cycles') = 'array' then prog->'cycles' else '[]'::jsonb end;
  wdays     jsonb := prog #> '{workouts,days}';
  ncyc      int := jsonb_array_length(cycles);
  cur       int := case when (prog->>'currentCycleIndex') ~ '^[0-9]+$' then (prog->>'currentCycleIndex')::int else 0 end;
  i         int;
  c         jsonb;
  cdays     jsonb;
  o         jsonb;
  cw        int;
  cyc_w     int[] := '{}';
  before    int := 0;
  open_ci   int := -1;
  open_wk   int := 0;
  w_ci      int;
  out_days  jsonb;
  out_cyc   jsonb := '[]'::jsonb;
  out_wdays jsonb := '[]'::jsonb;
  notes     jsonb;
  tests     jsonb := prog->'tests';
  t_list    jsonb;
  t_out     jsonb := '[]'::jsonb;
  t_open    int := 0;
  learn     jsonb := prog->'learn';
  g         jsonb;
  l         jsonb;
  g_out     jsonb;
  l_out     jsonb;
  groups    jsonb := '[]'::jsonb;
  l_total   int := 0;
  l_open    int := 0;
  found     text[] := '{}';
  missing   jsonb := '[]'::jsonb;
  k         text;
  res       jsonb;
begin
  -- the version the demo shows: the one asked for if the programme names it, else the programme's first
  ver := case when vers is null then p_version
              when vers ? coalesce(p_version, '') then p_version
              else vers->>0 end;

  -- which cycle holds the open week (baseline cycles, the week 0, are not counted as course weeks)
  for i in 0 .. ncyc - 1 loop
    c := cycles->i;
    cdays := case when i = cur and jsonb_typeof(wdays) = 'array' then wdays else c->'days' end;
    cw := public.course_demo_cycle_weeks(c, cdays);
    cyc_w := cyc_w || cw;
    if coalesce((c->>'baseline') = 'true', false) then continue; end if;
    if open_ci < 0 and pick_week > before and pick_week <= before + cw then
      open_ci := i; open_wk := pick_week - before;
    end if;
    before := before + cw;
  end loop;
  w_ci := case when open_ci >= 0 then open_ci else cur end;

  -- cycles and their days
  for i in 0 .. ncyc - 1 loop
    c := cycles->i;
    cdays := case when i = cur and jsonb_typeof(wdays) = 'array' then wdays else c->'days' end;
    o := public.course_demo_keep(c, array['num','id','name','name_fa','tagline','tagline_fa','art','weeks','weeks_fa','focuses','focuses_fa',
                                          'baseline','addonGuide','versions']);
    if i = open_ci and jsonb_typeof(c->'weekNotes') = 'object' then
      notes := public.course_demo_keep(c->'weekNotes', case when open_wk = 1 then array['1', 'first'] else array[open_wk::text] end);
      if notes <> '{}'::jsonb then o := o || jsonb_build_object('weekNotes', notes); end if;
    end if;
    if jsonb_typeof(cdays) = 'array' then
      select coalesce(jsonb_agg(public.course_demo_day(d.v, i = open_ci, open_wk) order by d.n), '[]'::jsonb)
        into out_days from jsonb_array_elements(cdays) with ordinality as d(v, n);
      if i = w_ci then out_wdays := out_days; else o := o || jsonb_build_object('days', out_days); end if;
    end if;
    out_cyc := out_cyc || jsonb_build_array(o);
  end loop;

  -- tests: the picked ones whole, every other a stub
  if jsonb_typeof(tests) = 'object' and jsonb_typeof(tests->'list') = 'array' then
    for l in select e.v from jsonb_array_elements(tests->'list') with ordinality as e(v, n) order by e.n loop
      if (l->>'id') = any(pick_tests) then
        t_out := t_out || jsonb_build_array(l); t_open := t_open + 1; found := found || ('test ' || (l->>'id'));
      else
        t_out := t_out || jsonb_build_array(public.course_demo_keep(l, array['id','name','name_fa','optional']) || jsonb_build_object('locked', true));
      end if;
    end loop;
    tests := (tests - 'list') || jsonb_build_object('list', t_out);
  end if;

  -- lessons: the picked ones as they are, every other a stub
  if jsonb_typeof(learn) = 'object' and jsonb_typeof(learn->'groups') = 'array' then
    for g in select e.v from jsonb_array_elements(learn->'groups') with ordinality as e(v, n) order by e.n loop
      g_out := '[]'::jsonb;
      if jsonb_typeof(g->'lessons') = 'array' then
        for l in select e.v from jsonb_array_elements(g->'lessons') with ordinality as e(v, n) order by e.n loop
          l_out := public.course_demo_lesson(l, pick_keys);
          g_out := g_out || jsonb_build_array(l_out);
          l_total := l_total + 1;
          if coalesce((l_out->>'locked') <> 'true', true) then l_open := l_open + 1; end if;
          if jsonb_typeof(l) = 'string' then found := found || ('lesson ' || (l #>> '{}'));
          elsif jsonb_typeof(l) = 'object' then
            found := found || ('lesson ' || coalesce(l->>'slug', '')) || ('lesson ' || coalesce(l->>'id', ''));
          end if;
        end loop;
      end if;
      groups := groups || jsonb_build_array(public.course_demo_keep(g, array['title','title_fa','banner']) || jsonb_build_object('lessons', g_out));
    end loop;
    learn := jsonb_build_object('groups', groups);
  elsif learn is not null then
    learn := null;
  end if;

  -- the picks that no longer exist
  if open_ci < 0 then missing := missing || to_jsonb('week ' || pick_week); end if;
  foreach k in array pick_tests loop
    if not (('test ' || k) = any(found)) then missing := missing || to_jsonb('test ' || k); end if;
  end loop;
  foreach k in array pick_lessons loop
    if not exists (select 1 from unnest(string_to_array(k, '|')) a where ('lesson ' || a) = any(found)) then
      missing := missing || to_jsonb('lesson ' || k);
    end if;
  end loop;

  res := jsonb_build_object(
    'demo', jsonb_build_object(
      'weeks', jsonb_build_array(pick_week), 'tests', to_jsonb(pick_tests), 'lessons', to_jsonb(pick_lessons), 'missing', missing,
      'open',  jsonb_build_object('weeks', case when open_ci >= 0 then 1 else 0 end, 'lessons', l_open, 'tests', t_open),
      'total', jsonb_build_object('weeks', before, 'lessons', l_total,
                                  'tests', case when jsonb_typeof(tests->'list') = 'array' then jsonb_array_length(tests->'list') else 0 end),
      'cycleWeeks', to_jsonb(cyc_w), 'openCycle', open_ci, 'openWeek', open_wk),
    'athlete', jsonb_build_object('id', 'course-demo', 'firstName', 'Demo', 'lastName', '', 'version', ver),
    'currentCycleIndex', w_ci,
    'cycles', out_cyc,
    'workouts', jsonb_build_object('label', coalesce(prog #>> '{workouts,label}', ''), 'days', out_wdays));
  if vers is not null then res := res || jsonb_build_object('versions', vers); end if;
  if jsonb_typeof(prog->'start') = 'object' then res := res || jsonb_build_object('start', prog->'start'); end if;
  if jsonb_typeof(prog->'addonGuide') = 'object' then res := res || jsonb_build_object('addonGuide', prog->'addonGuide'); end if;
  if jsonb_typeof(tests) = 'object' then res := res || jsonb_build_object('tests', tests); end if;
  if learn is not null then res := res || jsonb_build_object('learn', learn); end if;
  return res;
end
$$;

comment on function public.course_demo_from(jsonb, text) is
  'stage135: a course master programme in, the public demo payload out (week 1 and the picks whole, everything else a stub marked locked). Pure. Source: supabase/stage135_course_demo.sql.';

-- ── 2. what the app calls ────────────────────────────────────────────────────
create or replace function public.course_demo(p_version text default 'adult')
  returns jsonb
  language plpgsql
  stable
  security definer
  set search_path = public
as $$
declare
  d jsonb;
begin
  select p.data into d from public.programs p where p.athlete_id = 'tps-master' limit 1;
  if d is null then return jsonb_build_object('ready', false); end if;
  return public.course_demo_from(d, p_version) || jsonb_build_object('ready', true);
end
$$;

comment on function public.course_demo(text) is
  'stage135: the course demo (program.html?course=demo), read from the tps-master programme row; {"ready": false} until that row exists. Source: supabase/stage135_course_demo.sql.';

-- the helpers: nobody calls them but the two functions below (Supabase's default privileges grant anon and authenticated directly, so revoke those too)
revoke all on function public.course_demo_keep(jsonb, text[]) from public, anon, authenticated;
revoke all on function public.course_demo_rx_week(jsonb, text) from public, anon, authenticated;
revoke all on function public.course_demo_day(jsonb, boolean, int) from public, anon, authenticated;
revoke all on function public.course_demo_lesson(jsonb, text[]) from public, anon, authenticated;
revoke all on function public.course_demo_cycle_weeks(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.course_demo_from(jsonb, text) from public;
revoke all on function public.course_demo(text) from public;
grant execute on function public.course_demo_from(jsonb, text) to anon, authenticated;
grant execute on function public.course_demo(text) to anon, authenticated;
