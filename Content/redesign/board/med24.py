# The missing screens, medium priority (prefix z24), Amir 2026-12-08 "continue": records, body weight, the achievements
# cabinet, the habits page, the share sheet, the unit menu. Every element and word from today's program.html (origin/main),
# ordered with the build rules (main action first, one big black block, 12 px floor, 4 · 8 · 12 · 16 · 24).
import icons3 as I3
import flow4 as F4
import whole20 as W20
import miss23 as Z23
import fix22 as Z22F

R = None


def back_hdr(small, big, right=''):
    return (f'<div class="z24h"><span class="f4ib round">{R.ic("back", 18)}</span><span class="z24ht"><small>{small}</small>'
            f'<h2>{big}</h2></span>{right}</div>')


def scr(inner, lean, tab=1):
    return R.screen(R.status() + inner + '<div class="pad"></div>' + R.tabbar5(tab), lean, False, 'en', 'w20s z22s z24s')


def spark(pts, k='str', w=70, h=26):
    mx, mn = max(pts), min(pts)
    xs = [round(i * w / (len(pts) - 1), 1) for i in range(len(pts))]
    ys = [round(h - 3 - (p - mn) / ((mx - mn) or 1) * (h - 6), 1) for p in pts]
    line = ' '.join(f'{x},{y}' for x, y in zip(xs, ys))
    return (f'<svg class="z24sp k-{k}" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><polyline points="{line}"/>'
            f'<circle cx="{xs[-1]}" cy="{ys[-1]}" r="3"/></svg>')


# ---------------- 1 · records ----------------
LIFTS = [('Barbell Back Squat', '▲ 12.5 kg', '3 days ago', [72.5, 75, 77.5, 80, 85], '85', 'kg'),
         ('Dumbbell Romanian Deadlift', '▲ 6 kg', '3 days ago', [24, 26, 28, 30, 30], '30', 'kg / hand'),
         ('Half-Kneeling Landmine Press', 'No change yet', '1 week ago', [27.5, 27.5, 30, 30], '30', 'kg'),
         ('Trap Bar Deadlift', 'First estimate', '2 weeks ago', [105, 105], '105', 'kg')]


def lift_row(n, trend, ago, pts, val, unit):
    return (f'<div class="tap z24lr"><span class="exn"><b>{n}</b><small>{trend} · {ago}</small></span>{spark(pts, w=48)}'
            f'<span class="z24lv"><b>{val}</b><small>{unit}</small></span></div>')


def records():
    cover = ('<div class="cd z24cv"><span><b>85 <em>kg</em></b><small>Back Squat</small></span>'
             '<span><b>1.2<em>×</em></b><small>your body weight</small></span><span><b>6</b><small>lifts</small></span></div>'
             '<p class="z24ln">You can lift 1.2 times your own body weight on the Back Squat. On court that counts for more than the raw kilos.</p>')
    due = ('<div class="cd z24due"><small>Due for a retest</small><div class="z24dr"><span class="exn"><b>Barbell Back Squat</b>'
           '<small>85 kg · logged 5 weeks ago</small></span><span class="z23blk">Test 5RM</span></div></div>')
    rows = ''.join(lift_row(*l) for l in LIFTS)
    lifts = (f'<div class="sl">Your lifts</div><div class="cd z24ls">{rows}</div>'
             '<p class="z24nt">Tap any lift to see how it has moved. Worked out from your sets, or entered after a test.</p>')
    assist = ('<div class="sl">Assisted lifts</div><div class="cd z24ls"><div class="tap z24lr"><span class="exn"><b>Assisted Pull-Up</b>'
              '<small>Least help 20 kg × 6 · ▼ 10 kg less help since you started</small></span></div></div>')
    doors = ('<div class="cd tap z24door"><span class="exn"><b>Log a max</b><small>Tested one in the gym? Add it here.</small></span>' + R.chev() + '</div>'
             '<div class="cd tap z24door"><span class="exn"><b>How this works</b><small>The most you could lift once, worked out from your sets. You never have to test it.</small></span>'
             + R.chev(down=True) + '</div>')
    return scr(back_hdr('Your best lifts', 'Personal records') + cover + due + lifts + assist + doors, 'lean-recov')


def chart(pts, labels, k='str', h=110, avg=None):
    w = 270
    mx, mn = max(pts), min(pts)
    xs = [round(8 + i * (w - 16) / (len(pts) - 1), 1) for i in range(len(pts))]
    ys = [round(h - 10 - (p - mn) / ((mx - mn) or 1) * (h - 24), 1) for p in pts]
    dots = ''.join(f'<circle cx="{x}" cy="{y}" r="3.2"/>' for x, y in zip(xs, ys))
    line = ' '.join(f'{x},{y}' for x, y in zip(xs, ys))
    if avg:
        ay = [round(h - 10 - (p - mn) / ((mx - mn) or 1) * (h - 24), 1) for p in avg]
        line = ' '.join(f'{x},{y}' for x, y in zip(xs, ay))
        dots = ''.join(f'<circle class="raw" cx="{x}" cy="{y}" r="2.6"/>' for x, y in zip(xs, ys))
    lab = ''.join(f'<span>{t}</span>' for t in labels)
    return (f'<svg class="z24ch k-{k}" viewBox="0 0 {w} {h}" preserveAspectRatio="none"><polyline points="{line}"/>{dots}</svg>'
            f'<div class="z24chl">{lab}</div>')


