# The fixes (prefix z22), Amir 2026-12-08 "start your fixes": the final review (review21) applied to the board.
# Home, the training day and Progress drawn again beside the last round's frames, three small fixes, and the build rules
# applied inside every new frame: one big black block per screen (the main action), nothing a player reads under 12 px
# (11 only beside a number), spacing on one scale (4 · 8 · 12 · 16 · 24).
import re as _re
import icons3 as I3
import flow4 as F4
import lib6 as L6
import coach17 as N17
import prog18 as G18
import road19 as R19
import hab9 as H9
import whole20 as W20

R = None
T = W20.T


def sl(lang, en, fa):
    return f'<div class="sl">{T(lang, en, fa)}</div>'


def aa():
    return '<span class="av inv z22aa">AA</span>'


# ---------------- Home ----------------
def nextup(lang):
    go = f'<span class="go">{R.ic("play", 18)}</span>'
    return (f'<div class="cd tap nx v2 z22nx">{R.pic("str", "", "", True, "w3-strength")}'
            f'<div class="nxb">{R.chip("str", lang)}<small>{T(lang, "Day 1", "روز ۱")}</small>'
            f'<h3><bdi>Acceleration &amp; Squat Strength</bdi></h3><span class="m">{T(lang, "10 exercises · 55 min", "۱۰ حرکت · ۵۵ دقیقه")}</span></div>{go}</div>')


def week_line(lang):
    segs = [('pow', 'done'), ('cond', 'done'), ('str', 'next'), ('str', 'todo')]
    bar = ''.join(f'<i class="{st} k-{k}"></i>' for k, st in segs)
    return (f'<div class="z22wk"><div class="z22wkt"><b>{T(lang, "2 of 4", "۲ از ۴")}</b><span>{T(lang, "this week", "این هفته")}</span>'
            f'<em>{R.ic("flame", 13)}{T(lang, "4 weeks in a row", "۴ هفته پشت سر هم")}</em></div><div class="z22bar">{bar}</div></div>')


def amir_note(lang, read=False):
    if read:
        return (f'<div class="z22am read">{aa()}<p>{T(lang, "Week 2 is the first heavy week. The squat goes up a set…", "هفته‌ی ۲ اولین هفته‌ی سنگینه. اسکوات یه ست بیشتر…")}</p>'
                f'<span class="z22ch">›</span></div>')
    return (f'<div class="z22am">{aa()}<p><small>{T(lang, "For this week", "برای این هفته")}</small>'
            f'{T(lang, "Week 2 is the first heavy week. The squat goes up a set, the jumps stay the same.", "هفته‌ی ۲ اولین هفته‌ی سنگینه. اسکوات یه ست بیشتر می‌شه، پرش‌ها همون می‌مونن.")}</p>'
            f'<u>{T(lang, "Got it", "باشه")}</u></div>')


DAYS = [W20.DAYS[2], W20.DAYS[0], W20.DAYS[1]]  # the open day first, then the done ones


def day_card(d, lang):
    html = W20.day_card(d, lang)
    return html.replace('class="cd tap dcard"', 'class="cd tap dcard z22dim"') if d[3] == 'done' else html


def htile(h, lang):
    n, nf, o, k, v, t, u, uf, d = h
    if n == 'Session' or d:
        big = T(lang, 'Done', 'انجام شد')
    else:
        big = f'{W20.num(v, lang)}<em>/{W20.num(t, lang)}</em>'
    plus = '' if d or n == 'Session' else '<span class="z22plus">+</span>'
    tick = f'<span class="z22tk k-{k}">{R.ic("check", 11)}</span>' if d else ''
    return f'<div class="z22ht k-{k}{" done" if d else ""}">{tick}{I3.oc(o, 28)}<b>{big}</b><small>{T(lang, n, nf)}</small>{plus}</div>'


def habits(lang):
    top = (f'<div class="z22hb"><span><b>{T(lang, "3 of 5", "۳ از ۵")}</b><small>{T(lang, "Protein and water to go", "پروتئین و آب مونده")}</small></span>'
           f'<span class="h9mini">{H9.ring(48, False)}<i>{T(lang, "12", "۱۲")}</i></span></div>')
    tiles = ''.join(htile(h, lang) for h in W20.HAB) + f'<div class="z22ht add"><span>+</span><small>{T(lang, "Add your own", "عادت خودت")}</small></div>'
    miss = T(lang, '<div class="z22miss">A day slipped? <u>Fill in Saturday</u></div>', '<div class="z22miss">یه روز جا افتاد؟ <u>شنبه رو پر کن</u></div>')
    return f'<div class="cd z22hab">{top}<div class="z22hg">{tiles}</div>{miss}</div>'


