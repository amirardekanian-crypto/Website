-- ============================================================================
--  STAGE 163 — THE RECORD ENGINE, IN SHADOW (a pure read-only function)
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage162.
--  Safe to re-run: create or replace only; no table, column, trigger or row is made or changed. Nothing to back up.
--
--  Records Phase 1B (Amir and Codex, 2026-12-13). The engine that will one day say "this set is a
--  personal record" lives on the server, one copy, worked out from the session logs. This stage only
--  ADDS it, and nothing calls it: it changes no reward, no career fact, no achievement, no milestone,
--  no crew feed, no notification. It RETURNS rows and WRITES NOTHING (stable; no insert, no update,
--  no perform of a writer). service_role only.
--
--  0. Eligibility lookup: a name is matched to its Spine entry by career_norm() equality (lower case, spaces collapsed; the phone's tier 0) against
--     approved names and aliases, exactly ONE entry. Identity joins stay exact-string. A warm-up block is one whose title holds warm, mobility,
--     activation, cool, prime or prep (program.html isPrepBlockTitle(); its Farsi-title set is built at run time on the phone and cannot be mirrored here).
--  0b. The history comparison is ONE ordered pass (career_rec_scan) keeping only the frontier of earlier results. A performance record is a set no
--      earlier result matches or surpasses that is a step heavier than the best comparable RECOGNISED result (the first result, earlier records, Personal Records entries; never a result that earned nothing) (same or fewer reps) or a rep above the
--      best comparable one (same or less weight). A weightless set is bodyweight only for a Spine entry whose listed equipment is all unloaded
--      (the phone's kgWanted()); isolation lifts get performance records (not strength, unless one-handed cable), except those whose primary
--      quality is armour (the Spine's rehab/durability tag).
--  1. public.career_set_est(w, n, rpe, measure) — immutable. The estimated max of one set, operation for
--     operation as career_entry_sets() computes it (Epley on effective reps = n + (10 - RPE), only while
--     the effective reps <= 10 and the RPE > 0; rounded to the measure's step: 2.5 kg, 5 lb, 0.5 plates;
--     pounds and plates in doubles). career_entry_sets() only returns each entry's best, so the per-set
--     maths is copied here rather than called; the two are the same by construction.
--  2. public.career_recs_list(athlete) — stable. The athlete's Personal Records list
--     (athlete_progress.data -> '<athlete>_1rm'), a JSON string or an array, read the way career_derive() reads it.
--  3. public.career_record_events(athlete) — stable. One row per qualifying (session, exercise, measure)
--     per kind:
--       baseline     the first eligible result of an exercise in a measure: the bar, never a record
--       performance  weight and reps (no RPE needed); not matched or surpassed by any earlier point (weight AND
--                    reps both at least as big) and a meaningful improvement on a comparable earlier point: more
--                    weight at no more reps by a step (0.5 kg, 1 lb, 0.5 plates), or at least as much weight and
--                    one more rep. Assisted lifts: the weight is HELP, so less is better. Bodyweight: one more
--                    rep than ever before.
--       strength     the set's estimated max beats every earlier estimate (earlier sets, and the Personal
--                    Records list's kg) by at least a step; never for a set whose weight and reps an earlier
--                    point already matched or surpassed
--       feedback     such a set whose estimate rose only because the RPE was lower: no reward
--       cycle_best   not a lifetime record, but better than the same cycle's own earlier results (same two rules)
--     `counts` is true on at most ONE lifetime row (strength or performance) per exercise per session.
--     `retest` is true where the athlete's own career fact retest_beaten for that lift, measure and day exists
--     (career_derive() finds the flagged lift and the test week; this reads its answer): a later phase pays the
--     retest's XP and no record XP for it. Everything is recalculated from the logs on every call: a re-save,
--     a correction or a hidden session (hidden_at) changes the answer and no row is ever stored.
--     2026-12-14 (the finish card): three columns at the end, the comparable earlier result as numbers: prev_w and prev_n (a performance record's
--     beaten point, its weight as help for an assisted lift; for bodyweight the most reps before), prev_est (a strength record's previous best
--     estimate). career_rec_scan() returns prev_w / prev_n beside prev_perf. Both functions are dropped and created again (a return type cannot be
--     replaced); nothing outside them reads either by position.
--  Exercise identity, eligibility, order and every exact rule: the header of scripts/career/rehearse_record_engine.mjs
--  and the comments below.
--
--  ROLLBACK: drop function public.career_record_events(text); drop function public.career_rec_scan(jsonb);
--            drop function public.career_rec_add(numeric[], numeric[], numeric, numeric); drop function public.career_rec_nums(jsonb);
--            drop function public.career_recs_list(text); drop function public.career_set_est(numeric, numeric, numeric, text);
--  Rehearsed on PGlite: node scripts/career/rehearse_record_engine.mjs
-- ============================================================================

begin;

create or replace function public.career_set_est(p_w numeric, p_n numeric, p_rpe numeric, p_m text)
returns numeric
language plpgsql immutable
set search_path to 'public'
as $function$
declare eff numeric; v_step numeric; est numeric := null;
begin
  v_step := case p_m when 'lb' then 5 when 'plates' then 0.5 else 2.5 end;
  if p_w is not null and p_n is not null and p_n > 0 and p_rpe > 0 then
    eff := p_n + greatest(0, 10 - p_rpe);
    if eff <= 10 then
      if p_m = 'kg' or p_m is null then
        est := round((case when eff <= 1 then p_w else p_w * (1 + eff / 30) end) / v_step) * v_step;
      else
        est := (floor((case when eff <= 1 then p_w::float8 else p_w::float8 * (1 + eff::float8 / 30) end) / v_step::float8 + 0.5) * v_step::float8)::numeric;
      end if;
    end if;
  end if;
  return est;
end $function$;

create or replace function public.career_recs_list(p_athlete text)
returns jsonb
language plpgsql stable
set search_path to 'public'
as $function$
declare v_recs jsonb;
begin
  select a.data -> (p_athlete || '_1rm') into v_recs from public.athlete_progress a where a.athlete_id = p_athlete;
  if jsonb_typeof(v_recs) = 'string' then
    begin
      v_recs := (v_recs #>> '{}')::jsonb;
    exception when others then
      v_recs := '[]'::jsonb;
    end;
  end if;
  if jsonb_typeof(v_recs) is distinct from 'array' then v_recs := '[]'::jsonb; end if;
  return v_recs;
end $function$;

-- ONE ordered pass over each series (career_record_events() hands over, per series, its sessions in order, each with its candidate sets,
-- and the Personal Records entries of that series by date). Per series (and per series and cycle) it keeps TWO frontiers of the earlier results:
--   · ALL results (every point not matched or surpassed, in both weight and reps, by another earlier point): used only to ask whether a
--     set is "matched or surpassed";
--   · RECOGNISED results: the series' first result (all the sets of its first session), later performance records, and Personal Records
--     entries. A result that earned nothing (below the step, or a trade-off) is never a yardstick.
-- plus the best estimate so far, the number of results and the most reps. A set that no result in ALL matches or surpasses is a performance
-- record when, against the RECOGNISED frontier,
--   (a) its weight is a step or more above the heaviest recognised point with no more reps than the set  (heavier at the same or more reps), or
--   (b) its reps are one or more above the most reps of any recognised point with no more weight than the set  (more reps at the same or more weight).
-- A path with no comparable recognised point does not apply. For an assisted lift the weight is negated, so "less help" is "more".
-- The cycle works the same on the cycle's own results (its first result counts as recognised, then its cycle bests and records).
-- A set is judged against the state BEFORE its session; the session's sets are added only after all of them were judged, and a Personal
-- Records entry is added before the first session dated after it.
drop function if exists public.career_record_events(text);   -- 2026-12-14: three columns added at the end (a return type cannot be replaced)
drop function if exists public.career_rec_scan(jsonb);
create or replace function public.career_rec_scan(p_series jsonb)
returns table(id integer, hcnt integer, matched boolean, meaningful boolean, hest numeric, hmaxn numeric, prev_perf text, prev_w numeric, prev_n numeric,
              ccnt integer, cmatched boolean, cmeaningful boolean, chest numeric, cmaxn numeric)
language plpgsql stable
set search_path to 'public'
as $function$
declare
  s jsonb; g jsonb; cd jsonb; bs jsonb; bl integer; bi integer; j jsonb; cmap jsonb; ccy text; v_cy text; sday date;
  v_asst boolean; v_step numeric; v_m text; has_c boolean;
  xw numeric[]; xn numeric[]; rw numeric[]; rn numeric[]; he numeric; hc integer; hm numeric;
  cxw numeric[]; cxn numeric[]; crw numeric[]; crn numeric[]; che numeric; chc integer; chm numeric;
  w numeric; n numeric; est numeric; sw numeric; i integer; k integer; a_w numeric; a_n numeric; b_w numeric; b_n numeric;
  r_empty boolean; cr_empty boolean; rec boolean[]; crec boolean[]; ok_a boolean; ok_c boolean;
begin
  for s in select e from jsonb_array_elements(coalesce(p_series, '[]'::jsonb)) e loop
    xw := '{}'; xn := '{}'; rw := '{}'; rn := '{}'; he := null; hc := 0; hm := null;
    cxw := '{}'; cxn := '{}'; crw := '{}'; crn := '{}'; che := null; chc := 0; chm := null; ccy := null; cmap := '{}'::jsonb;
    v_asst := (s ->> 'asst')::boolean; v_step := (s ->> 'step')::numeric; v_m := s ->> 'm';
    bs := coalesce(s -> 'bench', '[]'::jsonb); bl := jsonb_array_length(bs); bi := 0;
    for g in select e from jsonb_array_elements(s -> 'groups') e loop
      sday := (g ->> 'd')::date;
      -- Personal Records entries dated before this session's day join the lifetime state (both frontiers)
      while bi < bl and (bs -> bi ->> 'd')::date < sday loop
        j := bs -> bi; bi := bi + 1;
        if (j ->> 'w') is not null and (j ->> 'n') is not null then
          sw := case when v_asst then -(j ->> 'w')::numeric else (j ->> 'w')::numeric end;
          select r.a, r.b into xw, xn from public.career_rec_add(xw, xn, sw, (j ->> 'n')::numeric) r;
          select r.a, r.b into rw, rn from public.career_rec_add(rw, rn, sw, (j ->> 'n')::numeric) r;
          hm := greatest(hm, (j ->> 'n')::numeric);
        end if;
        if (j ->> 'est') is not null then he := greatest(he, (j ->> 'est')::numeric); end if;
        hc := hc + 1;
      end loop;
      -- the cycle state of this session's cycle (a cycle never sees a Personal Records entry)
      v_cy := g ->> 'cy';
      if v_cy is distinct from ccy then
        if ccy is not null then
          cmap := jsonb_set(cmap, array[ccy], jsonb_build_object('xw', to_jsonb(cxw), 'xn', to_jsonb(cxn), 'rw', to_jsonb(crw), 'rn', to_jsonb(crn), 'e', che, 'c', chc, 'm', chm), true);
        end if;
        ccy := v_cy; j := case when v_cy is null then null else cmap -> v_cy end;
        cxw := public.career_rec_nums(j -> 'xw'); cxn := public.career_rec_nums(j -> 'xn');
        crw := public.career_rec_nums(j -> 'rw'); crn := public.career_rec_nums(j -> 'rn');
        che := (j ->> 'e')::numeric; chc := coalesce((j ->> 'c')::integer, 0); chm := (j ->> 'm')::numeric;
      end if;
      has_c := v_cy is not null;
      r_empty := coalesce(array_length(rw, 1), 0) = 0; cr_empty := coalesce(array_length(crw, 1), 0) = 0;
      rec := '{}'; crec := '{}';
      -- judge every set against the state before the session
      for cd in select e from jsonb_array_elements(g -> 'cs') e loop
        id := (cd ->> 'id')::integer; w := (cd ->> 'w')::numeric; n := (cd ->> 'n')::numeric;
        sw := case when w is null then null when v_asst then -w else w end;
        hcnt := hc; hest := he; hmaxn := hm; matched := false; meaningful := false; prev_perf := null; prev_w := null; prev_n := null;
        ccnt := null; cmatched := null; cmeaningful := null; chest := null; cmaxn := null;
        if sw is not null then
          for i in 1 .. coalesce(array_length(xw, 1), 0) loop
            if xw[i] >= sw and xn[i] >= n then matched := true; exit; end if;
          end loop;
          if not matched then
            a_w := null; b_n := null;
            for i in 1 .. coalesce(array_length(rw, 1), 0) loop
              if rn[i] <= n and (a_w is null or rw[i] > a_w) then a_w := rw[i]; a_n := rn[i]; end if;
              if rw[i] <= sw and (b_n is null or rn[i] > b_n) then b_n := rn[i]; b_w := rw[i]; end if;
            end loop;
            if a_w is not null and sw >= a_w + v_step then
              meaningful := true; prev_perf := trim_scale(case when v_asst then -a_w else a_w end)::text || ' ' || v_m || ' x ' || trim_scale(a_n)::text;
              prev_w := case when v_asst then -a_w else a_w end; prev_n := a_n;   -- the same point as numbers (the finish card, 2026-12-14)
            elsif b_n is not null and n >= b_n + 1 then
              meaningful := true; prev_perf := trim_scale(case when v_asst then -b_w else b_w end)::text || ' ' || v_m || ' x ' || trim_scale(b_n)::text;
              prev_w := case when v_asst then -b_w else b_w end; prev_n := b_n;
            end if;
          end if;
        end if;
        ok_c := false;
        if has_c then
          ccnt := chc; chest := che; cmaxn := chm; cmatched := false; cmeaningful := false;
          if sw is not null then
            for i in 1 .. coalesce(array_length(cxw, 1), 0) loop
              if cxw[i] >= sw and cxn[i] >= n then cmatched := true; exit; end if;
            end loop;
            if not cmatched then
              a_w := null; b_n := null;
              for i in 1 .. coalesce(array_length(crw, 1), 0) loop
                if crn[i] <= n and (a_w is null or crw[i] > a_w) then a_w := crw[i]; end if;
                if crw[i] <= sw and (b_n is null or crn[i] > b_n) then b_n := crn[i]; end if;
              end loop;
              if (a_w is not null and sw >= a_w + v_step) or (b_n is not null and n >= b_n + 1) then cmeaningful := true; ok_c := true; end if;
            end if;
          end if;
        end if;
        rec := rec || (meaningful and hcnt > 0);                -- a performance record is recognised
        crec := crec || (ok_c or (meaningful and hcnt > 0));    -- in its cycle, a cycle best or a record is
        return next;
      end loop;
      -- then the session's sets join the state: every one into ALL; into RECOGNISED the series' first result and every record
      k := 0;
      for cd in select e from jsonb_array_elements(g -> 'cs') e loop
        k := k + 1;
        w := (cd ->> 'w')::numeric; n := (cd ->> 'n')::numeric; est := (cd ->> 'est')::numeric;
        sw := case when w is null then null when v_asst then -w else w end;
        if sw is not null then
          select r.a, r.b into xw, xn from public.career_rec_add(xw, xn, sw, n) r;
          if r_empty or rec[k] then select r.a, r.b into rw, rn from public.career_rec_add(rw, rn, sw, n) r; end if;
          if has_c then
            select r.a, r.b into cxw, cxn from public.career_rec_add(cxw, cxn, sw, n) r;
            if cr_empty or crec[k] then select r.a, r.b into crw, crn from public.career_rec_add(crw, crn, sw, n) r; end if;
          end if;
        end if;
        if est is not null then he := greatest(he, est); che := greatest(che, est); end if;
        hc := hc + 1; chc := chc + 1;
        hm := greatest(hm, n); chm := greatest(chm, n);
      end loop;
    end loop;
  end loop;
end $function$;

create or replace function public.career_rec_nums(p jsonb)
returns numeric[]
language sql immutable
set search_path to 'public'
as $function$ select coalesce(array(select z::numeric from jsonb_array_elements_text(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) z), '{}'::numeric[]) $function$;

-- add the point (w, n) to the frontier (a = weights, b = reps); an equal or dominated point is dropped, and so is every point it dominates
create or replace function public.career_rec_add(xw numeric[], xn numeric[], p_w numeric, p_n numeric)
returns table(a numeric[], b numeric[])
language plpgsql immutable
set search_path to 'public'
as $function$
declare i integer; kw numeric[] := '{}'; kn numeric[] := '{}';
begin
  for i in 1 .. coalesce(array_length(xw, 1), 0) loop
    if xw[i] >= p_w and xn[i] >= p_n then a := xw; b := xn; return next; return; end if;
  end loop;
  for i in 1 .. coalesce(array_length(xw, 1), 0) loop
    if not (xw[i] <= p_w and xn[i] <= p_n) then kw := kw || xw[i]; kn := kn || xn[i]; end if;
  end loop;
  a := kw || p_w; b := kn || p_n;
  return next;
end $function$;

create or replace function public.career_record_events(p_athlete text)
returns table(d date, plan_day integer, session_order integer, cycle integer, ex_key text, ex_name text, ex_id text, measure text,
              kind text, lifetime boolean, set_w numeric, set_n numeric, set_rpe numeric, est numeric, prev text, reason text,
              retest boolean, counts boolean, prev_w numeric, prev_n numeric, prev_est numeric)
language sql stable
set search_path to 'public'
as $function$
with
-- the athlete's visible sessions, in order: completed_on, then the finish time when there is one, then the plan day
sess as materialized (
  select sh.completed_on as d, sh.day as plan_day, sh.log,
         row_number() over (order by sh.completed_on, sh.fin nulls last, sh.day)::int as sord
    from public.session_history sh
   where sh.athlete_id = p_athlete and sh.hidden_at is null and jsonb_typeof(sh.log) = 'array'
),
cyc as materialized (
  select x.o::int as o, coalesce(case when public.career_num(x.c -> 'num') = trunc(public.career_num(x.c -> 'num'))
                                      then public.career_num(x.c -> 'num')::int end, x.o::int) as num,
         public.career_day(x.c ->> 'startDate') as s, public.career_day(x.c ->> 'endDate') as e
    from public.programs pr
         cross join lateral jsonb_array_elements(case when jsonb_typeof(pr.data -> 'cycles') = 'array' then pr.data -> 'cycles' else '[]'::jsonb end) with ordinality x(c, o)
   where pr.athlete_id = p_athlete
),
ent as materialized (
  select s.sord, s.d, s.plan_day, x.o::int as eo, x.v as e, x.v ->> 'ex' as ex,
         case when jsonb_typeof(x.v -> 'exId') = 'string' and x.v ->> 'exId' <> '' then x.v ->> 'exId' end as exid
    from sess s cross join lateral jsonb_array_elements(s.log) with ordinality x(v, o)
   where jsonb_typeof(x.v) = 'object' and not public.career_truthy(x.v -> 'circuit') and public.career_truthy(x.v -> 'ex')
),
-- an exact stored name that this athlete has logged with exactly ONE distinct exId joins that id's series
nm as materialized (select e.ex, count(distinct e.exid)::int as n, min(e.exid) as only_id from ent e where e.exid is not null group by e.ex),
ent2 as materialized (
  select e.*, coalesce(e.exid, case when nm.n = 1 then nm.only_id end) as rid
    from ent e left join nm on nm.ex = e.ex
),
-- the Spine entry of an entry: its exId when approved, else the ONE approved entry whose name or alias is exactly the stored name
res as materialized (
  select p.exid, p.ex,
         coalesce((select x.id from public.exercises x where x.status = 'approved' and x.id = p.exid),
                  (select case when count(*) = 1 then min(x.id) end from public.exercises x
                    where x.status = 'approved'
                      and (public.career_norm(x.name) = public.career_norm(p.ex)
                           or exists (select 1 from unnest(x.aliases) al(z) where public.career_norm(z) = public.career_norm(p.ex))))) as spid
    from (select distinct e.exid, e.ex from ent e) p
),
el as materialized (
  -- sok: the strength rule of the phone's recordsItself() (impact none; a strength pattern, or a one-handed cable isolation lift): it may have an
  --      estimate and a strength record. A lift is eligible when sok, or when iso_ok: any other isolation lift (impact none) whose PRIMARY
  --      quality is not 'armour' (the Spine's own tag for durability, tendons and rehab: external rotations, wrist work and the like); that one
  --      has performance records only.
  -- bw: a weightless set is bodyweight work ONLY when the Spine lists equipment and none of it is loaded: the phone's kgWanted() rule
  --     (KG_LOADED and KG_NOT, program.html); an entry with no equipment listed is one the phone still asks a weight for.
  select r.exid, r.ex,
         (x.pattern in ('squat', 'hinge', 'single-leg', 'push-horizontal', 'push-vertical', 'pull-horizontal', 'pull-vertical')
          or (x.pattern = 'isolation'
              and exists (select 1 from unnest(x.equipment) q(z) where z ilike '%cable%')
              and (x.name ~* '(single|one)[- ]?(arm|hand|handed)\y' or r.ex ~* '(single|one)[- ]?(arm|hand|handed)\y'))) as sok,
         cardinality(x.equipment) > 0
           and not exists (select 1 from unnest(x.equipment) q(z)
                            where z ~* 'barbell|dumbbell|kettlebell|cable|machine|landmine|trap bar|ez bar|leg press|sled|hack squat|medicine ball|med ball|plate|weight|lat bar|smith|vest|rack'
                              and z !~* 'treadmill|bike|rower|row machine|ski ?erg|assault') as bw,
         x.pattern = 'isolation' and coalesce(x.qualities[1], '') <> 'armour' as iso_ok
    from res r join public.exercises x on x.id = r.spid
   where coalesce(x.impact, 'none') = 'none'
),
ss as materialized (
  select e.*, el.bw, el.sok, y.o::int as so, y.v as st
    from ent2 e
         join el on coalesce(el.exid, '') = coalesce(e.exid, '') and el.ex = e.ex
         cross join lateral jsonb_array_elements(case when jsonb_typeof(e.e -> 'sets') = 'array' then e.e -> 'sets' else '[]'::jsonb end) with ordinality y(v, o)
   where (coalesce(el.sok, false) or coalesce(el.iso_ok, false))
     and not public.career_truthy(e.e -> 'test')
     and not (e.e ? 'reps' and jsonb_typeof(e.e -> 'reps') = 'null')
     and coalesce(e.e ->> 'block', '') !~* 'warm|mobility|activation|cool|prime|prep'
     and jsonb_typeof(y.v) = 'object'
     and (public.career_truthy(y.v -> 'w') or public.career_truthy(y.v -> 'r') or public.career_truthy(y.v -> 'd'))
),
sp as materialized (
  select ss.*, cw.wn as w, cw.wu as wu,
         case when ss.st ? 'n' and jsonb_typeof(ss.st -> 'n') <> 'null' and not (jsonb_typeof(ss.st -> 'n') = 'string' and ss.st ->> 'n' = '')
                then public.career_js_num(ss.st -> 'n')
              when public.career_truthy(ss.e -> 'reps') then public.career_js_num(ss.e -> 'reps') end as n,
         case when public.career_truthy(ss.st -> 'r') then public.career_js_num(ss.st -> 'r') end as rpe
    from ss cross join lateral public.career_w(ss.st -> 'w') as cw(wn, wu)
),
-- the measure of an entry: the unit of its first logged set that holds a weight; an entry with no weight at all is bodyweight ('reps')
sp1 as materialized (select sp.*, min(case when sp.w is not null then sp.so end) over (partition by sp.sord, sp.eo) as fso,
                            bool_or(sp.w is not null) over (partition by coalesce('id:' || sp.rid, 'name:' || sp.ex) order by sp.sord) as ever_w from sp),   -- ever_w: weighed in this session or any session before it
sp2 as materialized (select p1.*, max(case when p1.so = p1.fso then p1.wu end) over (partition by p1.sord, p1.eo) as emwu from sp1 p1),
sets2 as materialized (
  select p2.sord, p2.d, p2.plan_day, p2.eo, p2.so, p2.ex, p2.exid, p2.rid, p2.w, p2.n, p2.rpe, p2.sok,
         coalesce(p2.emwu, 'reps') as m,
         public.career_assisted(p2.ex) and p2.emwu is not null as asst,
         coalesce('id:' || p2.rid, 'name:' || p2.ex) as ident
    from sp2 p2
   where p2.n > 0
     and ((p2.emwu is null and p2.bw and not p2.ever_w)           -- a weightless set: bodyweight work only for a bodyweight exercise not yet weighed here (this session or an earlier one)
          or (p2.emwu is not null and p2.w is not null and p2.wu = p2.emwu))   -- a weighted exercise's blank-weight set is incomplete: left out
),
sets3 as materialized (
  select s2.*, case when s2.asst then 'assist-' || s2.m else s2.m end as ml,
         s2.ident || '|' || case when s2.asst then 'assist-' || s2.m else s2.m end as ser,
         case when s2.asst or s2.m = 'reps' or not s2.sok then null else public.career_set_est(s2.w, s2.n, s2.rpe, s2.m) end as est,
         case s2.m when 'lb' then 1 when 'plates' then 0.5 when 'kg' then 0.5 else 1 end as step,
         (select c.o from cyc c where s2.d between c.s and c.e order by c.o limit 1) as cy
    from sets2 s2
),
-- the Personal Records list: a manual or tested entry only sets the bar (never earns); automatic entries are not inputs
rec as materialized (
  select r.e, r.o, r.e ->> 'lift' as lift, public.career_rec_unit(r.e) as u, public.career_day(r.e ->> 'd') as dd,
         coalesce(public.career_js_num(r.e -> 't'), 0) as t
    from jsonb_array_elements(public.career_recs_list(p_athlete)) with ordinality r(e, o)
   where jsonb_typeof(r.e) = 'object' and public.career_truthy(r.e -> 'lift') and public.career_truthy(r.e -> 'd')
),
eff as materialized (select distinct on (rec.lift, rec.dd, rec.u) rec.* from rec where rec.dd is not null order by rec.lift, rec.dd, rec.u, rec.t desc, rec.o),
bench as materialized (
  select coalesce('id:' || case when jsonb_typeof(f.e -> 'exId') = 'string' and f.e ->> 'exId' <> '' then f.e ->> 'exId' end,
                  (select 'id:' || nm.only_id from nm where nm.ex = f.lift and nm.n = 1),
                  'name:' || f.lift)
         || '|' || case when public.career_assisted(f.lift) then 'assist-' || f.u else f.u end as ser,
         f.dd as d,
         case when public.career_js_num(f.e -> 'w') > 0 and public.career_js_num(f.e -> 'r') > 0 then public.career_js_num(f.e -> 'w') end as w,
         case when public.career_js_num(f.e -> 'w') > 0 and public.career_js_num(f.e -> 'r') > 0 then public.career_js_num(f.e -> 'r') end as n,
         case when public.career_assisted(f.lift) then null else public.career_num(f.e -> 'kg') end as est
    from eff f
   where not public.career_truthy(f.e -> 'del') and coalesce(public.career_num(f.e -> 'kg'), 0) > 0 and not public.career_truthy(f.e -> 'auto')
),
cand as materialized (
  select distinct on (s3.sord, s3.ser, s3.w, s3.n, s3.rpe) s3.*
    from sets3 s3 order by s3.sord, s3.ser, s3.w, s3.n, s3.rpe, s3.eo, s3.so
),
candi as materialized (select row_number() over (order by c.sord, c.ser, c.w, c.n, c.rpe)::int as id, c.* from cand c),
grp as materialized (
  select jsonb_agg(jsonb_build_object('ser', x.ser, 'asst', x.asst, 'step', x.step, 'm', x.m, 'bench', coalesce(bb.j, '[]'::jsonb), 'groups', x.groups) order by x.ser) as j
    from (select g.ser, bool_or(g.asst) as asst, min(g.step) as step, min(g.m) as m,
                 jsonb_agg(jsonb_build_object('sord', g.sord, 'd', g.d, 'cy', g.cy, 'cs', g.cs) order by g.sord) as groups
            from (select c.sord, c.ser, min(c.d) as d, min(c.cy) as cy, bool_or(c.asst) as asst, min(c.step) as step, min(c.m) as m,
                         jsonb_agg(jsonb_build_object('id', c.id, 'w', c.w, 'n', c.n, 'est', c.est) order by c.id) as cs
                    from candi c group by c.sord, c.ser) g
           group by g.ser) x
         left join (select b.ser, jsonb_agg(jsonb_build_object('d', b.d, 'w', b.w, 'n', b.n, 'est', b.est) order by b.d) as j from bench b group by b.ser) bb on bb.ser = x.ser
),
-- ONE ordered pass per series (career_rec_scan): only the points that can still matter, never the whole history in a join
agg as materialized (select s.* from public.career_rec_scan((select j from grp)) s),
decided as materialized (
  select c.*, a.hcnt, a.hest, a.hmaxn, a.prev_perf, a.prev_w as pw, a.prev_n as pn, a.chest, a.cmaxn, a.ccnt,
         case when c.m = 'reps' then a.hcnt > 0 and a.hmaxn is not null and c.n >= a.hmaxn + 1
              else a.hcnt > 0 and not coalesce(a.matched, false) and coalesce(a.meaningful, false) end as perf,
         (c.est is not null and a.hest is not null and c.est > a.hest and not coalesce(a.matched, false)) as stre,
         (c.est is not null and a.hest is not null and c.est > a.hest and coalesce(a.matched, false)) as feed,
         case when c.m = 'reps' then a.ccnt > 0 and a.cmaxn is not null and c.n >= a.cmaxn + 1
              else a.ccnt > 0 and not coalesce(a.cmatched, false) and coalesce(a.cmeaningful, false) end as cperf,
         (c.est is not null and a.chest is not null and c.est > a.chest and not coalesce(a.cmatched, false)) as cstre
    from candi c join agg a on a.id = c.id
),
rk as materialized (select d0.*, case when d0.asst then -d0.w else d0.w end as wrank from decided d0),
gf as materialized (select r.sord, r.ser, bool_or(r.perf or r.stre) as anyrec from rk r group by r.sord, r.ser),
lines as materialized (
(  -- baseline: the first result of the series
  select distinct on (r.sord, r.ser) 'baseline'::text as kind, true as lifetime, r.*,
         null::numeric as e_est, null::text as prev,
         'First result for this exercise in this measure: it sets the bar, it is not a record.'::text as reason
    from rk r where r.hcnt = 0
   order by r.sord, r.ser, r.est desc nulls last, r.w desc nulls last, r.n desc, r.id)
  union all
(select distinct on (r.sord, r.ser) 'performance', true, r.*, null::numeric,
         case when r.m = 'reps' then (r.hmaxn)::text || ' reps' else r.prev_perf end,
         case when r.m = 'reps' then 'More reps than ever before: ' || trim_scale(r.n)::text || ' against the best of ' || trim_scale(r.hmaxn)::text || '.'
              else 'Performance: ' || trim_scale(r.w)::text || ' ' || r.m || ' x ' || trim_scale(r.n)::text
                   || case when r.asst then ' (less help or more reps)' else ' (more weight or more reps)' end
                   || ' improves on ' || r.prev_perf || ', and no earlier set matched it.' end
    from rk r where r.perf
   order by r.sord, r.ser, r.wrank desc nulls last, r.n desc, r.est desc nulls last, r.id)
  union all
(select distinct on (r.sord, r.ser) 'strength', true, r.*, null::numeric, 'estimated max ' || trim_scale(r.hest)::text || ' ' || r.m,
         'Strength: an estimated max of ' || trim_scale(r.est)::text || ' ' || r.m || ' beats the previous best estimate of ' || trim_scale(r.hest)::text || '.'
    from rk r where r.stre
   order by r.sord, r.ser, r.est desc, r.w desc, r.n desc, r.id)
  union all
(select distinct on (r.sord, r.ser) 'feedback', true, r.*, null::numeric, 'estimated max ' || trim_scale(r.hest)::text || ' ' || r.m,
         'Same or less than an earlier set, felt easier: the estimate (' || trim_scale(r.est)::text || ' ' || r.m || ') is higher only because the RPE is lower. Good to see, no record.'
    from rk r join gf g on g.sord = r.sord and g.ser = r.ser
   where r.feed and not g.anyrec
   order by r.sord, r.ser, r.est desc, r.w desc, r.n desc, r.id)
  union all
(select distinct on (r.sord, r.ser) 'cycle_best', false, r.*, null::numeric,
         case when r.m = 'reps' then r.cmaxn::text || ' reps' else 'earlier this cycle' end,
         'Not a lifetime record, but better than your earlier results in this cycle ('
           || case when r.cperf and r.cstre then 'weight, reps and estimated max' when r.cstre then 'estimated max' else 'weight and reps' end || ').'
    from rk r join gf g on g.sord = r.sord and g.ser = r.ser
   where (r.cperf or r.cstre) and not g.anyrec
   order by r.sord, r.ser, r.est desc nulls last, r.wrank desc nulls last, r.n desc, r.id
)
),
counted as materialized (
  select l.*,
         case when l.kind in ('strength', 'performance')
              then row_number() over (partition by l.sord, l.ident, (l.kind in ('strength', 'performance'))
                                      order by (l.kind = 'strength') desc,
                                               case l.ml when 'kg' then 1 when 'lb' then 2 when 'plates' then 3 when 'reps' then 4 else 5 end, l.ser)
         end as crank,
         bool_or(l.kind = 'strength') over (partition by l.sord, l.ser) as has_s,
         bool_or(l.kind = 'performance') over (partition by l.sord, l.ser) as has_p
    from lines l
)
select c.d, c.plan_day, c.sord, (select cy.num from cyc cy where cy.o = c.cy), c.ident, c.ex, c.rid, c.ml, c.kind, c.lifetime,
       c.w, c.n, c.rpe, c.est, c.prev,
       c.reason
         || case when c.kind = 'strength' and c.has_p then ' It is also a performance record.' when c.kind = 'performance' and c.has_s then ' It is also a strength record.' else '' end
         || case when c.kind in ('strength', 'performance') and c.crank > 1 then ' Not counted: another record for this exercise counts this session.' else '' end,
       exists (select 1 from public.career_facts f
                where f.athlete_id = p_athlete and f.kind = 'retest_beaten' and f.void_at is null and f.day = c.d
                  and public.career_norm(f.value ->> 'lift') = public.career_norm(c.ex)
                  and coalesce(nullif(f.value ->> 'u', ''), 'kg') = c.m
                  and c.kind in ('strength', 'performance')),
       coalesce(c.crank = 1, false),
       -- the comparable earlier result as numbers (the finish card, 2026-12-14): a performance record's beaten point (weight and reps, the weight
       -- as help for an assisted lift; the reps alone for bodyweight), a strength record's previous best estimate. Null for every other kind.
       case when c.kind = 'performance' and c.m <> 'reps' then c.pw end,
       case when c.kind = 'performance' then case when c.m = 'reps' then c.hmaxn else c.pn end end,
       case when c.kind = 'strength' then c.hest end
  from counted c
 order by c.sord, c.ident, c.ml, c.kind
$function$;

revoke all on function public.career_set_est(numeric, numeric, numeric, text) from public, anon, authenticated, service_role;
grant execute on function public.career_set_est(numeric, numeric, numeric, text) to service_role;
revoke all on function public.career_recs_list(text) from public, anon, authenticated, service_role;
grant execute on function public.career_recs_list(text) to service_role;
revoke all on function public.career_rec_scan(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.career_rec_scan(jsonb) to service_role;
revoke all on function public.career_rec_nums(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.career_rec_nums(jsonb) to service_role;
revoke all on function public.career_rec_add(numeric[], numeric[], numeric, numeric) from public, anon, authenticated, service_role;
grant execute on function public.career_rec_add(numeric[], numeric[], numeric, numeric) to service_role;
revoke all on function public.career_record_events(text) from public, anon, authenticated, service_role;
grant execute on function public.career_record_events(text) to service_role;   -- shadow: no phone, no trigger, no other function calls it yet

commit;
