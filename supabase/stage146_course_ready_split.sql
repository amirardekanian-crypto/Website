-- stage146 — the test day's list: conditions for everyone, one for under-16s, a note for juniors (2026-12-07, course move step 12; Amir: "fix all")
--
-- Why: the block-week walk found the ready list ("Only test today if all of these are true", a tick each) ends with two lines that are not conditions for
-- everyone: "Under 16: an adult is there the whole time." and "A junior in a growth spurt with knee or heel pain: skip the spider drill and the Yo-Yo
-- test, do the rest." An adult had to tick the first, and the second is an instruction, not something that is true or not.
--
-- What:
--   * A twin can say where its line belongs on the ready sheet: body.ready_for = 'u16' (a condition for the under-16 version only) or 'note' (a line
--     under the list, for everyone). The two twins are marked here by their English.
--   * public.course_master_split_ready(m): moves those lines out of tests.day.ready / ready_fa into tests.day.readyU16 / readyU16_fa and
--     readyJunior / readyJunior_fa (lists, the same Farsi and English, so every twin still matches). Nothing else changes.
--   * course_master_build() becomes the split of stage138's build, which is kept as course_master_build_core() (renamed, its body untouched).
--   * course_master_publish(), which syncs every buyer's copy. program.html shows readyU16 as ticks to the under-16 version only and readyJunior as a
--     line under the list (an older app copy, and the old course app, show the list as before).
--
-- Check after:
--   select data::jsonb #> '{tests,day,readyU16}', data::jsonb #> '{tests,day,readyJunior}', jsonb_array_length(data::jsonb #> '{tests,day,ready}')
--     from public.programs where athlete_id = 'tps-master';   -- one line, one line, 8

update public.course_en set body = body || '{"ready_for": "u16"}'::jsonb, updated_at = now()
 where kind = 'twin' and body ->> 'en' = 'Under 16: an adult is there the whole time.';
update public.course_en set body = body || '{"ready_for": "note"}'::jsonb, updated_at = now()
 where kind = 'twin' and body ->> 'en' like 'A junior in a growth spurt with knee or heel pain:%';

create or replace function public.course_master_split_ready(m jsonb) returns jsonb
  language plpgsql stable set search_path = public
as $$
declare d jsonb := m #> '{tests,day}'; en jsonb; fa jsonb; i int; tag text;
  keep jsonb := '[]'; keep_fa jsonb := '[]'; u jsonb := '[]'; u_fa jsonb := '[]'; n jsonb := '[]'; n_fa jsonb := '[]';
begin
  if d is null or jsonb_typeof(d -> 'ready_fa') is distinct from 'array' then return m; end if;
  en := coalesce(d -> 'ready', '[]'); fa := d -> 'ready_fa';
  for i in 0 .. jsonb_array_length(fa) - 1 loop
    tag := (select c.body ->> 'ready_for' from public.course_en c
             where c.kind = 'twin' and c.body ->> 'ready_for' is not null
               and (c.body ->> 'en' = en ->> i or coalesce(nullif(c.body ->> 'fa_app', ''), c.body ->> 'fa') = fa ->> i) limit 1);
    if tag = 'u16' then u := u || jsonb_build_array(en -> i); u_fa := u_fa || jsonb_build_array(fa -> i);
    elsif tag = 'note' then n := n || jsonb_build_array(en -> i); n_fa := n_fa || jsonb_build_array(fa -> i);
    else keep := keep || jsonb_build_array(en -> i); keep_fa := keep_fa || jsonb_build_array(fa -> i);
    end if;
  end loop;
  if u = '[]' and n = '[]' then return m; end if;
  d := d || jsonb_build_object('ready_fa', keep_fa) || case when d ? 'ready' then jsonb_build_object('ready', keep) else '{}' end;
  if u <> '[]' then d := d || jsonb_build_object('readyU16', u, 'readyU16_fa', u_fa); end if;
  if n <> '[]' then d := d || jsonb_build_object('readyJunior', n, 'readyJunior_fa', n_fa); end if;
  return jsonb_set(m, '{tests,day}', d);
end
$$;

do $$
begin
  if to_regprocedure('public.course_master_build_core()') is null then
    alter function public.course_master_build() rename to course_master_build_core;
  end if;
end
$$;

create or replace function public.course_master_build() returns jsonb
  language sql stable set search_path = public
as $$ select public.course_master_split_ready(public.course_master_build_core()) $$;

-- the same reach as stage138's build: the database owner and the service role only (course_master_publish is security definer)
revoke all on function public.course_master_build() from public, anon, authenticated;
revoke all on function public.course_master_split_ready(jsonb) from public, anon, authenticated;
grant execute on function public.course_master_build() to service_role;
grant execute on function public.course_master_split_ready(jsonb) to service_role;

select public.course_master_publish();