def home(lang='en', dark=False, read=False):
    hdr = (f'<div class="hdr"><div><small>{T(lang, "Thursday · Load &amp; Build, week 2", "پنجشنبه · <bdi>Load &amp; Build</bdi>، هفته‌ی ۲")}</small>'
           f'<h2>{T(lang, "Morning, Alex", "صبح بخیر، الکس")}</h2></div><span class="av">AR</span></div>')
    inner = (R.status(lang) + hdr + sl(lang, 'Next up', 'بعدی') + nextup(lang) + week_line(lang) + amir_note(lang, read)
             + sl(lang, 'Other days', 'روزهای دیگه') + '<div class="odays">' + ''.join(day_card(d, lang) for d in DAYS) + '</div>'
             + sl(lang, 'Your day', 'امروزت') + habits(lang) + '<div class="pad"></div>' + W20.tabs5(0, lang))
    return R.screen(inner, 'lean-pow', dark, lang, 'w20s z22s')


# ---------------- the training day ----------------
def cover(lang):
    return (f'<div class="cov z22cov">{R.pic("str", "", "", True, "w3-strength")}<span class="bk">{R.ic("back", 18)}</span></div>'
            f'<div class="z22ct"><div class="z22cl">{R.chip("str", lang)}<small>{T(lang, "Day 1 · Week 2 of 5", "روز ۱ · هفته‌ی ۲ از ۵")}</small></div>'
            f'<h2><bdi>Acceleration &amp; Squat Strength</bdi></h2><p>{T(lang, "10 exercises · about 55 min", "۱۰ حرکت · حدود ۵۵ دقیقه")}</p></div>')


QS = [('Sleep', 'خواب', 'poor', 'بد', 'great', 'عالی'),
      ('Energy', 'انرژی', 'empty', 'خالی', 'full', 'پر'),
      ('Sore muscles', 'کوفتگی', 'not at all', 'اصلاً', 'very', 'خیلی')]
WHERE = ['Ankle &amp; calf', 'Knee', 'Hip &amp; groin', 'Hamstring', 'Low back', 'Shoulder', 'Elbow &amp; wrist']


def q(lang, row, pick=None):
    en, fa, lo, lof, hi, hif = row
    dots = ''.join(f'<i class="{"on" if pick is not None and j == pick else ""}"></i>' for j in range(5))
    return (f'<div class="z22q"><b>{T(lang, en, fa)}</b><span class="z22tr">{dots}</span>'
            f'<small><span>{T(lang, lo, lof)}</span><span>{T(lang, hi, hif)}</span></small></div>')


def ask(lang='en', sore=False):
    picks = (3, 2, 4) if sore else (None, None, None)
    where = ''
    if sore:
        chips = ''.join(f'<span class="{"on" if w == "Hamstring" else ""}">{w}</span>' for w in WHERE)
        where = f'<div class="z22where"><b>Where?</b><div>{chips}</div></div>'
    pain = (f'<div class="z22pn"><b>{T(lang, "Anything hurting?", "درد داری؟")}<small>{T(lang, "pain, not soreness", "درد، نه کوفتگی")}</small></b>'
            f'<span class="z22yn"><span>{T(lang, "No", "نه")}</span><span>{T(lang, "Yes", "آره")}</span></span></div>')
    court = (f'<div class="z22court">{T(lang, "Court, last 24 h:", "زمین، ۲۴ ساعت گذشته:")} <b>{T(lang, "Padel · 90 min · hard", "پدل · ۹۰ دقیقه · سنگین")}</b>'
             f'<u>{T(lang, "Change", "عوضش کن")}</u></div>')
    return (f'<div class="cd z22ask"><div class="z22ah"><b>{T(lang, "How are you walking in?", "امروز چطوری؟")}</b><small>{T(lang, "10 s", "۱۰ ثانیه")}</small></div>'
            + q(lang, QS[0], picks[0]) + q(lang, QS[1], picks[1]) + q(lang, QS[2], picks[2]) + where + pain + court + '</div>')