def lift_history():
    cover = ('<div class="cd z24cv"><span><b>85 <em>kg</em></b><small>estimate</small></span>'
             '<span><b>+12.5</b><small>kg since first</small></span><span><b>5</b><small>entries</small></span></div>')
    band = (f'<div class="cd z24band">{I3.oc("trophy", 34)}<span class="exn"><b>New best</b><small>5 kg over your last best</small></span>'
            '<span class="z23blk sm">Share</span></div>')
    ch = '<div class="cd z24chc">' + chart([72.5, 75, 77.5, 80, 85], ['Sep', 'Oct', 'Nov', 'Dec']) + '</div>'
    ent = [('5 Dec', '67.5 kg × 6 @ effort 8', 'from your sets · Good estimate', '85'),
           ('21 Nov', '65 kg × 6 @ effort 8', 'from your sets · Good estimate', '80'),
           ('7 Nov', '62.5 kg × 6 @ effort 8', 'from your sets · Good estimate', '77.5'),
           ('20 Oct', '70 kg × 5 @ effort 9', 'tested', '75')]
    rows = ''.join(f'<div class="z24er"><span class="exn"><b>{d} · {s}</b><small>{t}</small></span><b class="z24ev">{v}</b><span class="z24x">✕</span></div>'
                   for d, s, t, v in ent)
    every = f'<div class="sl">Every entry</div><div class="cd z24ls">{rows}</div>'
    links = ('<div class="cd tap z24door"><span class="exn"><b>Your history</b><small>Every session of this lift</small></span>' + R.chev() + '</div>'
             '<p class="z24nt">Every entry names the set it came from. Heavier sets closer to failure give the sharper numbers.</p>')
    return scr(back_hdr('Personal records', 'Barbell Back Squat') + band + cover + ch + every + links, 'lean-recov')


def log_max():
    eff = ''.join(f'<span class="{"on" if n == 8 else ""}">{n}</span>' for n in range(6, 11))
    form = ('<div class="cd z24fm"><small class="z24lb">What you lifted</small>'
            '<div class="z24in"><label><small>Weight</small><b>70</b><em>kg ▾</em></label><label><small>Reps</small><b>5</b></label></div>'
            f'<small class="z24lb">How hard?</small><div class="z24eff">{eff}</div></div>')
    out = ('<div class="cd z24out"><small>Your estimate</small><b>87.5 <em>kg</em></b>'
           '<span class="z24gr"><i>Sharp</i>how much to trust it</span>'
           '<p>Heavy, and you stopped close to your limit. This is as good as it gets.</p>'
           '<div class="z24os"><span>2 reps left in you</span><span>1.2 × body weight</span></div></div>')
    when = '<div class="cd z24when"><b>When</b><span>Today, 8 Dec</span></div>'
    save = f'<div class="start">{R.ic("check", 16)}Save to Personal records</div>'
    note = '<p class="z24nt">A date in the past is fine. Log the day you lifted it, not the day you got round to typing it in.</p>'
    intro = '<p class="z24ln">Put in the heaviest set you did, how many reps, and how hard it felt out of 10.</p>'
    return scr(back_hdr('Log a max', 'Barbell Back Squat') + intro + form + out + when + save + note, 'lean-recov')


# ---------------- 2 · body weight ----------------
def body_weight():
    entry = ('<div class="cd z24we"><small>Today’s weight</small><div><span class="z24wi">kg</span><span class="z23blk">Weigh in</span></div></div>')
    chips = '<div class="z24rg"><span>7 days</span><span class="on">1 month</span><span>3 months</span></div>'
    raw = [72.0, 71.8, 72.1, 71.6, 71.7, 71.5, 71.9, 71.4, 71.3, 71.4]
    avg = [72.0, 71.9, 71.9, 71.85, 71.8, 71.7, 71.7, 71.6, 71.5, 71.45]
    ch = ('<div class="cd z24chc"><div class="z24wtop"><span><b>71.4 <em>kg</em></b><small>Last weighed today</small></span>'
          '<span><b>−0.6 <em>kg</em></b><small>down over the month</small></span></div>' + chips
          + chart(raw, ['10 Nov', '20 Nov', '30 Nov', '8 Dec'], 'recov', 100, avg) + '</div>'
          '<p class="z24nt">The line is a 7-day average, the dots are what you actually weighed. Day to day a kilo is water. The line is the real answer.</p>')
    rows = ''.join(f'<div class="z24er"><span class="exn"><b>{d}</b></span><b class="z24ev">{v} kg</b><span class="z24x">✕</span></div>'
                   for d, v in [('Today', '71.4'), ('6 Dec', '71.3'), ('4 Dec', '71.4'), ('2 Dec', '71.9')])
    every = f'<div class="sl">Every reading · 18</div><div class="cd z24ls">{rows}</div><p class="z24del">Delete all my weight history</p>'
    return scr(back_hdr('Your numbers', 'Body weight') + entry + ch + every, 'lean-recov')


# ---------------- 3 · achievements ----------------
TIER = {'ink': ('#3A3D47', '#ECECF0'), 'grass': ('#2F8F46', '#E3F4E7'), 'clay': ('#C7552F', '#FBE9E2'),
        'night': ('#2B3A67', '#E4E8F4'), 'champ': ('#B8860B', '#FBF1D6')}


