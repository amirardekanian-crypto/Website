# The last round (prefix w20): the whole app side by side with every choice Amir made (answers 1-21, 2026-12-07/08).
# Home, the training day and Progress are drawn again here with all the picks together; every other screen is the
# approved frame from its own round, called from that round's module.
import icons3 as I3
import flow4 as F4
import mom8 as M8
import expage5 as X5
import lib6 as L6
import check7 as C7
import hab9 as H9
import msg10 as M10
import crew16 as C16
import coach17 as N17
import prog18 as G18
import road19 as R19

R = None


def T(lang, en, fa):
    return en if lang == 'en' else fa


def sl(lang, en, fa):
    return f'<div class="sl">{T(lang, en, fa)}</div>'


def tabs5(active, lang):
    if lang == 'en':
        return R.tabbar5(active)
    names = ['خانه', 'پیشرفت', 'کتابخانه', 'تیم', 'مربی']
    out = []
    for i, nm in enumerate(names):
        g = (f'<svg class="i iz" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{R.CREW_SVG}</svg>' if i == 3
             else R.ic(['home', 'prog', 'lib', None, 'coach'][i], 18))
        out.append(f'<span class="tbi{" on" if i == active else ""}">{g}{"<b>" + nm + "</b>" if i == active else ""}</span>')
    return '<nav class="tb tb5">' + ''.join(out) + '</nav>'


def amir_card(lang, small_en, small_fa, text_en, text_fa, more=True):
    btn2 = f'<span class="o">{T(lang, "Read the note", "یادداشت رو بخون")}</span>' if more else ''
    return (f'<div class="n17wk w20wk"><div class="n17wkh"><span class="av inv n17aa sm3">AA</span><small>{T(lang, small_en, small_fa)}</small></div>'
            f'<p>{T(lang, text_en, text_fa)}</p><div class="n17bt"><span class="w">{T(lang, "Got it", "باشه")}</span>{btn2}</div></div>')


# ---------------- Home ----------------
def nextup(lang):
    go = f'<span class="go">{R.ic("play", 18)}</span>'
    return (f'<div class="cd tap nx v2">{R.pic("str", "", "", True, "w3-strength")}'
            f'<div class="nxb">{R.chip("pow", lang)}{R.chip("str", lang)}<small>{T(lang, "Day 1", "روز ۱")}</small>'
            f'<h3><bdi>Acceleration &amp; Squat Strength</bdi></h3><span class="m">{T(lang, "10 exercises · 55 min", "۱۰ حرکت · ۵۵ دقیقه")}</span></div>{go}</div>')


DAYS = [(2, 'Power From The Hips', 'pow', 'done', ('Tue', 'سه‌شنبه'), 'w2-padel'),
        (3, 'Engine Room', 'cond', 'done', ('Wed', 'چهارشنبه'), 'w4-everyday'),
        (4, 'Upper Body &amp; Shoulder Armour', 'str', 'open', ('', ''), 'u1-tennis-same')]


def day_card(d, lang):
    n, name, k, state, (w, wf), src = d
    day = T(lang, f'Day {n}', f'روز {R.fa(str(n))}')
    if state == 'done':
        sub = f'<span class="donel k-{k}">{R.ic("check", 13)}{T(lang, "Done · " + w, "انجام شد · " + wf)}</span>'
    else:
        sub = R.chip(k, lang)
    tick = f'<span class="dtick k-{k}">{R.ic("check", 14)}</span>' if state == 'done' else ''
    return (f'<div class="cd tap dcard"><span class="dpic">{R.pic(k, "", "sm", True, src)}{tick}</span>'
            f'<span class="dcb"><small>{day}</small><b><bdi>{name}</bdi></b>{sub}</span></div>')


HAB = [('Session', 'جلسه', 'kettlebell', 'str', None, None, '', '', True),
       ('Steps', 'قدم', 'sneaker', 'pow', 7200, 10000, 'steps', 'قدم', False),
       ('Sleep', 'خواب', 'moon', 'recov', 7.5, 7.5, 'h', 'ساعت', True),
       ('Protein', 'پروتئین', 'egg', 'cond', 2, 3, 'meals', 'وعده', False),
       ('Water', 'آب', 'drop', 'habit', 6, 8, 'glasses', 'لیوان', False)]


def num(v, lang):
    s = f'{v:,}' if isinstance(v, int) else (f'{v:g}')
    return s if lang == 'en' else R.fa(s.replace(',', '٬').replace('.', '٫'))