def answered(lang):
    return (f'<div class="cd z22rd"><div class="z22rdh"><b>{T(lang, "Walking in", "حال امروزت")}</b><u>{T(lang, "Change", "عوضش کن")}</u></div>'
            f'<p>{T(lang, "Slept well · half full · sore hamstrings · no pain · padel yesterday", "خوب خوابیدی · انرژی نصفه · همسترینگ کوفته · درد نداری · دیروز پدل")}</p>'
            f'<p class="z22eff">{T(lang, "Today: jumps and landings halved, because you are sore.", "امروز: پرش و فرود نصف شد، چون کوفته‌ای.")}</p></div>')


def ex(n, name, line, k, because=False, note=False, done=False, frac=0.0):
    ib = '<span class="ib amir">i</span>' if because else ''
    dot = '<i class="ndot"></i>' if note else ''
    return (f'<div class="cd tap exc z22ex">{R.num(n, k, "b", frac, done)}<span class="exn"><b>{name}{dot}</b><small>{line}</small></span>{ib}</div>')


def day(lang='en', dark=False, state='ask'):
    rd = ask(lang) if state == 'ask' else answered(lang)
    start = (f'<div class="start">{R.ic("play", 16)}{T(lang, "Start", "شروع")}</div>'
             f'<div class="z22ctl"><span class="z22sw"><span class="w20tg"><i></i></span>{T(lang, "One set at a time", "یه ست در هر صفحه")}</span>'
             f'<span class="z22help">{T(lang, "Something wrong?", "یه چیزی درست نیست؟")}</span></div>')
    tempo = (f'<div class="z22am line">{aa()}<p>{T(lang, "First tempo day: 3 seconds on the way down, then drive up.", "اولین روز تمپو: سه ثانیه آروم پایین، بعد با قدرت بالا.")}</p>'
             f'<span class="z22ch">›</span></div>')
    prep = (f'<div class="cd tap fold z22fold"><span class="nd k-recov">{R.ic("recov", 16)}</span><span class="exn"><b>{T(lang, "Warm-up", "گرم کردن")}</b>'
            f'<small>{T(lang, "Incline walk, then 2 rounds of 3 moves", "راه رفتن روی شیب، بعد ۲ دور از ۳ حرکت")}</small></span>{R.chev(down=True)}</div>')
    pw = (R.block_head(T(lang, 'Power', 'توان'), 'pow', T(lang, '2 exercises', '۲ حرکت')) + '<div class="stack">'
          + ex(1, 'Box Jump', T(lang, '2 × 4 · halved today · rest 90 s', '۲ × ۴ · امروز نصف · استراحت ۹۰ ثانیه'), 'pow')
          + ex(2, 'Med Ball Scoop Toss', T(lang, '3 × 5 · full intent', '۳ × ۵ · با تمام قدرت'), 'pow', note=True) + '</div>')
    st = (R.block_head(T(lang, 'Strength', 'قدرت'), 'str', T(lang, '3 exercises', '۳ حرکت')) + '<div class="stack">'
          + ex(3, 'Barbell Back Squat', T(lang, '4 × 6 · effort 7 · 3 s down slow', '۴ × ۶ · فشار ۷ · ۳ ثانیه پایین'), 'str', because=True)
          + ex(4, 'Dumbbell Romanian Deadlift', T(lang, '3 × 8 · effort 7', '۳ × ۸ · فشار ۷'), 'str')
          + ex(5, 'Half-Kneeling Landmine Press', T(lang, '3 × 8 each side · effort 7', '۳ × ۸ هر طرف · فشار ۷'), 'str') + '</div>')
    inner = R.status(lang) + cover(lang) + rd + start + tempo + prep + pw + st + '<div class="pad"></div>' + W20.tabs5(0, lang)
    return R.screen(inner, 'lean-str', dark, lang, 'dayscr w20s z22s')


def sore_card():
    return f'<div class="scr mini z22mini">{ask("en", sore=True)}</div>'


# ---------------- Progress ----------------
GOAL4 = 'Hit all 4 sessions every week and log your effort on every set.'


