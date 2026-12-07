-- stage149 — Snap Down in plain words (2026-12-07, course move step 12, the new-customer walk; Amir: "Yes, all nine")
--
-- Why: the walk read Snap Down's note "Landing practice: it does not count as jumps" as coach-speak, and its steps never say to rise up first,
-- yet step 3 says "land".
--
-- What:
--   * The course's three notes that end "Landing practice: it does not count as jumps." end "Landing practice. It is not one of your jumps."
--     (a twin's new English and fa_app, stage143's mechanism, by replace() on the course's own text). tps_content and the old course app change
--     in nothing. course_master_publish() syncs every buyer's copy.
--   * Snap Down's How to do it, English and Farsi, as DRAFTS on its coach-only half (exercise_coach.suggested_changes, stage43): the entry is
--     approved, so nothing changes on a phone until Amir saves the entry in coach.html → Exercises (the editor pre-fills the drafts).
--
-- Check after:
--   select count(*) from public.programs where athlete_id = 'tps-master' and data::text like '%It is not one of your jumps%';   -- 1
--   select jsonb_array_length(suggested_changes) from public.exercise_coach where id = 'snap-down';

update public.course_en
   set body = body || jsonb_build_object(
         'en', replace(body ->> 'en', 'Landing practice: it does not count as jumps.', 'Landing practice. It is not one of your jumps.'),
         'fa_app', replace(coalesce(nullif(body ->> 'fa_app', ''), body ->> 'fa'), 'تمرین فرود: جزو پرش‌ها شمرده نمی‌شود', 'تمرین فرود است، نه یکی از پرش‌های شما.')),
       updated_at = now()
 where kind = 'twin' and body ->> 'en' like '%Landing practice: it does not count as jumps.';

insert into public.exercise_coach (id, suggested_changes)
select x.id, jsonb_build_array(
  jsonb_build_object('field', 'steps', 'old', to_jsonb(x.steps), 'new', jsonb_build_array(
    'Stand on a non-slip floor, feet hip-width apart.',
    'Rise up onto your toes and lift your arms high above your head.',
    'Quickly drop your heels and sit your hips back into a quarter squat, arms swinging back.',
    'Land with your feet flat. Do not hop.',
    'Stay still until you are steady, then stand up and reset.'),
    'why', 'Say to rise up first, so "land" makes sense (the new-customer walk)', 'from', 'spine 2026-12-07', 'at', now()),
  jsonb_build_object('field', 'steps_fa', 'old', to_jsonb(x.steps_fa), 'new', jsonb_build_array(
    'روی زمین غیرلغزنده بایستید، پاها به عرض لگن.',
    'روی پنجهٔ پا بالا بروید و دست‌ها را بالای سر ببرید.',
    'سریع پاشنه‌ها را پایین بیاورید و لگن را تا یک چهارم اسکوات عقب ببرید، دست‌ها به عقب تاب می‌خورند.',
    'با کف پاهای کامل روی زمین فرود بیایید. نپرید.',
    'بی‌حرکت بمانید تا ثابت شوید، بعد بایستید و دوباره شروع کنید.'),
    'why', 'The Farsi of the new steps', 'from', 'spine 2026-12-07', 'at', now()))
from public.exercises x where x.id = 'snap-down' and x.status = 'approved'
on conflict (id) do update
   set suggested_changes = coalesce(public.exercise_coach.suggested_changes, '[]'::jsonb) || excluded.suggested_changes
 where not exists (select 1 from jsonb_array_elements(coalesce(public.exercise_coach.suggested_changes, '[]'::jsonb)) s
                    where s->>'field' = 'steps' and s->'new' = excluded.suggested_changes->0->'new');

select public.course_master_publish();