def htile(h, lang):
    n, nf, o, k, v, t, u, uf, d = h
    name = T(lang, n, nf)
    if n == 'Session':
        big, sub = T(lang, 'Done', 'انجام شد'), T(lang, 'ticks itself', 'خودش تیک می‌خوره')
    elif d:
        big, sub = T(lang, 'Done', 'انجام شد'), f'{num(t, lang)} {T(lang, u, uf)}'
    else:
        big, sub = f'{num(v, lang)}<em>/{num(t, lang)}</em>', ''
    plus = '' if d or n == 'Session' else '<span class="h9plus">+</span>'
    tick = f'<span class="h9tk k-{k}">{R.ic("check", 12)}</span>' if d else ''
    meter = H9.pips(v, t, k) if not d and n != 'Session' else ''
    return f'<div class="h9tile k-{k}{" done" if d else ""}">{tick}{I3.oc(o, 38)}<b>{big}</b><small>{name}{" · " + sub if sub else ""}</small>{meter}{plus}</div>'


def habits(lang):
    top = (f'<div class="h9btop"><span class="h9bt"><b>{T(lang, "3 of 5", "۳ از ۵")}</b><small>{T(lang, "Protein and water to go", "پروتئین و آب مونده")}</small></span>'
           f'<span class="h9mini">{H9.ring(64, False)}<i>{T(lang, "12", "۱۲")}</i></span></div>')
    tiles = ''.join(htile(h, lang) for h in HAB) + f'<div class="h9tile h9add"><span>+</span><small>{T(lang, "Add your own", "عادت خودت")}</small></div>'
    missed = (H9.missed() if lang == 'en' else
              '<div class="h9miss"><small>یه روز جا افتاد؟ پرش کن</small><span>جمعه</span><span>شنبه</span><span>یکشنبه</span></div>')
    return f'<div class="cd h9card w20hab">{top}<div class="h9grid">{tiles}</div>{missed}</div>'


def home(lang='en', dark=False):
    hdr = (f'<div class="hdr"><div><small>{T(lang, "Thursday · Load &amp; Build, week 2", "پنجشنبه · <bdi>Load &amp; Build</bdi>، هفته‌ی ۲")}</small>'
           f'<h2>{T(lang, "Morning, Alex", "صبح بخیر، الکس")}</h2></div><span class="av">AR</span></div>')
    week = amir_card(lang, 'For this week', 'برای این هفته',
                     'Week 2 is the first heavy week. The squat goes up a set, the jumps stay the same.',
                     'هفته‌ی ۲ اولین هفته‌ی سنگینه. اسکوات یه ست بیشتر می‌شه، پرش‌ها همون می‌مونن.')
    inner = (R.status(lang) + hdr + R.week_top(1, lang) + week + sl(lang, 'Next up', 'بعدی') + nextup(lang)
             + sl(lang, 'Other days', 'روزهای دیگه') + '<div class="odays">' + ''.join(day_card(d, lang) for d in DAYS) + '</div>'
             + sl(lang, 'Your day', 'امروزت') + habits(lang) + '<div class="pad"></div>' + tabs5(0, lang))
    return R.screen(inner, 'lean-pow', dark, lang, 'w20s')


# ---------------- the training day ----------------
def ready(lang):
    tags = T(lang, ['Slept well', 'Half full', 'Sore hamstrings', 'No pain', 'Padel yesterday, hard'],
             ['خوب خوابیدی', 'انرژی نصفه', 'همسترینگ کوفته', 'درد نداری', 'دیروز پدل، سنگین'])
    return (f'<div class="cd c7done w20rd"><div class="c7dh"><b>{T(lang, "Walking in", "حال امروزت")}</b><span class="c7edit">{T(lang, "Change", "عوضش کن")}</span></div>'
            '<div class="c7tags">' + ''.join(f'<span>{t}</span>' for t in tags) + '</div>'
            f'<div class="c7eff"><b>{T(lang, "Today", "امروز")}</b><span>{T(lang, "Jumps and landings halved, because you are sore.", "پرش و فرود نصف شد، چون کوفته‌ای.")}</span>'
            f'<u>{T(lang, "Train as written", "همون‌طور که نوشته شده")}</u></div></div>')