def emb(o, tier=None, size=40):
    if tier is None:
        return f'<span class="z24em off">{I3.oc(o, size)}</span>'
    c, g = TIER[tier]
    return f'<span class="z24em" style="--tc:{c};--tg:{g}">{I3.oc(o, size)}</span>'


def cell(o, tier, name, sub, new=False):
    return (f'<div class="z24cell{" off" if tier is None else ""}">{emb(o, tier)}{"<i class=z24new>New</i>" if new else ""}'
            f'<b>{name}</b><small>{sub}</small></div>')


def cabinet():
    latest = (cell('calendar', 'clay', '25 sessions', '5 Dec', True) + cell('flame', 'grass', '4 weeks in a row', '1 Dec', True)
              + cell('trophy', 'ink', 'New best', '5 Dec'))
    nxt = ('<div class="cd tap z24nx2"><span class="z24nxi">' + emb('calendar', None, 34) + '</span><span class="exn"><small>Next up</small><b>Century · Clay</b>'
           '<small>Finish 100 sessions with Amir. 26 of 100.</small><i class="f4prog k-str"><b style="width:26%"></b></i></span></div>')
    hon = ('<div class="z24two"><div class="cd tap z24hon">' + I3.oc('star', 30) + '<b>Full Month</b><small>November 2026</small></div>'
           '<div class="cd tap z24hon">' + I3.oc('medal', 30) + '<b>November goal</b><small>Done 30 Nov</small></div></div>')
    lvl = ('<div class="cd tap z24lvl"><span class="z24md">' + I3.oc('medal', 38) + '</span><span class="exn"><b>Level 12 · Slate</b>'
           '<small>2 of 11 medals · 340 XP to level 13</small></span>' + R.chev() + '</div>')
    chips = ''.join(f'<span class="{"on" if c == "All" else ""}">{c}</span>' for c in ['All', 'Won', 'To win', 'Consistency', 'Commitment', 'Progress', 'Resilience'])
    shelf = (cell('calendar', 'grass', '10 sessions', '12 Oct') + cell('calendar', 'clay', '25 sessions', '5 Dec')
             + cell('calendar', None, '50 sessions', '26 of 50') + cell('flame', 'ink', '2 weeks in a row', '17 Nov')
             + cell('flame', 'grass', '4 weeks in a row', '1 Dec') + cell('flame', None, '8 weeks in a row', '4 of 8'))
    body = (back_hdr('Your numbers', 'Achievements') + '<p class="z24ln b">31 won · 96 to win</p>'
            + '<div class="sl">New</div><div class="z24grid">' + latest + '</div>'
            + nxt + '<div class="sl">Honours and goals</div>' + hon + lvl
            + '<div class="sl">All achievements</div><div class="z24fc">' + chips + '</div>'
            + '<div class="z24sh2">Sessions <small>2 of 3</small></div><div class="z24grid">' + shelf[:shelf.index('<div class="z24cell"><span class="z24em" style="--tc:#3A3D47')] + '</div>'
            + '<div class="z24sh2">Weeks in a row <small>2 of 3</small></div><div class="z24grid">' + shelf[shelf.index('<div class="z24cell"><span class="z24em" style="--tc:#3A3D47'):] + '</div>'
            + '<div class="cd tap z24door"><span class="exn"><b>How it works</b><small>What a day counts for, and what everything is worth.</small></span>' + R.chev() + '</div>')
    return scr(body, 'lean-recov')


def emblem_sheet():
    body = ('<div class="z24es">' + emb('calendar', 'clay', 64) + '<small>Commitment · Clay</small><h3>25 sessions</h3>'
            '<p>Finish 25 sessions with Amir.</p><span class="z24won">Won 5 Dec · +150 XP</span>'
            f'<div class="start">Share it</div><u class="z23u">Tell the crew</u></div>')
    return Z23.tall(back_hdr('Your numbers', 'Achievements') + Z23.sheet(body), 'lean-recov', '', 560)


# ---------------- 4 · the habits page ----------------
HAB5 = [('kettlebell', 'str', 'Finish your session', 'Session pays it'), ('sneaker', 'pow', 'Walk 10,000 steps', '+20 XP a day'),
        ('moon', 'recov', 'Sleep 7.5+ hours', '+20 XP a day'), ('egg', 'cond', '3 protein meals', '+20 XP a day'),
        ('drop', 'habit', 'Drink 8 glasses', '+20 XP a day')]
WEEK = [[2, 2, 0, 2, 2, 1, 2], [2, 1, 2, 2, 1, 2, 1], [2, 2, 2, 1, 2, 2, 2], [1, 2, 0, 2, 2, 1, 1], [2, 2, 1, 2, 2, 2, 1]]


