-- stage141 — the under-16 tag on the Spine (2026-12-07, course move step 12)
--
-- Why: Amir, after stage140 carried the course's under-16 lines as text: a tag is better than a line under the exercise, "so it can
-- be used for everyone and later the exercises can be found by their tags". Three states, as the old course had them (Amir: "go on
-- with these states"): allowed, limited (allowed with one safety condition), no (not under 16; the line says what instead).
--
-- What:
--   1. public.exercises.u16 text: 'allowed' | 'limited' | 'no', null when nobody has said yet (an untagged entry is in no filter).
--   2. get_exercises() hands out 'u16' (everyone sees the tag); coach_save_spine() saves it (its column list, as stage134 did).
--   3. The 114 course exercises get their tag from the old course (tps_content exercises-1..5): «مجاز» allowed, «محدود» limited,
--      «زیر ۱۶ سال نه» / «جایگزین» no. Four "allowed" ones carry a real limit and are limited: step-off-landing (20 cm at most),
--      repeated-sprint and wide-ball-repeated-sprint (rest never under 30 s), turn-and-go (a walk first). 51 / 60 / 3.
--   4. The line (`teen` / `teen_fa`) is now only the condition, for limited and no: the tag says the rest, so the "Limited:" /
--      «محدود:» start goes, and an allowed entry has no line. The lines that spoke of the course itself (week 9, block 2 and 3,
--      "a week later than adults", "in this programme", "counts toward the session's jumps") are written for any athlete, because
--      the Spine is everyone's. The Farsi of those new lines is a draft until Amir has read it.
--   Every change is kept in spine_versions (exercises_version_trg).
--
-- Check after:
--   select u16, count(*) from public.exercises group by 1;   -- allowed 51, limited 60, no 3, null the rest
--   select count(*) from public.exercises where u16 = 'allowed' and (teen is not null or teen_fa is not null);   -- 0
--   select count(*) from public.exercises where u16 in ('limited','no') and (teen is null or teen_fa is null);   -- 0

-- ── 1. the column ─────────────────────────────────────────────────────────────
alter table public.exercises add column if not exists u16 text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'exercises_u16_check') then
    alter table public.exercises add constraint exercises_u16_check check (u16 in ('allowed', 'limited', 'no'));
  end if;
end $$;
comment on column public.exercises.u16 is 'stage141: the under-16 tag, allowed | limited | no (null: not said). teen / teen_fa hold the condition for limited and no.';