def day(lang='en', dark=False):
    cover = f'<div class="cov">{R.pic("str", "", "", True, "w3-strength")}<span class="bk">{R.ic("back", 18)}</span></div>'
    covt = (f'<div class="covt">{R.chip("pow", lang)}{R.chip("str", lang)}<span class="chip plain">{T(lang, "Week 2 of 5", "هفته‌ی ۲ از ۵")}</span>'
            f'<small>{T(lang, "Day 1", "روز ۱")}</small><h2><bdi>Acceleration &amp; Squat Strength</bdi></h2>'
            f'<p>{T(lang, "10 exercises · about 55 min", "۱۰ حرکت · حدود ۵۵ دقیقه")}</p></div>')
    start = (f'<div class="start">{R.ic("play", 16)}{T(lang, "Start", "شروع")}</div>'
             f'<div class="w20sw"><span class="w20tg"><i></i></span><b>{T(lang, "One set at a time", "یه ست در هر صفحه")}</b></div>'
             f'<div class="w20help">{T(lang, "Something feels wrong? Tell Amir ›", "یه چیزی درست نیست؟ به امیر بگو ›")}</div>')
    tempo = amir_card(lang, 'Your first tempo day', 'اولین روز تمپو',
                      'Understanding tempo: 3 s down slow means three seconds on the way down, then up with intent.',
                      'تمپو یعنی چی: «۳ ثانیه پایین» یعنی سه ثانیه آروم پایین برو، بعد با قدرت بالا بیا.', more=False)
    prep = (f'<div class="cd tap fold"><span class="nd k-recov">{R.ic("recov", 16)}</span><span class="exn"><b>{T(lang, "Warm-up", "گرم کردن")}</b>'
            f'<small>{T(lang, "Incline walk, then 2 rounds of 3 moves", "راه رفتن روی شیب، بعد ۲ دور از ۳ حرکت")}</small></span>{R.chev(down=True)}</div>')
    pw = (R.block_head(T(lang, 'Power', 'توان'), 'pow', T(lang, '2 exercises', '۲ حرکت')) + '<div class="stack">'
          + R.ex_closed(1, 'Box Jump', T(lang, '2 × 4 · halved today · rest 90 s', '۲ × ۴ · امروز نصف · استراحت ۹۰ ثانیه'), 'pow')
          + R.ex_closed(2, 'Med Ball Scoop Toss', T(lang, '3 × 5 · full intent', '۳ × ۵ · با تمام قدرت'), 'pow', note=True) + '</div>')
    st = (R.block_head(T(lang, 'Strength', 'قدرت'), 'str', T(lang, '3 exercises', '۳ حرکت')) + '<div class="stack">'
          + R.ex_closed(3, 'Barbell Back Squat', T(lang, '4 × 6 · effort 7 · 3 s down slow', '۴ × ۶ · فشار ۷ · ۳ ثانیه پایین'), 'str', because=True)
          + R.ex_closed(4, 'Dumbbell Romanian Deadlift', T(lang, '3 × 8 · effort 7', '۳ × ۸ · فشار ۷'), 'str')
          + R.ex_closed(5, 'Half-Kneeling Landmine Press', T(lang, '3 × 8 each side · effort 7', '۳ × ۸ هر طرف · فشار ۷'), 'str') + '</div>')
    inner = R.status(lang) + cover + covt + ready(lang) + start + tempo + prep + pw + st + '<div class="pad"></div>' + tabs5(0, lang)
    return R.screen(inner, 'lean-str', dark, lang, 'dayscr w20s')


