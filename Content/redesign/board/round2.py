# Round 2 of the redesign board: the details, in the palette Amir picked
# (reference picture 2, the calorie tracker: white cards, a soft rainbow glow at the top,
#  small colour touches, a black main button) + the light orange from "Sun Court".
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'board'))
from build import ic, SPRITE, fa  # icon sprite + Farsi digits
from tokens import cr
import icons3 as I3
import flow4 as F4
import expage5 as X5
import lib6 as L6
import seen as SN
import check7 as C7
import mom8 as M8
import hab9 as H9
import msg10 as M10
import mot11 as M11
import pic12 as P12
import hdr13 as H13
import importlib, types
def _soft(name):
    try:
        return importlib.import_module(name)
    except Exception as e:  # a helper's module mid-edit must not break the other sections
        print('WARN', name, type(e).__name__, e)
        m = types.ModuleType(name); m.R = None; m.CSS = ''; m.section = lambda *a, **k: ''
        return m
C16 = _soft('crew16')
N17 = _soft('coach17')
G18 = _soft('prog18')
R19 = _soft('road19')
W20 = _soft('whole20')
V21 = _soft('review21')
Z22 = _soft('fix22')
Z23 = _soft('miss23')
Z24 = _soft('med24')
import re
TODAY_G = [("msg-inbox.webp", "صندوق"), ("msg-coach.webp", "تب مربی"), ("msg-notes.webp", "یادداشت‌ها"), ("msg-week.webp", "یادداشت هفته"), ("msg-push.webp", "یادآورها")]
TODAY_H = [("hab-ring.webp", "کارت امروز"), ("hab-page.webp", "صفحه‌ی عادت‌ها"), ("hab-start.webp", "بار اول")]
TODAY_M = [("mom-cycle-top.webp", "چرخه تموم شد"), ("mom-cycle-bottom.webp", "پایینش"), ("mom-mark.webp", "نشان تازه")]
TODAY_X = [("x5-about-top.webp", "ⓘ بالا"), ("x5-about-bottom.webp", "ⓘ پایین"), ("x5-how.webp", "چطور انجامش بدم"), ("x5-history.webp", "سابقه‌ات")]

def flow_chosen():
    return (F4.section(TODAY).replace('<h2>۳. جریان جلسه: سه تیکه، هر کدوم سه راه</h2>', '<h2>۶. جریان جلسه: انتخاب تو b، b، b</h2>')
            .replace('<span class="badge">پیشنهاد من</span>', '<span class="badge">انتخاب تو</span>'))
TODAY = {"during": [("flow-bar.webp", "بعد از شروع"), ("flow-menu.webp", "منوی ⋯")],
         "rest": [("flow-rest.webp", "تایمر"), ("flow-games.webp", "بازی‌ها"), ("flow-mini.webp", "کوچیک‌شده")]}

# Round 3 answer (icons c): line glyphs redrawn for small places, little objects for big places.
_ic_old = ic
_G = {'str': 'kettlebell', 'pow': 'bolt', 'cond': 'heart', 'recov': 'lotus', 'habit': 'sparkle',
      'flame': 'flame', 'trophy': 'trophy', 'scale': 'scale', 'moon': 'moon', 'drop': 'drop', 'list': 'calendar'}
_C = {'home': 'home', 'prog': 'progress', 'lib': 'library', 'coach': 'messages', 'play': 'play', 'check': 'check',
      'chev': 'chevron', 'back': 'back', 'cam': 'camera'}
def ic(name, size=20, cls=''):
    if name in _G:
        body = I3.LINE[_G[name]]
    elif name in _C:
        body = I3.CTRL[_C[name]]
    else:
        return _ic_old(name, size, cls)
    return f'<svg class="i iz {cls}" viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true">{body}</svg>'

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')

# ---------------- palette ----------------
KINDS = [  # key, en, fa, fill (graphics), text on white, pastel tint, text on dark, aurora lean colour
    ('str', 'Strength', 'قدرت', '#7C83FF', '#5B5BFF', '#ECEDFF', '#A9AEFF', '#9EA4FF'),
    ('pow', 'Power & speed', 'توان و سرعت', '#FFA552', '#B4460C', '#FFF0E2', '#FFB870', '#FFB37A'),
    ('cond', 'Conditioning', 'استقامت', '#FF7EB3', '#D92476', '#FFE8F2', '#FF8FC0', '#FF9EC4'),
    ('recov', 'Recovery & mobility', 'ریکاوری و تحرک', '#B08CFF', '#8A4DFF', '#F2ECFF', '#C9A8FF', '#C3A8FF'),
    ('habit', 'Habits', 'عادت‌ها', '#5CC2FF', '#0B6FD0', '#E6F5FF', '#7CC4FF', '#9ED8FF'),
]
K = {k[0]: k for k in KINDS}
INK, SUB, PG, CD = '#17171C', '#5F636E', '#F4F4F7', '#FFFFFF'
DINK, DSUB, DPG, DCD = '#F1F2F5', '#A9ADB8', '#0F1015', '#1A1B22'

def kind_css():
    out = []
    for k, en, f, fill, t, p, td, lean in KINDS:
        out.append(f'.k-{k}{{--f:{fill};--t:{t};--p:{p}}} .dk .k-{k},.dk.k-{k}{{--t:{td};--p:{fill}2E}}')
        out.append(f'.lean-{k}{{--A:{lean}}}')
    return '\n'.join(out)

def contrast_rows():
    rows = []
    for k, en, f, fill, t, p, td, lean in KINDS:
        rows.append((k, f, fill, t, cr(t, CD), td, cr(td, DCD)))
    return rows

# ---------------- small pieces ----------------
def chev(down=False, up=False):
    n = 'down' if (down or up) else 'chev'
    cls = 'up' if up else ('' if down else 'flip')
    return f'<span class="arr">{ic(n, 16, cls)}</span>'

def chip(k, lang='en'):
    name = K[k][1] if lang == 'en' else K[k][2]
    return f'<span class="chip k-{k}">{ic(k, 13)}{name}</span>'

def status(lang='en'):
    t = '9:41' if lang == 'en' else '۹:۴۱'
    return f'<div class="sb"><span>{t}</span><span class="sbi"><i></i><i></i><i></i></span></div>'

def tabbar(active, lang='en'):
    names = ['Home', 'Progress', 'Library', 'Coach'] if lang == 'en' else ['خانه', 'پیشرفت', 'کتابخانه', 'مربی']
    icons = ['home', 'prog', 'lib', 'coach']
    return '<nav class="tb">' + ''.join(
        f'<span class="tbi{" on" if i == active else ""}">{ic(n, 18)}{"<b>" + nm + "</b>" if i == active else ""}</span>'
        for i, (nm, n) in enumerate(zip(names, icons))) + '</nav>'

