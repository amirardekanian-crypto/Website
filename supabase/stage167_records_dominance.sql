-- ============================================================================
--  STAGE 167 — A PERFORMANCE RECORD IMPROVES ONE RECOGNISED EARLIER RESULT (Amir and Codex, 2026-12-14; forward only)
--  Project: bvipfipbdcyqnbczjmaq (eu-west-2). Run AFTER stage164. Create or replace of ONE function, public.career_rec_scan(): no table,
--  column, row, fact, XP, award or rulebook change. Take the usual complete backup before and the snapshot after (scripts/restore/README.md).
--
--  The bug (Codex reproduced it on the rehearsal database): after the "matched" test (an earlier set with at least the weight AND the reps;
--  unchanged), the old "meaningful" test took, from the recognised earlier results (the first result, earlier records, Personal Records
--  entries), the HEAVIEST with no more reps and the MOST REPS at no more weight, each on its own axis. A lighter set with more reps therefore
--  set the rep bar for a heavier one: Amir's Leg Press session 120 x 10, 140 x 12, 160 x 10, 180 x 10 made 180 x 11 and 180 x 12 no record
--  (13 reps were needed, from the 140 x 12). The reverse too: a heavier set with fewer reps (108 x 8) blocked a weight increase at the same
--  reps (105 x 10 over 100 x 10).
--  The rule now (approved by Amir, 2026-12-14): a set no earlier set matches or surpasses is a performance record when it improves ONE
--  recognised earlier result: at least its weight and at least its reps, and a step heavier (the measure's step) or one rep more. It is
--  reported against the closest such result (the heaviest, then the most reps). Cycle bests: the same, against the cycle's own results.
--  Unchanged: the matched test (every earlier set), the recognised frontier (what counts as a benchmark), strength records and feedback (a
--  lower RPE alone leaves the set matched: never a performance record), bodyweight (one rep more than ever), assisted lifts (help negated, so
--  less help is more), units and steps, eligibility, identity, one counted record per exercise per session, prices and the cutoff of stage164.
--  Every set the old test called a record the new one does too (it is the same comparison against a single point); it only adds records.
--
--  FORWARD ONLY: v_fix is the first day (a session's completed_on, the athlete's own date) judged the new way; every earlier day is judged
--  exactly as before, so no record, fact, XP, award, achievement or crew push before it changes. Set the first day (2026-12-15 here; 2026-12-15 in a template) to the calendar day AFTER the
--  day this is applied (Amir, 2026-12-14: "preserving everything through deployment day"); the guard below refuses the stage if that day is not
--  in the future or if any session is already dated on or after it, so no session logged before the change is ever judged again.
--
--  APPLIED to the live project 2026-12-14 (Amir: "Approve the release") with the first day 2026-12-15 (the day after deployment, Tehran
--  22:05), after a complete backup checked against the live counts (aa-backup-2026-12-14.json, 18:31 UTC: 66 tables, 16,995 rows) and a
--  read-only comparison inside an aborted block: the new rule with its first day set back to 2026-12-14 gave 0 differences over all 580
--  record rows of every athlete. Sent with an md5 guard on the function's text; career_facts (8,940), live personal records (68), awards
--  (893) and the crew push queue unchanged; execute still service_role only. Snapshot made again; restore rehearsal 49/49.
--  ROLLBACK: re-run career_rec_scan() as it is in the schema snapshot taken before this stage. No data to undo.
--  Rehearsed on PGlite: node scripts/career/rehearse_rec_fix.mjs
-- ============================================================================

begin;

do $g$ begin
  if date '2026-12-15' <= current_date then raise exception 'stage167: the first day of the new rule (2026-12-15) must be after today'; end if;
  if exists (select 1 from public.session_history where completed_on >= date '2026-12-15') then
    raise exception 'stage167: a session is already dated on or after 2026-12-15: choose a later day';
  end if;
end $g$;

CREATE OR REPLACE FUNCTION public.career_rec_scan(p_series jsonb)
 RETURNS TABLE(id integer, hcnt integer, matched boolean, meaningful boolean, hest numeric, hmaxn numeric, prev_perf text, prev_w numeric, prev_n numeric, ccnt integer, cmatched boolean, cmeaningful boolean, chest numeric, cmaxn numeric)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  s jsonb; g jsonb; cd jsonb; bs jsonb; bl integer; bi integer; j jsonb; cmap jsonb; ccy text; v_cy text; sday date;
  v_asst boolean; v_step numeric; v_m text; has_c boolean;
  xw numeric[]; xn numeric[]; rw numeric[]; rn numeric[]; he numeric; hc integer; hm numeric;
  cxw numeric[]; cxn numeric[]; crw numeric[]; crn numeric[]; che numeric; chc integer; chm numeric;
  w numeric; n numeric; est numeric; sw numeric; i integer; k integer; a_w numeric; a_n numeric; b_w numeric; b_n numeric;
  r_empty boolean; cr_empty boolean; rec boolean[]; crec boolean[]; ok_a boolean; ok_c boolean;
  -- stage167: the first day the corrected comparison applies (sessions dated on or after it); every earlier day is judged exactly as before
  v_fix date := date '2026-12-15';
begin
  for s in select e from jsonb_array_elements(coalesce(p_series, '[]'::jsonb)) e loop
    xw := '{}'; xn := '{}'; rw := '{}'; rn := '{}'; he := null; hc := 0; hm := null;
    cxw := '{}'; cxn := '{}'; crw := '{}'; crn := '{}'; che := null; chc := 0; chm := null; ccy := null; cmap := '{}'::jsonb;
    v_asst := (s ->> 'asst')::boolean; v_step := (s ->> 'step')::numeric; v_m := s ->> 'm';
    bs := coalesce(s -> 'bench', '[]'::jsonb); bl := jsonb_array_length(bs); bi := 0;
    for g in select e from jsonb_array_elements(s -> 'groups') e loop
      sday := (g ->> 'd')::date;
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
      for cd in select e from jsonb_array_elements(g -> 'cs') e loop
        id := (cd ->> 'id')::integer; w := (cd ->> 'w')::numeric; n := (cd ->> 'n')::numeric;
        sw := case when w is null then null when v_asst then -w else w end;
        hcnt := hc; hest := he; hmaxn := hm; matched := false; meaningful := false; prev_perf := null; prev_w := null; prev_n := null;
        ccnt := null; cmatched := null; cmeaningful := null; chest := null; cmaxn := null;
        if sw is not null then
          for i in 1 .. coalesce(array_length(xw, 1), 0) loop
            if xw[i] >= sw and xn[i] >= n then matched := true; exit; end if;
          end loop;
          if not matched and sday >= v_fix then
            -- stage167: a record improves ONE recognised earlier result: at least its weight and its reps, and a step heavier or a rep more.
            -- Reported against the closest such result (the heaviest, then the most reps).
            a_w := null; a_n := null;
            for i in 1 .. coalesce(array_length(rw, 1), 0) loop
              if sw >= rw[i] and n >= rn[i] and (sw >= rw[i] + v_step or n >= rn[i] + 1)
                 and (a_w is null or rw[i] > a_w or (rw[i] = a_w and rn[i] > a_n)) then a_w := rw[i]; a_n := rn[i]; end if;
            end loop;
            if a_w is not null then
              meaningful := true; prev_perf := trim_scale(case when v_asst then -a_w else a_w end)::text || ' ' || v_m || ' x ' || trim_scale(a_n)::text;
              prev_w := case when v_asst then -a_w else a_w end; prev_n := a_n;
            end if;
          elsif not matched then
            a_w := null; b_n := null;
            for i in 1 .. coalesce(array_length(rw, 1), 0) loop
              if rn[i] <= n and (a_w is null or rw[i] > a_w) then a_w := rw[i]; a_n := rn[i]; end if;
              if rw[i] <= sw and (b_n is null or rn[i] > b_n) then b_n := rn[i]; b_w := rw[i]; end if;
            end loop;
            if a_w is not null and sw >= a_w + v_step then
              meaningful := true; prev_perf := trim_scale(case when v_asst then -a_w else a_w end)::text || ' ' || v_m || ' x ' || trim_scale(a_n)::text;
              prev_w := case when v_asst then -a_w else a_w end; prev_n := a_n;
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
            if not cmatched and sday >= v_fix then
              -- stage167: the same comparison against the cycle's own recognised results
              for i in 1 .. coalesce(array_length(crw, 1), 0) loop
                if sw >= crw[i] and n >= crn[i] and (sw >= crw[i] + v_step or n >= crn[i] + 1) then cmeaningful := true; ok_c := true; exit; end if;
              end loop;
            elsif not cmatched then
              a_w := null; b_n := null;
              for i in 1 .. coalesce(array_length(crw, 1), 0) loop
                if crn[i] <= n and (a_w is null or crw[i] > a_w) then a_w := crw[i]; end if;
                if crw[i] <= sw and (b_n is null or crn[i] > b_n) then b_n := crn[i]; end if;
              end loop;
              if (a_w is not null and sw >= a_w + v_step) or (b_n is not null and n >= b_n + 1) then cmeaningful := true; ok_c := true; end if;
            end if;
          end if;
        end if;
        rec := rec || (meaningful and hcnt > 0);
        crec := crec || (ok_c or (meaningful and hcnt > 0));
        return next;
      end loop;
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

commit;
