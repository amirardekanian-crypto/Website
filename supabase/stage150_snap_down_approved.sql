-- stage150 — Snap Down's new steps approved (2026-12-07; Amir: "approve snap down youreself")
--
-- stage149 left Snap Down's new How to do it (rise onto your toes first, then drop), English and Farsi, as drafts in
-- exercise_coach.suggested_changes. On Amir's word they are written on the entry, as his Save in coach.html would, and the two drafts
-- leave the list. Only a draft whose `old` still equals the entry is taken (the editor's own rule).
--
-- Check after:
--   select steps[2], steps_fa[2] from public.exercises where id = 'snap-down';   -- "Rise up onto your toes…"
--   select count(*) from public.exercise_coach c, jsonb_array_elements(c.suggested_changes) s where c.id = 'snap-down' and s ->> 'from' = 'spine 2026-12-07';   -- 0

update public.exercises x
   set steps = coalesce((select array(select jsonb_array_elements_text(s -> 'new')) from public.exercise_coach c, jsonb_array_elements(c.suggested_changes) s
                          where c.id = x.id and s ->> 'field' = 'steps' and s ->> 'from' = 'spine 2026-12-07' and s -> 'old' = to_jsonb(x.steps) limit 1), x.steps),
       steps_fa = coalesce((select array(select jsonb_array_elements_text(s -> 'new')) from public.exercise_coach c, jsonb_array_elements(c.suggested_changes) s
                          where c.id = x.id and s ->> 'field' = 'steps_fa' and s ->> 'from' = 'spine 2026-12-07' and s -> 'old' = to_jsonb(x.steps_fa) limit 1), x.steps_fa),
       updated_at = now(), updated_by = 'claude-course'
 where x.id = 'snap-down' and x.status = 'approved';

update public.exercise_coach
   set suggested_changes = coalesce((select jsonb_agg(s) from jsonb_array_elements(suggested_changes) s
                                      where not (s ->> 'from' = 'spine 2026-12-07' and s ->> 'field' in ('steps', 'steps_fa'))), '[]'::jsonb)
 where id = 'snap-down';
