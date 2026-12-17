# Estimating steps recorded during exercise

16 December 2026 · Research and proposed test inputs for the Movement review. No scoring change.

## Two different questions

**How much should an athlete earn toward the Steps habit?** The original [MET credit rule](move-credit.md) awards round(minutes × MET ÷ 3.5) × 100. The duration proposal awards 100 per eligible minute. Either can use the same daily 50% cap and the same credit with or without a watch. The reference calculator uses duration. The original app uses different watch handling. Compare both with the same overlap and cap to isolate the effect of the rate.

**How many steps are already in the device total?** Estimate only the number the phone or watch likely recorded during eligible exercise. METs describe energy cost. They cannot tell us whether a phone sat in a bag or how many steps a wrist sensor detected. Do not use activity-to-step reward charts as step measurements.

## Evidence by activity

Rates below are proposed inputs for synthetic testing, in steps per elapsed session minute. They are rounded product choices. None is a validated correction for a particular watch. Use the duration including ordinary breaks, excluding time outside the logged session. Test the same behaviour with different device counts.

| App activity | Trial rate | Steps per hour | Evidence and limits |
| --- | ---: | ---: | --- |
| Tennis match | 73 | 4,380 | [Novak, Barbaros Tudor and Matković](https://www.croris.hr/crosbi/publikacija/prilog-skup/579185) measured 4,381 ± 481 steps during the first 60 minutes of collegiate clay matches using an armband. Only about 16 minutes were active play. Conference abstract, specific population. |
| Tennis practice | 73 | 4,380 | Proxy from the match above. Drill density and coaching pauses vary. [Beginner lesson study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10761839/) reports daily totals. Differences between tennis and other days cannot identify steps in one session. |
| Padel | 60 | 3,600 | Low-confidence scenario between doubles pickleball and tennis. [Professional padel tracking](https://pmc.ncbi.nlm.nih.gov/articles/PMC11694210/) reports roughly 2.34–2.52 km per hour by match outcome. Short sideways steps make a fixed distance-to-step conversion unreliable. [One player's watch report](https://www.reddit.com/r/padel/comments/1gmo9bb) suggests 67–83 steps/min. Test 45, 60 and 80. No reliable padel-specific mean established. |
| Beach tennis | 50 | 3,000 | [Jung et al.](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1434636/full) used a 45-minute court protocol with warm-up and breaks. The plotted counts are roughly 2,200 doubles and 2,450 singles, about 49–54/min across the session. Approximate figure readings. |
| Pickleball | 50 | 3,000 | [Recreational players](https://pubmed.ncbi.nlm.nih.gov/36087934/) recorded 2,791 steps/hour doubles and 3,322 singles, about 47 and 55/min. Older sample, one pooled app setting. |
| Running | 165 | 9,900 | [Year-long wearable study](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1730135/full) reports 11,449 steps and 69.9 minutes per session on average. Ratio of means ≈164/min. Reported cadence was 174.5/min. Use 165 as a test approximation for continuous runs. Walk breaks and intervals need sensitivity testing. |
| Football | 85 | 5,100 | [Female professional pilot, table 2](https://roczniki.pzh.gov.pl/pdf-182759-103255?filename=Energy+expenditure+during.pdf) found 4,213 steps/hour in training and 5,953 in matches, about 70 and 99/min. Midpoint for a single mixed category. [Veterans study](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2025.1602127/full) reported 5,790 steps over 86 minutes on average. |
| Badminton | 70 | 4,200 | Trial only. [Rally analysis](https://dergipark.org.tr/en/pub/intjscs/article/577178) counts steps during rallies. It lacks a comparable full-session device rate. [Watch anecdote](https://www.reddit.com/r/FitbitAir/comments/1x5ywx6/highly_inaccurate_step_count_during_badminton/) illustrates device variation. |
| Squash | 75 | 4,500 | Trial only, rounded tennis proxy. [Squash movement review](https://shura.shu.ac.uk/20701/1/10702799.pdf#page=51) describes types of movement. No defensible elapsed-minute device rate found. |
| Strength training, including Plan and strength Library | 15 | 900 | Scenario only, no suitable validation found. Test 0, 15 and 30. Pacing between sets and wrist movements vary. Avoid applying a strength assumption to a Library run. |
| Cycling and swimming | 0 | 0 | Current app skips the device question. Assume no overlap by default. [Activity monitor study](https://pubmed.ncbi.nlm.nih.gov/28085918/) documents false steps in cycling on some devices. Zero is a practical simplification. |
| Other or mixed Library | — | — | Reuse the known activity where available. No defensible universal rate. If device counted steps and activity type is unknown, allow a one-tap activity type or an optional count. Keep the total visibly incomplete if overlap is unresolved. |

## What the choice changes

For a 10,000 goal, with the same 50% daily cap, an isolated workout at normal effort gives

| Session | MET credit after cap | Duration credit after cap |
| --- | ---: | ---: |
| Tennis 20 min, 6.8 MET | 3,900 | 2,000 |
| Gym 30 min, 5 MET | 4,300 | 3,000 |
| Run 30 min, 9.3 MET | 5,000 | 3,000 |
| Gym 60 min, 5 MET | 5,000 | 5,000 |

With 6,000 outside steps, a 30-minute run gives 110% under MET and 90% under duration. Both require at least 5,000 outside steps to meet the goal. If a watch captured 4,800 running steps, the raw total was 10,800 in either case. Logging a session can lower progress under either rule when captured steps exceed the remaining award. MET weighting does not solve uncertainty in captured steps.

## Before adoption

- Use the remembered device preference. If the session was excluded from the daily count, deduct zero. Otherwise prefer the entered session count, then show the estimate inline with an optional correction. Leave the raw daily number intact. Subtract only once and never more than the recorded total. Keep missing daily data distinct from zero. No deduction or credit for sessions under 3 MET.
- Test near the goal. With 10,000 recorded steps including 60 minutes of padel and a 10,000 goal, estimates of 45, 60 and 80/min produce 12,300, 11,400 and 10,200 Habit steps. At 90 minutes those same rates produce 10,950, 9,600 and 7,800. The choice can flip completion and XP. Label estimates clearly. Equal watch-on/off outcomes require accurate overlap.
- Before treating weak proxies as defaults, compare against a small voluntary sample of paired start/end readings from the same device, sport and elapsed time. Compare median absolute error and how often each candidate changes goal completion. Keep this calibration outside normal logging. No athlete data was used here.