def habits_page():
    figs = ('<div class="cd z24hf"><span><b>12</b><small>days in a row</small></span><span><b>18</b><small>days this month</small></span>'
            '<span><b>1,240</b><small>XP from habits</small></span></div>')
    head = ''.join(f'<span>{d}</span>' for d in 'MTWTFSS')
    rows = ''
    for (o, k, n, _), wk in zip(HAB5, WEEK):
        cells = ''.join(f'<i class="s{v} k-{k}"></i>' for v in wk)
        rows += f'<div class="z24wr">{I3.oc(o, 20)}{cells}</div>'
    week = f'<div class="cd z24wk"><div class="z24wr hd"><span></span>{head}</div>{rows}</div>'
    door = ('<div class="cd tap z24door"><span class="exn"><b>From your habits</b><small>4 of 9 · next: Human Sprinkler II, 6 of 10 days</small></span>' + R.chev() + '</div>')
    five = ''.join(f'<div class="z24hr">{I3.oc(o, 30)}<span class="exn"><b>{n}</b></span><em>{x}</em></div>' for o, k, n, x in HAB5)
    lst = ('<div class="sl">The five <small>· the same for everyone</small></div>'
           f'<div class="cd z24ls z24pad">{five}</div>'
           '<div class="sl">Yours</div><div class="cd z24ls z24pad"><div class="z24hr">' + I3.oc('lotus', 30)
           + '<span class="exn"><b>Stretch 10 minutes</b><small>+15 XP</small></span><span class="m10tg on"><i></i></span><span class="z24x">✕</span></div></div>')
    add = ''.join(f'<span>+ {t}</span>' for t in ['Breathe 10 minutes', 'Take your supplements', 'Play your sport', 'No sugar', 'Read 10 minutes'])
    addb = (f'<div class="sl">Add one</div><div class="z24fc wrap">{add}</div>'
            '<div class="z24add"><span>Anything else you hold yourself to</span><b>Add</b></div>'
            '<p class="z24nt">You can keep 2 more of your own. Switching one off keeps every point it has already earned. Deleting one of your own takes its points with it.</p>')
    return scr(back_hdr('Your habits', 'Daily habits') + figs + week + door + lst + addb, 'lean-habit', 0)


# ---------------- 5 · the share sheet ----------------
def share_sheet():
    pick = ('<div class="z24pk"><span class="on"><img src="img/w3-strength.webp" alt=""></span><span><img src="img/s1-loft-shuffle.webp" alt=""></span>'
            '<span class="z24pkc">' + I3.oc('trophy', 26) + '</span></div>')
    prev = ('<div class="z24prev"><img src="img/w3-strength.webp" alt=""><span class="z24pvt"><small>Cycle complete</small><b>Load &amp; Build</b>'
            '<em>20 sessions · squat +12.5 kg</em><i>AA · Amir Ardekani</i></span></div>')
    opts = ('<div class="z24op"><b>Size</b><span class="z23seg"><span class="on">Story</span><span>Post</span></span></div>'
            '<div class="z24op"><b>Language</b><span class="z23seg"><span class="on">English</span><span>فارسی</span></span></div>'
            '<div class="z24op"><b>Show the weights</b><span class="m10tg on"><i></i></span></div>'
            '<div class="z24op"><b>Show my name</b><span class="m10tg on"><i></i></span></div>'
            '<div class="z24op"><b>Use your own photo</b>' + R.chev() + '</div>')
    btns = ('<div class="start">Share</div><div class="z24two2"><span>Save image</span><span>Copy caption</span></div>'
            '<p class="z24nt c">Mention @amirardekanian in your Story so Amir can share it too.</p>')
    body = '<small class="z23eb">Share your cycle</small>' + pick + prev + btns + opts
    return Z23.tall(back_hdr('Progress', 'Your road') + Z23.sheet(body), 'lean-recov', 'z24shf', 840)


# ---------------- 6 · the unit menu ----------------
def unit_menu():
    rows = ''.join(f'<div class="z24ur{" on" if n == "Kilograms" else ""}"><i></i><span><b>{n}</b><small>{h}</small></span></div>'
                   for n, h in [('Kilograms', 'kg'), ('Pounds', 'lb'), ('Plates', 'how many plates on the stack')])
    table = ('<div class="cd z24tbl"><div class="z24th"><span>Set</span><span class="z24ub">kg ▾</span><span>Reps</span><span></span></div>'
             + ''.join(f'<div class="z24tr"><span>{i}</span><span class="z24bx">{w}</span><span class="z24bx">6</span><span class="z24ck{" d" if i == 1 else ""}"></span></div>'
                       for i, w in [(1, '62.5'), (2, ''), (3, '')]) + '</div>')
    menu = f'<div class="z24um"><small>Weight in</small>{rows}</div>'
    toast = ('<div class="z24ut"><small>Weight unit</small><p>Weights are now in lb. The numbers you typed did not change.</p>'
             '<div><b>Undo</b><b>Keep it</b></div></div>')
    return Z23.mini('<div class="z24ul"><b class="z24un">Barbell Back Squat</b>' + table + menu + '</div>' + toast, 'z24umf')


# ---------------- 7 · the readiness card with all five (if they stay) ----------------
ASK5 = [('Sleep', 'Very poor', 'Excellent', 3, 'Good'), ('Energy', 'Exhausted', 'Very fresh', 2, 'OK'),
        ('Sore muscles', 'Very sore', 'None', 1, 'Sore'), ('Stress', 'Very stressed', 'Great', None, ''),
        ('Overall', 'Not ready', 'Fully ready', None, '')]


