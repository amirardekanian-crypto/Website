-- stage139 — the app asks the server whose programme a sign-in is (course move, step 12, 2026-12-06)
--
-- Found in step 12's side by side with a test buyer: the sign-in worked, but program.html's athleteFromSession() read only
-- athlete_identities, where a course buyer has no row (stage137 gives a buyer its id through tps_accounts inside
-- current_athlete_id(), which the app may not call). So the app saw nobody signed in and went back to the sign-in screen.
--
-- What it adds (no new table: nothing for BACKUP_TABLES; the snapshot is made again in the same commit):
--   public.my_athlete_id() — the caller's own athlete id, exactly current_athlete_id(): the identity row first (a 1:1 athlete, unchanged),
--   else 'tps-<username>' for a live buyer, else null (a revoked buyer, nobody, or anon). Callable by signed-in users only.
--   program.html calls it only when athlete_identities has no row for the session.

create or replace function public.my_athlete_id() returns text
  language sql stable security definer set search_path = public
as $$ select public.current_athlete_id() $$;

revoke all on function public.my_athlete_id() from public, anon;
grant execute on function public.my_athlete_id() to authenticated;
