-- stage138 — the course master: public.tps_content becomes public.programs 'tps-master' (course move, step 10, 2026-12-06)
--
-- Why: the TPS course moves into program.html. Step 9 (stage137) made the programs row 'tps-master' the source of every buyer's copy and step 8
--      (stage135) made course_demo() read it; until now the row did not exist. This stage turns the course's own content (tps_content: programme,
--      programme-2/3/4, tests, learn*, start, exercises-1..5) into ONE programme in program.html's shape, both versions in it (versions: adult, u16).
--      The paid content never passes through this public repository: the conversion runs here, on the server, and only the code is in git.
--
-- What it makes (SCHEMA.md holds every field):
--   * cycles: Build, Develop, Express, Transfer (4 weeks each; no Week 0 since 2026-12-06). Day ids per cycle: 1 Gym A, 2 Court B (the test day
--     shares id 2 in weeks 4, 8, 12 and 16, and in Build's weeks 1 (practice: true, never counted) and 2 (baseline: true, the start numbers);
--     Build's week 3 runs week 2's Court B), 3 Gym C,
--     4 + Conditioning, 5 + Speed & Agility, 6 + Robustness & Mobility (the last three optional, with forWhom).
--   * A session that keeps the same exercises (and notes and section titles) across weeks is ONE day whose doses change in rx.weeks; a week whose
--     list differs is a variant: the same id with its own `weeks`. Adult and under-16 days that are identical are one day; otherwise each carries
--     `versions`. Day and cycle names are English only (Amir, 2026-12-01); every other athlete-facing text is English with its `_fa` twin.
--   * tests (the five test-day tests plus strength-check and height, optional), start, learn (27 lessons by their Playbook key, 3 course-only
--     lessons whole), addonGuide on every block, week notes.
--
-- English twins: course_en gets a fourth kind, 'twin' (id 'tw-' || md5(farsi), body { fa, en, src }): one row per distinct Farsi text. Seeded
-- here from the English that already exists (course_en's tests, test day and lessons, zipped field by field with the Farsi), the rest written by
-- translation (src 'step10'). course_en is already in coach.html's BACKUP_TABLES and holds no person, so nothing new for the backup or
-- coach_erase_person().
--
-- Functions (none reachable by anon; the build reads paid content):
--   course_master_build()             the whole master as jsonb, read-only
--   course_master_gaps(jsonb)          every Farsi text with no English twin, and any Farsi in a base (English) key: (fa, path)
--   course_master_publish(p_force)     writes 'tps-master' when there are no gaps (coach, or the database owner). The stage137 trigger then
--                                      syncs every buyer's copy, and course_demo() answers ready.
--   course_twin_pair(fa, en, src)      seeds twins from two parallel trees; course_en_of(fa) reads one; course_tw(jsonb) twins a whole tree.
--
-- Re-run after any content edit: select public.course_master_publish();   Safe to re-run (create or replace; the seed skips what exists).

-- ── 0. course_en learns the kind 'twin' ───────────────────────────────────────
alter table public.course_en drop constraint if exists course_en_kind_check;
alter table public.course_en add constraint course_en_kind_check check (kind = any (array['lesson'::text, 'test'::text, 'testday'::text, 'twin'::text]));

create or replace function public.course_has_fa(p text) returns boolean language sql immutable as $$ select coalesce(p, '') ~ '[؀-ۿ]' $$;
create or replace function public.course_twin_id(p_fa text) returns text language sql immutable as $$ select 'tw-' || md5(p_fa) $$;
create or replace function public.course_fa_digits(p text) returns text language sql immutable as $$ select translate(p, '0123456789', '۰۱۲۳۴۵۶۷۸۹') $$;

create or replace function public.course_en_of(p_fa text) returns text
  language sql stable set search_path = public
as $$ select nullif(btrim(c.body ->> 'en'), '') from public.course_en c where c.kind = 'twin' and c.id = public.course_twin_id(p_fa) $$;

-- seed: two trees of the same shape, Farsi and English; every Farsi string with an English one at the same place becomes a twin
create or replace function public.course_twin_pair(p_fa jsonb, p_en jsonb, p_src text) returns int
  language plpgsql set search_path = public
as $$
declare n int := 0; k text; i int;
begin
  if jsonb_typeof(p_fa) = 'string' and jsonb_typeof(p_en) = 'string' then
    if public.course_has_fa(p_fa #>> '{}') and not public.course_has_fa(p_en #>> '{}') and btrim(p_en #>> '{}') <> '' then
      insert into public.course_en (id, kind, sort, body, updated_at)
      values (public.course_twin_id(p_fa #>> '{}'), 'twin', 0, jsonb_build_object('fa', p_fa #>> '{}', 'en', p_en #>> '{}', 'src', p_src), now())
      on conflict (id) do nothing;
      return 1;
    end if;
    return 0;
  elsif jsonb_typeof(p_fa) = 'array' and jsonb_typeof(p_en) = 'array' and jsonb_array_length(p_fa) = jsonb_array_length(p_en) then
    for i in 0 .. jsonb_array_length(p_fa) - 1 loop n := n + public.course_twin_pair(p_fa -> i, p_en -> i, p_src); end loop;
  elsif jsonb_typeof(p_fa) = 'object' and jsonb_typeof(p_en) = 'object' then
    for k in select jsonb_object_keys(p_fa) loop
      if p_en ? k and k <> '_notes' then n := n + public.course_twin_pair(p_fa -> k, p_en -> k, p_src); end if;
    end loop;
  end if;
  return n;
end
$$;

-- {key: english, key_fa: farsi}; a text with no Farsi stays as it is; no English yet = only the _fa key (course_master_gaps finds it)
create or replace function public.course_t(p_key text, p_fa text) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare en text;
begin
  if p_fa is null or btrim(p_fa) = '' then return '{}'::jsonb; end if;
  if not public.course_has_fa(p_fa) then return jsonb_build_object(p_key, p_fa); end if;
  en := public.course_en_of(p_fa);
  return case when en is null then jsonb_build_object(p_key || '_fa', p_fa) else jsonb_build_object(p_key, en, p_key || '_fa', p_fa) end;
end
$$;

-- a whole Farsi tree twinned: a string gets its English and a _fa twin, a list of strings a list of each, objects and lists of objects recurse
create or replace function public.course_tw(p jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare o jsonb := '{}'::jsonb; k text; v jsonb; x jsonb; en text; arr jsonb; ok boolean;
begin
  if jsonb_typeof(p) = 'array' then
    return coalesce((select jsonb_agg(public.course_tw(e) order by n) from jsonb_array_elements(p) with ordinality t(e, n)), '[]'::jsonb);
  elsif jsonb_typeof(p) is distinct from 'object' then
    return p;
  end if;
  for k, v in select * from jsonb_each(p) loop
    continue when k in ('_notes', 'icon');
    if jsonb_typeof(v) = 'string' then
      o := o || public.course_t(k, v #>> '{}');
    elsif jsonb_typeof(v) = 'array' and exists (select 1 from jsonb_array_elements(v) e where jsonb_typeof(e) = 'string' and public.course_has_fa(e #>> '{}')) then
      arr := '[]'::jsonb; ok := true;
      for x in select e from jsonb_array_elements(v) e loop
        if jsonb_typeof(x) = 'string' and public.course_has_fa(x #>> '{}') then
          en := public.course_en_of(x #>> '{}');
          if en is null then ok := false; end if;
          arr := arr || to_jsonb(coalesce(en, ''));
        else
          arr := arr || jsonb_build_array(x);
        end if;
      end loop;
      if ok then o := o || jsonb_build_object(k, arr); end if;
      o := o || jsonb_build_object(k || '_fa', v);
    else
      o := o || jsonb_build_object(k, public.course_tw(v));
    end if;
  end loop;
  return o;
end
$$;

-- ── 1. the dose: one course item -> program.html's rx (no weeks) ───────────────
create or replace function public.course_dose(i jsonb) returns jsonb
  language plpgsql immutable
as $$
declare r jsonb := '{}'::jsonb; reps text := btrim(coalesce(i ->> 'reps', '')); tm text := btrim(coalesce(i ->> 'time', ''));
begin
  if jsonb_typeof(i -> 'sets') = 'number' then r := r || jsonb_build_object('sets', i -> 'sets'); end if;
  if reps ~ '^\d+$' then r := r || jsonb_build_object('reps', reps::int);
  elsif reps = 'RM' then r := r || jsonb_build_object('reps', 'RM');
  elsif reps ~ '^\d+(\.\d+)?\s*s$' then r := r || jsonb_build_object('time', regexp_replace(reps, '\s+', '', 'g'));
  elsif reps ~ '^\d+(\.\d+)?\s*m$' then r := r || jsonb_build_object('distance', regexp_replace(reps, '\s+', '', 'g'));
  elsif reps <> '' then r := r || jsonb_build_object('reps', reps);
  end if;
  if tm <> '' and not (r ? 'reps' or r ? 'time' or r ? 'distance') then
    r := r || jsonb_build_object('time', case when tm ~ '^\d+\s*s$' then regexp_replace(tm, '\s+', '', 'g') else tm end);
  end if;
  if i ->> 'per' = 'each side' then r := r || '{"side": true}'::jsonb; end if;
  if jsonb_typeof(i -> 'rpe') = 'number' then r := r || jsonb_build_object('rpe', i -> 'rpe'); end if;
  if jsonb_typeof(i -> 'rest') = 'number' then r := r || jsonb_build_object('rest', i -> 'rest'); end if;
  return r;
end
$$;

-- what week N changes against the base: only the fields that differ; a field the base has and the week does not is null
create or replace function public.course_rx_diff(p_base jsonb, p_wk jsonb) returns jsonb
  language sql immutable
as $$
  select coalesce(jsonb_object_agg(k, coalesce(p_wk -> k, 'null'::jsonb)), '{}'::jsonb)
  from (select jsonb_object_keys(p_base) k union select jsonb_object_keys(p_wk)) ks
  where k = any (array['sets','reps','time','distance','work','side','rpe','tempo','rest','rounds','label'])
    and (p_base -> k) is distinct from (p_wk -> k)
$$;

-- base rx + rx.weeks from the same item in each week of a variant: p_items = [ { rel, rx } ] in week order
create or replace function public.course_rx_weeks(p_items jsonb) returns jsonb
  language plpgsql immutable set search_path = public
as $$
declare base jsonb := p_items -> 0 -> 'rx'; wk jsonb := '{}'::jsonb; x jsonb; d jsonb;
begin
  for x in select e from jsonb_array_elements(p_items) e offset 1 loop
    d := public.course_rx_diff(base, x -> 'rx');
    if d <> '{}'::jsonb then wk := wk || jsonb_build_object(x ->> 'rel', d); end if;
  end loop;
  return case when wk = '{}'::jsonb then base else base || jsonb_build_object('weeks', wk) end;
end
$$;

-- ── 2. one exercise: the course id -> the Spine's exact name and id ────────────
create or replace function public.course_ex_map() returns jsonb
  language sql stable set search_path = public
as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_object('id', coalesce(sp.id, sid), 'name', coalesce(sp.name, en, k))), '{}'::jsonb)
  from (
    select distinct on (e.key) e.key k, coalesce(nullif(e.value ->> 'spine', ''), e.key) sid, e.value ->> 'nameEn' en
    from public.tps_content t, jsonb_each(t.body -> 'exercises') e
    where t.key like 'exercises-%' and jsonb_typeof(t.body -> 'exercises') = 'object'
    order by e.key, t.key
  ) c
  left join public.exercises sp on sp.id = c.sid
$$;

create or replace function public.course_ex(p_map jsonb, p_id text) returns jsonb
  language sql stable set search_path = public
as $$
  select coalesce(p_map -> p_id,
                  (select jsonb_build_object('id', e.id, 'name', e.name) from public.exercises e where e.id = p_id),
                  jsonb_build_object('id', p_id, 'name', initcap(replace(p_id, '-', ' '))))
$$;

-- one card from the same item in every week of a variant. p_items = [ { rel, i } ]
create or replace function public.course_card(p_map jsonb, p_slot text, p_items jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare
  i0 jsonb := p_items -> 0 -> 'i';
  ex jsonb := public.course_ex(p_map, i0 ->> 'ex');
  card jsonb;
  rxs jsonb;
  inner_rxs jsonb;
  c jsonb;
begin
  if p_slot = 'W' then
    -- a warm-up / mobility line: logs nothing (warmup: true, so a Farsi section title cannot turn logging on)
    select jsonb_agg(jsonb_build_object('rel', e -> 'rel', 'rx', public.course_dose(e -> 'i') - 'rpe' - 'rest') order by n) into rxs
      from jsonb_array_elements(p_items) with ordinality t(e, n);
    card := jsonb_build_object('type', 'simple', 'name', ex ->> 'name', 'exId', ex ->> 'id', 'warmup', true, 'rx', public.course_rx_weeks(rxs));
  elsif jsonb_typeof(i0 -> 'rounds') = 'number' then
    -- done in games: the reps of a game are the item, the games are the circuit's rounds
    select jsonb_agg(jsonb_build_object('rel', e -> 'rel', 'rx',
             jsonb_strip_nulls(jsonb_build_object('rounds', e -> 'i' -> 'rounds',
               'roundName', case when e -> 'i' ->> 'roundName' = 'گیم' then 'game' end,
               'rest', case when jsonb_typeof(e -> 'i' -> 'roundRest') = 'number' then e -> 'i' -> 'roundRest' end))) order by n),
           jsonb_agg(jsonb_build_object('rel', e -> 'rel', 'rx', public.course_dose(e -> 'i')) order by n)
      into rxs, inner_rxs
      from jsonb_array_elements(p_items) with ordinality t(e, n);
    card := jsonb_build_object('type', 'circuit', 'name', ex ->> 'name', 'rx', public.course_rx_weeks(rxs),
              'items', jsonb_build_array(jsonb_build_object('name', ex ->> 'name', 'exId', ex ->> 'id', 'rx', public.course_rx_weeks(inner_rxs))));
  else
    select jsonb_agg(jsonb_build_object('rel', e -> 'rel', 'rx', public.course_dose(e -> 'i')) order by n) into rxs
      from jsonb_array_elements(p_items) with ordinality t(e, n);
    card := jsonb_build_object('type', 'standard', 'name', ex ->> 'name', 'exId', ex ->> 'id', 'rx', public.course_rx_weeks(rxs));
    if coalesce(i0 ->> 'alt', '') <> '' then
      c := public.course_ex(p_map, i0 ->> 'alt');
      card := card || jsonb_build_object('alt', jsonb_build_object('name', c ->> 'name', 'exId', c ->> 'id'));
    end if;
    if exists (select 1 from jsonb_array_elements(p_items) e where e -> 'i' ->> 'test' = 'strength-check') then
      card := card || '{"guideTest": "strength-check"}'::jsonb;
    end if;
  end if;
  return card || public.course_t('note', i0 ->> 'note');
end
$$;

-- what makes two weeks of one session the same day: everything but the doses, the minutes and the RM-test flag
create or replace function public.course_sig(s jsonb) returns text
  language sql immutable
as $$
  select md5(jsonb_build_array(s -> 'place', s -> 'kind', s -> 'forWhom', s -> 'type', s -> 'tests', s -> 'testRole',
    (select coalesce(jsonb_agg(jsonb_build_array(g -> 'slot', g -> 'title',
       (select coalesce(jsonb_agg(jsonb_build_array(i -> 'ex', i -> 'alt', i -> 'per', i -> 'note', jsonb_typeof(i -> 'rounds'), i -> 'roundName') order by m), '[]'::jsonb)
          from jsonb_array_elements(g -> 'items') with ordinality y(i, m))) order by n), '[]'::jsonb)
       from jsonb_array_elements(s -> 'groups') with ordinality x(g, n)))::text)
$$;

-- ── 3. test days ───────────────────────────────────────────────────────────────
-- the one test-day warm-up (tests.day.warmup, a line per move), then the tests in order, the course's note on the first test card
create or replace function public.course_testday_blocks(p_tests jsonb, p_note text) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare
  td jsonb := (select body -> 'day' from public.tps_content where key = 'tests');
  tl jsonb := (select body -> 'tests' from public.tps_content where key = 'tests');
  warm jsonb := '[]'::jsonb;
  cards jsonb := '[]'::jsonb;
  line text; nm text; ex jsonb; tid text; t jsonb; c jsonb; first boolean := true;
begin
  for line in select jsonb_array_elements_text(case when jsonb_typeof(td -> 'warmup') = 'array' then td -> 'warmup' else '[]'::jsonb end) loop
    nm := substring(line from '^([A-Za-z][A-Za-z0-9 \-]*[A-Za-z])');
    ex := null;
    if lower(coalesce(nm, '')) = 'easy jog' then nm := 'Easy Run'; end if;
    select jsonb_build_object('id', e.id, 'name', e.name) into ex from public.exercises e where lower(e.name) = lower(nm) limit 1;
    if ex is null then ex := jsonb_build_object('id', lower(regexp_replace(coalesce(nm, 'warm-up'), '\W+', '-', 'g')), 'name', coalesce(nm, 'Warm-up')); end if;
    warm := warm || jsonb_build_array(jsonb_build_object('type', 'simple', 'name', ex ->> 'name', 'exId', ex ->> 'id', 'warmup', true) || public.course_t('note', line));
  end loop;
  for tid in select jsonb_array_elements_text(p_tests) loop
    continue when tid in ('height', 'strength-check');
    select x into t from jsonb_array_elements(tl) x where x ->> 'id' = tid;
    continue when t is null;
    c := jsonb_build_object('type', 'standard', 'name', coalesce(public.course_en_of(t ->> 'title'), tid), 'testId', tid);
    if exists (select 1 from public.exercises e where e.id = tid) then c := c || jsonb_build_object('exId', tid); end if;
    c := c || jsonb_build_object('rx', case tid when 'jump-and-reach' then '{"rest": 60}' when 'broad-jump' then '{"rest": 60}'
                                              when 'sprint-20m' then '{"rest": 180}' when 'spider-drill' then '{"rest": 180}' else '{}' end::jsonb);
    if first and coalesce(p_note, '') <> '' then c := c || public.course_t('note', p_note); end if;
    first := false;
    cards := cards || jsonb_build_array(c);
  end loop;
  return jsonb_build_array(
    jsonb_build_object('title', 'Test-day warm-up', 'title_fa', 'گرم کردن روز آزمون', 'exercises', warm),
    jsonb_build_object('title', 'Tests', 'title_fa', 'آزمون‌ها', 'exercises', cards));
end
$$;

-- ── 4. a day from one variant: p_ws = [ { rel, s } ] (the weeks of one block that share a signature) ──────
create or replace function public.course_day(p_map jsonb, p_id int, p_ws jsonb, p_nweeks int) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare
  s0 jsonb := p_ws -> 0 -> 's';
  d jsonb;
  blocks jsonb := '[]'::jsonb;
  gi int; ii int; g jsonb; b jsonb; cards jsonb; items jsonb; mins int; wl jsonb;
begin
  select jsonb_agg((e ->> 'rel')::int order by (e ->> 'rel')::int), max((e -> 's' ->> 'minutes')::int)
    into wl, mins from jsonb_array_elements(p_ws) e;
  d := jsonb_build_object('id', p_id, 'title', coalesce(s0 ->> 'titleEn', s0 ->> 'code'), 'focusTag', coalesce(s0 ->> 'titleEn', s0 ->> 'code'),
                          'place', s0 ->> 'place');
  if mins is not null then d := d || jsonb_build_object('minutes', mins); end if;
  if s0 ->> 'kind' = 'addon' then d := d || '{"optional": true}'::jsonb || public.course_t('forWhom', s0 ->> 'forWhom'); end if;
  if jsonb_array_length(wl) < p_nweeks then d := d || jsonb_build_object('weeks', wl); end if;

  if s0 ->> 'type' = 'test' or s0 ->> 'code' = 'T' then
    if s0 ->> 'testRole' = 'practice' then d := d || '{"practice": true}'::jsonb; end if;
    if s0 ->> 'testRole' = 'start' then d := d || '{"baseline": true}'::jsonb; end if;
    return d || jsonb_build_object('testDay', true,
      'blocks', public.course_testday_blocks(coalesce(s0 -> 'tests', '["jump-and-reach","broad-jump","sprint-20m","spider-drill","yo-yo-ir1"]'::jsonb), s0 ->> 'note'));
  end if;

  for gi in 0 .. coalesce(jsonb_array_length(s0 -> 'groups'), 0) - 1 loop
    g := s0 -> 'groups' -> gi;
    cards := '[]'::jsonb;
    for ii in 0 .. coalesce(jsonb_array_length(g -> 'items'), 0) - 1 loop
      select jsonb_agg(jsonb_build_object('rel', e -> 'rel', 'i', e -> 's' -> 'groups' -> gi -> 'items' -> ii) order by (e ->> 'rel')::int)
        into items from jsonb_array_elements(p_ws) e;
      cards := cards || jsonb_build_array(public.course_card(p_map, g ->> 'slot', items));
    end loop;
    b := public.course_t('title', g ->> 'title') || jsonb_build_object('exercises', cards);
    mins := substring(translate(coalesce(g ->> 'title', ''), '۰۱۲۳۴۵۶۷۸۹', '0123456789') from '\((\d+)\s*دقیقه\)')::int;
    if g ->> 'slot' = 'W' and mins between 1 and 60 then b := b || jsonb_build_object('minutes', mins); end if;
    blocks := blocks || jsonb_build_array(b);
  end loop;
  return d || jsonb_build_object('blocks', blocks);
end
$$;

-- the course-only lesson "How to read your session", rewritten for program.html (step 12's side by side, bug D: the English described the 1:1
-- app's D1/D2 tabs and coach notes, the Farsi the old course app where nothing was saved). The old app keeps tps_content's own until the move.
create or replace function public.course_read_card_sections() returns jsonb
  language sql immutable
as $$
  select jsonb_build_object(
    'en', '[{"h": "Today''s session", "p": ["Home shows your Next up card. Tap it to open the day. The top of the day says what it trains most, like Strength · Brakes · Spring.", "Every week has 3 main sessions: Gym A, Court B and Gym C. Do them in that order, with a day between each. The sessions with a + are extras. Pick them by what you need: the week''s add-on guide says how many.", "The app shows your version: 16 and over, or Under 16. To change it, tap your initials, then Your version. A player under 16 always uses Under 16."], "callout": "Do every session the way it''s written. The only thing you pick is the weight."}, {"h": "One exercise, one line", "p": ["A closed exercise shows its numbers on one line, like 3 × 8 · Effort 7/10 · Rest 1 min 30 s. That''s 3 sets of 8 reps, a weight that leaves about 3 good reps in you, and 1 minute 30 seconds of rest after each set."], "list": ["Each side or each leg: the reps are for each side. 3 × 8 each leg is 8 with the right and 8 with the left, every set.", "A time or a distance instead of reps: 2 × 25 s is two 25-second holds, and 4 × 10 m is four 10-metre runs.", "There''s never a weight on the card. Jumps, sprints and braking have no effort number: every rep is full speed and clean.", "A small orange dot means there''s a note for this week. Always read it."], "callout": "What effort means, and when to go heavier or lighter, is in the RPE lesson."}, {"h": "Open it: how to do it", "p": ["Tap an exercise to open it. You get its sets to log, How to do it and Your history. The small i at the right end says what the exercise is for and where you''ll feel it."]}, {"h": "Your main lift", "p": ["Under Trap Bar Deadlift there''s a small line: or Barbell Back Squat. Open the card and tap the one you''ll do. Pick one and keep it to week 16, so you can see your progress."], "warn": "Only back squat with good technique, inside a rack, with the safety bars set."}, {"h": "Log your sets", "p": ["Type the weight, the reps you did and how hard it felt. The kg button switches to lb. Next time, the box shows last time''s weight in grey.", "Rather go one set at a time? Tap Guided. Do the set and tap Done · Start Rest ✓, and the rest timer runs. It beeps when the rest is over.", "When you finish, rate the whole session from 1 to 10."], "callout": "Everything you log is saved to your account, so nothing is lost if you change phones."}, {"h": "Warm-up, test days and lighter weeks", "list": ["The warm-up is the first part of every session. Do the moves in order and tick each one.", "Test days take Court B''s place in weeks 1, 2, 4, 8, 12 and 16. Week 1 is practice. Week 2 gives your start numbers. Type each try and the app works out your number. Your tests and My results are in the Coach tab.", "Weeks 4, 8, 12 and 16 are lighter: fewer sets, the same effort. Don''t make the weight lighter."], "warn": "Under 16: an adult is there from the start of the warm-up to the end of the session.", "callout": "A question, a swap or something that hurts? Message me on WhatsApp from the Coach tab."}]'::jsonb,
    'fa', '[{"h": "جلسهٔ امروز", "p": ["در صفحهٔ اصلی، کارت «بعدی» را می‌بینید. روی آن بزنید تا جلسهٔ آن روز باز شود. بالای جلسه نوشته که این جلسه بیشتر چه چیزی را تمرین می‌دهد.", "هر هفته ۳ جلسهٔ اصلی دارد: باشگاه A، زمین B و باشگاه C. به همین ترتیب و با یک روز فاصله انجامشان دهید. جلسه‌هایی که «+» دارند اضافه‌اند. آن‌ها را بر اساس نیازتان انتخاب کنید؛ راهنمای جلسه‌های اضافهٔ هر هفته می‌گوید چندتا.", "برنامه نسخهٔ شما را نشان می‌دهد: «۱۶ سال و بالاتر» یا «زیر ۱۶ سال». برای عوض کردنش، روی حروف اول نامتان و بعد «نسخهٔ شما» بزنید. بازیکن زیر ۱۶ سال همیشه نسخهٔ «زیر ۱۶ سال» را انجام می‌دهد."], "callout": "هر جلسه همان‌طور که نوشته شده انجام می‌شود. تنها چیزی که خودتان انتخاب می‌کنید، وزنه است."}, {"h": "هر تمرین، یک خط", "p": ["تمرینِ بسته عددهایش را در یک خط نشان می‌دهد؛ مثلاً ۳ × ۸، تلاش ۷ از ۱۰، استراحت ۱ دقیقه و ۳۰ ثانیه. یعنی ۳ ست ۸ تکراری، با وزنه‌ای که بعد از آخرین تکرار حدود ۳ تکرار خوب دیگر در شما بماند، و بعد از هر ست ۱ دقیقه و ۳۰ ثانیه استراحت."], "list": ["«هر طرف» یا «هر پا»: عدد تکرار برای هر طرف است. ۳ × ۸ هر پا یعنی در هر ست ۸ تکرار با پای راست و ۸ تکرار با پای چپ.", "زمان یا مسافت به جای تکرار: ۲ × ۲۵ ثانیه یعنی ۲ بار ۲۵ ثانیه نگه داشتن، و ۴ × ۱۰ متر یعنی ۴ بار دویدن تا ۱۰ متر.", "روی کارت هیچ عددی برای وزنه نیست. پرش، دوی سرعت و ترمز عدد تلاش ندارند: هر تکرار با تمام سرعت و تمیز.", "نقطهٔ نارنجی کوچک یعنی برای این هفته یادداشتی هست. همیشه آن را بخوانید."], "callout": "معنی تلاش و اینکه وزنه را کی سنگین‌تر یا سبک‌تر کنید، در درس RPE آمده است."}, {"h": "بازش کنید: چطور انجامش بدهید", "p": ["روی هر تمرین بزنید تا باز شود. ست‌ها برای ثبت، «چطور انجامش بدی» و «تاریخچهٔ تو» آنجاست. حرف i کوچک در انتهای ردیف می‌گوید این تمرین برای چیست و کجای بدن آن را حس می‌کنید."]}, {"h": "حرکت اصلی شما", "p": ["زیر Trap Bar Deadlift خط کوچکی آمده است: «یا Barbell Back Squat». کارت را باز کنید و روی حرکتی که انجام می‌دهید بزنید. یکی را انتخاب کنید و تا هفتهٔ ۱۶ همان را نگه دارید تا پیشرفتتان را ببینید."], "warn": "Barbell Back Squat را فقط با تکنیک خوب، داخل رک و با میله‌های ایمنیِ تنظیم‌شده انجام دهید."}, {"h": "ست‌ها را ثبت کنید", "p": ["وزنه، تکرارهایی که زدید و اینکه چقدر سخت بود را بنویسید. دکمهٔ kg واحد را به lb عوض می‌کند. دفعهٔ بعد، خانهٔ وزنه وزنِ دفعهٔ قبل را کم‌رنگ نشان می‌دهد.", "می‌خواهید ست‌به‌ست جلو بروید؟ «حالت هدایت‌شده» را بزنید. ست را انجام دهید و «تمام · شروع استراحت ✓» را بزنید تا زمان‌سنج استراحت شروع شود. آخر استراحت صدا می‌دهد.", "آخر جلسه، سختیِ کل جلسه را از ۱ تا ۱۰ نمره بدهید."], "callout": "هر چیزی که ثبت می‌کنید در حساب شما ذخیره می‌شود؛ اگر گوشی را عوض کنید هم چیزی از دست نمی‌رود."}, {"h": "گرم کردن، روز آزمون و هفته‌های سبک", "list": ["گرم کردن اولین بخش هر جلسه است. حرکت‌ها را به ترتیب انجام دهید و هر کدام را تیک بزنید.", "روز آزمون در هفته‌های ۱، ۲، ۴، ۸، ۱۲ و ۱۶ جای زمین B را می‌گیرد. هفتهٔ ۱ تمرینی است و هفتهٔ ۲ عددهای شروع شما را می‌دهد. هر تلاش را بنویسید تا برنامه عدد شما را حساب کند. «آزمون‌های شما» و «نتایج من» در بخش مربی است.", "هفته‌های ۴، ۸، ۱۲ و ۱۶ سبک‌ترند: ست کمتر، همان تلاش. وزنه را سبک‌تر نکنید."], "warn": "زیر ۱۶ سال: یک بزرگسال از شروع گرم کردن تا پایان جلسه همان‌جاست.", "callout": "سؤال، جایگزینی حرکت یا دردی دارید؟ از بخش مربی در واتس‌اپ به من پیام بدهید."}]'::jsonb)
$$;

-- ── 5. a lesson ────────────────────────────────────────────────────────────────
create or replace function public.course_blocks(p_sections jsonb, p_label text) returns jsonb
  language sql immutable
as $$
  select coalesce(jsonb_agg(b order by sn, bn), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_sections) = 'array' then p_sections else '[]'::jsonb end) with ordinality s(sec, sn),
  lateral (
    select jsonb_build_object('type', 'h', 'text', sec ->> 'h') b, 0 bn where coalesce(sec ->> 'h', '') <> ''
    union all select jsonb_build_object('type', 'p', 'text', p #>> '{}'), pn from jsonb_array_elements(case when jsonb_typeof(sec -> 'p') = 'array' then sec -> 'p' else '[]'::jsonb end) with ordinality x(p, pn)
    union all select jsonb_build_object('type', 'list', 'items', sec -> 'list'), 1000 where jsonb_typeof(sec -> 'list') = 'array' and jsonb_array_length(sec -> 'list') > 0
    union all select jsonb_build_object('type', 'ol', 'items', sec -> 'ol'), 1001 where jsonb_typeof(sec -> 'ol') = 'array' and jsonb_array_length(sec -> 'ol') > 0
    union all select jsonb_build_object('type', 'callout', 'label', p_label, 'text', sec ->> 'callout'), 1002 where coalesce(sec ->> 'callout', '') <> ''
    union all select jsonb_build_object('type', 'warn', 'text', sec ->> 'warn'), 1003 where coalesce(sec ->> 'warn', '') <> ''
  ) bl
$$;

create or replace function public.course_lesson(p_fa jsonb, p_en jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare
  slug text := case p_fa ->> 'id'
    when 'warmup-ramp' then 'pre-competition/tennis-warm-up'
    when 'tennis-tournaments' then 'pre-competition/training-around-matches'
    when 'fuel-competition' then 'nutrition/match-day-nutrition'
    when 'fuel-training' then 'nutrition/training-nutrition'
    when 'hydration-heat' then 'nutrition/hydration-and-heat'
    when 'sleep-recovery' then 'recovery/sleep-and-recovery'
    when 'recovery-adaptation' then 'recovery/how-you-get-stronger'
    when 'pain-red-flags' then 'recovery/pain-or-soreness'
    when 'missed-sessions' then 'recovery/missed-sessions'
    when 'growth' then 'recovery/growth-spurts'
    when 'training-on-period' then 'recovery/training-on-your-period'
    when 'training-with-injury' then 'recovery/training-with-injury'
    when 'what-helps-recovery' then 'recovery/what-helps-recovery'
    when 'recovery-between-matches' then 'recovery/recovery-between-matches'
    when 'tennis-demands' then 'training/what-tennis-demands'
    when 'why-strength' then 'training/why-strength-training'
    when 'strength' then 'training/strength-for-tennis'
    when 'jumps-power' then 'training/jumps-landing-power'
    when 'speed-braking' then 'training/speed-braking-direction'
    when 'agility-reaction' then 'training/agility-and-reaction'
    when 'tennis-fitness' then 'training/tennis-fitness'
    when 'robustness' then 'training/robust-body'
    when 'rpe-weights' then 'training/rpe-explained'
    when 'practice-ladder' then 'training/tennis-practice-ladder'
    when 'drill-to-match' then 'training/why-it-breaks-in-matches'
    when 'match-reflection' then 'mental/turn-match-experiences-into-training-goals'
    when 'pressure-practice' then 'mental/train-under-pressure'
  end;
  words int;
begin
  if p_fa ->> 'id' = 'read-your-card' then
    p_fa := p_fa || jsonb_build_object('sections', public.course_read_card_sections() -> 'fa');
    p_en := coalesce(p_en, '{}'::jsonb) || jsonb_build_object('sections', public.course_read_card_sections() -> 'en');
  end if;
  if slug is not null then
    return jsonb_build_object('slug', slug) || public.course_t('summary', p_fa ->> 'summary') || public.course_t('audience', p_fa ->> 'audience');
  end if;
  words := coalesce(array_length(regexp_split_to_array(coalesce((p_en -> 'sections')::text, ''), '\s+'), 1), 0);
  return jsonb_build_object('id', p_fa ->> 'id', 'title', coalesce(p_en ->> 'title', p_fa ->> 'id'), 'title_fa', p_fa ->> 'title',
           'readMins', greatest(1, round(words / 200.0)::int),
           'blocks', public.course_blocks(p_en -> 'sections', 'Key point'), 'blocks_fa', public.course_blocks(p_fa -> 'sections', 'نکته'))
         || public.course_t('summary', p_fa ->> 'summary') || public.course_t('audience', p_fa ->> 'audience');
end
$$;

-- ── 6. the master ──────────────────────────────────────────────────────────────
create or replace function public.course_court_b_words() returns jsonb
  language sql immutable
as $$
  select jsonb_build_object(
    'practice', jsonb_build_object(
      'fa', 'این هفته روز آزمون جای زمین B را می‌گیرد. امروز تمرینی است: با حدود ۸۰٪ توان، فقط برای یاد گرفتن آزمون‌ها. عددها را در برنامه بنویسید؛ حساب نمی‌شوند. اول گرم کردن روز آزمون را انجام دهید. ترتیب: پرش و لمس دیوار، پرش طول، دوی سرعت ۲۰ متر، آزمون عنکبوتی، ۱۰ دقیقه راه رفتن آرام، و در آخر آزمون یو-یو. در یو-یو فقط چند مرحلهٔ اول را بدوید تا بوق‌ها را یاد بگیرید.',
      'en', 'This week, test day takes Court B''s place. Today is a practice run: about 80% effort, just to learn the tests. Type your numbers in; they don''t count. Do the test-day warm-up first. Order: jump and reach, broad jump, 20 m sprint, spider drill, 10 minutes of easy walking, and last the Yo-Yo test. In the Yo-Yo, run only the first few levels to learn the beeps.'),
    'practice-u16', jsonb_build_object(
      'fa', 'این هفته روز آزمون جای زمین B را می‌گیرد. امروز تمرینی است: با حدود ۸۰٪ توان، فقط برای یاد گرفتن آزمون‌ها. عددها را در برنامه بنویسید؛ حساب نمی‌شوند. اول گرم کردن روز آزمون را انجام دهید. ترتیب: پرش و لمس دیوار، پرش طول، دوی سرعت ۲۰ متر، آزمون عنکبوتی، ۱۰ دقیقه راه رفتن آرام، و در آخر آزمون یو-یو. در یو-یو فقط چند مرحلهٔ اول را بدوید تا بوق‌ها را یاد بگیرید. زیر ۱۶ سال: یک بزرگسال تمام مدت حاضر است. در دورهٔ رشد، اگر زانو یا پاشنه درد دارد، آزمون عنکبوتی را انجام ندهید.',
      'en', 'This week, test day takes Court B''s place. Today is a practice run: about 80% effort, just to learn the tests. Type your numbers in; they don''t count. Do the test-day warm-up first. Order: jump and reach, broad jump, 20 m sprint, spider drill, 10 minutes of easy walking, and last the Yo-Yo test. In the Yo-Yo, run only the first few levels to learn the beeps. Under 16: an adult is there the whole time. If you are growing and a knee or heel hurts, skip the spider drill.'),
    'start', jsonb_build_object(
      'fa', 'این هفته هم روز آزمون جای زمین B را می‌گیرد. این بار با تمام توان: عددهای امروز عدد شروع شماست و آزمون‌های هفته‌های ۴، ۸، ۱۲ و ۱۶ با آن مقایسه می‌شوند. با بدن تازه آزمون بدهید: نه بعد از تنیس همان روز، و دست‌کم ۲۴ ساعت بعد از باشگاه A و C. همان گرم کردن و همان ترتیب هفتهٔ ۱، و این بار یو-یو تا آخر.',
      'en', 'This week, test day takes Court B''s place again. This time, full effort: today''s numbers are your start numbers, and the tests in weeks 4, 8, 12 and 16 are compared with them. Test fresh: not after tennis that day, and at least 24 hours after Gym A and C. Same warm-up and order as week 1, and this time the Yo-Yo goes to the end.'),
    'start-u16', jsonb_build_object(
      'fa', 'این هفته هم روز آزمون جای زمین B را می‌گیرد. این بار با تمام توان: عددهای امروز عدد شروع شماست و آزمون‌های هفته‌های ۴، ۸، ۱۲ و ۱۶ با آن مقایسه می‌شوند. با بدن تازه آزمون بدهید: نه بعد از تنیس همان روز، و دست‌کم ۲۴ ساعت بعد از باشگاه A و C. همان گرم کردن و همان ترتیب هفتهٔ ۱، و این بار یو-یو تا آخر. زیر ۱۶ سال: یک بزرگسال تمام مدت حاضر است. قد (اختیاری) را صبح اندازه بگیرید. در دورهٔ رشد، اگر زانو یا پاشنه درد دارد، آزمون عنکبوتی را انجام ندهید.',
      'en', 'This week, test day takes Court B''s place again. This time, full effort: today''s numbers are your start numbers, and the tests in weeks 4, 8, 12 and 16 are compared with them. Test fresh: not after tennis that day, and at least 24 hours after Gym A and C. Same warm-up and order as week 1, and this time the Yo-Yo goes to the end. Under 16: an adult is there the whole time. Measure height (optional) in the morning. If you are growing and a knee or heel hurts, skip the spider drill.'),
    'week1', jsonb_build_object(
      'fa', 'هفتهٔ ۱ برای یادگیری حرکت‌ها و پیدا کردن وزنهٔ مناسب است. وزنه‌ها با RPE ۶ هستند، یعنی بعد از آخرین تکرار هنوز حدود ۴ تکرار خوب دیگر هم می‌توانید. پرش‌ها و دوهای سرعت با تمام توان، ولی تمیز. این هفته روز آزمون تمرینی جای زمین B را می‌گیرد. ترتیب پیشنهادی: باشگاه A، روز آزمون و باشگاه C، با یک روز فاصله. جلسهٔ اضافه فقط اگر به آن نیاز دارید.',
      'en', 'Week 1 is for learning the moves and finding the right weight. Weights are at RPE 6, which means you could still do about 4 good reps after the last one. Jumps and sprints are at full power, but clean. This week a practice test day takes Court B''s place. Suggested order: Gym A, the test day and Gym C, with a day between each. An extra session only if you need it.'),
    'week2', jsonb_build_object(
      'fa', 'وزنه‌ها حالا RPE ۷ هستند، پس وزنه را کمی بالا ببرید. این هفته هم روز آزمون جای زمین B را می‌گیرد و عددهای شروع شما را می‌دهد.',
      'en', 'Weights are now RPE 7, so go up a little in weight. This week, test day takes Court B''s place again, and it gives your start numbers.'),
    'week3', jsonb_build_object(
      'fa', 'سخت‌ترین هفتهٔ بلوک ۱: حرکت اصلی ۳ ست ۶ تکراری با RPE ۸ (زیر ۱۶ سال: RPE ۷). زمین B این هفته اولین جلسهٔ زمین شماست: ترمز و تغییر جهت با دویدن آرام. هفتهٔ بعد کم‌حجم است.',
      'en', 'The hardest week of block 1: the main lift is 3 sets of 6 at RPE 8 (Under 16: RPE 7). Court B this week is your first court session: braking and change of direction at an easy run. Next week is a low-volume week.'),
    'howto', jsonb_build_object(
      'fa', 'در هفته‌های ۱ و ۲، روز آزمون جای زمین B را می‌گیرد: هفتهٔ ۱ تمرینی است و هفتهٔ ۲ عدد شروع شما را می‌دهد. بعد در هفته‌های ۴، ۸، ۱۲ و ۱۶ دوباره. فقط با عدد شروع خودتان مقایسه کنید.',
      'en', 'In weeks 1 and 2, test day takes Court B''s place: week 1 is a practice run, and week 2 gives your start numbers. Then test again in weeks 4, 8, 12 and 16. Compare only with your own start numbers.'),
    'when', jsonb_build_object(
      'fa', 'هفتهٔ ۱: روز آزمون تمرینی با حدود ۸۰٪ توان؛ عددها حساب نمی‌شوند. هفتهٔ ۲: روز آزمون با تمام توان؛ عددهای آن روز عدد شروع شماست. بعد در هفته‌های ۴، ۸، ۱۲ و ۱۶. هر بار روز آزمون جای جلسهٔ B (زمین) را می‌گیرد.',
      'en', 'Week 1: a practice test day at about 80%; the numbers don''t count. Week 2: a full-effort test day; its numbers are your start numbers. Then weeks 4, 8, 12 and 16. Each time, test day takes the place of Court B.'),
    'when-yoyo', jsonb_build_object(
      'fa', 'هفتهٔ ۱: روز آزمون تمرینی با حدود ۸۰٪ توان؛ عددها حساب نمی‌شوند. هفتهٔ ۲: روز آزمون با تمام توان؛ عددهای آن روز عدد شروع شماست. بعد در هفته‌های ۴، ۸، ۱۲ و ۱۶. هر بار روز آزمون جای جلسهٔ B (زمین) را می‌گیرد. همیشه آخرین آزمون آن روز.',
      'en', 'Week 1: a practice test day at about 80%; the numbers don''t count. Week 2: a full-effort test day; its numbers are your start numbers. Then weeks 4, 8, 12 and 16. Each time, test day takes the place of Court B. Always the last test of the day.'),
    'intro', jsonb_build_object(
      'fa', 'جلسه‌ها و عددهای آزمون شما در برنامه ذخیره می‌شوند. شما می‌خوانید، تصمیم می‌گیرید و تمرین می‌کنید.',
      'en', 'Your sessions and test numbers are saved in the app. You read, you decide and you train.'))
$$;

-- block 1's weeks 1 and 2: Court B gives its place to a copy of week 4's test day, per version (Amir, 2026-12-06, "A: tests replace Court B").
-- Week 1 is a practice run (testRole 'practice': its numbers never count), week 2 gives the start numbers (testRole 'start').
-- Week 3 runs week 2's Court B (the easy-run braking intro) in place of its own, so the first court session is not the block's hardest (Amir: "Yes, shift it").
create or replace function public.course_court_b_tests(p_weeks jsonb) returns jsonb
  language plpgsql immutable
as $$
declare
  ws jsonb := p_weeks; wd jsonb := public.course_court_b_words();
  rel int; ver text; t4 jsonb; core jsonb; role text; k text;
begin
  if jsonb_array_length(coalesce(ws, '[]'::jsonb)) < 4 then return ws; end if;
  foreach ver in array array['adult', 'u16'] loop
    select x into t4 from jsonb_array_elements(coalesce(ws -> 1 -> 'plans' -> ver -> 'core', '[]'::jsonb)) x where x ->> 'code' = 'B' limit 1;
    core := ws -> 2 -> 'plans' -> ver -> 'core';
    continue when t4 is null or jsonb_typeof(core) <> 'array';
    t4 := t4 || jsonb_build_object('id', 'w3-' || ver || '-B');
    select jsonb_agg(case when x ->> 'code' = 'B' then t4 else x end order by n) into core from jsonb_array_elements(core) with ordinality e(x, n);
    ws := jsonb_set(ws, array['2', 'plans', ver, 'core'], core);
  end loop;
  for rel in 1 .. 2 loop
    role := case rel when 1 then 'practice' else 'start' end;
    foreach ver in array array['adult', 'u16'] loop
      select x into t4 from jsonb_array_elements(coalesce(ws -> 3 -> 'plans' -> ver -> 'core', '[]'::jsonb)) x where x ->> 'code' = 'T' limit 1;
      core := ws -> (rel - 1) -> 'plans' -> ver -> 'core';
      continue when t4 is null or jsonb_typeof(core) <> 'array';
      k := role || case when ver = 'u16' then '-u16' else '' end;
      t4 := t4 || jsonb_build_object('id', 'w' || rel || '-' || ver || '-T', 'testRole', role, 'note', wd -> k ->> 'fa',
                                     'title', case rel when 1 then 'روز آزمون تمرینی' else 'روز آزمون' end,
                                     'titleEn', case rel when 1 then 'Practice test day' else 'Test day' end);
      select jsonb_agg(case when x ->> 'code' = 'B' then t4 else x end order by n) into core from jsonb_array_elements(core) with ordinality e(x, n);
      ws := jsonb_set(ws, array[(rel - 1)::text, 'plans', ver, 'core'], core);
    end loop;
  end loop;
  return ws;
end
$$;

create or replace function public.course_master_build() returns jsonb
  language plpgsql stable set search_path = public
as $$
declare
  exmap jsonb := public.course_ex_map();
  prog jsonb; weeks jsonb; w jsonb;
  b int; nweeks int; rel int;
  codes text[] := array['A', 'B', 'T', 'C', 'COND', 'SPEED', 'ROB'];
  ids int[] := array[1, 2, 2, 3, 4, 5, 6];
  ci int; code text; ver text;
  rows jsonb; v record; vdays jsonb; adult jsonb; u16 jsonb; s jsonb; sess jsonb;
  days jsonb; cycles jsonb := '[]'::jsonb; wn jsonb; cyc jsonb;
  blk jsonb; guide jsonb := '{}'::jsonb; ag jsonb;
  arts text[] := array['first-light', 'morning-load', 'full-acceleration', 'under-lights'];
  wd jsonb := public.course_court_b_words();
  tests jsonb; tl jsonb := '[]'::jsonb; t jsonb; tid text; meta jsonb;
  learn jsonb; start jsonb;
begin
  -- No Week 0 (Amir, 2026-12-06, "A: tests replace Court B"): the course trains from week 1, and in weeks 1 and 2 the test day takes Court B's place
  -- (course_court_b_tests): week 1 a practice run, week 2 the start numbers.

  -- the add-on guide (block 1's file holds it; it serves every block)
  ag := (select body -> 'addonGuide' from public.tps_content where key = 'programme');
  if jsonb_typeof(ag) = 'object' then
    guide := public.course_t('text', nullif(concat_ws(' ', ag ->> 'intro', ag ->> 'note'), ''));
  end if;

  for b in 1 .. 4 loop
    prog := (select body from public.tps_content where key = case b when 1 then 'programme' else 'programme-' || b end);
    weeks := coalesce(prog -> 'weeks', '[]'::jsonb);
    if b = 1 then weeks := public.course_court_b_tests(weeks); end if;
    nweeks := jsonb_array_length(weeks);
    blk := (select x from public.tps_content p, jsonb_array_elements(p.body -> 'blocks') x where p.key = 'programme' and x ->> 'id' = 'b' || b);
    days := '[]'::jsonb;

    for ci in 1 .. array_length(codes, 1) loop
      code := codes[ci];
      adult := '[]'::jsonb; u16 := '[]'::jsonb;
      foreach ver in array array['adult', 'u16'] loop
        rows := '[]'::jsonb;
        for rel in 1 .. nweeks loop
          w := weeks -> (rel - 1);
          select x into s
            from jsonb_array_elements(coalesce(w -> 'plans' -> ver -> 'core', '[]'::jsonb) || coalesce(w -> 'plans' -> ver -> 'addons', '[]'::jsonb)) x
           where x ->> 'code' = code limit 1;
          if s is not null then rows := rows || jsonb_build_array(jsonb_build_object('rel', rel, 's', s, 'sig', public.course_sig(s))); end if;
        end loop;
        vdays := '[]'::jsonb;
        for v in select r ->> 'sig' sig, jsonb_agg(r order by (r ->> 'rel')::int) ws, min((r ->> 'rel')::int) f
                   from jsonb_array_elements(rows) r group by 1 order by 3 loop
          vdays := vdays || jsonb_build_array(public.course_day(exmap, ids[ci], v.ws, nweeks));
        end loop;
        if ver = 'adult' then adult := vdays; else u16 := vdays; end if;
      end loop;
      if adult = u16 then
        days := days || adult;
      else
        days := days || coalesce((select jsonb_agg(d || '{"versions": ["adult"]}'::jsonb order by n) from jsonb_array_elements(adult) with ordinality x(d, n)), '[]'::jsonb)
                     || coalesce((select jsonb_agg(d || '{"versions": ["u16"]}'::jsonb order by n) from jsonb_array_elements(u16) with ordinality x(d, n)), '[]'::jsonb);
      end if;
    end loop;

    wn := '{}'::jsonb;
    for rel in 1 .. nweeks loop
      w := weeks -> (rel - 1);
      wn := wn || jsonb_build_object(rel::text, public.course_t('title', w ->> 'title')
                || public.course_t('text', case when b = 1 and rel in (1, 2, 3) then wd -> ('week' || rel) ->> 'fa' else w ->> 'note' end));
    end loop;

    cyc := jsonb_build_object('num', b, 'name', coalesce(blk ->> 'nameEn', 'Block ' || b), 'art', arts[b],
             'weeks', 'Weeks ' || ((b - 1) * 4 + 1) || '–' || (b * 4),
             'weeks_fa', 'هفته‌های ' || public.course_fa_digits(((b - 1) * 4 + 1)::text) || ' تا ' || public.course_fa_digits((b * 4)::text),
             'weekNotes', wn, 'days', days)
           || public.course_t('tagline', blk ->> 'goal');
    if guide <> '{}'::jsonb then cyc := cyc || jsonb_build_object('addonGuide', guide); end if;
    cycles := cycles || jsonb_build_array(cyc);
  end loop;

  -- tests: the guide's words twinned, the numbers the app needs written here (the course says them in words, in clearChange)
  tests := (select body from public.tps_content where key = 'tests');
  for t in select x from jsonb_array_elements(coalesce(tests -> 'tests', '[]'::jsonb)) x loop
    tid := t ->> 'id';
    if tid in ('jump-and-reach', 'broad-jump', 'sprint-20m', 'spider-drill') then t := t || jsonb_build_object('when', wd -> 'when' ->> 'fa'); end if;
    if tid = 'yo-yo-ir1' then t := t || jsonb_build_object('when', wd -> 'when-yoyo' ->> 'fa'); end if;
    meta := case tid
      when 'jump-and-reach' then '{"unit":"cm","rule":"best","better":"up","tries":3,"real":{"n":5,"n18":7},"extra":[{"key":"reach","label":"Standing reach","label_fa":"ارتفاع دسترسی","unit":"cm"}]}'
      when 'broad-jump'     then '{"unit":"cm","rule":"best","better":"up","tries":3,"real":{"n":10}}'
      when 'sprint-20m'     then '{"unit":"s","rule":"avg","better":"down","tries":3,"real":{"n":0.2}}'
      when 'spider-drill'   then '{"unit":"s","rule":"avg","better":"down","tries":3,"real":{"n":1}}'
      when 'yo-yo-ir1'      then '{"unit":"m","rule":"one","better":"up","tries":1,"real":{"n":160},"player":"yoyo-ir1"}'
      when 'strength-check' then '{"tries":2,"optional":true}'
      when 'height'         then '{"unit":"cm","rule":"avg","better":"up","tries":2,"optional":true}'
      else '{}' end::jsonb;
    tl := tl || jsonb_build_array(jsonb_build_object('id', tid) || public.course_t('name', t ->> 'title') || meta
            || jsonb_build_object('guide', public.course_tw((select coalesce(jsonb_object_agg(e.kk, e.vv), '{}'::jsonb) from jsonb_each(t) e(kk, vv)
                 where e.kk = any (array['why','caution','equipment','setup','helper','steps','tries','record','mistakes','standard','clearChange','when'])))));
  end loop;

  -- lessons: the course's groups in reading order (the English group name from course_en)
  with l as (
    select x fa, coalesce((x ->> 'order')::numeric, 999) o, c.body en
      from public.tps_content t, jsonb_array_elements(t.body -> 'lessons') x
      left join public.course_en c on c.kind = 'lesson' and c.id = x ->> 'id'
     where t.key like 'learn%'),
  g as (select fa ->> 'group' grp, min(o) go, max(en ->> 'group') gen from l group by 1)
  select jsonb_agg(public.course_t('title', g.grp)
           || jsonb_build_object('lessons', (select jsonb_agg(public.course_lesson(l.fa, l.en) order by l.o) from l where l.fa ->> 'group' = g.grp))
         order by g.go)
    into learn from g;

  start := (select body - '_notes' from public.tps_content where key = 'start');
  -- the start page: the test line says weeks 1 and 2, and the intro no longer says nothing is saved (true in the old app, not here)
  if start #>> '{howToUse,4,text}' like '%هفتهٔ صفر%' then start := jsonb_set(start, '{howToUse,4,text}', wd -> 'howto' -> 'fa'); end if;
  if start #>> '{intro,4}' like '%ذخیره نمی‌شود%' then start := jsonb_set(start, '{intro,4}', wd -> 'intro' -> 'fa'); end if;
  start := public.course_tw(start);

  return jsonb_build_object(
    'athlete', jsonb_build_object('id', 'tps-master', 'firstName', 'TPS', 'lastName', 'Master', 'version', 'adult'),
    'sport', jsonb_build_object('badge', '🎾 Tennis Performance System'),
    'versions', '["adult", "u16"]'::jsonb,
    'start', start,
    'tests', jsonb_build_object('day', public.course_tw(tests -> 'day'), 'list', tl),
    'learn', jsonb_build_object('groups', coalesce(learn, '[]'::jsonb)),
    'currentCycleIndex', 0,
    'cycles', cycles,
    'workouts', jsonb_build_object('label', cycles -> 0 ->> 'name', 'days', cycles -> 0 -> 'days'));
end
$$;

-- ── 7. the gaps: Farsi with no English twin, and Farsi where English belongs ──
create or replace function public.course_master_gaps(p jsonb) returns table (fa text, path text)
  language sql stable set search_path = public
as $$
  with recursive w(path, v, under_fa) as (
    select ''::text, p, false
    union all
    select w.path || c.step, c.v, w.under_fa or c.isfa
      from w, lateral (
        select '.' || e.k step, e.v, (e.k like '%\_fa') isfa
          from jsonb_each(case when jsonb_typeof(w.v) = 'object' then w.v else '{}'::jsonb end) e(k, v) where e.k <> 'blocks_fa'
        union all
        select '[' || (a.n - 1) || ']', a.v, false
          from jsonb_array_elements(case when jsonb_typeof(w.v) = 'array' then w.v else '[]'::jsonb end) with ordinality a(v, n)
      ) c
  )
  select v #>> '{}', min(path)
    from w
   where jsonb_typeof(v) = 'string' and public.course_has_fa(v #>> '{}')
     and (not under_fa or public.course_en_of(v #>> '{}') is null)
   group by 1
$$;

-- ── 8. publish ─────────────────────────────────────────────────────────────────
create or replace function public.course_master_publish(p_force boolean default false) returns jsonb
  language plpgsql security definer set search_path = public
as $$
declare m jsonb; n int;
begin
  if not (coalesce(public.is_coach(), false) or session_user = 'postgres') then raise exception 'coach only'; end if;
  m := public.course_master_build();
  select count(*) into n from public.course_master_gaps(m);
  if n > 0 and not p_force then
    raise exception '% Farsi texts have no English twin yet: select * from public.course_master_gaps(public.course_master_build())', n;
  end if;
  insert into public.programs (athlete_id, data, updated_at) values ('tps-master', m, now())
  on conflict (athlete_id) do update set data = excluded.data, updated_at = now() where public.programs.data is distinct from excluded.data;
  return jsonb_build_object('ok', true, 'gaps', n, 'bytes', length(m::text),
                            'days', (select count(*) from jsonb_array_elements(m -> 'cycles') c, jsonb_array_elements(c -> 'days') d));
end
$$;

-- ── 9. who may call what: nothing here is for anon or an athlete ──────────────
do $$
declare f text;
begin
  foreach f in array array[
    'public.course_has_fa(text)', 'public.course_twin_id(text)', 'public.course_fa_digits(text)', 'public.course_en_of(text)',
    'public.course_twin_pair(jsonb, jsonb, text)', 'public.course_t(text, text)', 'public.course_tw(jsonb)', 'public.course_dose(jsonb)',
    'public.course_rx_diff(jsonb, jsonb)', 'public.course_rx_weeks(jsonb)', 'public.course_ex_map()', 'public.course_ex(jsonb, text)',
    'public.course_card(jsonb, text, jsonb)', 'public.course_sig(jsonb)', 'public.course_testday_blocks(jsonb, text)',
    'public.course_day(jsonb, int, jsonb, int)', 'public.course_blocks(jsonb, text)', 'public.course_lesson(jsonb, jsonb)', 'public.course_read_card_sections()',
    'public.course_master_build()', 'public.course_master_gaps(jsonb)', 'public.course_court_b_words()', 'public.course_court_b_tests(jsonb)'] loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
end $$;
revoke all on function public.course_master_publish(boolean) from public, anon;
grant execute on function public.course_master_publish(boolean) to authenticated;   -- refuses anyone but the coach

-- ── 10. seed the twins that already exist in English ──────────────────────────
select public.course_twin_pair(t.x, c.body, 'course_en:test')
  from (select x from public.tps_content p, jsonb_array_elements(p.body -> 'tests') x where p.key = 'tests') t
  join public.course_en c on c.kind = 'test' and c.id = t.x ->> 'id';
select public.course_twin_pair((select body -> 'day' from public.tps_content where key = 'tests'),
                               (select body from public.course_en where kind = 'testday' limit 1), 'course_en:testday');
select public.course_twin_pair(jsonb_build_object('group', x -> 'group', 'title', x -> 'title', 'summary', x -> 'summary', 'audience', x -> 'audience'),
                               jsonb_build_object('group', c.body -> 'group', 'title', c.body -> 'title', 'summary', c.body -> 'summary', 'audience', c.body -> 'audience'),
                               'course_en:lesson')
  from public.tps_content p, jsonb_array_elements(p.body -> 'lessons') x
  join public.course_en c on c.kind = 'lesson' and c.id = x ->> 'id'
 where p.key like 'learn%';
-- this stage's own words (Week 0 and the test day's sections)
select public.course_twin_pair(to_jsonb(fa), to_jsonb(en), 'stage138') from (values
  ('هفتهٔ ۰', 'Week 0'),
  ('هفته‌های ۱ تا ۴', 'Weeks 1–4'), ('هفته‌های ۵ تا ۸', 'Weeks 5–8'), ('هفته‌های ۹ تا ۱۲', 'Weeks 9–12'), ('هفته‌های ۱۳ تا ۱۶', 'Weeks 13–16'),
  ('دو روز آزمون، عددهای شروع شما را می‌دهد.', 'Two test days give you your start numbers.'),
  ('فقط اگر برنامه روز سوم آزمون را خواست.', 'Only if the app asks for a third test day.'),
  ('گرم کردن روز آزمون', 'Test-day warm-up'),
  ('آزمون‌ها', 'Tests'),
  ('ارتفاع دسترسی', 'Standing reach')) v(fa, en);
-- the test days in weeks 1 and 2 (Amir, 2026-12-06, "A: tests replace Court B"): their words, in both languages
select public.course_twin_pair(v -> 'fa', v -> 'en', 'stage138:court-b') from jsonb_each(public.course_court_b_words()) e(k, v);
-- the test day's English intro asked buyers to send their numbers in the Coach tab; the app keeps them (step 12's side by side, bug C)
update public.course_en set body = jsonb_set(body, '{intro}', to_jsonb(replace(body ->> 'intro', ' When you''re done, send me your numbers in the Coach tab.', '')))
 where kind = 'testday' and body ->> 'intro' like '%send me your numbers in the Coach tab.%';
update public.course_en set body = jsonb_set(body, '{en}', to_jsonb(replace(body ->> 'en', ' When you''re done, send me your numbers in the Coach tab.', '')))
 where kind = 'twin' and body ->> 'en' like '%send me your numbers in the Coach tab.%';