def ask5():
    rows = ''
    for n, lo, hi, pick, word in ASK5:
        dots = ''.join(f'<i class="{"on" if pick is not None and j == pick else ""}"></i>' for j in range(5))
        rows += f'<div class="z24q"><b>{n}</b><span class="z22tr">{dots}</span><em>{word}</em></div>'
    where = ('<div class="z22where"><b>Where?</b><div>' + ''.join(f'<span class="{"on" if w == "Hamstring" else ""}">{w}</span>'
             for w in ['Ankle &amp; calf', 'Knee', 'Hip &amp; groin', 'Hamstring', 'Low back', 'Shoulder']) + '</div></div>')
    pain = ('<div class="z22pn"><b>Anything hurting?<small>pain, not soreness</small></b>'
            '<span class="z22yn"><span>No</span><span>Yes</span></span></div>')
    court = '<div class="z22court">Court, last 24 h: <b>Padel · 90 min · hard</b><u>Change</u></div>'
    return ('<div class="cd z22ask"><div class="z22ah"><b>How are you walking in?</b><small>15 s</small></div>'
            '<div class="z24ax"><i></i><span><small>worst</small><small>best</small></span><i></i></div>' + rows + where + pain + court + '</div>')


# ---------------- the board section ----------------
fig = Z23.fig
row = Z23.row


def _notes():
    return [
        ('رکوردها', 'امروز سرصفحه «<bdi>Personal Records</bdi>» با حرف بزرگه و ردیفش توی <bdi>Progress</bdi> «<bdi>Personal records</bdi>»: یه اسم شد. '
                    'وقتی تو یه حرکت رو برای تست علامت زدی و هفته‌ی آخر چرخه‌ست، «<bdi>Test 5RM</bdi>» تنها دکمه‌ی مشکیه؛ وگرنه «<bdi>Log a max</bdi>» یه ردیف آرومه پایین. '
                    'صفحه‌ی یه حرکت: نوار «رکورد تازه» با <bdi>Share</bdi> اول، بعد عددها و نمودار. فرم: وزن، تکرار، «چقدر سخت؟»، و تخمین زنده با «چقدر بهش اعتماد کنی».'),
        ('وزن بدن', 'امروز اول عددها میان و جعبه‌ی وزن زیرشون. اینجا «وزن امروز» اول، چون کار اصلی صفحه همینه؛ عددها روی نمودار. '
                    '«همه‌ی تاریخچه رو پاک کن» ته صفحه، قرمز، با لمس دوم.'),
        ('افتخارها', 'امروز «بعدی» اوله و «تازه»ها چهارم. اینجا «تازه»ها اول، چون کسی که از عدد «۲ تازه» اومده دنبال همیناست. '
                     'افتخارها و هدف‌ها یه ردیف دوتایی، مدال سطح یه ردیف، بعد همه با فیلتر. رنگ زمینه‌ی هر نشان همون پنج درجه‌ی امروزه '
                     '(<bdi>Ink · Grass · Clay · Night · Champion</bdi>)؛ نبرده خاکستری با «۲۶ از ۵۰».'),
        ('صفحه‌ی عادت‌ها', 'همه‌ی امروز: دو عدد و <bdi>XP</bdi>، جدول هفته (هر عادت یه ردیف با رنگ خودش)، پنج تای همه با «برای همه» یه بار کنار اسم گروه، '
                           'مال خودت با کلید و ✕، «یکی اضافه کن» با چیپ‌ها. هدف‌ها امروز هم قابل عوض کردن نیستن، اینجا هم نه.'),
        ('فرستادن', 'امروز گزینه‌ها اول میان و دکمه‌ی <bdi>Share</bdi> ته. اینجا پیش‌نمایش و <bdi>Share</bdi> مشکی بالا، گزینه‌ها زیرش، چون بیشتر آدم‌ها همون پیش‌فرض رو می‌فرستن. '
                    'واتساپ و اینستاگرام جدا ندارن: <bdi>Share</bdi> همون صفحه‌ی خود گوشی رو باز می‌کنه. نوشته روی عکس اینجا درسته: این خود عکسیه که پست می‌شه، و قانون «نوشته نه روی عکس» برای صفحه‌های خود اپه.'),
        ('منوی واحد', 'همون سه تای امروز با توضیحشون. عددها تبدیل نمی‌شن، فقط اسمشون عوض می‌شه، و پیغام همینو می‌گه با <bdi>Undo</bdi>.'),
        ('«لحظه‌های تو»', 'حذف می‌شه. خودت ۲۵ اکتبر گفتی حذفش کنیم؛ اون روز درش برداشته شد ولی خود صفحه توی کد موند. '
                          'هر چیزی که توش بود جای دیگه هست: حرف‌های کوتاه تو توی تب مربی (از همون روز)، نشان‌ها و «۲۵ جلسه» و «۴ هفته پشت سر هم» توی قفسه، '
                          'افتخارهای ماه و هدف‌های تیک‌خورده توی «افتخارها و هدف‌ها»ی قفسه. فقط خود صفحه می‌ره؛ فهرستی که قفسه ازش می‌خونه می‌مونه.'),
    ]