CREW_SVG = '<path d="M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm7.5-.5a2.6 2.6 0 1 0 0-5.2M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M15.5 14.2c2.4.1 4.3 1.8 4.9 4.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'


def tabbar5(active, lang='en'):
    """The tab bar a crew member sees: Home, Progress, Library, Crew, Coach."""
    names = ['Home', 'Progress', 'Library', 'Crew', 'Coach']
    out = []
    for i, nm in enumerate(names):
        g = (f'<svg class="i iz" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{CREW_SVG}</svg>' if nm == 'Crew'
             else ic(['home', 'prog', 'lib', None, 'coach'][i], 18))
        out.append(f'<span class="tbi{" on" if i == active else ""}">{g}{"<b>" + nm + "</b>" if i == active else ""}</span>')
    return '<nav class="tb tb5">' + ''.join(out) + '</nav>'


def pic(k, label, cls='', real=False, src='sample-1-gym'):
    """A picture slot. real=True uses a bright Codex sample picture (labelled as a sample)."""
    if real:
        return (f'<span class="pic real {cls}"><img src="img/{src}.webp" alt="" loading="lazy" decoding="async">'
                f'<em class="plab">{ic("cam", 12)}نمونه</em></span>')
    return f'<span class="pic k-{k} {cls}"><span class="pc">{ic("cam", 18)}</span><em class="plab">{label}</em></span>'

def gauge(done, total, lang='en'):
    L = 251.3
    n = f'{done}/{total}' if lang == 'en' else f'{fa(str(done))}/{fa(str(total))}'
    lab = 'sessions this week' if lang == 'en' else 'جلسه‌ی این هفته'
    run = '4 weeks in a row' if lang == 'en' else '۴ هفته پشت سر هم'
    ticks = ''.join(f'<line x1="{100 + 92 * c:.1f}" y1="{100 - 92 * s:.1f}" x2="{100 + 99 * c:.1f}" y2="{100 - 99 * s:.1f}"/>'
                    for c, s in ((__import__('math').cos(a), __import__('math').sin(a)) for a in [3.14159 * i / 16 for i in range(17)]))
    return (f'<div class="gauge"><svg viewBox="0 0 200 108"><g class="gt">{ticks}</g>'
            f'<path class="g0" d="M20 100A80 80 0 0 1 180 100"/>'
            f'<path class="g1" d="M20 100A80 80 0 0 1 180 100" stroke-dasharray="{L * done / total:.1f} {L:.1f}"/></svg>'
            f'<div class="gn"><b>{n}</b><small>{lab}</small></div><span class="pill">{ic("flame", 13)}{run}</span></div>')

def mini_arc(k, frac, label, val, lang='en'):
    C = 2 * 3.14159 * 15
    return (f'<span class="ma k-{k}"><svg viewBox="0 0 40 40"><circle class="mt" cx="20" cy="20" r="15" stroke-dasharray="{C * .75:.1f} {C:.1f}"/>'
            f'<circle class="mf" cx="20" cy="20" r="15" stroke-dasharray="{C * .75 * frac:.1f} {C:.1f}"/></svg>'
            f'<span class="mai">{I3.oc({"recov": "moon", "cond": "sneaker", "pow": "egg", "habit": "drop"}[k], 22)}</span>'
            f'<b>{label}</b><small>{val}</small></span>')

def habits_card(lang='en'):
    if lang == 'en':
        t, n = "Today's habits", '3 of 4'
        items = [('recov', 1, 'Sleep', '7 h ✓'), ('cond', .65, 'Steps', '5,240 of 8,000'), ('pow', 1, 'Protein', 'done ✓'), ('habit', 1, 'Water', '2.5 L ✓')]
    else:
        t, n = 'عادت‌های امروز', '۳ از ۴'
        items = [('recov', 1, 'خواب', '۷ ساعت ✓'), ('cond', .65, 'قدم', '۵٬۲۴۰ از ۸٬۰۰۰'), ('pow', 1, 'پروتئین', 'انجام شد ✓'), ('habit', 1, 'آب', '۲٫۵ لیتر ✓')]
    return (f'<div class="cd tap hab"><div class="row1"><b>{t}</b><span class="sub">{n}</span>{chev()}</div>'
            f'<div class="mas">{"".join(mini_arc(k, f, l, v, lang) for k, f, l, v in items)}</div></div>')

DAYS = [  # n, name, kind, state, when
    (2, 'Press Up, Pull Up', 'str', 'open', '', ''),
    (3, 'Power From The Hips', 'pow', 'done', 'Tue', 'سه‌شنبه'),
    (4, 'Engine Room', 'cond', 'done', 'Wed', 'چهارشنبه'),
]
PICLAB = {'str': 'عکس روز قدرت', 'pow': 'عکس روز توان', 'cond': 'عکس روز استقامت', 'recov': 'عکس ریکاوری'}

def day_row(d, lang='en'):
    n, name, k, state, w, wf = d
    nn = str(n) if lang == 'en' else fa(str(n))
    day = f'Day {nn}' if lang == 'en' else f'روز {nn}'
    if state == 'done':
        sub = f'<span class="donel k-{k}">{ic("check", 13)}{("Done · " + w) if lang == "en" else ("انجام شد · " + wf)}</span>'
    else:
        sub = chip(k, lang)
    rp = {3: 'sample-2-padel', 4: 'sample-3-track'}.get(n)
    thumb = pic(k, '', 'sm', True, rp) if rp else pic(k, '', 'sm')
    return (f'<div class="cd tap drow"><span class="th">{thumb}</span>'
            f'<span class="dtx"><small>{day}</small><b><bdi>{name}</bdi></b>{sub}</span>{chev()}</div>')

DAYPIC = {1: 'sample-1-gym', 3: 'sample-2-padel', 4: 'sample-3-track'}

def day_card(d, lang='en'):
    n, name, k, state, w, wf = d
    nn = str(n) if lang == 'en' else fa(str(n))
    day = f'Day {nn}' if lang == 'en' else f'روز {nn}'
    if state == 'done':
        sub = f'<span class="donel k-{k}">{ic("check", 13)}{("Done · " + w) if lang == "en" else ("انجام شد · " + wf)}</span>'
    else:
        sub = chip(k, lang)
    src = DAYPIC.get(n)
    p = pic(k, '', 'sm', True, src) if src else pic(k, '', 'sm')
    tick = f'<span class="dtick k-{k}">{ic("check", 14)}</span>' if state == 'done' else ''
    return (f'<div class="cd tap dcard"><span class="dpic">{p}{tick}</span>'
            f'<span class="dcb"><small>{day}</small><b><bdi>{name}</bdi></b>{sub}</span></div>')