-- ── 2. what the apps read, what the editor saves ─────────────────────────────
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.get_exercises()'::regprocedure);
  if position('''u16''' in d) = 0 then
    d := replace(d, '''teen'', e.teen', '''teen'', e.teen, ''u16'', e.u16');
    if position('''u16''' in d) = 0 then raise exception 'stage141: get_exercises() has no ''teen'', e.teen to follow'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.coach_save_spine(text,jsonb,jsonb,jsonb,jsonb)'::regprocedure);
  if position('''u16''' in d) = 0 then
    d := replace(d, '''teen'',''teen_fa''];', '''teen'',''teen_fa'',''u16''];');
    if position('''u16''' in d) = 0 then raise exception 'stage141: coach_save_spine''s column list was not where stage134 left it'; end if;
    execute d;
  end if;
end;
$do$;

-- ── 3. the tag, from the old course ──────────────────────────────────────────
with src as (
  select e.value ->> 'spine' as id, btrim(e.value ->> 'u16') as u
    from public.tps_content t, jsonb_each(t.body -> 'exercises') e
   where t.key like 'exercises-%'
), tag as (
  select id, case
           when id in ('step-off-landing', 'repeated-sprint', 'wide-ball-repeated-sprint', 'turn-and-go') then 'limited'
           when u ~ '^(زیر ۱۶ سال نه|جایگزین)' then 'no'
           when u ~ '^محدود' then 'limited'
           when u ~ '^مجاز' then 'allowed'
         end as u16
    from src
)
update public.exercises x set u16 = tag.u16
  from tag where x.id = tag.id and tag.u16 is not null and x.u16 is distinct from tag.u16;

-- ── 4. the line is the condition only ────────────────────────────────────────
-- allowed: no line
update public.exercises set teen = null, teen_fa = null
 where u16 = 'allowed' and (teen is not null or teen_fa is not null);

-- limited and no: the start the tag now says goes ("Limited: ", «محدود: »), the first letter a capital
update public.exercises
   set teen = upper(left(regexp_replace(teen, '^(Limited|Allowed|Not under 16|Instead)[:.] *', ''), 1))
              || substr(regexp_replace(teen, '^(Limited|Allowed|Not under 16|Instead)[:.] *', ''), 2),
       teen_fa = regexp_replace(teen_fa, '^(محدود|مجاز|زیر ۱۶ سال نه|جایگزین)[:.] *', '')
 where u16 in ('limited', 'no')
   and (teen ~ '^(Limited|Allowed|Not under 16|Instead)[:.]' or teen_fa ~ '^(محدود|مجاز|زیر ۱۶ سال نه|جایگزین)[:.]');

-- the lines that spoke of the course, written for any athlete (Farsi: drafts until Amir has read them)
with w(id, teen, teen_fa) as (values
  ('box-drop', 'Use Step-Off Landing from 20 cm instead.', 'به جایش Step-Off Landing از ارتفاع ۲۰ سانتی‌متر.'),
  ('trap-bar-jump', 'No jumps with a weight under 16.', 'زیر ۱۶ سال پرش با وزنه نه.'),
  ('called-court-pattern', 'Use Two-Cue Court Reaction instead, with every cue at the split step.', 'به جایش Two-Cue Court Reaction، با همهٔ نشانه‌ها هنگام اسپلیت‌استپ.'),
  ('45-degree-cut', 'Build up the fast approach more slowly than an adult.', 'نزدیک شدن سریع را آهسته‌تر از یک بزرگسال بالا ببرید.'),
  ('shadow-court-pattern', 'Build up the fast approach more slowly than an adult.', 'نزدیک شدن سریع را آهسته‌تر از یک بزرگسال بالا ببرید.'),
  ('shuffle-to-sprint', 'Build up the fast approach more slowly than an adult.', 'نزدیک شدن سریع را آهسته‌تر از یک بزرگسال بالا ببرید.'),
  ('sprint-to-two-step-stop', 'Build up the fast approach more slowly than an adult.', 'نزدیک شدن سریع را آهسته‌تر از یک بزرگسال بالا ببرید.'),
  ('wide-ball-brake-and-recover', 'Build up the fast approach more slowly than an adult.', 'نزدیک شدن سریع را آهسته‌تر از یک بزرگسال بالا ببرید.'),
  ('turn-and-go', 'Start at a walk and an easy run, and add speed later.', 'اول با راه رفتن و دویدن آرام شروع کنید و سرعت را بعداً اضافه کنید.'),
  ('step-off-landing', '20 cm at most.', 'حداکثر ۲۰ سانتی‌متر.'),
  ('repeated-sprint', 'Rest is never under 30 seconds.', 'استراحت هیچ‌وقت کمتر از ۳۰ ثانیه نیست.'),
  ('wide-ball-repeated-sprint', 'Rest is never under 30 seconds.', 'استراحت هیچ‌وقت کمتر از ۳۰ ثانیه نیست.'),
  ('box-jump', 'A box of 30 cm at most, and always step down.', 'جعبه حداکثر ۳۰ سانتی‌متر، همیشه با قدم پایین آمدن.')
)
update public.exercises x set teen = w.teen, teen_fa = w.teen_fa
  from w where x.id = w.id and (x.teen is distinct from w.teen or x.teen_fa is distinct from w.teen_fa);