def section():
    r1 = [fig('رکوردها', 'با یه تست که وقتشه', records()),
          fig('یه حرکت', 'رکورد تازه، نمودار، همه‌ی ثبت‌ها', lift_history()),
          fig('«<bdi>Log a max</bdi>»', 'تخمین زنده', log_max())]
    r2 = [fig('وزن بدن', '«وزن امروز» اول', body_weight())]
    r3 = [fig('قفسه', '«تازه»ها اول', cabinet()), fig('یه نشان', '', emblem_sheet())]
    r4 = [fig('صفحه‌ی عادت‌ها', '', habits_page())]
    r5 = [fig('فرستادن', 'پیش‌نمایش و <bdi>Share</bdi> بالا', share_sheet())]
    r6 = [fig('منوی واحد', 'و پیغامش با <bdi>Undo</bdi>', unit_menu())]
    r7 = [fig('چکاپ الان روی بُرد', 'سه سؤال: خواب، انرژی، کوفتگی', Z23.mini(Z22F.ask('en', True), 'z22mini')),
          fig('چکاپ با هر پنج تا', 'پیشنهاد من، اگه استرس و حال کلی بمونن', Z23.mini(ask5(), 'z22mini'))]
    notes = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in _notes())
    return ('<div id="z24"><h2>۳. صفحه‌های متوسط: رکوردها، وزن، افتخارها، عادت‌ها، فرستادن، واحد</h2>'
            '<p class="ns">مثل قبلی: همه‌ی کلمه‌ها و دکمه‌ها از اپ امروز، فقط ترتیب و شکل عوض شده، با قانون‌های ساخت.</p>'
            + row('رکوردها', r1) + row('وزن بدن', r2) + row('افتخارها', r3) + row('عادت‌ها', r4) + row('فرستادن', r5) + row('منوی واحد', r6) + row('چکاپ، اگه هر پنج تا بمونن', r7)
            + f'<div class="panel f4after"><h3>چرا این شکلی</h3><table class="tok z22tab"><tbody>{notes}</tbody></table></div></div>')