def week_top(v=1, lang='en'):
    en = lang == 'en'
    run = f'<span class="pill">{ic("flame", 13)}{"4 weeks in a row" if en else "۴ هفته پشت سر هم"}</span>'
    big = (f'<div class="wbig"><b>{"2" if en else "۲"}<span>/{"4" if en else "۴"}</span></b>'
           f'<small>{"sessions this week" if en else "جلسه‌ی این هفته"}</small></div>')
    head = f'<div class="wrow">{big}{run}</div>'
    if v == 1:
        segs = [('pow', 'done', 'Tue', 'سه‌شنبه'), ('cond', 'done', 'Wed', 'چهارشنبه'), ('str', 'next', 'Next', 'بعدی'), ('str', 'todo', '', '')]
        bar = ''.join(f'<span class="seg {st} k-{k}"><i></i><small>{(l if en else lf)}{" ✓" if st == "done" else ""}</small></span>' for k, st, l, lf in segs)
        return f'<div class="wtop">{head}<div class="segs4">{bar}</div></div>'
    if v == 2:
        days = [('M', '1', ''), ('T', '2', 'pow'), ('W', '3', 'cond'), ('T', '4', 'now'), ('F', '5', ''), ('S', '6', ''), ('S', '7', '')]
        cells = ''.join(
            f'<span class="cal{" now" if k == "now" else ""}"><small>{L}</small>'
            f'<i class="{("on k-" + k) if k and k != "now" else ""}">{ic("check", 14) if k and k != "now" else d}</i></span>' for L, d, k in days)
        return f'<div class="wtop">{head}<div class="calrow">{cells}</div></div>'
    items = [(3, 'pow', 'done'), (4, 'cond', 'done'), (1, 'str', 'next'), (2, 'str', 'todo')]
    bubs = ''
    for n, k, st in items:
        src = DAYPIC.get(n)
        p = pic(k, '', 'sm', True, src) if src else pic(k, '', 'sm')
        tick = f'<span class="btick k-{k}">{ic("check", 12)}</span>' if st == 'done' else ''
        lab = f'Day {n}' + (' · Next' if st == 'next' else '')
        bubs += f'<span class="bub {st} k-{k}"><span class="bp">{p}</span>{tick}<small>{lab}</small></span>'
    return f'<div class="wtop">{head}<div class="bubs">{bubs}</div></div>'

def od_frame(v):
    cls = {1: 'odays', 2: 'odg', 3: 'ods'}[v]
    return (f'<div class="scr mini odf"><div class="sl">Other days</div>'
            f'<div class="{cls}">' + ''.join(day_card(d) for d in DAYS) + '</div></div>')

def wt_frame(v):
    hdr = '<div class="hdr"><div><small>Thursday · Forge, week 3</small><h2>Morning, Amir</h2></div><span class="av">AA</span></div>'
    return f'<div class="scr mini wtf"><div class="aur top lean-pow"><span class="aurl"></span></div>{hdr}{week_top(v)}</div>'

def nextup(v=2, lang='en'):
    en = lang == 'en'
    day = 'Day 1' if en else 'روز ۱'
    meta = '4 exercises · 55 min' if en else '۴ حرکت · ۵۵ دقیقه'
    title = '<bdi>The Squat Is Back</bdi>'
    go = f'<span class="go">{ic("play", 18)}</span>'
    if v == 1:
        return (f'<div class="cd tap nx v1 aur lean-str"><span class="aurl"></span><span class="thumbr">{pic("str", "", "", True)}</span>'
                f'<div class="nxb">{chip("str", lang)}<small>{day}</small><h3>{title}</h3><span class="m">{meta}</span></div>{go}</div>')
    if v == 3:
        return (f'<div class="cd tap nx v3">{pic("str", "", "", True)}<span class="melt aur lean-str"><span class="aurl"></span></span>'
                f'<div class="nxb">{chip("str", lang)}<small>{day}</small><h3>{title}</h3><span class="m">{meta}</span></div>{go}</div>')
    return (f'<div class="cd tap nx v2">{pic("str", "", "", True)}'
            f'<div class="nxb">{chip("str", lang)}<small>{day}</small><h3>{title}</h3><span class="m">{meta}</span></div>{go}</div>')

def screen(inner, lean='', dark=False, lang='en', cls=''):
    dk = ' dk' if dark else ''
    rtl = ' dir="rtl" lang="fa"' if lang == 'fa' else ''
    return f'<div class="scr{dk} {cls}"{rtl}><div class="aur top {lean}"><span class="aurl"></span></div>{inner}</div>'

def home(lang='en', dark=False, v=2):
    en = lang == 'en'
    hdr = (f'<div class="hdr"><div><small>{"Thursday · Forge, week 3" if en else "پنجشنبه · <bdi>Forge</bdi>، هفته‌ی ۳"}</small>'
           f'<h2>{"Morning, Amir" if en else "صبح بخیر، امیر"}</h2></div><span class="av">AA</span></div>')
    note = (f'<div class="cd tap note"><span class="av inv">AA</span><span class="ntx"><small>{"From Amir" if en else "از امیر"}</small>'
            f'<b>{"Squat day is back. Film your top set." if en else "روز اسکوات برگشت. ست آخرت رو فیلم بگیر."}</b></span>{chev()}</div>')
    sl = lambda en_, fa_: f'<div class="sl">{en_ if en else fa_}</div>'
    inner = (status(lang) + hdr + week_top(1, lang) + note + sl('Next up', 'بعدی') + nextup(v, lang)
             + sl('Other days', 'روزهای دیگه') + '<div class="odays">' + ''.join(day_card(d, lang) for d in DAYS) + '</div>'
             + habits_card(lang) + '<div class="pad"></div>' + tabbar(0, lang))
    return screen(inner, 'lean-pow', dark, lang)

# ---------------- training day ----------------
def num(n, k, style, frac=0.0, done=False):
    if style == 'b':
        C = 2 * 3.14159 * 15
        inner = ic('check', 15) if done else str(n)
        return (f'<span class="nr k-{k}{" isdone" if done else ""}"><svg viewBox="0 0 36 36"><circle class="rt" cx="18" cy="18" r="15"/>'
                + (f'<circle class="rf" cx="18" cy="18" r="15" stroke-dasharray="{C * frac:.1f} {C:.1f}" transform="rotate(-90 18 18)"/>' if frac > 0 else '') + f'</svg><b>{inner}</b></span>')
    return f'<span class="nd k-{k}">{n}</span>'