# ---------------- Progress ----------------
def progress(dark=False):
    hdr = '<div class="hdr"><div><small>Load &amp; Build · week 2</small><h2>Progress</h2></div><span class="av">AR</span></div>'
    card = (f'<div class="cd g18cb"><div class="g18top"><span>{G18.TOP}</span>{G18.seg5(2, "thin")}</div>'
            f'<div class="g18hero"><div class="g18hmain"><div class="g18hl"><span class="g18hlab">December goal</span><span class="av inv sm">AA</span><em>from Amir</em></div>'
            f'<p class="g18big">{G18.GOAL}</p></div>{G18.ring(2, 4, 62)}<small class="g18rgl">2 of 4 weeks</small></div>'
            f'<div class="g18tiles">{G18.TILES_B}</div>{G18.SHARE}</div>')
    road = (sl('en', 'Your road', '') + R19.minimap(1)
            + f'<div class="r19deck w20deck">{R19.peek(0, "l")}{R19.c_card(1)}{R19.peek(2, "r")}</div>' + R19.dots(1))
    nums = ('<div class="sl">Your numbers</div><div class="cd g18pk"><span><b>3</b><small>weeks held</small></span>'
            '<span><b>26</b><small>sessions</small></span><span><b>12</b><small>personal bests</small></span></div>')
    chart = ('<svg class="spark" viewBox="0 0 280 70" preserveAspectRatio="none"><defs><linearGradient id="sg20" x1="0" y1="0" x2="0" y2="1">'
             '<stop offset="0" stop-color="#9EA4FF" stop-opacity=".55"/><stop offset="1" stop-color="#9EA4FF" stop-opacity="0"/></linearGradient></defs>'
             '<path class="sa" d="M0 62 40 58 80 52 120 50 160 40 200 34 240 24 280 10V70H0z" fill="url(#sg20)"/>'
             '<polyline points="0,62 40,58 80,52 120,50 160,40 200,34 240,24 280,10"/><circle cx="276" cy="11" r="4.5"/></svg>')
    strong = (f'<div class="sl">Getting stronger</div><div class="cd tap gs k-str"><div class="gst"><span class="exn"><small>Barbell Back Squat</small>'
              f'<b class="bign">67.5 kg <em>× 6</em></b></span>{R.chev()}</div>{chart}<div class="gsl"><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div>')
    inner = R.status() + hdr + card + road + nums + strong + '<div class="pad"></div>' + R.tabbar5(1)
    return R.screen(inner, 'lean-recov', dark, 'en', 'w20s')


import re as _re


def fix(html, gym='w3-strength'):
    """Makes an approved frame from an earlier round match this round's story: one athlete (Alex, AR), one day
    (Day 1, Acceleration & Squat Strength, squat 4 x 6 at effort 7), the new sample pictures, and the rest buttons
    Amir approved in What I saw on the way (-15 s, +15 s, I'm ready)."""
    html = html.replace('The Squat Is Back', 'Acceleration &amp; Squat Strength')
    html = html.replace('sample-1-gym', gym).replace('sample-2-padel', 'w2-padel').replace('sample-3-track', 's4-concrete-sled')
    html = html.replace('<span class="av">AA</span>', '<span class="av">AR</span>')
    html = _re.sub(r'<div class="f4btns">.*?</div>',
                   '<div class="f4btns"><span>−15 s</span><span>+15 s</span><span class="pp">I’m ready</span></div>', html, flags=_re.S)
    html = html.replace('<b>4 × 8</b>', '<b>4 × 6</b>').replace('<span><b>8</b><small>effort</small>', '<span><b>7</b><small>effort</small>')
    html = html.replace('<span class="box">8</span>', '<span class="box">6</span>').replace('<span>8 reps</span>', '<span>6 reps</span>')
    html = html.replace('<b>Primary</b>', '<b>Strength</b>')
    html = html.replace('Week 4 is a deload. Same exercises, fewer sets.', 'Load &amp; Build starts Monday. Five weeks to make force.')
    return html


# ---------------- the board section ----------------
def fig(cap, sub, inner):
    return f'<figure class="w20f"><div class="w20cap"><b>{cap}</b><small>{sub}</small></div>{inner}</figure>'


def row(title, figs):
    return f'<h3 class="w20h">{title}</h3><div class="w20row">{"".join(figs)}</div>'