def road_card():
    key, name, line, k, pic, st, chip, _ = R19.STOPS[1]
    seg = ''.join(f'<i class="{"on" if j < 2 else ""}"></i>' for j in range(5))
    pips = ''.join(f'<i class="{"on" if j < 2 else ""}"></i>' for j in range(4))
    return (f'<div class="r19cc now z22rc" style="{R19.kv(k)}"><div class="r19cpic z22rcp"><img src="img/{pic}.webp" alt=""><span class="r19tsh"></span>'
            f'<span class="r19tag z22tag">Now · stop 2 of 5</span><span class="av r19me2">AR</span>'
            f'<div class="r19tt"><b>{name}</b><em>{line}</em><span class="r19seg">{seg}</span></div></div>'
            f'<div class="z22rcb"><span class="z22pp">{pips}</span><span class="z22rct"><b>2 of 4 outcomes</b><small>Week 2 of 5</small></span>'
            f'<span class="z22more">Open ›</span></div></div>')


QUIET = [('trophy', 'str', 'Personal records', '12 · newest Back Squat 67.5 kg'),
         ('scale', 'recov', 'Body weight', '71.4 kg · down 0.6 kg this month'),
         ('medal', 'pow', 'Achievements', '18 of 40 · newest Paper Trail')]


def progress(dark=False):
    hdr = '<div class="hdr"><div><h2>Progress</h2></div><span class="av">AR</span></div>'
    tiles = (G18.tile('str', f'<span class="g18up">{G18.arrow_up(20)}<b>3</b></span>', '3 lifts up')
             + G18.tile('pow', G18.emblems(20), '2 new badges')
             + G18.tile('recov', '<b class="z22tn">6<em>/20</em></b>', 'sessions'))
    card = (f'<div class="cd g18cb z22gc"><div class="g18hero"><div class="g18hmain"><div class="g18hl"><span class="g18hlab">December goal</span>'
            f'<span class="av inv sm">AA</span><em>from Amir</em></div><p class="g18big">{GOAL4}</p></div>{G18.ring(2, 4, 62)}'
            f'<small class="g18rgl">2 of 4 weeks</small></div><div class="g18tiles">{tiles}</div>{G18.SHARE}</div>')
    road = (sl('en', 'Your road', '') + R19.minimap(1)
            + f'<div class="r19deck w20deck z22deck">{R19.peek(0, "l")}{road_card()}{R19.peek(2, "r")}</div>' + R19.dots(1))
    nums = ('<div class="sl">Your numbers</div><div class="cd g18pk"><span><b>4</b><small>weeks in a row</small></span>'
            '<span><b>26</b><small>sessions</small></span><span><b>12</b><small>personal bests</small></span></div>')
    w20 = W20.progress()
    chart = w20[w20.index('<div class="sl">Getting stronger</div>'):w20.index('<div class="pad"></div>')]
    rows = ''.join(f'<div class="tap z22qr k-{k}">{I3.oc(o, 30)}<span class="exn"><b>{t}</b><small>{s}</small></span>{R.chev()}</div>'
                   for o, k, t, s in QUIET)
    more = f'<div class="sl">More</div><div class="cd z22qrs">{rows}</div>'
    inner = R.status() + hdr + card + road + nums + chart + more + '<div class="pad"></div>' + R.tabbar5(1)
    return R.screen(inner, 'lean-recov', dark, 'en', 'w20s z22s')


# ---------------- three small fixes ----------------
def after_done():
    return W20.fix(F4.after()).replace('<p class="f4reset">Reset session</p>', '')


def coach_tab():
    reply = f'<div class="m10reply z22wa">{R.ic("coach", 16)}Reply on WhatsApp</div>'
    return W20.fix(N17.b_coach()).replace('<nav class="tb', reply + '<nav class="tb', 1)


SEARCH = ('<div class="z22srch"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" '
          'stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
          'Search workouts, reads and exercises</div>')


def library():
    return W20.fix(L6.landing(1)).replace('<div class="x5tabs l6seg">', SEARCH + '<div class="x5tabs l6seg">', 1)


# ---------------- the board section ----------------
def fig(cap, sub, inner, now=False):
    tag = '<em class="z22now">الان</em>' if now else '<em class="z22new">اصلاح‌شده</em>'
    return f'<figure class="w20f"><div class="w20cap">{tag}<b>{cap}</b><small>{sub}</small></div>{inner}</figure>'


def row(title, figs):
    return f'<h3 class="w20h">{title}</h3><div class="w20row">{"".join(figs)}</div>'