def ex_closed(n, name, line, k='str', style='b', because=False, note=False, frac=0.0, done=False):
    ib = '<span class="ib amir">i</span>' if because else '<span class="ib">i</span>'
    dot = '<i class="ndot"></i>' if note else ''
    return (f'<div class="cd tap exc">{num(n, k, style, frac, done)}<span class="exn"><b>{name}{dot}</b><small>{line}</small></span>'
            f'{ib}{chev(down=True)}</div>')

def ex_open(style='b'):
    k = 'str'
    rows = ''.join(
        f'<div class="setr{" live" if i == 2 else ""}{" ok" if i == 1 else ""}"><span class="sn">{i}</span>'
        f'<span class="box"><small>last</small>40</span><span class="box">8</span>'
        f'<span class="tick k-{k}">{ic("check", 14) if i == 1 else ""}</span></div>' for i in range(1, 5))
    head_cls = ' aur lean-str' if style == 'c' else ''
    aurl = '<span class="aurl"></span>' if style == 'c' else ''
    return (f'<div class="cd exo k-{k}"><div class="exh{head_cls}">{aurl}{num(1, k, style, .25)}<span class="exn"><b>Barbell Back Squat<i class="ndot"></i></b></span>'
            f'<span class="ib amir">i</span>{chev(up=True)}</div>'
            f'<div class="nums"><span><b>4 × 8</b><small>sets × reps</small></span><span><b>8</b><small>effort</small></span>'
            f'<span><b>3 s</b><small>down slow</small></span><span><b>2:30</b><small>rest</small></span></div>'
            f'<div class="cnote"><span class="av inv sm">AA</span><p>Your only squat number is “Back Squat 3x10 +20”… <u>More</u></p></div>'
            f'<div class="seth"><span>Set</span><span>kg</span><span>Reps</span><span></span></div>{rows}'
            f'<div class="doors"><span class="door">{ic("play", 14)}How to do it</span><span class="door">{ic("chart", 14)}Your history</span></div></div>')

def block_head(title, k, count):
    return f'<div class="bh k-{k}"><i></i><b>{title}</b><small>{count}</small></div>'

def day(dark=False, style='b'):
    cover = (f'<div class="cov">{pic("str", "", "", True)}<span class="bk">{ic("back", 18)}</span></div>'
             f'<div class="covt">{chip("str")}<span class="chip plain">Week 3 of 5</span><small>Day 1</small><h2>The Squat Is Back</h2>'
             f'<p>4 exercises after a short warm-up</p></div>')
    start = f'<div class="start">{ic("play", 16)}Start session</div>'
    prep = (f'<div class="cd tap fold"><span class="nd k-recov">{ic("recov", 16)}</span><span class="exn"><b>Activation &amp; Prep</b>'
            f'<small>Incline walk, then 2 rounds of 2 moves</small></span>{chev(down=True)}</div>')
    prim = block_head('Primary', 'str', '2 exercises') + '<div class="stack">' + ex_open(style) + ex_closed(2, 'Dumbbell Romanian Deadlift', '4 × 10 · Effort 8/10', 'str', style) + '</div>'
    acc = (block_head('Accessory', 'str', '2 exercises') + '<div class="stack">'
           + ex_closed(3, 'Machine Seated Leg Curl', '4 × 12 · Effort 8/10', 'str', style)
           + ex_closed(4, 'Standing Machine Calf Raise', '4 × 12 · Effort 8/10', 'str', style, because=True) + '</div>')
    inner = status() + cover + start + prep + prim + acc + '<div class="pad"></div>' + tabbar(0)
    return screen(inner, 'lean-str', dark, 'en', 'dayscr')

def ex_variant(style):
    """Three exercise cards in a row of work: one done, one open, one not started."""
    return (f'<div class="scr mini exv"><div class="stack">'
            + ex_closed(1, 'Barbell Back Squat', '4 × 8 · Effort 8/10', 'str', style, frac=1, done=True).replace('exc', 'exc isdonec')
            + ex_open(style).replace('>1<', '>2<', 1).replace('Barbell Back Squat', 'Dumbbell Romanian Deadlift')
            + ex_closed(3, 'Machine Seated Leg Curl', '4 × 12 · Effort 8/10', 'str', style, because=True, note=True) + '</div></div>')

# ---------------- progress ----------------
def progress(dark=False):
    segs = ''.join(f'<i class="{c}"></i>' for c in ['f', 'f', 'h', '', ''])
    hdr = f'<div class="hdr"><div><small>Cycle 2 of 4</small><h2 class="big">Progress</h2></div><span class="av">AA</span></div>'
    cyc = (f'<div class="cyc"><span class="cl">Forge</span><span class="segs">{segs}</span>'
           f'<span class="cw">Week 3 of 5 · Weeks 6–10</span><span class="pill">{ic("chart", 13)}3 lifts up this cycle</span></div>')
    amir = f'<div class="cd tap note"><span class="av inv">AA</span><span class="ntx"><small>Amir on Forge</small><b>This is where the body starts changing.</b></span>{chev()}</div>'
    goal = f'<div class="flat goal"><span class="nd ink">{ic("flag", 15)}</span><span class="exn"><small>December goal</small><b>Film one squat set every week</b></span></div>'
    nums = [('23', 'Sessions', 'calendar'), ('4', 'Weeks in a row', 'flame'), ('6', 'Records', 'trophy'), ('41', 'Habit days', 'star')]
    tiles = ''.join(f'<span class="nt ob">{I3.oc(i, 28)}<b>{v}</b><small>{l}</small></span>' for v, l, i in nums)
    ach = f'<div class="cd tap brow"><span class="nd obj">{I3.oc("medal", 32)}</span><span class="exn"><b>Achievements</b><small>14 of 40 · 3 new</small></span>{chev()}</div>'
    chart = ('<svg class="spark" viewBox="0 0 280 70" preserveAspectRatio="none"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">'
             '<stop offset="0" stop-color="#9EA4FF" stop-opacity=".55"/><stop offset="1" stop-color="#9EA4FF" stop-opacity="0"/></linearGradient></defs>'
             '<path class="sa" d="M0 62 40 58 80 52 120 50 160 40 200 34 240 24 280 10V70H0z"/>'
             '<polyline points="0,62 40,58 80,52 120,50 160,40 200,34 240,24 280,10"/><circle cx="276" cy="11" r="4.5"/></svg>')
    strong = (f'<div class="cd tap gs k-str"><div class="gst"><span class="exn"><small>Barbell Back Squat</small><b class="bign">60 kg <em>× 8</em></b></span>{chev()}</div>'
              f'{chart}<div class="gsl"><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div>')
    recs = (f'<div class="stack"><div class="cd tap brow"><span class="nd obj">{I3.oc("trophy", 32)}</span><span class="exn"><b>Personal records</b><small>Barbell Back Squat 60 kg × 8</small></span>{chev()}</div>'
            f'<div class="cd tap brow"><span class="nd obj">{I3.oc("scale", 32)}</span><span class="exn"><b>Body weight</b><small>78.4 kg this morning</small></span>{chev()}</div></div>')
    inner = (status() + hdr + cyc + amir + goal + '<div class="sl">Your numbers</div><div class="nts">' + tiles + '</div>' + ach
             + '<div class="sl">Getting stronger</div>' + strong + recs + '<div class="pad"></div>' + tabbar(1))
    return screen(inner, 'lean-recov', dark)