PICKS = [
    ('رنگ‌ها', 'عکس ۲ (کالری‌شمار) + نارنجی روشن؛ کارت سفید، پنج رنگ برای پنج نوع تمرین، دکمه‌ی اصلی و صدای تو مشکی'),
    ('سر صفحه‌ها', 'b: یه رنگ برای هر صفحه، صاف محو می‌شه (خانه نارنجی، <bdi>Progress</bdi> یاسی، کتابخونه آسمونی، مربی آبی بنفش، تیم صورتی، روز تمرین رنگ نوعش)'),
    ('آیکون‌ها', 'c: شیءهای براق کوچیک توی جاهای بزرگ، خط ساده برای کنترل‌های کوچیک'),
    ('بالای خانه', '۱: نوار چهارتیکه، هر جلسه یه تیکه به رنگ نوعش'),
    ('کارت «بعدی»', '۲: عکس بالا، کارت سفید پایین، نوشته هیچ‌وقت روی عکس نیست'),
    ('روزهای دیگه', 'a: ردیف کارت‌های عکس‌دار بزرگ که می‌لغزن'),
    ('عادت‌ها', 'b: کاشی‌های رنگی با یه + یه‌ضربه‌ای'),
    ('کارت تمرین', 'b: حلقه‌ی دور عدد ست به ست پر می‌شه'),
    ('جریان جلسه', 'b، b، b: نوار مشکی پایین، استراحت نیم‌صفحه، صفحه‌ی پایان'),
    ('صفحه‌ی حرکت', 'b: یه صفحه با سه تب (<bdi>How · Why · History</bdi>)، ویدیو فقط روی <bdi>How</bdi> بزرگ'),
    ('چکاپ آمادگی', 'کارت روی صفحه‌ی روز، بالای شروع: خواب، انرژی، کوفتگی + کجا، درد + کجا، زمین از <bdi>Court Log</bdi>'),
    ('کتابخونه', 'a + دسته‌ها مثل c: سه تب، دسته‌ها کاشی‌های عکس خیلی بزرگ در دو ستون'),
    ('لحظه‌های بزرگ', 'b + سه اندازه: عکس چرخه بالا، کارت سفید، <bdi>Share</bdi> مشکی همیشه دیده می‌شه'),
    ('پیام‌ها', 'b: تب مربی یعنی تو؛ <bdi>Inbox</bdi> فقط آدم‌ها'),
    ('حرکت', 'b: فقط چیزی که لمسش کردی حرکت می‌کنه'),
    ('عکس‌ها', 'دستور آزاد با چند تا «نه»؛ یه تیکه لباس به رنگ کارت؛ موضوع از کارت'),
    ('تیم (<bdi>Crew</bdi>)', 'b: اول آدم‌ها، ردیف صورت‌های امروز، نوار ورق‌زدنی، <bdi>Bell</bdi> بدنه‌ی اصلی'),
    ('یادداشت‌ها', 'b: هر یادداشت سر وقتش میاد؛ تب مربی کتابچه‌شون'),
    ('کارت بالای <bdi>Progress</bdi>', 'b: اول هدف ماه، بعد سه کاشی'),
    ('نقشه‌ی راه', 'c: یه ایستگاه در هر صفحه، ورق بزن، نقشه‌ی کوچیک بالا'),
]


def section():
    day_row = [
        fig('خانه', 'نوار چهارتیکه، یادداشت هفته‌ی تو، «بعدی» با عکس، روزهای دیگه، کاشی‌های عادت', home()),
        fig('روز تمرین', 'عکس روز، چکاپ آمادگی جواب‌داده، شروع مشکی، یادداشت تمپو سر وقتش، کارت‌های حلقه‌دار', day()),
        fig('وسط جلسه', 'نوار مشکی پایین: ساعت، ست‌ها، مکث، استراحت', fix(F4.during('b'))),
        fig('استراحت', 'نیم‌صفحه که پایین می‌ره توی نوار', fix(F4.rest('b'))),
        fig('پایان', 'عکس روز، تیک بزرگ، چهار عدد، ده دکمه‌ی فشار، یادداشت، <bdi>Done</bdi>', fix(F4.finish('b'))),
        fig('بعد از <bdi>Done</bdi>', 'همون که تو دور جلسه کشیدیم', fix(F4.after())),
        fig('لحظه‌ی بزرگ', 'چرخه تموم شد: عکس، کارت سفید، <bdi>Share</bdi> مشکی', fix(M8.dir_b(), 's1-loft-shuffle')),
    ]
    tab_row = [
        fig('<bdi>Progress</bdi>', 'کارت هدف ماه، بعد نقشه‌ی راه (ایستگاه الان)، عددها، نمودار', progress()),
        fig('کتابخونه', 'سه تب، دسته‌ها کاشی‌های عکس بزرگ دو ستونه', fix(L6.landing(1))),
        fig('مربی', 'حرف‌های تو پشت سر هم، کتابچه‌ی یادداشت‌ها با «تازه»', fix(N17.b_coach())),
        fig('تیم', 'صورت‌های امروز، نوار ورق‌زدنی، <bdi>Bell</bdi>', fix(C16.dir_b())),
    ]
    tap_row = [
        fig('صفحه‌ی حرکت', 'از ⓘ یا «How to do it»: تب <bdi>How</bdi>', fix(X5.dir_b('how'))),
        fig('چکاپ آمادگی، باز', 'وقتی هنوز جواب نداده', fix(C7.asking())),
        fig('یه دسته‌ی کتابخونه', 'عکس بزرگ دسته، هر تمرین کارت عکس خودش', fix(L6.category_page())),
        fig('ایستگاه تموم‌شده', 'روی نقشه‌ی راه ورق به عقب', R19.c_frame(0, False)),
        fig('<bdi>Inbox</bdi>', 'فقط آدم‌ها', fix(M10.inbox_people())),
        fig('صفحه‌ی بازیکن', 'از صورتش توی تیم', fix(C16.player_page())),
    ]
    fa_row = [
        fig('خانه، فارسی', 'همه‌چیز آینه، عکس‌ها نه', home('fa')),
        fig('روز تمرین، فارسی', 'اسم حرکت‌ها انگلیسی می‌مونه، مثل الان', day('fa')),
    ]
    dk_row = [
        fig('خانه، تیره', '', home(dark=True)),
        fig('روز تمرین، تیره', '', day(dark=True)),
        fig('<bdi>Progress</bdi>، تیره', '', progress(dark=True)),
    ]
    picks = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in PICKS)
    return ('<div id="w20"><h2>۳. کل اپ کنار هم: دور آخر</h2>'
            '<p class="ns">همه‌ی انتخاب‌هات، یه جا. خانه، روز تمرین و <bdi>Progress</bdi> از نو کشیده شدن با همه‌ی انتخاب‌ها با هم؛ '
            'بقیه‌ی صفحه‌ها همون‌هایی‌ان که توی دور خودشون انتخاب کردی. هر ردیف به چپ و راست می‌لغزه. '
            'سه صفحه‌ی بخش «سه صفحه» مال دورهای اوله و جا موندن؛ این‌جا جای اوناست. عکس‌ها نمونه‌ان.</p>'
            + row('یه روز تمرین، از اول تا آخر', day_row)
            + row('تب‌ها', tab_row)
            + row('یه ضربه دورتر', tap_row)
            + row('فارسی', fa_row)
            + row('تیره', dk_row)
            + f'<div class="panel f4after"><h3>همه‌ی انتخاب‌هات</h3><table class="tok w20tab"><tbody>{picks}</tbody></table></div></div>')