CHANGED = [
    ('خانه', '«بعدی» اول اومد، درست زیر سلام: از ۳۸۷ پیکسل به ۱۴۲. کل خانه از ۱٬۵۴۷ به ۱٬۲۸۰ (بعد از «باشه» ۱٬۲۰۳). نوار هفته یه خط شد: «۲ از ۴» و «۴ هفته پشت سر هم» کنار هم، بدون عدد بزرگ. '
             'یادداشت تو یه حباب مشکی کوچیکه با «باشه»؛ بعد از «باشه» یه خط می‌شه. روزهای دیگه: روزی که مونده اول، تموم‌شده‌ها کم‌رنگ. '
             'عادت‌ها سه تا در هر ردیف. «بعدی» یه تراشه داره.'),
    ('روز تمرین', 'عکس کوتاه‌تر شد (۱۶۸ پیکسل) و اسم روز زیرش، روی سفید، چون انتخاب تو بود که نوشته هیچ‌وقت روی عکس نره '
                  '(توی بررسی نوشته بودم «اسم روی عکس»؛ اشتباه بود، درستش کردم). چکاپ چهار ردیفه؛ «کجا؟» فقط با کوفتگی زیاد یا درد باز می‌شه. '
                  'بعد از جواب، کارت دو خط می‌شه. «شروع» وقتی چکاپ هنوز بازه از حدود ۱٬۰۰۰ پیکسل به ۶۱۲ اومد؛ بعد از جواب، اولین حرکت از ۹۰۰ به ۷۰۸ (لبه‌ی صفحه‌ی اول گوشی). یادداشت تمپو یه حباب مشکی کوچیک. کارت‌های تمرین فلش و <bdi>i</bdi> خاکستری ندارن؛ <bdi>i</bdi> مشکی فقط روی اسکوات، چون تو دلیل نوشتی.'),
    ('<bdi>Progress</bdi>', 'چرخه و هفته فقط روی کارت راه. کاشی سوم کارت هدف «جلسه‌ها ۶ از ۲۰» شد. کارت راه فشرده: عکس، اسم، هفته، «۲ از ۴ هدف»، '
                            '«باز کن ›» که همون ایستگاه کامل رو باز می‌کنه. «۴ هفته پشت سر هم» با همون اسم خانه. سه ردیف آروم ته صفحه: رکوردها، وزن بدن، افتخارها. هدف ماه می‌گفت «هر هفته ۳ جلسه» ولی هفته چهار جلسه داره؛ شد «۴ جلسه».'),
    ('سه اصلاح کوچیک', '«<bdi>Reset session</bdi>» از صفحه‌ی بعد از <bdi>Done</bdi> رفت (فقط توی منوی ⋯). '
                       'دکمه‌ی مشکی «<bdi>Reply on WhatsApp</bdi>» برگشت پایین تب مربی. کتابخونه جعبه‌ی جستجو گرفت.'),
]

RULES = [
    ('مشکی', 'یه تیکه‌ی بزرگ مشکی در هر صفحه: کار اصلی (پخش، شروع، <bdi>Share</bdi>). صدای تو مشکی ولی کوچیک: حباب یا یه خط. تب مربی تنها جاییه که صدای تو کار اصلیه.'),
    ('اندازه‌ی نوشته', 'هیچ نوشته‌ای که بازیکن می‌خونه زیر ۱۲ پیکسل نه. ۱۱ فقط برای برچسب کنار عدد (مثل «۲ از ۴ هفته» زیر حلقه).'),
    ('فاصله', '۴، ۸، ۱۲، ۱۶، ۲۴. کارت‌های یه فهرست ۸ از هم، کارت‌های جدا ۱۲، توی کارت ۱۲ تا ۱۶، بین بخش‌ها ۲۴.'),
    ('نوشته روی عکس', 'نه، جز کارت نقشه‌ی راه که خودت انتخاب کردی (c).'),
    ('یه اسم برای هر چیز', '«۴ هفته پشت سر هم» همه‌جا همین؛ «۲ از ۴» همه‌جا همین.'),
]