def phone(inner, cap, cls=''):
    return f'<figure class="ph {cls}">{inner}<figcaption>{cap}</figcaption></figure>'

def nx_frame(v):
    return f'<div class="scr mini nxf"><div class="aur top lean-pow"><span class="aurl"></span></div>{nextup(v)}</div>'

def after_card():
    aims = [('str', 'shield', 'Squat + hinge, real load'), ('pow', 'pow', 'Rotational power'), ('str', 'shield', 'Serve-proof shoulder'), ('pow', 'pow', 'First step to the ball')]
    tiles = ''.join(f'<span class="aim k-{k}"><span class="nd k-{k}">{ic(i, 15)}</span><b>{w}</b></span>' for k, i, w in aims)
    return (f'<div class="scr mini"><div class="sl">The aims</div><div class="aims">{tiles}</div>'
            f'<div class="cd tap note"><span class="av inv">AA</span><span class="ntx"><small>Amir</small><b>This is where the body starts changing.</b></span>{chev()}</div>'
            f'<div class="two"><span class="cd tap minic">Why this cycle{chev()}</span><span class="cd tap minic">4 outcomes{chev()}</span></div></div>')

def tapflat():
    return (f'<div class="scr mini tf"><div><div class="cd tap brow"><span class="nd obj">{I3.oc("trophy", 32)}</span><span class="exn"><b>Personal records</b><small>6 lifts</small></span>{chev()}</div>'
            f'<p>لمس می‌شه: کارت سفید، سایه‌ی نرم، فلش ته کارت</p></div>'
            f'<div><div class="flat goal"><span class="nd ink">{ic("flag", 15)}</span><span class="exn"><small>December goal</small><b>Film one squat set</b></span></div>'
            f'<p>فقط خبر: بدون سایه، بدون فلش، روی خود زمینه</p></div></div>')

CSS = open(os.path.join(HERE, 'round2.css'), encoding='utf-8').read()

PLAN = [
    ('کاور روزهای تمرین', '۸ نوع روز، هر کدوم ۲ نسخه، که دو روز هم‌نوع تو یه هفته عکس یکسان نداشته باشن.', 16, 1),
    ('کاور چرخه‌ها', '۱۰ خانواده‌ی چرخه.', 10, 1),
    ('لحظه‌ها', 'جلسه تموم شد، رکورد تازه، خوش‌آمد.', 7, 1),
    ('دسته‌های کتابخانه', 'هفت دسته، هر کدوم یه عکس خیلی بزرگ (انتخاب تو).', 7, 2),
    ('جلسه‌های کتابخانه', 'هر جلسه عکس خودش (۴۳ تا، بعد از رفتن Front-Rack).', 43, 2),
    ('قفسه‌های خواندنی', 'تغذیه، خواب، ذهن و بقیه.', 6, 2),
    ('درس‌ها و تست‌های دوره', 'همه‌ی عکس‌های دوره که حالا داخل اپه.', 43, 3),
    ('سایت', 'عکس اشتراک‌گذاری و دو عکس صفحه‌های زمین.', 3, 3),
]

