-- stage147 — a move done in the warm-up is not repeated in the workout (2026-12-07, course move step 12; Amir: "if its in warmup it shouldnt be in the workout")
--
-- Why: the block-week walk found Pogo Jump twice in Build's Gym A: in the warm-up (one line of the warm-up list) and again as a card in
-- "Jumps and landing" (2 x 8 to 12). A search of the whole master (every cycle, day, version and week) found no other move in both a warm-up and a work
-- block, so this is the only one.
--
-- What: tps_content 'programme' (Build), weeks 1 to 4, both versions (adult, u16): the pogo-jump item leaves Gym A's second group (core[0].groups[1]);
-- the warm-up keeps its line. Removed by its id, so no course text is written here. `version` is re-hashed so the old course app reloads it,
-- then course_master_publish() rebuilds the master and the stage137 trigger syncs every buyer's copy. Both apps change: the old app reads the same row.
-- Left as it is: Snap Down stays the block's one card. Its note says it is a landing drill and does not count as a jump, so Build's Gym A no longer has
-- a counted jump (a coaching point for Amir, not changed here).
--
-- Check after:
--   select count(*) from public.tps_content c, jsonb_array_elements(c.body->'weeks') w, (values ('adult'), ('u16')) v(k),
--          jsonb_array_elements(w->'plans'->v.k->'core'->0->'groups'->1->'items') i where c.key = 'programme' and i->>'ex' = 'pogo-jump';   -- 0

do $$
declare
  b jsonb;
  w int;
  k text;
  before int;
  after int;
begin
  select body into b from public.tps_content where key = 'programme' for update;
  select count(*) into before from jsonb_array_elements(b->'weeks') wk, (values ('adult'), ('u16')) v(k),
         jsonb_array_elements(wk->'plans'->v.k->'core'->0->'groups'->1->'items') i where i->>'ex' = 'pogo-jump';
  if before <> 8 then raise exception 'stage147: expected 8 pogo-jump cards in Gym A''s jump block, found %', before; end if;

  for w in 0 .. jsonb_array_length(b->'weeks') - 1 loop
    foreach k in array array['adult', 'u16'] loop
      b := jsonb_set(b, array['weeks', w::text, 'plans', k, 'core', '0', 'groups', '1', 'items'],
             coalesce((select jsonb_agg(i order by o) from jsonb_array_elements(b #> array['weeks', w::text, 'plans', k, 'core', '0', 'groups', '1', 'items']) with ordinality x(i, o)
                        where i->>'ex' is distinct from 'pogo-jump'), '[]'::jsonb));
    end loop;
  end loop;

  select count(*) into after from jsonb_array_elements(b->'weeks') wk, (values ('adult'), ('u16')) v(k),
         jsonb_array_elements(wk->'plans'->v.k->'core'->0->'groups'->1->'items') i where i->>'ex' = 'pogo-jump';
  if after <> 0 then raise exception 'stage147: % pogo-jump cards left', after; end if;

  update public.tps_content set body = b, version = left(md5(b::text), 16), updated_at = now() where key = 'programme';
end $$;

select public.course_master_publish();