def section():
    home_row = [fig('خانه', 'دور آخر', W20.home(), True),
                fig('خانه', 'یادداشت تو هنوز خونده نشده', home()),
                fig('خانه', 'بعد از «باشه»: یادداشت یه خط', home(read=True))]
    day_row = [fig('روز تمرین', 'دور آخر (چکاپ جواب‌داده)', W20.day(), True),
               fig('روز تمرین', 'بار اول که باز می‌شه: چکاپ چهار ردیف', day()),
               fig('روز تمرین', 'بعد از جواب: کارت دو خط، اولین حرکت بالاتر', day(state='done')),
               fig('چکاپ با کوفتگی زیاد', '«کجا؟» فقط حالا باز می‌شه', sore_card())]
    prog_row = [fig('<bdi>Progress</bdi>', 'دور آخر', W20.progress(), True),
                fig('<bdi>Progress</bdi>', 'هر حرف یه بار، کارت راه فشرده، سه ردیف ته صفحه', progress()),
                fig('با «باز کن ›»', 'همون ایستگاه کامل نقشه‌ی راه', R19.c_frame(1, False))]
    small_row = [fig('بعد از <bdi>Done</bdi>', 'بدون <bdi>Reset session</bdi>', after_done()),
                 fig('مربی', 'با «<bdi>Reply on WhatsApp</bdi>» پایین', coach_tab()),
                 fig('کتابخونه', 'با جعبه‌ی جستجو', library())]
    fa_dk = [fig('خانه، فارسی', '', home('fa')),
             fig('روز تمرین، فارسی', '', day('fa', state='done')),
             fig('خانه، تیره', '', home(dark=True)),
             fig('روز تمرین، تیره', '', day(dark=True)),
             fig('<bdi>Progress</bdi>، تیره', '', progress(dark=True))]
    changed = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in CHANGED)
    rules = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in RULES)
    return ('<div id="z22"><h2>۳. اصلاح‌ها: سه صفحه‌ی اصلی از نو</h2>'
            '<p class="ns">حرف تو: «اصلاح‌هات رو شروع کن». هر ردیف اول نسخه‌ی دور آخر رو داره (الان)، بعد نسخه‌ی اصلاح‌شده. '
            'قانون‌های ساخت (پایین) توی همه‌ی صفحه‌های تازه رعایت شدن. ردیف‌ها به چپ و راست می‌لغزن. عکس‌ها هنوز نمونه‌ان.</p>'
            + row('خانه', home_row) + row('روز تمرین', day_row) + row('<bdi>Progress</bdi>', prog_row)
            + row('سه اصلاح کوچیک', small_row) + row('فارسی و تیره', fa_dk)
            + f'<div class="panel f4after"><h3>چی عوض شد</h3><table class="tok z22tab"><tbody>{changed}</tbody></table></div>'
            + f'<div class="panel f4after"><h3>قانون‌های ساخت</h3><table class="tok z22tab"><tbody>{rules}</tbody></table></div></div>')