CSS = '''
#z24 .w20h{margin:26px 4px 8px;font-size:17px}
#z24 .w20row{display:flex;gap:18px;overflow-x:auto;align-items:flex-start;padding:4px 4px 16px;direction:ltr;scroll-snap-type:x proximity}
#z24 .w20f{flex:0 0 316px;margin:0;scroll-snap-align:start}
#z24 .w20f>.scr{margin:0 auto}
#z24 .w20cap{direction:rtl;text-align:right;margin:0 6px 8px;min-height:62px}
#z24 .w20cap b{display:block;font-size:14.5px}
#z24 .w20cap small{display:block;font-size:12px;color:var(--mut);line-height:1.55}
.z24h{display:flex;align-items:center;gap:12px;margin:8px 0 4px}
.z24ht{display:flex;flex-direction:column;flex:1}
.z24ht small{font-size:12px;font-weight:500}
.z24ht h2{font-size:22px;font-weight:600;line-height:1.2}
.z24ln{font-size:13px;color:var(--sub);line-height:1.5;margin:8px 4px 0}
.z24ln.b{color:var(--ink);font-weight:600;margin-top:4px}
.z24nt{font-size:12px;color:var(--sub);line-height:1.5;margin:8px 4px 0}
.z24nt.c{text-align:center}
.z24cv{display:grid;grid-template-columns:repeat(3,1fr);padding:12px 8px;margin-top:12px}
.z24cv span{display:flex;flex-direction:column;align-items:center;text-align:center}
.z24cv b{font-size:22px;font-weight:400;line-height:1.1}
.z24cv b em{font-style:normal;font-size:12px;color:var(--sub)}
.z24cv small{font-size:12px;color:var(--sub)}
.z24due{padding:12px 16px;margin-top:12px}
.z24due>small{font-size:12px;font-weight:600;color:#B4460C}
.z24dr{display:flex;align-items:center;gap:12px;margin-top:4px}
.z23blk.sm{height:32px;padding:0 14px;font-size:13px}
.z24ls{padding:0 12px}
.z24ls.z24pad{padding:0 12px}
.z24lr{display:flex;align-items:center;gap:8px;padding:12px 0;border-top:1px solid var(--hair)}
.z24lr:first-child{border-top:0}
.z24lr .exn small{font-size:12px}
.z24sp{flex:none;fill:none}
.z24sp polyline{stroke:var(--f);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.z24sp circle{fill:var(--f)}
.z24lv{display:flex;flex-direction:column;align-items:flex-end;min-width:52px}
.z24lv b{font-size:20px;font-weight:400;line-height:1}
.z24lv small{font-size:12px;color:var(--sub)}
.z24door{display:flex;align-items:center;gap:12px;padding:12px 16px;margin-top:12px}
.z24door .exn small{font-size:12px;line-height:1.4}
.z24band{display:flex;align-items:center;gap:12px;padding:12px 16px;margin-top:12px}
.z24chc{padding:12px 12px 8px;margin-top:12px}
.z24ch{width:100%;height:110px;display:block;fill:none}
.z24ch polyline{stroke:var(--f);stroke-width:2.4;fill:none;stroke-linejoin:round;stroke-linecap:round}
.z24ch circle{fill:var(--f)}
.z24ch circle.raw{fill:var(--cd);stroke:var(--f);stroke-width:1.6}
.z24chl{display:flex;justify-content:space-between;font-size:12px;color:var(--sub);padding:0 4px}
.z24er{display:flex;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--hair)}
.z24er:first-child{border-top:0}
.z24er .exn b{font-size:13px}
.z24er .exn small{font-size:12px}
.z24ev{font-size:15px;font-weight:600}
.z24x{font-size:13px;color:var(--sub);width:24px;text-align:center}
.z24fm{padding:12px 16px;margin-top:12px}
.z24lb{display:block;font-size:12px;font-weight:600;color:var(--sub);margin:4px 0 8px}
.z24in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px}
.z24in label{display:flex;flex-direction:column;background:var(--pg);border-radius:14px;padding:8px 12px;position:relative;min-width:0}
.z24in small{font-size:12px;color:var(--sub)}
.z24in b{font-size:26px;font-weight:300}
.z24in em{position:absolute;right:8px;top:8px;font-style:normal;font-size:12px;font-weight:600;background:var(--cd);border-radius:99px;padding:2px 8px}
.z24eff{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.z24eff span{text-align:center;font-size:14px;font-weight:600;padding:8px 0;border-radius:10px;background:var(--pg)}
.z24eff span.on{background:#7C83FF;color:#fff}
.z24out{padding:12px 16px;margin-top:12px}
.z24out>small{font-size:12px;color:var(--sub)}
.z24out>b{display:block;font-size:34px;font-weight:300;line-height:1.1}
.z24out>b em{font-style:normal;font-size:14px;color:var(--sub)}
.z24gr{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--sub);margin-top:4px}
.z24gr i{font-style:normal;font-weight:700;color:#fff;background:#2F8F46;border-radius:99px;padding:2px 10px}
.z24out p{font-size:12.5px;line-height:1.45;margin:8px 0}
.z24os{display:flex;gap:8px;flex-wrap:wrap}
.z24os span{font-size:12px;font-weight:600;background:var(--pg);border-radius:99px;padding:4px 10px}
.z24when{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;margin-top:12px;font-size:13.5px}
.z24when span{color:#3D44D6;font-weight:600}
.scr.z24s .start{margin:16px 0 0}
.z24we{padding:12px 16px;margin-top:12px}
.z24we small{font-size:12px;font-weight:600;color:var(--sub)}
.z24we div{display:flex;gap:8px;margin-top:8px}
.z24wi{flex:1;background:var(--pg);border-radius:99px;padding:10px 16px;font-size:15px;color:#A5A8B3}
.z24wtop{display:flex;justify-content:space-between;margin:0 4px 8px}
.z24wtop span{display:flex;flex-direction:column}
.z24wtop span:last-child{align-items:flex-end}
.z24wtop b{font-size:22px;font-weight:400;line-height:1.1}
.z24wtop b em{font-style:normal;font-size:12px;color:var(--sub)}
.z24wtop small{font-size:12px;color:var(--sub)}
.z24rg{display:flex;gap:4px;margin:0 0 8px}
.z24rg span{font-size:12px;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--pg);color:var(--sub)}
.z24rg span.on{background:#17171C;color:#fff}
.z24del{font-size:13px;font-weight:700;color:#C81E63;text-align:center;margin:16px 0 4px}
.z24grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.z24cell{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;background:var(--cd);border-radius:16px;padding:12px 4px;box-shadow:var(--sh)}
.z24cell b{font-size:12px;font-weight:600;line-height:1.25;margin-top:4px}
.z24cell small{font-size:12px;color:var(--sub)}
.z24cell.off b{color:var(--sub)}
.z24em{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--tg);box-shadow:inset 0 0 0 2.5px var(--tc)}
.z24em.off{background:#F1F1F5;box-shadow:inset 0 0 0 2px #E1E2E8}
.z24em.off .io{filter:grayscale(1);opacity:.45}
.z24new{position:absolute;top:6px;right:6px;font-style:normal;font-size:12px;font-weight:700;color:#fff;background:#C7552F;border-radius:99px;padding:1px 7px}
.z24nx2{display:flex;align-items:center;gap:12px;padding:12px 16px;margin-top:12px}
.z24nx2 .exn small{font-size:12px}
.z24nx2 .f4prog{display:block;height:6px;border-radius:4px;background:#ECEDF2;margin-top:6px;overflow:hidden}
.z24nx2 .f4prog b{display:block;height:100%;background:#7C83FF;border-radius:4px}
.z24two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.z24hon{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px}
.z24hon b{font-size:13.5px;margin-top:4px}
.z24hon small{font-size:12px;color:var(--sub)}
.z24lvl{display:flex;align-items:center;gap:12px;padding:12px 16px;margin-top:8px}
.z24lvl .exn small{font-size:12px}
.z24fc{display:flex;gap:6px;overflow-x:auto;margin:0 -10px 8px;padding:0 10px;scrollbar-width:none}
.z24fc span{flex:none;font-size:12px;font-weight:600;padding:6px 12px;border-radius:99px;background:var(--cd);box-shadow:var(--sh);color:var(--sub)}
.z24fc span.on{background:#17171C;color:#fff}
.z24fc.wrap{flex-wrap:wrap;overflow:visible;margin:0 0 8px;padding:0}
.z24fc.wrap span{color:var(--ink)}
.z24sh2{font-size:13.5px;font-weight:600;margin:16px 4px 8px}
.z24sh2 small{font-weight:400;color:var(--sub);font-size:12px}
.z24es{text-align:center;padding:8px 8px 0;display:flex;flex-direction:column;align-items:center}
.z24es .z24em{width:96px;height:96px;margin-bottom:8px}
.z24es small{font-size:12px;font-weight:600;color:var(--sub)}
.z24es h3{font-size:22px;margin:4px 0}
.z24es p{font-size:13.5px;margin:0 0 8px}
.z24es .start{align-self:stretch}
.z24won{font-size:12.5px;font-weight:600;background:var(--pg);border-radius:99px;padding:4px 12px}
.z24hf{display:grid;grid-template-columns:repeat(3,1fr);padding:12px 8px;margin-top:12px}
.z24hf span{display:flex;flex-direction:column;align-items:center;text-align:center}
.z24hf b{font-size:22px;font-weight:400}
.z24hf small{font-size:12px;color:var(--sub);line-height:1.3}
.z24wk{padding:8px 12px;margin-top:12px}
.z24wr{display:grid;grid-template-columns:28px repeat(7,1fr);align-items:center;gap:4px;padding:4px 0}
.z24wr.hd span{font-size:12px;color:var(--sub);text-align:center}
.z24wr i{height:16px;border-radius:5px;background:#EEEFF3}
.z24wr i.s2{background:var(--f)}
.z24wr i.s1{background:var(--p);box-shadow:inset 0 0 0 1.5px var(--f)}
.z24hr{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--hair)}
.z24hr:first-child{border-top:0}
.z24hr .exn b{font-size:13.5px}
.z24hr em{font-style:normal;font-size:12px;color:var(--sub)}
.sl small{font-weight:400}
.z24add{display:flex;align-items:center;gap:8px;background:var(--cd);border-radius:99px;padding:6px 6px 6px 16px;box-shadow:var(--sh)}
.z24add span{flex:1;font-size:13px;color:#A5A8B3}
.z24add b{font-size:13px;background:var(--pg);border-radius:99px;padding:6px 14px}
.z24shf .z23sh{top:84px;overflow:hidden}
.z24pk{display:flex;gap:8px;margin-bottom:8px}
.z24pk span{width:44px;height:56px;border-radius:10px;overflow:hidden;box-shadow:inset 0 0 0 2px transparent;display:grid;place-items:center;background:var(--pg)}
.z24pk span.on{box-shadow:0 0 0 2px #17171C}
.z24pk img{width:100%;height:100%;object-fit:cover}
.z24prev{position:relative;height:250px;border-radius:16px;overflow:hidden;margin-bottom:12px}
.z24prev img{width:100%;height:100%;object-fit:cover;display:block}
.z24pvt{position:absolute;left:0;right:0;bottom:0;padding:48px 16px 14px;background:linear-gradient(180deg,transparent,rgba(10,10,30,.85));color:#fff;display:flex;flex-direction:column}
.z24pvt small{font-size:12px;opacity:.9}
.z24pvt b{font-size:24px}
.z24pvt em{font-style:normal;font-size:12.5px}
.z24pvt i{font-style:normal;font-size:11px;opacity:.8;margin-top:8px}
.z24two2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.z24two2 span{text-align:center;font-size:13px;font-weight:600;padding:10px 0;border-radius:99px;background:var(--pg)}
.z24op{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--hair);font-size:13.5px}
.z24op b{font-weight:600}
.z24umf{width:300px;position:relative;padding-bottom:12px!important}
.z24un{display:block;font-size:15px;margin:4px 4px 8px}
.z24tbl{padding:8px 12px}
.z24th,.z24tr{display:grid;grid-template-columns:36px 1fr 1fr 32px;gap:8px;align-items:center;padding:4px 0}
.z24th span{font-size:12px;color:var(--sub)}
.z24ub{justify-self:start;font-weight:700;color:var(--ink)!important;background:var(--pg);border-radius:99px;padding:2px 10px;box-shadow:0 0 0 2px #7C83FF}
.z24tr span:first-child{font-size:13px;font-weight:600;text-align:center}
.z24bx{background:var(--pg);border-radius:10px;padding:8px;text-align:center;font-size:14px;min-height:20px}
.z24ck{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--hair)}
.z24ck.d{background:#7C83FF;box-shadow:none}
.z24um{position:absolute;left:60px;top:78px;z-index:6;width:220px;background:var(--cd);border-radius:16px;padding:8px;box-shadow:0 10px 30px rgba(23,23,28,.22)}
.z24um>small{display:block;font-size:12px;font-weight:600;color:var(--sub);padding:4px 8px}
.z24ur{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px}
.z24ur i{width:16px;height:16px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--hair);flex:none}
.z24ur.on i{box-shadow:inset 0 0 0 5px #17171C}
.z24ur span{display:flex;flex-direction:column}
.z24ur b{font-size:13.5px}
.z24ur small{font-size:12px;color:var(--sub)}
.z24ul{position:relative;min-height:260px}
.z24ut{background:#17171C;color:#fff;border-radius:16px;padding:12px 14px;margin-top:12px}
.z24ut small{font-size:12px;opacity:.7}
.z24ut p{font-size:13px;line-height:1.45;margin:4px 0 8px}
.z24ut div{display:flex;gap:16px}
.z24ut b{font-size:13px}
.z24ax{display:grid;grid-template-columns:70px 1fr 40px;gap:8px;padding:0 0 2px}
.z24ax span{display:flex;justify-content:space-between;font-size:12px;color:var(--sub)}
.z24q{display:grid;grid-template-columns:70px 1fr 40px;gap:8px;align-items:center;padding:4px 0}
.z24q>b{font-size:13px;font-weight:600;line-height:1.2}
.z24q em{font-style:normal;font-size:12px;font-weight:600;color:#3D44D6;text-align:right}
.z24q .z22tr i{width:20px;height:20px}
'''