CSS = '''
#w20 .w20h{margin:26px 4px 8px;font-size:17px}
#w20 .w20row{display:flex;gap:18px;overflow-x:auto;align-items:flex-start;padding:4px 4px 16px;direction:ltr;scroll-snap-type:x proximity}
#w20 .w20f{flex:0 0 316px;margin:0;scroll-snap-align:start}
#w20 .w20f>.scr{margin:0 auto}
#w20 .w20cap{direction:rtl;text-align:right;margin:0 6px 8px;min-height:56px}
#w20 .w20cap b{display:block;font-size:14.5px}
#w20 .w20cap small{display:block;font-size:12px;color:var(--mut);line-height:1.55}
.w20wk{margin:10px 0 2px}
.w20sw{display:flex;align-items:center;gap:8px;margin:9px 4px 2px;font-size:12.5px}
.w20sw b{font-weight:600}
.w20tg{width:34px;height:20px;border-radius:99px;background:#D5D6DF;position:relative;flex:none}
.w20tg i{position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff}
.scr[dir=rtl] .w20tg i{left:auto;right:2px}
.w20help{font-size:11.5px;color:var(--sub);margin:3px 4px 4px}
.w20rd{margin:10px 0 10px}
.w20hab{margin-top:0}
.w20deck{margin:0 -14px}
.w20tab th{width:22%;text-align:right;font-weight:600}.w20tab td{text-align:right}
/* dark mode for the pieces drawn on white in their own rounds */
.scr.dk .h9tile,.scr.dk .r19cc:not(.end),.scr.dk .g18cb,.scr.dk .c7done{background:var(--cd)}
.scr.dk .r19c2,.scr.dk .r19tag{background:#2A2C35;color:#F1F2F5}
.scr.dk .r19fl{background:#23242C}.scr.dk .r19fl.on{background:#2C2A45;color:#C9C4FF}.scr.dk .r19fl.on b{color:#F1F2F5}
.scr.dk .r19open{border-top-color:var(--hair)}
.scr.dk .n17wk{background:#2A2C35}
.scr.dk .r19mn{background:var(--cd)}.scr.dk .r19mn.now{box-shadow:0 0 0 2px var(--pg),0 0 0 4px var(--k)}
.scr.dk .r19nc span{background:#23242C}
.scr.dk .c7tags span,.scr.dk .h9miss span{background:#2A2C35;color:var(--ink)}
.scr.dk .h9tile{background:color-mix(in srgb,var(--f) 18%,var(--cd))}
.scr.dk .h9tile.h9add{background:transparent}
'''