CSS = '''
#z22 .w20h{margin:26px 4px 8px;font-size:17px}
#z22 .w20row{display:flex;gap:18px;overflow-x:auto;align-items:flex-start;padding:4px 4px 16px;direction:ltr;scroll-snap-type:x proximity}
#z22 .w20f{flex:0 0 316px;margin:0;scroll-snap-align:start}
#z22 .w20f>.scr{margin:0 auto}
#z22 .w20cap{direction:rtl;text-align:right;margin:0 6px 8px;min-height:62px}
#z22 .w20cap b{display:block;font-size:14.5px}
#z22 .w20cap small{display:block;font-size:12px;color:var(--mut);line-height:1.55}
.z22now,.z22new{display:inline-block;font-style:normal;font-size:11.5px;font-weight:700;border-radius:99px;padding:1px 9px;margin-bottom:4px}
.z22now{background:#EDEDF2;color:#5E6170}.z22new{background:#E9EAFF;color:#3D44D6}
.z22tab th{width:18%;text-align:right;font-weight:600;vertical-align:top;padding:9px 10px}
.z22tab td{text-align:right;line-height:1.8;padding:9px 10px}
/* the rules inside the new frames: 12 px floor, the 4/8/12/16/24 scale */
.scr.z22s .sl{margin:24px 4px 8px;font-size:13px}
.scr.z22s .chip{font-size:12px}
.scr.z22s .dcb small,.scr.z22s .nxb small{font-size:12px}
.scr.z22s .stack{gap:8px;margin-top:8px}
.scr.z22s .odays{gap:12px}
.scr.z22s .bh{margin:24px 4px 8px}
.scr.z22s .g18tl small,.scr.z22s .g18hlab,.scr.z22s .g18hl em{font-size:12px}
.scr.z22s .g18pk small{font-size:12px}
.scr.z22s .g18hlab,.scr.z22s .g18hl em{white-space:nowrap}
.scr.z22s .g18hl{flex-wrap:wrap;row-gap:4px}
.scr.z22s .r19tt em{font-size:12px}
.z22aa{width:26px;height:26px;font-size:9.5px;flex:none}
/* Home */
.z22nx{margin-top:0}
.z22wk{margin:16px 4px 0}
.z22wkt{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.z22wkt b{font-size:17px;font-weight:600}
.z22wkt span{font-size:13px;color:var(--sub)}
.z22wkt em{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:12px;font-weight:600;color:#C2410C}
.scr[dir=rtl] .z22wkt em{margin-left:0;margin-right:auto}
.z22bar{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:8px}
.z22bar i{height:8px;border-radius:5px;background:var(--trk,#E6E7EE)}
.z22bar i.done{background:var(--f)}
.z22bar i.next{background:transparent;box-shadow:inset 0 0 0 2px var(--f)}
.z22am{display:grid;grid-template-columns:26px 1fr;align-items:start;column-gap:8px;background:#17171C;color:#fff;border-radius:16px;padding:12px;margin:12px 0 0}
.z22am .z22aa{background:#fff;color:#17171C}
.z22am p{margin:0;flex:1;font-size:13px;line-height:1.45}
.z22am p small{display:block;font-size:12px;opacity:.7;margin-bottom:2px}
.z22am u{grid-column:2;justify-self:end;text-decoration:none;font-size:12.5px;font-weight:700;color:#fff;padding:4px 2px 0}
.z22am.read,.z22am.line{grid-template-columns:26px 1fr auto;align-items:center;padding:8px 12px 8px 8px}
.z22am.read{border-radius:99px}
.z22am.line{border-radius:16px}
.z22am.read p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px}
.z22am.line p{font-size:12.5px;line-height:1.4}
.z22ch{font-size:17px;opacity:.8;line-height:1}
.z22dim .dpic{opacity:.55}.z22dim .dcb b{color:var(--sub)}
.z22hab{padding:12px}
.z22hb{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.z22hb>span:first-child{display:flex;flex-direction:column}
.z22hb b{font-size:20px;font-weight:600;line-height:1.1}
.z22hb small{font-size:12px;color:var(--sub);margin-top:2px}
.z22hg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.z22ht{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:var(--p);border-radius:14px;padding:8px 8px 10px;min-height:88px}
.z22ht .io{margin-bottom:2px}
.z22ht b{font-size:15px;font-weight:600;line-height:1.1}
.z22ht b em{font-style:normal;font-size:11px;font-weight:500;color:var(--sub)}
.z22ht small{font-size:12px;color:var(--sub)}
.z22plus{position:absolute;right:6px;top:6px;width:26px;height:26px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:700;font-size:16px;color:var(--t);box-shadow:var(--sh)}
.scr[dir=rtl] .z22plus{right:auto;left:6px}
.z22tk{position:absolute;right:7px;top:7px;width:20px;height:20px;border-radius:50%;background:var(--f);color:#fff;display:grid;place-items:center}
.scr[dir=rtl] .z22tk{right:auto;left:7px}
.z22ht.add{background:transparent;box-shadow:inset 0 0 0 1.5px var(--hair);align-items:center;justify-content:center}
.z22ht.add span{font-size:22px;color:var(--sub);line-height:1}
.z22miss{font-size:12px;color:var(--sub);margin-top:8px}
.z22miss u{text-decoration:none;font-weight:700;color:var(--ink)}
/* the day */
.z22cov{height:168px}
.z22ct{margin:12px 4px 0}
.z22cl{display:flex;align-items:center;gap:8px}
.z22cl small{font-size:12.5px;font-weight:500;color:var(--sub)}
.z22ct h2{font-size:23px;font-weight:600;line-height:1.15;margin-top:6px}
.z22ct p{font-size:13px;margin:2px 0 0;color:var(--sub)}
.z22ask{padding:12px 16px;margin:16px 0 0}
.z22ah{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}
.z22ah b{font-size:15px;font-weight:600}
.z22ah small{font-size:12px;color:var(--sub)}
.z22q{display:grid;grid-template-columns:84px 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;padding:6px 0}
.z22q>b{font-size:13px;font-weight:600;grid-row:1 / span 2}
.z22tr{display:flex;justify-content:space-between}
.z22tr i{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--hair);background:var(--cd)}
.z22tr i.on{background:#7C83FF;box-shadow:none}
.z22q small{display:flex;justify-content:space-between;font-size:11px;color:var(--sub);margin-top:2px}
.z22where{padding:4px 0 6px}
.z22where b{font-size:12.5px;font-weight:600}
.z22where div{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.z22where span{font-size:12px;padding:4px 9px;border-radius:99px;background:#F1F1F5}
.z22where span.on{background:#7C83FF;color:#fff}
.z22pn{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid var(--hair)}
.z22pn b{font-size:13px;font-weight:600;display:flex;flex-direction:column}
.z22pn b small{font-size:12px;font-weight:400;color:var(--sub)}
.z22yn{display:flex;gap:4px}
.z22yn span{font-size:13px;font-weight:600;padding:6px 14px;border-radius:99px;background:#F1F1F5}
.z22court{font-size:12px;color:var(--sub);padding-top:8px;border-top:1px solid var(--hair);display:flex;gap:4px;align-items:baseline;flex-wrap:wrap}
.z22court b{color:var(--ink);font-weight:600}
.z22court u,.z22rdh u{text-decoration:none;font-weight:700;color:#3D44D6;margin-left:auto;font-size:12.5px}
.scr[dir=rtl] .z22court u,.scr[dir=rtl] .z22rdh u{margin-left:0;margin-right:auto}
.z22rd{padding:12px 16px;margin:16px 0 0}
.z22rdh{display:flex;align-items:baseline}
.z22rdh b{font-size:13px;font-weight:600}
.z22rd p{margin:4px 0 0;font-size:12.5px;color:var(--sub);line-height:1.45}
.z22rd p.z22eff{color:var(--ink);font-weight:600}
.scr.z22s .start{margin:16px 0 8px}
.z22ctl{display:flex;justify-content:space-between;align-items:center;margin:0 4px;font-size:12.5px}
.z22sw{display:flex;align-items:center;gap:8px;font-weight:600;white-space:nowrap}
.z22help{color:#3D44D6;font-size:12.5px;font-weight:600;white-space:nowrap}
.scr.dk .z22help{color:#A9AEFF}
.z22am.line{margin-top:12px}
.z22fold{margin-top:12px}
.z22ex .exn b{font-size:14.5px}
.z22mini{width:300px;margin:0 auto;background:var(--pg,#F5F5F8);border-radius:28px;padding:10px}
.z22mini .z22ask{margin:0}
/* Progress */
.z22gc{margin-top:8px}
.z22tn{font-size:20px;font-weight:600}.z22tn em{font-style:normal;font-size:12px;color:var(--sub);font-weight:500}
.z22deck .r19pk{height:150px}
.z22rcp{height:150px}
.z22tag{font-size:12px!important;padding:3px 10px!important}
.z22rcb{display:flex;align-items:center;gap:8px;padding:12px}
.z22pp{display:flex;gap:3px}
.z22pp i{width:8px;height:8px;border-radius:50%;background:#E3E4EC}
.z22pp i.on{background:var(--k)}
.z22rct{display:flex;flex-direction:column;flex:1}
.z22rct b{font-size:13px;font-weight:600}
.z22rct small{font-size:12px;color:var(--sub)}
.z22more{font-size:12.5px;font-weight:700;color:#3D44D6}
.z22qrs{padding:4px 12px}
.z22qr{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--hair)}
.z22qr:first-child{border-top:0}
.z22qr .exn b{font-size:14px}
/* small fixes */
.z22wa{margin:12px 0 0}
.z22srch{display:flex;align-items:center;gap:8px;background:var(--cd);border-radius:99px;padding:10px 14px;font-size:13px;color:var(--sub);box-shadow:var(--sh);margin:8px 0 12px}
/* dark */
.scr.dk .z22am{background:#2A2C35}
.scr.dk .z22ht{background:color-mix(in srgb,var(--f) 18%,var(--cd))}
.scr.dk .z22ht.add{background:transparent}
.scr.dk .z22plus{background:#2A2C35;color:var(--ink)}
.scr.dk .z22yn span,.scr.dk .z22where span{background:#2A2C35;color:var(--ink)}
.scr.dk .z22rc{background:var(--cd)}
.scr.dk .z22court u,.scr.dk .z22rdh u,.scr.dk .z22more{color:#A9AEFF}
.scr.dk .z22wkt em{color:#FFA552}
'''