def page():
    F4.R = sys.modules[__name__]
    X5.R = sys.modules[__name__]
    L6.R = sys.modules[__name__]
    C7.R = sys.modules[__name__]
    M8.R = sys.modules[__name__]
    H9.R = sys.modules[__name__]
    M10.R = sys.modules[__name__]
    M11.R = sys.modules[__name__]
    P12.R = sys.modules[__name__]
    H13.R = sys.modules[__name__]
    C16.R = N17.R = G18.R = R19.R = W20.R = V21.R = Z22.R = Z23.R = Z24.R = sys.modules[__name__]
    plan_rows = ''.join(f'<tr><td><b>{a}</b><br><span class="ns">{b}</span></td><td class="n">{fa(str(n))}</td><td class="n">{fa(str(ph))}</td></tr>' for a, b, n, ph in PLAN)
    tot = sum(p[2] for p in PLAN)
    sw = ''.join(
        f'<div class="sw k-{k}"><span class="swf"></span><b>{f}</b><code dir="ltr">{fill}</code>'
        f'<small>متن روی سفید <bdi dir="ltr">{t}</bdi> · {fa(f"{c1:.1f}")} به ۱</small><small>روی تیره {fa(f"{c2:.1f}")} به ۱</small></div>'
        for k, f, fill, t, c1, td, c2 in contrast_rows())
    sw += (f'<div class="sw"><span class="swf ink"></span><b>مشکی: کار اصلی و صدای تو</b><code dir="ltr">{INK}</code>'
           f'<small>روی سفید {fa(f"{cr(INK, CD):.1f}")} به ۱</small><small>شروع جلسه، یادداشت‌هات، دکمه‌ی i</small></div>')
    return f'''<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Athlete App Redesign</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@300;400;500;600;700&family=Vazirmatn:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{CSS}
{kind_css()}
{I3.CSS}
{F4.CSS}
{X5.CSS}
{L6.CSS}
{L6.CSS2}
{C7.CSS}
{M8.CSS}
{H9.CSS}
{M10.CSS}
{M11.CSS}
{P12.CSS}
{SN.CSS}
{H13.CSS}
{C16.CSS}
{N17.CSS}
{G18.CSS}
{R19.CSS}
{W20.CSS}{V21.CSS}{Z22.CSS}{Z23.CSS}{Z24.CSS}</style></head><body>{SPRITE}{I3.DEFS}{X5.DEFS}
<div class="wrap">

<h1>طراحی اپ، با رنگ‌های خودت</h1>
<p class="lead">پالتی که انتخاب کردی: عکس ۲ (کالری‌شمار) به‌اضافه‌ی نارنجی روشنِ «زمین آفتابی». کارت‌ها سفیدن، یه هاله‌ی رنگین‌کمونی نرم فقط بالای هر صفحه است، رنگ‌ها تیکه‌های کوچیک‌اند (حلقه، نوار، تراشه)، و دکمه‌ی اصلی مشکیه. همه‌ی صفحه‌ها با برنامه‌ی Forge خودت کشیده شدن.</p>

<h2>۱. پالت</h2>
<div class="aurstrip aur lean-pow"><span class="aurl"></span><b>رنگ بالای صفحه</b><span>یه رنگ برای هر صفحه</span></div>
<p class="ns">بالای هر صفحه یه رنگ می‌شینه و پایینش در زمینه محو می‌شه؛ دیگه چهار رنگ با هم نه (حرف تو). خانه نارنجی، پیشرفت یاسی، کتابخونه آبی آسمونی، مربی آبی بنفش، روز تمرین رنگ نوع خودش.</p>
<div class="sws">{sw}</div>
<p class="ns">نوشته همیشه مشکی یا خاکستری روی سفیده، پس همه‌جا خوانا. رنگ هیچ‌وقت تنها معنی رو نمی‌رسونه: کنارش همیشه عدد یا کلمه هست، برای کوررنگی.</p>

<h2>۲. سه صفحه</h2>
<div class="phones">{phone(home(), "خانه")}{phone(day(), "روز تمرین")}{phone(progress(), "پیشرفت")}</div>
<div class="phones" style="margin-top:18px">{phone(home(dark=True), "خانه، تیره", "peek")}{phone(day(dark=True), "روز، تیره", "peek")}{phone(home("fa"), "خانه، فارسی")}</div>
<div class="notes">
 <div><b>خانه</b><span>بالای صفحه، روی هاله، جلسه‌های این هفته (سه راهش پایین‌تره). زیرش یادداشت تو، کارت «بعدی» با عکس، روزهای دیگه به‌شکل کارت‌های بزرگ عکس‌دار که به چپ و راست می‌لغزن (مثل مسیر C فایل اول)، و عادت‌ها با چهار حلقه‌ی کوچیک.</span></div>
 <div><b>روز تمرین</b><span>عکس روز بالای صفحه، پایینش در هاله‌ی آبی بنفش محو می‌شه و اسم روز روش میاد. دکمه‌ی مشکی «شروع جلسه». کارت‌های تمرین سفیدن و فقط عدد کنارشون رنگیه.</span></div>
 <div><b>پیشرفت</b><span>بالای صفحه، چرخه‌ی Forge با پنج تیکه برای پنج هفته. یادداشت تو مشکیه. عددها کاشی کم‌رنگن (فقط خبر)، بقیه کارت سفید لمسی.</span></div>
 <div><b>صدای تو مشکیه</b><span>یادداشت‌ها، دکمه‌ی i («چرا این حرکت») و نقطه‌ی یادداشت روی کارت، همه مشکی. رنگ‌ها مال تمرینن، مشکی مال تو.</span></div>
</div>

{Z24.section()}{Z23.section()}
{Z22.section()}
{V21.section()}
{W20.section()}
{R19.section()}
{C16.section()}
{N17.section()}
{G18.section()}
{H13.section()}

{P12.section()}

{M11.section()}

{M10.section(TODAY_G)}

{H9.section(TODAY_H)}

{M8.section(TODAY_M)}

{L6.section()}

{C7.section()}

{SN.section()}

{X5.section(TODAY_X)}

{flow_chosen()}

<h2>۷. آیکون‌ها: انتخاب تو c</h2>
<p class="ns">هیچ‌کدوم ساخته نشده؛ همه رو با کد کشیدم، پس توی هر اندازه‌ای تیزن و هر کدوم یکی دو کیلوبایته. آیکون‌های کوچیک (نوار پایین، فلش‌ها، شروع، تیک، تایمر) توی هر سه یکی‌ان و خطی. فرق سه راه توی جاهای بزرگه: نوع تمرین، عادت‌ها، عددها و افتخارها.</p>
<div class="three">
 <div class="opt"><div class="ol"><b>a · خط نرم</b></div>{I3.frame('a')}{I3.dark_strip('a')}{I3.sheet('a')}<p><b>+</b> آروم و تمیز؛ کنار هر چیزی می‌شینه.</p><p><b>−</b> کم‌رنگ‌ترین؛ به «رنگ بیشتر، نوشته کمتر» کمک کمی می‌کنه.</p></div>
 <div class="opt"><div class="ol"><b>b · کاشی رنگی</b></div>{I3.frame('b')}{I3.dark_strip('b')}{I3.sheet('b')}<p><b>+</b> رنگ هر نوع واضحه؛ کوچیک هم تیز می‌مونه؛ توی تیره هم خوبه.</p><p><b>−</b> شبیه آیکون‌های تنظیمات گوشی؛ معمولی‌تر.</p></div>
 <div class="opt rec"><div class="ol"><b>c · شیء کوچیک</b><span class="badge">انتخاب تو</span></div>{I3.frame('c')}{I3.dark_strip('c')}{I3.sheet('c')}<p><b>+</b> بامزه‌ترین. با یه نگاه شناخته می‌شه، پس نوشته کمتر لازمه. همون ایده‌ی خودت، «عکس به‌جای آیکون»، ولی با کد: سبک و تیز.</p><p><b>−</b> زیر ۲۴ پیکسل جزئیاتش گم می‌شه، پس تراشه‌ها و نوار پایین خطی می‌مونن. اگه آخر کار خواستی واقعی‌تر (سه‌بعدی) باشن، با عکس‌ها ساخته می‌شن؛ این کشیده‌ها همین‌طوری هم کار می‌کنن.</p></div>
</div>
<div class="panel" style="margin-top:14px"><h3>آیکون‌های کوچیک، توی هر سه یکی</h3>{I3.ctrl_row()}<p class="ns">از نو کشیده شدن، با همون یه ضخامت. توی فارسی فلش‌ها برعکس می‌شن (برگشت و باز کردن)؛ شروع، تیک و ساعت نه. هر کدوم جای لمسش دست‌کم ۴۴ پیکسله، حتی وقتی آیکون ۲۰ پیکسله.</p></div>

<h2>۸. بالای خانه: انتخاب تو ۱</h2>
<p class="ns">سه راه تازه به‌جای نیم‌دایره. هر سه همون چیز رو می‌گن: ۲ از ۴ جلسه انجام شده، سه‌شنبه توان و چهارشنبه استقامت، و بعدی روز ۱.</p>
<div class="three">
 <div class="opt rec"><div class="ol"><b>۱ · نوار چهار تیکه</b><span class="badge">انتخاب تو</span></div>{wt_frame(1)}<p><b>+</b> هر تیکه یه جلسه است، به رنگ نوعش. با یه نگاه: چندتا، چه نوعی، کِی. مثل نوار قدم‌های عکس ۱.</p><p><b>−</b> روزهای هفته رو کامل نشون نمی‌ده.</p></div>
 <div class="opt"><div class="ol"><b>۲ · تقویم هفته</b></div>{wt_frame(2)}<p><b>+</b> آشناترین؛ معلومه کدوم روزها تمرین کردی.</p><p><b>−</b> حس برنامه‌ی روزبه‌روز ثابت می‌ده، در حالی که روز تمرین رو خودشون انتخاب می‌کنن؛ و روزهای خالی زیادن.</p></div>
 <div class="opt"><div class="ol"><b>۳ · حباب‌های جلسه</b></div>{wt_frame(3)}<p><b>+</b> پر از عکس، مثل استوری اینستاگرام؛ زنده‌ترین.</p><p><b>−</b> همون عکس‌ها پایین‌تر توی کارت روزها تکرار می‌شن.</p></div>
</div>

<h2>۹. روزهای دیگه: انتخاب تو a</h2>
<p class="ns">مثل مسیر C فایل اول: عکس اول میاد، نوشته روی کارت سفید زیرش، همون شکل کارت «بعدی». روز انجام‌شده یه تیک به رنگ نوعش روی عکس داره. روز ۲ هنوز عکس نداره، پس جاش خالیه.</p>
<div class="three">
 <div class="opt rec"><div class="ol"><b>a · ردیف کشویی</b><span class="badge">انتخاب تو</span></div>{od_frame(1)}<p><b>+</b> کارت‌ها بزرگن ولی صفحه کوتاه می‌مونه؛ با انگشت به کنار می‌لغزن، مثل ردیف‌های اپل فیتنس.</p><p><b>−</b> روز آخر نصفه دیده می‌شه تا معلوم باشه بازم هست.</p></div>
 <div class="opt"><div class="ol"><b>b · دو ستونه</b></div>{od_frame(2)}<p><b>+</b> همه‌ی روزها با هم دیده می‌شن.</p><p><b>−</b> با تعداد فرد، یه کارت تنها می‌مونه؛ صفحه بلندتر می‌شه.</p></div>
 <div class="opt"><div class="ol"><b>c · یکی زیر هر کدوم، تمام‌عرض</b></div>{od_frame(3)}<p><b>+</b> بزرگ‌ترین عکس، شبیه‌ترین به مسیر C.</p><p><b>−</b> خانه خیلی بلند می‌شه و عادت‌ها می‌رن پایین؛ کارت «بعدی» دیگه خاص نیست.</p></div>
</div>

<h2>۱۰. کارت «بعدی» و عکس روز: انتخاب تو ۲</h2>
<p class="ns">عکس‌های جدید روشن‌اند. سؤال اینه که عکس و نوشته چطور کنار هم بشینن. عکس توی نمونه‌ها همون عکس امتحانیه، فقط برای اینکه سبک رو ببینی.</p>
<div class="three">
 <div class="opt"><div class="ol"><b>۱ · هاله، با عکس گرد</b></div>{nx_frame(1)}<p><b>+</b> سبک‌ترین؛ عکس کوچیک، پس اینترنت کند هم مشکلی نداره.</p><p><b>−</b> عکس کمتر دیده می‌شه، و تو گفتی اپ پرعکس‌تر بشه.</p></div>
 <div class="opt rec"><div class="ol"><b>۲ · عکس بالا، کارت سفید زیرش</b><span class="badge">انتخاب تو</span></div>{nx_frame(2)}<p><b>+</b> عکس کامل دیده می‌شه و نوشته هیچ‌وقت روی عکس نمی‌افته، پس با هر عکسی خواناست. دقیقاً مثل کارت‌های عکس ۲.</p><p><b>−</b> کمی بلندتر از ۱.</p></div>
 <div class="opt"><div class="ol"><b>۳ · عکس در هاله محو می‌شه</b></div>{nx_frame(3)}<p><b>+</b> خوش‌گل‌ترین و یکپارچه‌ترین؛ عکس و رنگ یکی می‌شن.</p><p><b>−</b> اگه پایین عکس شلوغ باشه، هاله باید پررنگ‌تر بشه؛ بعضی عکس‌ها رو باید دوباره برش زد.</p></div>
</div>

<h2>۱۱. کارت تمرین: انتخاب تو b</h2>
<p class="ns">هیچ تیکه‌ی تازه‌ای اضافه نمی‌شه: شماره، اسم، یه خط عدد، i، فلش. کارت بسته سابقه نشون نمی‌ده و وزن پیشنهادی هم نداره. فقط فرقِ اینه که رنگ کجا بشینه. هر سه با سه کارت پشت سر هم: یکی تموم شده، یکی باز، یکی هنوز شروع نشده.</p>
<div class="three">
 <div class="opt"><div class="ol"><b>a · عدد در دایره‌ی رنگی</b></div>{ex_variant("a")}<p><b>+</b> آروم‌ترین؛ همون کارت امروز، فقط رنگی.</p><p><b>−</b> از دور معلوم نیست کدوم حرکت تموم شده.</p></div>
 <div class="opt rec"><div class="ol"><b>b · حلقه دور عدد پر می‌شه</b><span class="badge">انتخاب تو</span></div>{ex_variant("b")}<p><b>+</b> مثل حلقه‌های عکس ۲: با هر ست حلقه پر می‌شه، آخرش تیک می‌خوره. بدون خوندن معلومه کجای جلسه‌ای. تیکه‌ی جدیدی نیست؛ همون دایره‌ی عدده.</p><p><b>−</b> یه کار کوچیک برنامه‌نویسی داره.</p></div>
 <div class="opt"><div class="ol"><b>c · سر کارت باز روی هاله</b></div>{ex_variant("c")}<p><b>+</b> کارت باز خیلی واضح از بقیه جدا می‌شه.</p><p><b>−</b> هاله باید فقط بالای صفحه باشه؛ اینجا تکراری می‌شه و کارت باز شلوغ‌تر به نظر میاد.</p></div>
</div>

<h2>۱۲. کارت‌ها و نوشته‌ها</h2>
<div class="grid2">
 <div class="panel"><h3>چی لمس می‌شه، چی فقط خبره</h3>{tapflat()}
  <table class="tok"><tr><th>گوشه‌ی کارت</th><td>۲۰ پیکسل</td></tr><tr><th>دکمه‌ها و تراشه‌ها</th><td>قرصی (کاملاً گرد)</td></tr><tr><th>فاصله‌ی کارت‌ها</th><td>۱۰ پیکسل</td></tr><tr><th>فاصله‌ی بخش‌ها</th><td>۲۴ پیکسل</td></tr><tr><th>لبه</th><td>بدون خط، فقط سایه‌ی خیلی نرم</td></tr><tr><th>حروف</th><td><bdi>Barlow</bdi>، عددهای درشت با وزن نازک مثل عکس‌هات؛ فارسی <bdi>Vazirmatn</bdi>. حروف تایپی و برچسب‌های تمام‌بزرگ حذف.</td></tr></table></div>
 <div class="panel"><h3>همون کارت پرمتن امروز، بعد</h3><p class="ns">هدف‌های چرخه: چهار جمله شدن چهار کاشی، حرف تو پشت یه لمس، دو بخش تاشو شدن دو دکمه.</p>
  <div class="ba"><figure><img src="img/today-aims.webp" alt="Today's aims block in the app" loading="lazy" width="390" height="570"><figcaption>امروز</figcaption></figure><figure>{after_card()}<figcaption>بعد</figcaption></figure></div></div>
</div>

<h2>۱۳. عکس‌ها: همه‌شون از نو، ولی آخر کار</h2>
<p class="ns">حرف تو: اول همه‌ی طراحی رو با دقت تموم می‌کنیم، بعد هر وقت لازم شد عکس‌ها و آیکون‌ها ساخته می‌شن. این سه تا فقط نمونه‌ان که سبک رو ببینی؛ تو صفحه‌های بالا هم جای عکس‌ها نشستن. به گفته‌ی تو خیلی روشن و شادن؛ حال‌وهواشون رو بعداً با هم درست می‌کنیم.</p>
<div class="samples">
 <figure><img src="img/sample-1-gym.webp" alt="" loading="lazy" width="760" height="507"><figcaption><b>روز قدرت</b>زن بدون حجاب، باشگاه روشن، نور صبح</figcaption></figure>
 <figure><img src="img/sample-2-padel.webp" alt="" loading="lazy" width="760" height="507"><figcaption><b>روز توان، زمین پدل</b>آسمون آبی، نور عصر</figcaption></figure>
 <figure><img src="img/sample-3-track.webp" alt="" loading="lazy" width="760" height="507"><figcaption><b>روز استقامت</b>زن بدون حجاب، پیست دو، طلوع با آسمون صورتی و یاسی</figcaption></figure>
</div>
<div class="grid2">
 <div class="panel"><h3>سبک، هم‌رنگ پالت</h3><ul class="rules">
  <li>روز روشن، نور گرم صبح یا عصر؛ همون نارنجی روشن پالت توی نور میاد.</li>
  <li>رنگ توی لباس، زمین و آسمونه: لباس سفید یا یاسی و صورتی و آبی کم‌رنگ، زمین آبی تنیس، زمین پدل، باشگاه روشن. دیوار رنگ‌شده‌ی ساختگی نه.</li>
  <li>ورزشکار طبیعی، مثل Nike Training Club: بین دو ست، گچ زدن دست، راه رفتن تو زمین. ژست تبلیغاتی نه.</li>
  <li>صورت دیده می‌شه ولی شبیه هیچ آدم واقعی یا مشهوری نیست. زن‌ها بدون حجاب (انتخاب تو). لوگوی برند واقعی نه.</li>
  <li>هیچ نوشته یا عددی تو عکس؛ فرم اجرای حرکت رو هم نشون نمی‌دیم.</li>
  <li>هر عکس حدود ۵۰ کیلوبایت، که با اینترنت کند هم زود باز بشه.</li></ul>
  <p class="ns">واقعی می‌مونن: عکس‌های شاگردهات، عکس‌های خودت، و برند باشگاه‌ها. اسکرین‌شات‌های اپ بعد از طراحی تازه از نو گرفته می‌شن.</p></div>
 <div class="panel"><h3>چی و چندتا</h3>
  <table class="plan"><thead><tr><th>تیکه</th><th class="n">عکس</th><th class="n">مرحله</th></tr></thead><tbody>{plan_rows}</tbody>
  <tfoot><tr><td>جمع</td><td class="n">{fa(str(tot))}</td><td></td></tr></tfoot></table>
  <p class="ns">ساختن وقتی شروع می‌شه که طراحی تموم شده باشه و تو بگی. با Codex روی پلن ChatGPT خودت، پس از اعتبار Higgsfield چیزی کم نمی‌شه. هر عکس ۱ تا ۲ دقیقه طول می‌کشه و تو پس‌زمینه ساخته می‌شه؛ مرحله‌ای، که به سقف استفاده‌ی پلنت نخوره. اگه Higgsfield بخوای، با سه نسخه برای هر عکس حدود {fa(str(tot * 3))} اعتبار می‌شه.</p></div>
</div>

<h2>قطعه‌های کنار گذاشته</h2>
<p class="ns">اینا انتخاب نشدن ولی همین‌جا می‌مونن، اگه بعداً تیکه‌ای ازشون خواستی: کاشی‌های درخشان پالت ۲ · زرد سبز توپ از پالت ۳ · نوار رنگی بالای هر تب (مسیر B) · کاور بلند روز (مسیر C) · نیم‌دایره‌ی جلسه‌ها بالای خانه · رنگ‌های زمین آفتابی. صفحه‌ی پالت‌ها: <a href="https://claude.ai/artifact/PvKNMGNQwKZYRctoRrb4mk">سه پالت</a>.</p>

<div class="ask"><h2>فعلاً سؤالی نیست</h2><ol>
 <li>جواب گرفتم: <bdi>Crew</bdi> b، یادداشت‌ها b، کارت <bdi>Progress</bdi> b.</li>
</ol><small>بعدی: آخرین دور، کل اپ کنار هم با همه‌ی انتخاب‌هات.</small></div>
<div class="panel" style="margin-top:14px"><h3>برای بعد، هر وقت خواستی نظر بدی</h3><ol class="rules">
 <li>«let them be turned off» رو این‌طور خوندم: کلید «From Amir» اول روشنه و هر کسی می‌تونه خاموشش کنه. اگه منظورت این بود که اول خاموش باشه، بگو.</li>
</ol></div>
<p class="ns" style="margin-top:14px">ساختن بعد از این شروع می‌شه که باگ‌های جلسه‌ی دیگه روی اپ زنده رفت. به کد اپ هنوز دست نزدم.</p>
</div></body></html>'''

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    html = page()
    _n = iter(range(1, 99))
    html = re.sub(r'<h2>[۰-۹]+\. ', lambda m: '<h2>' + fa(str(next(_n))) + '. ', html)
    with open(os.path.join(OUT, os.environ.get('R2_OUT', 'index.html')), 'w', encoding='utf-8') as f:
        f.write(html)
    print('bytes', len(html.encode('utf-8')))
    for r in contrast_rows():
        print(r)
    print('sub on white', round(cr(SUB, CD), 2), 'sub on page', round(cr(SUB, PG), 2), 'dark sub', round(cr(DSUB, DCD), 2))
