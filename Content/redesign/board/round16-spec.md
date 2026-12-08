# Round 16 of the redesign board: build spec

The board is a static HTML page that shows Amir (the coach who owns the app) design directions for his athlete app's redesign.
It is built by Python in `C:\Users\Amir\AppData\Local\Temp\claude\s\740419424291\scratchpad\round2\`. Nothing here touches the real app.
You build ONE section module. The design and all Farsi copy are decided below: build exactly that, well.

## How the board works (read before you write a line)

- `round2.py` builds `out/index.html`. It already imports your module softly (`crew16`, `coach17` or `prog18`), sets
  `<module>.R = round2` so you can call its helpers as `R.xxx`, puts your `CSS` string in the page's `<style>`, and puts your
  `section()` output near the top of the page. Your module starts as a stub; replace it completely.
- Read these as examples of a finished section, and copy their patterns: `msg10.py` (frames, phone screens, three directions,
  panels, a rules list) and `hdr13.py` (a short one). Also skim `hab9.py`.
- Helpers in round2.py you will use: `R.status()` (the phone status bar), `R.tabbar(i)` (4 tabs: Home, Progress, Library, Coach),
  `R.tabbar5(i)` (5 tabs for crew members: Home, Progress, Library, Crew, Coach), `R.ic(name, size)` (icons: str pow cond recov
  habit flame trophy scale moon drop list home prog lib coach play check chev back cam), `R.fa('12')` (Farsi digits),
  `R.pic(...)`. For any other icon, draw a small inline SVG (see `msg10.svg()`).
- A phone screen is `<div class="scr mini ..."><div class="aur top lean-KIND"><span class="aurl"></span></div>{R.status()} ... {tabbar}</div>`.
  `lean-KIND` sets the header's one colour (a straight fade from the top). Kinds: `str` periwinkle #7C83FF, `pow` orange #FFA552,
  `cond` pink #FF7EB3, `recov` lilac #B08CFF, `habit` sky #5CC2FF. Header of a screen: `<div class="hdr"><div><small>..</small><h2>..</h2></div><span class="av">AR</span></div>`.
  Cards are `class="cd"`. Section labels `class="sl"`. Kind colour classes `k-str` etc. give `--f` (fill), `--t` (text on white), `--p` (pastel tint).
- Three directions sit in `<div class="three">` as `opt(...)` blocks (copy `opt()` from hdr13.py: title, frame, + line, − line, my
  pick gets `rec=True` and the badge text `پیشنهاد من`). Extra material goes in `<div class="panel f4after"><h3>..</h3>..</div>`.
- Your section's first line must be `<h2>۱. ...</h2>` (the build renumbers every `<h2>N. ` in order, so any Farsi digit works).
- Prefix EVERY class you add with your module's prefix (`c16`, `n17` or `g18`) so nothing collides with the rest of the board.
- CSS gotchas already met on this board: `.scr>*:not(.aur){position:relative}` beats a single class, so an absolutely placed
  child of `.scr` needs `.scr>.yourcls{position:absolute}`. A class name that already exists elsewhere (like `.mo-c`) breaks
  both; prefix everything.
- Board text is Farsi, right to left (the page is `dir=rtl`, Vazirmatn). The phone screens are the English app (`direction:ltr`
  is already set on `.scr`). A Latin word inside Farsi text is fine. Do NOT put an ASCII apostrophe inside a single-quoted
  Python string; use ’ or double quotes.
- Light mode only is fine for these mockups.

## Build and check (your own output file, so the three helpers never clash)

```
cd C:\Users\Amir\AppData\Local\Temp\claude\s\740419424291\scratchpad\round2
python -c "import ast;ast.parse(open('YOURMODULE.py',encoding='utf-8').read())"
set PYTHONIOENCODING=utf-8 & set R2_OUT=YOURMODULE.html & python round2.py      (bash: PYTHONIOENCODING=utf-8 R2_OUT=YOURMODULE.html python round2.py)
```
A `WARN yourmodule ...` line means your module failed to import: fix it. Then screenshot your section: copy `shot2.js` to
`shot-YOURMODULE.js`, change its url to `out/YOURMODULE.html`, and run `node shot-YOURMODULE.js "#YOURPREFIX@0"` (give your
section's outer div `id="YOURPREFIX"`, e.g. `<div id="c16">`). Open the PNG and LOOK at it like a designer: overlaps, cut-off
text, Latin text reversed inside Farsi, empty gaps, a frame taller than its neighbours for no reason, anything that looks
unfinished. Fix and look again. The console must show no errors; desktop scrollWidth 1280 and mobile 390 (shot2.js prints both).

Do not edit `round2.py`, `round2.css`, `seen.py` or any other module. Do not publish anything. Do not touch the git repo.

## The design language (decided in earlier rounds; follow it)

- White cards on a light grey page (#F4F4F7), ink #17171C, one colour per screen header as a straight fade.
- Each training kind has its colour (above); a tile or tint in a kind's colour uses `--p` for the background and `--t` for text.
- Few words. Big numbers with a small label. Plain English in the app (Amir's voice: short, plain sentences).
- Motion is not shown here. Pictures: where a frame needs a photo, use `<img src="img/FILE.webp">` with one of these existing
  board pictures: `w1-tennis` (woman, sky-blue top, tennis), `w2-padel` (man, orange top, padel), `w3-strength` (woman on a gym
  bench, periwinkle top), `w4-everyday` (woman in her fifties, pink top), `s1-loft-shuffle`, `s3-dark-studio-padel`, `n1-overcast-tennis`.
- Amir's own face: a dark circle with the letters "AA" is fine (no photo).
- Made-up crew names: Sara M., Ali B., Mehraneh Z., Dela K., Nina P., Omid R., and "You" (the athlete Alex, initials AR).
- Each direction's phone frame should be about the same height as its neighbours (around 640-700 px); show the top of the
  screen, the part that answers the question. The tab bar sits at the bottom of the frame.
- Today's screenshot for your area is at `out/img/r16-*-today.webp`; show it at the top of your section in a panel titled
  `امروز` (a figure, max-width 900px, rounded corners) before the three directions.

---

## Helper 1 — `crew16.py`, prefix `c16`: the Crew tab

Header colour: pink (`lean-cond`). Tab bar: `R.tabbar5(3)` (Crew active). Screen header: small "Train together", big "Crew".

Section heading: `<h2>۱. Crew: سه راه</h2>`

Intro paragraph (`<p class="ns">`):
«امروز صفحه‌ی Crew حدود ۳۴۰۰ پیکسل قده و هشت بلوک با هم رقابت می‌کنن: هفته، مسابقه، سؤال هفته، انتخاب ماه، افتخارها، Open، و تازه بعدش Bell. بیشترش نوشته‌ست و برچسب‌های ریز. هر سه راه پایین همون آدم‌ها و همون اطلاعات رو دارن، کوتاه‌تر و زنده‌تر. سر صفحه صورتی، رنگ خود Crew.»

Panel `امروز`: `r16-crew-today.webp`, caption «صفحه‌ی Crew امروز، سه تیکه کنار هم (با آدم‌های ساختگی)».

### a · همون بلوک‌ها، مرتب
Frame, top to bottom:
1. White card "This week": two big numbers side by side, `11` sessions and `4` weeks held; under them a row of 7 round faces
   (initials) with a pink ring on the ones who trained this week (5 of 7), and "In the crew ›" on the right.
2. "The race": a segmented control (7 days | Month | Season, 7 days on), three rows (1 Mehraneh Z. 1,250 · 2 Ali B. 1,100 ·
   3 You 950, your row highlighted), and one line "150 behind Ali for 2nd".
3. "This month": 2×2 small tiles: "Amir’s question" (Warm-up first or straight to the lifts?), "Amir’s pick" (Nina P.),
   "Honours" (4 winners), "The Open" (Wall sit · you 98 s).
4. "The Bell": a composer row ("Share something with the crew" + camera button) and one post peeking at the bottom.
Lines: + «هیچی گم نمی‌شه، فقط نصف قد امروز.» − «هنوز همه‌چیز با هم داد می‌زنه، و Bell، جایی که آدم‌ها هر روز میان، ته صفحه‌ست.»

### b · اول آدم‌ها (my pick, `rec=True`)
Frame, top to bottom:
1. "Today" row, like stories: 7 circles in a horizontal row (first one is You with a small "+"), each with initials; a ring in
   the colour of the kind they trained today (Sara M. periwinkle, Ali B. orange, Dela K. pink, Mehraneh Z. lilac), grey ring =
   not yet today. Under the row a tiny grey hint: "Tap a face for their page. Double-tap to cheer."
2. One swipeable card "This week" with 4 dots under it (first dot on). The card shown is the race: big "3rd" with "150 behind
   Ali" under it, and a mini top 3 (three small rows) on the right. A sliver of the next card peeks at the right edge.
3. "The Bell" as the main body: composer row; then a moment tile tinted periwinkle (`k-str`): trophy icon, "New best", "Sara M. ·
   Barbell Back Squat", a heart; then a moment tile tinted orange (`k-pow`): flame icon, "5 weeks in a row", "Mehraneh Z."; then
   a plain post by Dela K. "Hill sprints before the lifts today. Legs are gone." with heart and reply.
Lines: + «صفحه با آدم‌ها شروع می‌شه. Bell، که هر روز عوض می‌شه، وسط صفحه‌ست؛ کارهای هفتگی یه نوار کوچیک می‌شن که ورق می‌خوره. حدود یک‌سوم قد امروز.» − «افتخارهای ماه از این صفحه می‌رن به لحظه‌ی آخر ماه و صفحه‌ی هر نفر.»

### c · سه تب
Frame: under the header a segmented control "Feed | Board | Challenges" (Feed on). Feed = the Bell: composer, the same two
moment tiles as b and Dela's post. Nothing else.
Lines: + «هر تب کوتاه و مرتب.» − «نصف چیزها پشت تب‌ها قایم می‌شن؛ کمتر کسی تب دوم و سوم رو باز می‌کنه.»

### Panel: «توی b: کارت‌های این هفته و صفحه‌ی هر نفر»
Two parts side by side:
- The four "This week" cards of b drawn small in a row (each ~170 px wide): 1 the race (3rd · 150 behind Ali), 2 Amir’s question
  (two halves "Warm-up first" | "Straight to the lifts", "Closes Sunday"), 3 Amir’s pick (Nina P., "Came back after a rough month
  and never missed a session." , a pink "Cheer Nina" button), 4 The Open (Wall sit, top 4 as faces with seconds, "Send a better one").
  And a fifth small card for the empty week: "No one has trained yet this week. Be the first." with a "Start today’s session" button.
- A phone frame of a Player Page in b (Sara M.): pink header fade, a big round face with initials, name, "Tennis · in the crew
  since Oct"; four number tiles in kind tints (Sessions 14 `k-str`, Weeks held 6 `k-pow`, Personal bests 9 `k-cond`, Comebacks 1
  `k-recov`); "This week" as 7 day dots (4 filled); "Trophies" as a row of 4 small emblems (use `R.ic('trophy')`, `R.ic('flame')`
  in round coloured badges); a big pink "Cheer Sara" button at the bottom above the tab bar.

### Panel: «توی هر سه، عوض نمی‌شه» (a `<ul class="rules">`)
- «همون داده‌ها و همون کارها: Bell، جدول، صفحه‌ی هر نفر، Cheer، کد دعوت. هیچ قابلیتی حذف نمی‌شه.»
- «یه ضربه روی صورت صفحه‌اش رو باز می‌کنه، دو ضربه Cheer می‌فرسته.»
- «هفته‌ی خالی یه دعوت نشون می‌ده، نه جدول خالی.»
- «کارت «صفحه‌ات اینجاست» فقط یه بار میاد؛ بعدش در صفحه‌ی خودت توی ردیف امروز (صورت خودت).»
- «توی دمو Crew با آدم‌های ساختگی کار می‌کنه و همه‌چیز توی مرورگر خود بازدیدکننده ذخیره می‌شه.»

---

## Helper 2 — `coach17.py`, prefix `n17`: notes, cycles, outcomes, the road

Coach tab header colour: periwinkle (`lean-str`), tab bar `R.tabbar(3)`. Home: orange (`lean-pow`), `R.tabbar(0)`.
Progress: lilac (`lean-recov`), `R.tabbar(1)`.

Section heading: `<h2>۲. یادداشت‌ها و نقشه‌ی چرخه‌ها: سه راه</h2>`

Intro:
«حرف تو: یادداشت‌های هر بازیکن، چرخه‌هاش، هدف‌های هر چرخه و ربطشون به هم دیده نمی‌شن. امروز یادداشت‌ها هفت ردیف بسته‌ان، ته تب Coach، زیر واتساپ و دو تا در، و هیچ‌کدوم نمی‌گه کدوم تازه‌ست. هدف‌های چرخه (Expected outcomes) سه ضربه دورن، بسته، ته Progress. صفحه‌ی تمرین هیچ‌کدوم رو نشون نمی‌ده، و خانه نقشه‌ی چرخه‌ها رو فقط بین دو چرخه نشون می‌ده. قبلاً گفتیم تب Coach خود توئه (پیام‌ها b)؛ این سه راه روی همونه.»

Panel `امروز`: `r16-coach-today.webp`, caption «تب Coach امروز: یادداشت‌ها زیر همه‌چیز، بسته».

The real content to use (the demo athlete Alex, tennis):
- Cycle 2 of 5 "Load & Build", 1 Dec – 4 Jan, week 2 of 5. Previous: 1 Foundation Forge (done). Next: 3 Power Translation, 4 Peak
  Performance, 5 Active Recovery.
- Aims: 1 Progress the squat and hinge with real load. 2 Build the rotational power behind every shot. 3 Armour the shoulder so
  the serve holds up. 4 Sharpen the first step to the ball.
- Outcomes (4 things to hit): Squat and RDL stronger (on track) · Sharper first step (not yet) · Pain-free overhead pressing and
  serving (on track) · More rotational power (not yet).
- How the cycles link (one short line each): Forge taught you to move well → Build teaches you to make force → Power turns force
  into speed → Peak sharpens it for the season → Recovery resets you.
- Notes from Amir (title + one-line summary): Understanding tempo · "3-1-1 means three seconds down, one hold, one up." /
  Understanding effort · "Effort 7 means about three reps left in the tank." / Priority area this month · "Your shoulder: the
  serve has to hold up." / The med ball work · "Every throw at full intent, then full rest." / Week 4 – deload · "Same exercises,
  about 40% fewer sets, no jumps." / Between sessions · "Walk, sleep, eat. That is the work too." / Rough days · "Bad sleep or
  sore? Drop one set, keep the session."

### a · همه توی تب Coach
Coach tab frame (periwinkle): header small "Your coach", big "Amir", AA avatar. Then:
1. A pinned "This cycle" card: "Cycle 2 of 5 · Load & Build"; a road of 5 dots on a line (1 done tick, 2 now big, 3-5 empty) with
   the short names under them; "Outcomes · 2 of 4 on track" with 4 tiny ticks (2 filled).
2. "Notes" as tiles, two columns, each tile: small icon, title, the one-line summary in grey; a small "New" dot on "Week 4 –
   deload" and "Rough days". Show 4 tiles.
3. One line of Amir’s thread peeking at the bottom.
Lines: + «یه جا برای همه‌ی حرف‌های تو.» − «هنوز بازیکن باید خودش بیاد تب Coach؛ کسی که نیاد نمی‌بینه.»

### b · سر وقتش، جلوی چشم (my pick, `rec=True`)
Two phone frames side by side inside the option (each a little narrower, both full height):
1. Home (orange header, "Good evening" / "Alex"): the Next up card (photo `w3-strength`, "Next up · Day 1", "Acceleration & Squat
   Strength", a round play button) and right under it a card "For this week" in ink (#17171C background, white text): AA avatar,
   "Week 4 is a deload. Same exercises, about 40% fewer sets, no jumps. You get stronger this week by recovering.", two buttons
   "Got it" (white) and "Read the note" (outline). Then the habits tiles peeking.
2. Coach tab (periwinkle): header "Amir"; Amir’s thread (2 short black bubbles of his words, as in msg10 dir_b) then "Amir’s
   playbook" as tiles with the summaries and "New" dots, plus a small grey line on each tile saying when it shows ("Shows in week 4",
   "Shows when you sleep badly").
Lines: + «یادداشت خودش سراغ بازیکن میاد، همون روزی که به کارش میاد. لازم نیست کسی دنبالش بگرده. هدف‌های چرخه هم میرن بالای Progress (بخش ۳).» − «برای هر یادداشت باید بگیم کی نشون داده بشه؛ یه انتخاب «کی» کنار هر یادداشت توی Coach’s Box.»

### c · نقشه‌ی راه
Progress frame (lilac header "Progress"): "Your road" as a vertical line with 5 stops. Stop 1 Foundation Forge (done tick, one
grey line "Taught you to move well"). Stop 2 Load & Build, NOW, expanded into a card: "Week 2 of 5"; the 4 aims as short numbered
lines; "Outcomes" as 4 flags with state (2 filled, 2 empty); "Amir’s notes for this stop" as two chips "Tempo" and "Med ball work".
Under it stops 3-5 small, each with its link line ("Turns force into speed", "Sharpens it for the season", "Resets you"), 4 and 5
with a small lock.
Lines: + «داستان چرخه‌ها و ربطشون به هم رو از همه بهتر می‌گه.» − «یه صفحه‌ی بلند دیگه؛ یادداشت‌های کلی (روزهای سخت، بین جلسه‌ها) جای روشنی ندارن.»

### Panel: «توی b، هر یادداشت کی میاد»
A small two-column table (note | when it shows on Home or the day): Understanding tempo | the first day with a tempo · Understanding
effort | the first week of a cycle · Priority area this month | the first day of the month · The med ball work | the first day with a
med ball · Week 4 – deload | Home, all of week 4 · Between sessions | after you finish a session · Rough days | when the check-in says
sleep or energy is low. Under it one line: «هر یادداشت فقط یه بار سر وقتش میاد و بعد میره توی کتابچه‌ی تب Coach، با نقطه‌ی «تازه» تا خونده بشه.»

### Panel: «نقشه‌ی چرخه‌ها، توی هر سه»
A horizontal strip of the 5 cycles as connected pills (done, now, next, locked, locked) with the link lines under each, as it will
look wherever the road appears.

---

## Helper 3 — `prog18.py`, prefix `g18`: the card at the top of Progress

Progress header colour: lilac (`lean-recov`), tab bar `R.tabbar(1)`. Screen header: small "Alex Rivera", big "Progress".

Section heading: `<h2>۳. کارت بالای Progress: سه راه</h2>`

Intro:
«امروز سه جای جدا: کارت سبز بزرگ (اسم چرخه، تاریخ، هفته، جلسه‌ها، یه جمله‌ی تو، سه حرکتی که بالا رفته)، زیرش یه کارت سفید جدا برای هدف ماه (اگه تعیین نشده باشه هیچی نیست)، و دستاوردها ۸۰۰ پیکسل پایین‌تر توی «اعداد تو». هدف‌های چرخه هم ته صفحه، بسته. هر سه راه این‌ها رو یه کارت می‌کنن، روی همون رنگ یاسی Progress، نه سبز.»

Panel `امروز`: `r16-prog-today.webp`, caption «Progress امروز (با داده‌ی ساختگی): کارت سبز، کارت هدف، و دستاوردها پایین‌تر».

The content: Cycle 2 of 5 "Load & Build", 1 Dec – 4 Jan, Week 2 of 5, 6 of 15 sessions. December goal from Amir: "Hit all 3
sessions every week and log your effort on every set." (2 of 4 weeks done). Wins this cycle: 3 lifts up (Med ball rotational
throw +3.5 kg; Back squat +5 kg; RDL +7.5 kg). Achievements this cycle: 2 new (draw 2 small round emblems, e.g. a flame badge and a
trophy badge), 8 of 33 in all. Outcomes: 2 of 4 on track. Cycle picture: `w3-strength`.

### a · یه کارت، همه‌چیز زیر هم
One tall card: the cycle picture as a band at the top (about 120 px) with "Cycle 2 of 5" and "Load & Build" in white over a
dark fade; then rows: "December goal · from Amir" with a small ring (2/4) and the goal text; "This cycle" with "Week 2 of 5" and a
5-segment bar and "6 of 15 sessions" with a thin bar; "3 lifts up" as 3 short rows; "2 new badges" with the emblems and "8 of 33".
Lines: + «هیچی جا نمی‌مونه.» − «بلنده و چشم نمی‌دونه اول کجا بره.»

### b · اول هدف ماه (my pick, `rec=True`)
Card: a thin top line "Cycle 2 · Load & Build · Week 2 of 5" with a slim 5-segment bar in lilac; then the hero: small clay-free
label "December goal" with AA avatar and "from Amir", the goal text BIG in ink (about 21px, semibold), and on the right a ring
"2 of 4 weeks". Under the hero, three tiles in a row, each a kind tint: "3 lifts up" (`k-str`, an up arrow), "2 new badges"
(`k-pow`, the two tiny emblems), "Outcomes 2 of 4" (`k-recov`, 4 tiny ticks). At the bottom a quiet "Share a win ›".
Below the card in the same frame, the next section label "Your numbers" peeking.
Lines: + «اول اون یه کار مهم ماه دیده می‌شه، که خودت براش گذاشتی؛ سه عدد این چرخه با یه نگاه، هر کدوم یه ضربه تا جزئیات.» − «جمله‌ی تو درباره‌ی چرخه از این کارت میره توی نقشه‌ی چرخه‌ها.»

### c · تابلوی امتیاز
Under a slim cycle header line ("Cycle 2 · Load & Build · Week 2 of 5"), a 2×2 grid of big-number tiles in kind tints: Goal `2/4`
weeks (`k-recov`), Sessions `6/15` (`k-str`), Lifts up `3` (`k-pow`), New badges `2` (`k-cond`). Each tile: the big number, a small
label, nothing else.
Lines: + «سریع‌ترین برای یه نگاه، کم‌نوشته‌ترین.» − «خود هدف دیده نمی‌شه، فقط عددش؛ بازیکن باید بزنه تا بفهمه هدف چیه.»

### Panel: «b توی حالت‌های دیگه»
Four small cards side by side (just the card, no phone), each with a caption:
1. «هدف هنوز تعیین نشده» — the hero shows this cycle’s first aim instead: label "This cycle", text "Progress the squat and hinge
   with real load.", no ring.
2. «هدف انجام شد» — ring full with a tick, "Done" and a "Share" button.
3. «هفته‌ی آخر» — the top line reads "Load & Build · 5 days left".
4. «چرخه تموم شد» — "Cycle 2 done · Finished 4 Jan", the three tiles become a recap: "3 of 4 outcomes hit", "4 lifts up", "3 new
   badges", and a button "Share your cycle".

### Panel: «توی هر سه»  (`<ul class="rules">`)
- «یه کارت به‌جای سه جا؛ رنگ یاسی Progress، نه سبز.»
- «هدف ماه رو همیشه تو می‌ذاری (از گزارش آخر چرخه). اگه نذاشته باشی، اولین هدف چرخه جاش رو می‌گیره، نه یه جای خالی.»
- «هدف ماه قبل که انجام شده، یه هفته کوچیک زیر کارت می‌مونه، نه یه کارت دوم.»
- «همه‌ی دستاوردها و اعداد هنوز پایین‌تر توی «اعداد تو» هستن؛ این کارت فقط این چرخه رو نشون می‌ده.»
