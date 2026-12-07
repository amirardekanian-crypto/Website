# Builds the redesign board: out/index.html (static, no runtime JS needed).
import os, re
from tokens import NEU, ROLES, cr, on_fill, report

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
FA_DIG = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')

def fa(s):
    return str(s).translate(FA_DIG).replace('.', '٫')

# ---------------- icons (24px line icons, one sprite) ----------------
ICONS = {
    'home': '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    'prog': '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
    'lib': '<path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 5l3.6-1 3 15.4-3.6.9z"/>',
    'coach': '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>',
    'str': '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    'pow': '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    'cond': '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    'recov': '<path d="M5 19C5 11 11 5 20 5c0 9-6 15-14 14M5 19l8-8"/>',
    'habit': '<path d="M12 3l2.4 5 5.6.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.6-.8z"/>',
    'chev': '<path d="M9 6l6 6-6 6"/>',
    'down': '<path d="M6 9l6 6 6-6"/>',
    'check': '<path d="M5 12.5l4.5 4.5L19 7"/>',
    'back': '<path d="M15 6l-6 6 6 6"/>',
    'moon': '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    'steps': '<path d="M8.5 14C6.6 14 6 11.5 6 9.5S6.8 4 8.5 4 11 7 11 9.5 10.4 14 8.5 14zM7 17.5h3M15.5 11c-1.9 0-2.5-2.5-2.5-4.5S13.8 1 15.5 1 18 4 18 6.5 17.4 11 15.5 11zM14 14.5h3"/>',
    'fork': '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M17 3c-2 0-3 3-3 6s1 4 3 4v8"/>',
    'drop': '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    'trophy': '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
    'scale': '<path d="M4 5h16v15H4zM8.5 10a3.5 3.5 0 0 1 7 0M12 10l1.8-1.8"/>',
    'flag': '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    'flame': '<path d="M12 3c.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.6 1.6-3.8 2-6 1.4 1 2.4 2.4 2.6 4 .6-2.3.9-4.8.4-8z"/>',
    'play': '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    'list': '<path d="M5 7h14M5 12h14M5 17h9"/>',
    'chart': '<path d="M4 18l5-6 4 3 7-8"/>',
    'shield': '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
    'cut': '<path d="M4 7l6 5-6 5M14 7h6M14 12h6M14 17h6"/>',
    'cam': '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
}

def ic(name, size=20, cls=''):
    return f'<svg class="i {cls}" width="{size}" height="{size}" aria-hidden="true"><use href="#i-{name}"/></svg>'

SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(
    f'<symbol id="i-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{v}</symbol>'
    for k, v in ICONS.items()) + '</svg>'

# ---------------- data (Amir's own Forge; Progress numbers are samples) ----------------
DAYS = [
    dict(n=1, name='The Squat Is Back', q='str', img='day-lower', state='next', ex=4),
    dict(n=2, name='Press Up, Pull Up', q='str', img='day-upper', state='open', ex=4),
    dict(n=3, name='Power From The Hips', q='str', img='day-power', state='done', when='Tue', when_fa='سه‌شنبه', ex=5),
    dict(n=4, name='Engine Room', q='cond', img='day-cond', state='done', when='Wed', when_fa='چهارشنبه', ex=2),
]
QNAME = {'str': ('Strength', 'قدرت'), 'pow': ('Power & speed', 'توان و سرعت'), 'cond': ('Conditioning', 'استقامت'),
         'recov': ('Recovery', 'ریکاوری'), 'habit': ('Habits', 'عادت‌ها')}
HABITS = [('moon', 'Sleep 7 h', 'خواب ۷ ساعت', True, ''), ('steps', '8,000 steps', '۸٬۰۰۰ قدم', False, '5,240'),
          ('fork', 'Protein', 'پروتئین', True, ''), ('drop', 'Water 2.5 L', 'آب ۲٫۵ لیتر', True, '')]

T = {
    'en': dict(greet='Good morning, Amir', sub='Week 3 of 5 in Forge', week='This week', done='2 of 4 done',
               run='4 weeks in a row', nxt='Next', from_='From Amir', note='Squat day is back. Film your top set.',
               nextup='Next up', day='Day {}', exn='{} exercises', open='Open Day 1', others='Other days',
               donew='Done {}', hab="Today's habits", habn='3 of 4 today', lvl='Level',
               tabs=['Home', 'Progress', 'Library', 'Coach']),
    'fa': dict(greet='صبح بخیر، امیر', sub='هفتهٔ ۳ از ۵ در Forge', week='این هفته', done='۲ از ۴ انجام شد',
               run='۴ هفته پشت سر هم', nxt='بعدی', from_='از امیر', note='روز اسکوات برگشت. ست آخرت رو فیلم بگیر.',
               nextup='بعدی', day='روز {}', exn='{} حرکت', open='باز کردن روز ۱', others='روزهای دیگه',
               donew='انجام شد، {}', hab='عادت‌های امروز', habn='۳ از ۴ امروز', lvl='سطح',
               tabs=['خانه', 'پیشرفت', 'کتابخانه', 'مربی']),
}

# ---------------- direction CSS variables (from tokens) ----------------
def deep(hexc, f=0.42):
    h = hexc.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02X%02X%02X' % (int(r * f), int(g * f), int(b * f))

def rgba(hexc, a):
    h = hexc.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return f'rgba({r},{g},{b},{a})'

def qvars(fill, ink_l, ink_d, sel):
    on = on_fill(fill)
    return (f'{sel}{{--q:{fill};--qi:{ink_l};--qo:{on};--qt:{rgba(fill, .11)};--qd:{deep(fill)}}}'
            f'{sel.replace(".dA", ".dA.dk").replace(".dB", ".dB.dk").replace(".dC", ".dC.dk")}{{--qi:{ink_d};--qt:{rgba(ink_d, .16)}}}')

def dir_css():
    css = []
    for d in 'ABC':
        for th, sel in (('light', f'.d{d}'), ('dark', f'.d{d}.dk')):
            n = NEU[d][th]
            css.append(f'{sel}{{--pg:{n["page"]};--cd:{n["card"]};--ink:{n["ink"]};--sub:{n["sub"]};--hair:{n["hair"]};--flat:{n["flat"]}}}')
    R = {d: {r[0]: r for r in ROLES[d]} for d in 'ABC'}
    # A: per-quality classes
    amap = {'str': 'strength', 'pow': 'power', 'cond': 'cond', 'recov': 'recov', 'habit': 'habit', 'amir': 'amir'}
    css.append(qvars(R['A']['strength'][3], R['A']['strength'][4], R['A']['strength'][5], '.dA'))
    for k, v in amap.items():
        r = R['A'][v]
        css.append(qvars(r[3], r[4], r[5], f'.dA .q-{k}'))
    # B: per-tab classes on the phone
    for k in ('home', 'prog', 'lib', 'coach', 'crew'):
        r = R['B'][k]
        css.append(qvars(r[3], r[4], r[5], f'.dB.t-{k}'))
    css.append(qvars(R['B']['amir'][3], R['B']['amir'][4], R['B']['amir'][5], '.dB .q-amir'))
    # C: one pair
    r = R['C']['court']; css.append(qvars(r[3], r[4], r[5], '.dC'))
    css.append(qvars(R['C']['amir'][3], R['C']['amir'][4], R['C']['amir'][5], '.dC .q-amir'))
    y = R['C']['ball']
    css.append(f'.dC{{--y:{y[3]};--yi:{y[4]};--yo:#15171C}}.dC.dk{{--yi:{y[5]}}}')
    for k, r in R['B'].items():
        if k != 'amir':
            css.append(f'.bdot-{k}{{background:{r[3]}}}')
    return '\n'.join(css)

# ---------------- phone pieces ----------------
def qc(d, q):
    """quality class: only Direction A colours by quality."""
    if q == 'amir':
        return 'q-amir'
    return f'q-{q}' if d == 'A' else ''

def status():
    return '<div class="sb"><span>9:41</span><span class="sbi"><i></i><i></i><i></i></span></div>'

def tabbar(d, active, lang='en'):
    names = T[lang]['tabs']; icons = ['home', 'prog', 'lib', 'coach']
    out = []
    for i, (nm, icn) in enumerate(zip(names, icons)):
        on = ' on' if i == active else ''
        out.append(f'<span class="tbi{on}">{ic(icn, 22)}<b>{nm}</b></span>')
    return f'<nav class="tb">{"".join(out)}</nav>'

def arrow(down=False):
    return f'<span class="arr">{ic("down" if down else "chev", 18, "" if down else "flip")}</span>'

def chip(d, q, lang='en', solid=False):
    name = QNAME[q][0 if lang == 'en' else 1]
    icn = q
    if d == 'A':
        return f'<span class="chip {qc(d, q)}{" solid" if solid else ""}">{ic(icn, 15)}{name}</span>'
    return f'<span class="chip neutral{" onph" if solid else ""}">{ic(icn, 15)}{name}</span>'

def ring(pct, label, cls='', size=64):
    r = 26; c = 2 * 3.14159 * r
    return (f'<span class="ring {cls}" style="width:{size}px;height:{size}px"><svg viewBox="0 0 64 64" width="{size}" height="{size}">'
            f'<circle cx="32" cy="32" r="{r}" class="rt"/><circle cx="32" cy="32" r="{r}" class="rf" '
            f'stroke-dasharray="{c * pct:.1f} {c:.1f}" transform="rotate(-90 32 32)"/></svg><b>{label}</b></span>')

def week_tiles(d, lang):
    t = T[lang]; out = []
    order = [DAYS[2], DAYS[3], DAYS[0], DAYS[1]]  # in the order trained / to train
    for x in sorted(DAYS, key=lambda z: z['n']):
        n = str(x['n']) if lang == 'en' else fa(str(x['n']))
        if x['state'] == 'done':
            inner = ic('check', 20)
            cls = 'wt done'
        elif x['state'] == 'next':
            inner = f'<b>{n}</b><small>{t["nxt"]}</small>'
            cls = 'wt next'
        else:
            inner = f'<b>{n}</b>'
            cls = 'wt'
        out.append(f'<span class="{cls} {qc(d, x["q"])}">{inner}</span>')
    return ''.join(out)

def img(name, cls='', alt=''):
    return f'<img class="{cls}" src="img/{name}.webp" alt="{alt}" loading="lazy" decoding="async">'

def habits_card(d, lang):
    t = T[lang]
    rows = []
    for icn, en, faw, ok, val in HABITS:
        name = en if lang == 'en' else faw
        v = val if lang == 'en' else fa(val.replace(',', '٬'))
        tick = f'<span class="hk{" ok" if ok else ""}">{ic("check", 14) if ok else ""}</span>'
        rows.append(f'<span class="hp">{ic(icn, 18, "hpi")}<span class="hpn">{name}{f"<small>{v}</small>" if v else ""}</span>{tick}</span>')
    lv = '12' if lang == 'en' else '۱۲'
    rcls = {'A': 'q-habit', 'B': '', 'C': 'yel'}[d]
    return (f'<div class="cd tap habcard {qc(d, "habit") if d == "A" else ""}"><div class="hh">{ring(.75, lv, rcls, 58)}'
            f'<div><div class="ct">{t["hab"]}</div><div class="cs">{t["habn"]} · {t["lvl"]} {lv}</div></div>{arrow()}</div>'
            f'<div class="hgrid">{"".join(rows)}</div></div>')

def day_row(d, x, lang):
    t = T[lang]
    n = str(x['n']) if lang == 'en' else fa(str(x['n']))
    sub = chip(d, x['q'], lang) if x['state'] != 'done' else f'<span class="donel {qc(d, x["q"])}">{ic("check", 15)}{t["donew"].format(x["when"] if lang == "en" else x["when_fa"])}</span>'
    done = ' isdone' if x['state'] == 'done' else ''
    return (f'<div class="cd tap drow{done}"><span class="thumb">{img(x["img"])}{"<i class=tk>" + ic("check", 16) + "</i>" if done else ""}</span>'
            f'<span class="dtx"><small>{t["day"].format(n)}</small><b><bdi>{x["name"]}</bdi></b>{sub}</span>{arrow()}</div>')

def cover_scrim(d):
    return '<span class="scrim"></span>'

def home(d, lang='en', dark=False):
    t = T[lang]; dk = ' dk' if dark else ''
    tab = ' t-home' if d == 'B' else ''
    rtl = ' dir="rtl" lang="fa"' if lang == 'fa' else ''
    nx = DAYS[0]
    if d == 'B':
        head = (f'<div class="band">{status()}<div class="hdr"><div><h2>{t["greet"]}</h2><p>{t["sub"]}</p></div><span class="av">AA</span></div>'
                f'<div class="wk onband"><div class="wkt"><b>{t["done"]}</b><span>{ic("flame", 15)}{t["run"]}</span></div><div class="wtiles">{week_tiles(d, lang)}</div></div></div>')
    else:
        head = (f'{status()}<div class="hdr g"><div><h2>{t["greet"]}</h2><p>{t["sub"]}</p></div><span class="av">AA</span></div>')
        if d == 'A':
            head += (f'<div class="g"><div class="cd tap wk"><div class="wkt"><span class="ct">{t["week"]}</span><b>{t["done"]}</b>{arrow()}</div>'
                     f'<div class="wtiles">{week_tiles(d, lang)}</div><div class="runl">{ic("flame", 15)}{t["run"]}</div></div></div>')
        else:  # C: slim circles
            head += (f'<div class="g wkc"><div class="wtiles small">{week_tiles(d, lang)}</div><div class="wkct"><b>{t["done"]}</b><span>{t["run"]}</span></div></div>')
    note = (f'<div class="g"><div class="cd tap note q-amir"><span class="nav">{img("amir-face") if False else "AA"}</span>'
            f'<span class="ntx"><small>{t["from_"]}</small><b>{t["note"]}</b></span>{arrow()}</div></div>')
    n1 = '1' if lang == 'en' else '۱'
    exn = t['exn'].format(nx['ex'] if lang == 'en' else fa(str(nx['ex'])))
    if d == 'C':
        nextc = (f'<div class="g"><div class="cd tap big {qc(d, "str")}"><div class="cov tall">{img(nx["img"], "ph-img")}<span class="scrim"></span>'
                 f'<div class="cap"><small>{t["day"].format(n1)} · {exn}</small><h3><bdi>{nx["name"]}</bdi></h3>'
                 f'<span class="btn">{ic("play", 18)}{t["open"]}</span></div></div></div></div>')
    else:
        nextc = (f'<div class="g"><div class="cd tap nextc {qc(d, "str")}"><div class="cov">{img(nx["img"], "ph-img")}<span class="scrim"></span>'
                 f'<div class="cap"><small>{t["day"].format(n1)}</small><h3><bdi>{nx["name"]}</bdi></h3>'
                 f'<div class="chips">{chip(d, "str", lang, True)}<span class="chip glass">{exn}</span></div></div></div>'
                 f'<div class="nfoot"><span class="btn">{t["open"]}{ic("chev", 18, "flip")}</span></div></div></div>')
    others = [x for x in DAYS if x['n'] != 1]
    if d == 'C':
        rows = ''.join(
            f'<div class="pt">{img(x["img"])}<span class="scrim"></span>{"<i class=tk>" + ic("check", 16) + "</i>" if x["state"] == "done" else ""}'
            f'<span class="ptc"><small>{t["day"].format(x["n"] if lang == "en" else fa(str(x["n"])))}</small><b><bdi>{x["name"]}</bdi></b></span></div>'
            for x in others)
        rows = f'<div class="ptrow">{rows}</div>'
    else:
        rows = '<div class="g stack">' + ''.join(day_row(d, x, lang) for x in others) + '</div>'
    hab = f'<div class="g">{habits_card(d, lang)}</div>'
    order = head + (note if d != 'C' else '') + f'<div class="sl">{t["nextup"]}</div>' + nextc + f'<div class="sl">{t["others"]}</div>' + rows + f'<div class="sl">{t["hab"]}</div>' + hab + (note if d == 'C' else '')
    return f'<div class="scr d{d}{dk}{tab}"{rtl}>{order}<div class="pad"></div>{tabbar(d, 0, lang)}</div>'

def ex_closed(d, n, name, line, q, because=False, note=False):
    ib = '<span class="ib q-amir">i</span>' if because else '<span class="ib plain">i</span>'
    dot = '<i class="ndot q-amir"></i>' if note else ''
    return (f'<div class="cd tap exc {qc(d, q)}"><span class="num">{n}</span><span class="exn"><b>{name}{dot}</b><small>{line}</small></span>'
            f'{ib}{arrow(True)}</div>')

def ex_open(d):
    q = 'str'
    sets = ''.join(
        f'<div class="setr{" live" if i == 1 else ""}"><span class="sn">{i}</span><span class="box"><small>last</small>40</span><span class="box rp">8</span><span class="tick"></span></div>'
        for i in range(1, 5))
    return (f'<div class="cd exo {qc(d, q)}"><div class="exh"><span class="num on">1</span><span class="exn"><b>Barbell Back Squat<i class="ndot q-amir"></i></b></span>'
            f'<span class="ib q-amir solidib">i</span><span class="arr inv">{ic("down", 18)}</span></div>'
            f'<div class="nums"><span><b>4 × 8</b><small>sets × reps</small></span><span><b>8</b><small>effort</small></span>'
            f'<span><b>3-0-1-0</b><small>tempo</small></span><span><b>2:30</b><small>rest</small></span></div>'
            f'<div class="exb"><div class="cnote q-amir"><span class="qm">&ldquo;</span><p>Your only squat number is &ldquo;Back Squat 3x10 +20&rdquo;, in your leg… <u>More</u></p></div>'
            f'<div class="seth"><span>Set</span><span>kg</span><span>Reps</span><span></span></div>{sets}'
            f'<div class="doors"><span class="door tap2">{ic("play", 16)}How to do it{ic("chev", 16, "flip")}</span>'
            f'<span class="door tap2">{ic("chart", 16)}Your history{ic("chev", 16, "flip")}</span></div></div></div>')

def block_head(d, title, q, count):
    return f'<div class="bh {qc(d, q)}"><span class="bsq">{ic(q, 16)}</span><b>{title}</b><small>{count}</small></div>'

def day(d, dark=False):
    dk = ' dk' if dark else ''
    tab = ' t-home' if d == 'B' else ''
    x = DAYS[0]
    tall = ' tall' if d == 'C' else ''
    cov = (f'<div class="cov full{tall} {qc(d, "str")}">{img(x["img"], "ph-img")}<span class="scrim"></span>{status()}'
           f'<span class="glassb">{ic("back", 20)}</span><div class="cap"><div class="chips">{chip(d, "str", "en", True)}<span class="chip glass">Week 3 of 5</span></div>'
           f'<small>Day 1</small><h3>{x["name"]}</h3><p class="cm">4 exercises after a short warm-up</p>'
           + (f'<span class="btn">{ic("play", 18)}Start session</span>' if d == 'C' else '') + '</div></div>')
    start = '' if d == 'C' else f'<div class="g lift"><div class="cd startc"><span class="btn">{ic("play", 18)}Start session</span></div></div>'
    prep = (f'<div class="g"><div class="cd tap fold {qc(d, "recov")}"><span class="bsq big">{ic("recov", 18)}</span>'
            f'<span class="exn"><b>Activation &amp; Prep</b><small>Incline walk, then 2 rounds of 2 moves</small></span>{arrow(True)}</div></div>')
    primary = (block_head(d, 'Primary', 'str', '2 exercises') +
               f'<div class="g stack">{ex_open(d)}' +
               ex_closed(d, 2, 'Dumbbell Romanian Deadlift', '4 × 10 · Effort 8/10', 'str') + '</div>')
    acc = (block_head(d, 'Accessory', 'str', '2 exercises') +
           '<div class="g stack">' + ex_closed(d, 3, 'Machine Seated Leg Curl', '4 × 12 · Effort 8/10', 'str') +
           ex_closed(d, 4, 'Standing Machine Calf Raise', '4 × 12 · Effort 8/10', 'str', because=True) + '</div>')
    return f'<div class="scr d{d}{dk}{tab} dayscr">{cov}{start}{prep}{primary}{acc}<div class="pad"></div>{tabbar(d, 0)}</div>'

def progress(d, dark=False):
    dk = ' dk' if dark else ''
    tab = ' t-prog' if d == 'B' else ''
    segs = ''.join(f'<i class="{c}"></i>' for c in ['f', 'f', 'h', '', ''])
    title = f'{status()}<div class="hdr g"><div><h2 class="big">Progress</h2></div><span class="av">AA</span></div>'
    if d == 'B':
        title = f'<div class="band">{status()}<div class="hdr"><div><h2 class="big">Progress</h2><p>Cycle 2 of 4</p></div><span class="av">AA</span></div></div>'
    tall = ' tall' if d == 'C' else ''
    cyc = (f'<div class="g{" lift" if d == "B" else ""}"><div class="cd tap nextc {qc(d, "str")}"><div class="cov{tall}">{img("cyc-iron", "ph-img")}<span class="scrim"></span>'
           f'<div class="cap"><span class="pill">Cycle 2 of 4</span><h3>Forge</h3><small>Weeks 6–10 · week 3 of 5</small>'
           f'<span class="segs">{segs}</span><span class="verdict">{ic("chart", 18)}3 lifts up this cycle</span></div></div>'
           f'<div class="nfoot rd"><span class="nav sm q-amir">AA</span><span class="rdx">Amir on Forge</span>{arrow()}</div></div></div>')
    goal = (f'<div class="g"><div class="cd flat goal q-amir"><span class="bsq big">{ic("flag", 18)}</span>'
            f'<span class="exn"><small>December goal</small><b>Film one squat set every week</b></span></div></div>')
    nums = [('23', 'Sessions', 'list', ''), ('4', 'Weeks in a row', 'flame', ''), ('6', 'Records', 'trophy', 'str'), ('41', 'Habit days', 'habit', 'habit')]
    tiles = ''.join(f'<span class="nt {qc(d, q) if q else ""}">{ic(icn, 18)}<b>{v}</b><small>{l}</small></span>' for v, l, icn, q in nums)
    numc = (f'<div class="sl">Your numbers</div><div class="g"><div class="ntiles">{tiles}</div>'
            f'<div class="cd tap ach"><span class="bsq big">{ic("trophy", 18)}</span><span class="exn"><b>Achievements</b><small>14 of 40 · 3 new</small></span>{arrow()}</div></div>')
    chart = ('<svg class="spark" viewBox="0 0 300 70" preserveAspectRatio="none"><polyline points="0,62 40,58 80,52 120,50 160,40 200,34 240,24 300,10" />'
             '<circle cx="300" cy="10" r="5"/></svg>')
    strong = (f'<div class="sl">Getting stronger</div><div class="g"><div class="cd tap gs {qc(d, "str")}"><div class="gst"><span class="exn"><small>Barbell Back Squat</small>'
              f'<b class="bign">60 kg <em>× 8</em></b></span>{arrow()}</div>{chart}<div class="gsl"><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></div></div>')
    body = (f'<div class="sl">Your body</div><div class="g stack">'
            f'<div class="cd tap brow {qc(d, "str")}"><span class="bsq big">{ic("trophy", 18)}</span><span class="exn"><b>Personal records</b><small>Barbell Back Squat 60 kg × 8</small></span>{arrow()}</div>'
            f'<div class="cd tap brow"><span class="bsq big neutralsq">{ic("scale", 18)}</span><span class="exn"><b>Body weight</b><small>78.4 kg this morning</small></span>{arrow()}</div>'
            f'<div class="cd tap brow {qc(d, "habit")}"><span class="bsq big">{ic("habit", 18)}</span><span class="exn"><b>Daily habits</b><small>5 days running</small></span>{arrow()}</div></div>')
    return f'<div class="scr d{d}{dk}{tab}">{title}{cyc}{goal}{numc}{strong}{body}<div class="pad"></div>{tabbar(d, 1)}</div>'

def phone(inner, label, cls=''):
    return f'<figure class="ph {cls}">{inner}<figcaption>{label}</figcaption></figure>'

# ---------------- spec panels ----------------
def swatches(d):
    r = report()[d]; L, Dk = NEU[d]['light'], NEU[d]['dark']
    out = []
    for x in r['rows']:
        out.append(f'<div class="sw"><span class="chipw" style="background:{x["fill"]};color:{x["on"]}">Aa</span>'
                   f'<div class="swt"><b>{x["fa"]}</b><code dir="ltr">{x["fill"]}</code>'
                   f'<span class="crs"><em style="color:{x["ink_l"]};background:{L["card"]}">متن {fa(x["c_l"])}</em>'
                   f'<em style="color:{x["ink_d"]};background:{Dk["card"]}">{fa(str(x["c_d"]))}</em>'
                   f'<em style="color:{x["on"]};background:{x["fill"]}">روی رنگ {fa(str(x["c_on"]))}</em></span></div></div>')
    neu = (f'<div class="sw"><span class="chipw" style="background:{L["page"]};color:{L["ink"]};box-shadow:inset 0 0 0 1px {L["hair"]}">Aa</span>'
           f'<div class="swt"><b>زمینه و متن</b><code dir="ltr">{L["page"]} · {L["ink"]}</code>'
           f'<span class="crs"><em style="color:{L["ink"]};background:{L["card"]}">متن {fa(str(r["ink_l"]))}</em><em style="color:{Dk["ink"]};background:{Dk["card"]}">{fa(str(r["ink_d"]))}</em>'
           f'<em style="color:{L["sub"]};background:{L["card"]}">خاکستری {fa(str(r["sub_l"]))}</em><em style="color:{Dk["sub"]};background:{Dk["card"]}">{fa(str(r["sub_d"]))}</em></span></div></div>')
    return '<div class="sws">' + ''.join(out) + neu + '</div>'

CARD_TOK = {
    'A': [('گوشهٔ کارت', '20px'), ('گوشهٔ کاشی و دکمه', '14px'), ('فاصلهٔ کارت‌ها', '12px'), ('فاصلهٔ بخش‌ها', '28px'), ('سایهٔ لمسی', '0 1px 2px / 0 6px 16px'), ('لبه', 'بدون خط، فقط سایه')],
    'B': [('گوشهٔ کارت', '18px'), ('گوشهٔ کاشی و دکمه', '12px'), ('فاصلهٔ کارت‌ها', '12px'), ('فاصلهٔ بخش‌ها', '24px'), ('سایهٔ لمسی', '0 1px 2px / 0 6px 16px'), ('سربرگ', 'نوار رنگی تب، ۱۸۰px')],
    'C': [('گوشهٔ کارت', '24px'), ('گوشهٔ کاشی و دکمه', '999px (قرصی)'), ('فاصلهٔ کارت‌ها', '14px'), ('فاصلهٔ بخش‌ها', '32px'), ('سایهٔ لمسی', '0 2px 4px / 0 10px 24px'), ('عکس', 'کارت‌های عکس ۴:۵')],
}

def tapflat(d):
    return (f'<div class="tf d{d}{" t-home" if d == "B" else ""}">'
            f'<div><div class="cd tap brow {qc(d, "str")}"><span class="bsq big">{ic("trophy", 18)}</span><span class="exn"><b>Personal records</b><small>6 lifts</small></span>{arrow()}</div><p>لمس می‌شه: کارت سفید با سایه، دایرهٔ فلش ته کارت</p></div>'
            f'<div><div class="cd flat brow q-amir"><span class="bsq big">{ic("flag", 18)}</span><span class="exn"><b>Film one squat set</b><small>December goal</small></span></div><p>فقط خبر: زمینهٔ کم‌رنگ، بدون سایه، بدون فلش</p></div></div>')

AFTER_AIMS = [('str', 'shield', 'Squat + hinge, real load'), ('pow', 'pow', 'Rotational power'), ('str', 'shield', 'Serve-proof shoulder'), ('pow', 'pow', 'First step to the ball')]

def after_card(d):
    tiles = ''.join(f'<span class="aim {qc(d, q)}"><span class="bsq big">{ic(icn, 18)}</span><b>{w}</b></span>' for q, icn, w in AFTER_AIMS)
    return (f'<div class="scr d{d}{" t-prog" if d == "B" else ""} mini"><div class="sl">The aims</div><div class="g"><div class="aims">{tiles}</div>'
            f'<div class="cd tap note q-amir"><span class="nav">AA</span><span class="ntx"><small>Amir</small><b>This is where the body starts changing.</b></span>{arrow()}</div>'
            f'<div class="twochips"><span class="cd tap minic">Why this cycle{arrow()}</span><span class="cd tap minic">4 outcomes{arrow()}</span></div></div><div class="pad s"></div></div>')

LIB = [('lib-strength', 'Strength', 'str', '5 sessions'), ('lib-conditioning', 'Conditioning', 'cond', '7 sessions'), ('lib-on-court', 'On-Court', 'pow', '8 sessions')]

def lib_strip(d):
    tiles = ''.join(
        f'<span class="lt {qc(d, q)}">{img(im)}<span class="scrim"></span><span class="ltc">{chip(d, q, "en", True) if d == "A" else ""}<b>{nm}</b><small>{c}</small></span></span>'
        for im, nm, q, c in LIB)
    return f'<div class="scr d{d}{" t-lib" if d == "B" else ""} mini lib"><div class="sl">Library</div><div class="g ltrow">{tiles}</div><div class="pad s"></div></div>'

def tok_table(d):
    return '<table class="tok"><tbody>' + ''.join(f'<tr><th>{a}</th><td dir="auto">{b}</td></tr>' for a, b in CARD_TOK[d]) + '</tbody></table>'

# ---------------- CSS ----------------
CSS = r'''
/* VOICE  a working board for one reader: calm, plain Farsi, the phones do the talking
   IDEA   a designer's pin-up wall: each direction is a row of real-size phones with its spec sheet beside it
   PICTURE the three Home screens side by side, top of the page
   COLOUR white wall and ink; every direction brings its own colours inside its phones
   TYPE   Vazirmatn for the board (Farsi), Barlow and Barlow Condensed inside the phones (the app's own)
   LAYOUT laptop: phones in a row, specs in two columns; phone: phones swipe sideways, specs stack */
:root{color-scheme:light dark;--bg:light-dark(#FFFFFF,#121317);--ink:light-dark(#16171B,#ECEDF0);--sub:light-dark(#5A5F69,#A3A8B2);--line:light-dark(#E6E7EB,#2A2C33);--band:light-dark(#F5F6F8,#191A1F);--card:light-dark(#FFFFFF,#1D1F25);--rec:#2B55F0}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.85 Vazirmatn,Tahoma,sans-serif;overflow-x:clip}
h1,h2,h3{line-height:1.3;margin:0;text-wrap:balance}
h1{font-size:clamp(30px,5vw,44px);font-weight:800}
h2.sec{font-size:clamp(24px,3.4vw,32px);font-weight:800}
p{margin:.4em 0}
.band{}
.wrap{max-width:1240px;margin:0 auto;padding:clamp(28px,4vw,56px) max(4vw,16px)}
.alt{background:var(--band)}
.lead{color:var(--sub);max-width:62ch;font-size:17px}
.asks{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0;padding:0;list-style:none}
.asks li{background:var(--band);border-radius:999px;padding:6px 14px;font-size:15px}
.alt .asks li{background:var(--card)}
.top3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;margin-top:28px;align-items:start}
.top3 .ph{margin:0 auto}
.dl{display:flex;align-items:center;gap:12px;margin:14px 0 4px}
.lt-badge{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font:800 24px Barlow,sans-serif;color:#fff;flex:none}
.dl b{font-size:19px}
.rec{display:inline-block;background:var(--rec);color:#fff;border-radius:999px;font-size:13px;padding:2px 10px;margin-inline-start:6px;vertical-align:middle}
.dl p{margin:0;color:var(--sub);font-size:14.5px;line-height:1.6}
.row{display:flex;gap:28px;overflow-x:auto;scroll-snap-type:x mandatory;padding:14px 4px 22px;margin:0 -4px}
.row>*{scroll-snap-align:start}
.ph{flex:none;margin:0;width:calc(375px * var(--z,.72))}
.ph figcaption{text-align:center;color:var(--sub);font-size:14px;margin-top:10px}
.ph.peek{--z:.56}
.peek .scr{max-height:1180px}
.ph.mid{--z:.6}
.grid2{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:28px;margin-top:20px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 18px 16px}
.alt .panel{border-color:transparent}
.panel h3{font-size:18px;font-weight:800;margin-bottom:8px}
.panel>p{color:var(--sub);font-size:15px;line-height:1.75}
.pros{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.pros ul{margin:0;padding-inline-start:18px;font-size:15px;line-height:1.75}
.pros h4{margin:0 0 4px;font-size:15px}
.good h4{color:light-dark(#08775A,#5FD3A6)}.bad h4{color:light-dark(#B5461F,#E9825F)}
.sws{display:grid;gap:10px}
.sw{display:flex;gap:12px;align-items:center}
.chipw{width:48px;height:48px;border-radius:12px;display:grid;place-items:center;font:700 18px Barlow,sans-serif;flex:none}
.swt{display:flex;flex-direction:column;gap:2px;font-size:14px;line-height:1.5}
.swt code{font:500 12.5px ui-monospace,Consolas,monospace;color:var(--sub)}
.crs{display:flex;flex-wrap:wrap;gap:4px}
.crs em{font-style:normal;font-size:12.5px;padding:1px 7px;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(127,127,127,.25);font-weight:600}
.tok{width:100%;border-collapse:collapse;font-size:14.5px}
.tok th{text-align:start;font-weight:500;color:var(--sub);padding:6px 0;border-bottom:1px solid var(--line);width:46%}
.tok td{padding:6px 0;border-bottom:1px solid var(--line);font-weight:600}
.tf{direction:ltr;display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;background:var(--pg);padding:14px;border-radius:12px;font-family:Barlow,sans-serif}
.tf p{direction:rtl;text-align:right;font:13px/1.6 Vazirmatn,sans-serif;color:var(--sub);margin:8px 2px 0}
.tf .cd{font-size:15px}
.ba{display:grid;grid-template-columns:auto auto;gap:18px;align-items:start;justify-content:start}
.ba figure{margin:0}
.ba figcaption{font-size:13px;color:var(--sub);text-align:center;margin-top:6px}
.shot{width:250px;border-radius:14px;display:block;box-shadow:0 0 0 1px var(--line)}
.today{display:flex;gap:18px;overflow-x:auto;padding-bottom:8px}
.today figure{margin:0;flex:none}
.today img{width:220px;border-radius:16px;display:block;box-shadow:0 0 0 1px var(--line)}
.today figcaption{font-size:13.5px;color:var(--sub);margin-top:6px;max-width:220px;line-height:1.6}
.base{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.base div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px}
.base b{display:block;font-size:16px;margin-bottom:2px}
.base span{font-size:14.5px;color:var(--sub);line-height:1.7}
.plan{width:100%;border-collapse:collapse;font-size:15px;margin-top:10px}
.plan th,.plan td{text-align:start;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.plan th{font-weight:600;color:var(--sub);font-size:14px}
.plan td.n{text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:700}
.plan tfoot td{font-weight:800;border-bottom:0}
.rules{columns:2;column-gap:28px;padding-inline-start:18px;margin:10px 0 0;font-size:15.5px;line-height:1.8}
.rules li{break-inside:avoid;margin-bottom:6px}
.cast{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:12px}
.cast span{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;font-size:13.5px;line-height:1.6;text-align:center}
.cast i{display:block;width:40px;height:40px;border-radius:50%;margin:0 auto 6px;background:linear-gradient(135deg,var(--a),var(--b))}
.bin{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:14px}
.bin span{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14.5px;line-height:1.65;display:flex;gap:10px;align-items:baseline}
.bin b{font:700 15px Barlow,sans-serif;flex:none;min-width:26px}
.qs{counter-reset:q;list-style:none;padding:0;margin:14px 0 0;display:grid;gap:12px}
.qs li{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;font-size:17px;font-weight:600;line-height:1.7}
.qs li small{display:block;font-weight:400;color:var(--sub);font-size:14.5px}
.note-s{font-size:13.5px;color:var(--sub)}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 0;font-size:14px;color:var(--sub)}
.legend i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-inline-end:6px;vertical-align:-1px}
@media(max-width:900px){.grid2{grid-template-columns:minmax(0,1fr)}.base{grid-template-columns:1fr 1fr}.cast{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:820px){.top3{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:20px;padding-bottom:10px}.top3>div{flex:none;width:280px;scroll-snap-align:start}}
@media(max-width:600px){.pros{grid-template-columns:1fr}.rules{columns:1}.base{grid-template-columns:1fr}.tf{grid-template-columns:1fr}.ba{grid-template-columns:1fr}.plan{font-size:13.5px}.plan th,.plan td{padding:7px 4px}}

/* ============ the phones ============ */
.scr{zoom:var(--z,.72);width:375px;background:var(--pg);color:var(--ink);font:400 15px/1.35 Barlow,system-ui,sans-serif;border-radius:46px;overflow:hidden;position:relative;box-shadow:0 0 0 9px #101114,0 0 0 10px #2b2d33,0 40px 60px -30px rgba(0,0,0,.45);text-align:start;direction:ltr}
.scr[dir=rtl]{direction:rtl;font-family:Vazirmatn,sans-serif}
.scr.mini{border-radius:22px;box-shadow:0 0 0 1px rgba(127,127,127,.25)}
.scr .i{display:inline-block;vertical-align:middle;flex:none}
.scr[dir=rtl] .flip{transform:scaleX(-1)}
.sb{height:46px;display:flex;justify-content:space-between;align-items:center;padding:0 30px;font:600 15px Barlow,sans-serif;position:relative;z-index:2}
.sbi{display:flex;gap:4px}.sbi i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.8}
.g{padding:0 20px}
.stack{display:grid;gap:12px}
.pad{height:24px}.pad.s{height:16px}
.hdr{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:6px;padding-bottom:14px}
.hdr h2{font:700 26px/1.15 Barlow,sans-serif;letter-spacing:-.2px}
[dir=rtl] .hdr h2{font:800 24px/1.4 Vazirmatn,sans-serif;letter-spacing:0}
.hdr h2.big{font:800 34px/1 'Barlow Condensed',sans-serif;letter-spacing:.2px}
.hdr p{margin:2px 0 0;color:var(--sub);font-size:15px}
.av{width:42px;height:42px;border-radius:50%;background:var(--cd);box-shadow:0 1px 2px rgba(16,24,40,.08),0 4px 10px rgba(16,24,40,.08);display:grid;place-items:center;font:700 14px Barlow,sans-serif;flex:none}
.cd{background:var(--cd);border-radius:20px;padding:16px}
.tap{box-shadow:0 1px 2px rgba(16,24,40,.06),0 6px 16px rgba(16,24,40,.08)}
.dk .tap{box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 6px 16px rgba(0,0,0,.5)}
.flat{background:var(--flat)!important;box-shadow:none}
.arr{width:32px;height:32px;border-radius:50%;background:var(--qt);color:var(--qi);display:grid;place-items:center;flex:none;margin-inline-start:auto}
.arr.inv{background:rgba(255,255,255,.18);color:#fff}
.sl{font:700 18px Barlow,sans-serif;margin:26px 20px 12px}
[dir=rtl] .sl{font:800 17px Vazirmatn,sans-serif}
.ct{font:600 14px Barlow,sans-serif;color:var(--sub)}
[dir=rtl] .ct{font-family:Vazirmatn}
.cs{font-size:14px;color:var(--sub);margin-top:2px}
.chip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;font:600 13px Barlow,sans-serif;background:var(--qt);color:var(--qi);white-space:nowrap}
[dir=rtl] .chip{font-family:Vazirmatn}
.chip.solid{background:var(--q);color:var(--qo)}
.chip.neutral{background:var(--flat);color:var(--sub)}
.chip.neutral.onph,.chip.glass{background:rgba(255,255,255,.2);color:#fff;backdrop-filter:blur(6px)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.btn{height:52px;border-radius:14px;background:var(--q);color:var(--qo);font:700 17px Barlow,sans-serif;display:flex;align-items:center;justify-content:center;gap:8px;width:100%}
[dir=rtl] .btn{font-family:Vazirmatn}
/* week */
.wk{padding:14px 16px 14px}
.wkt{display:flex;align-items:center;gap:10px}
.wkt b{font:700 17px Barlow,sans-serif}
[dir=rtl] .wkt b{font-family:Vazirmatn}
.wtiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}
.wt{height:60px;border-radius:14px;background:var(--qt);color:var(--qi);display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 24px/1 'Barlow Condensed',sans-serif}
[dir=rtl] .wt{font-family:Vazirmatn;font-weight:800}
.wt small{font:700 11px Barlow,sans-serif;margin-top:3px}
[dir=rtl] .wt small{font-family:Vazirmatn}
.wt.done{background:var(--q);color:var(--qo)}
.wt.next{background:var(--cd);box-shadow:inset 0 0 0 2.5px var(--q)}
.runl{display:flex;align-items:center;gap:6px;margin-top:12px;font:600 14px Barlow,sans-serif;color:var(--sub)}
[dir=rtl] .runl{font-family:Vazirmatn}
.runl .i{color:var(--ink)}
/* note from Amir */
.note{display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px 14px}
.nav{width:40px;height:40px;border-radius:50%;background:var(--q);color:#fff;display:grid;place-items:center;font:700 13px Barlow,sans-serif;flex:none;box-shadow:0 0 0 3px var(--qt)}
.nav.sm{width:30px;height:30px;font-size:11px}
.ntx{display:flex;flex-direction:column;line-height:1.3}
.ntx small{font:600 13px Barlow,sans-serif;color:var(--qi)}
[dir=rtl] .ntx small{font-family:Vazirmatn}
.ntx b{font:600 15.5px Barlow,sans-serif}
[dir=rtl] .ntx b{font:600 15px/1.6 Vazirmatn,sans-serif}
/* covers */
.cov{position:relative;color:#fff;overflow:hidden;min-height:230px;display:flex;align-items:flex-end;background:var(--qd)}
.cov .ph-img,.cov img,.thumb img,.pt img,.lt img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(1.45) saturate(1.05)}
.scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 42%,color-mix(in srgb,var(--qd) 86%,transparent) 100%)}
.dB .scrim,.dC .scrim{background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.72) 100%)}
.cap{position:relative;padding:18px;width:100%}
.cap small{font:600 14px Barlow,sans-serif;opacity:.9;display:block;margin-top:10px}
[dir=rtl] .cap small{font-family:Vazirmatn}
.cap h3{font:900 32px/.96 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.3px;margin-top:4px;max-width:300px}
.pill{display:inline-block;background:rgba(255,255,255,.22);backdrop-filter:blur(6px);border-radius:999px;padding:4px 10px;font:700 12.5px Barlow,sans-serif}
[dir=rtl] .pill{font-family:Vazirmatn}
.nextc{padding:0;overflow:hidden}
.nfoot{padding:12px}
.nfoot.rd{display:flex;align-items:center;gap:10px;padding:12px 14px}
.rdx{font:600 15.5px Barlow,sans-serif}
.cov.full{min-height:320px;border-radius:0}
.cov.full .sb{position:absolute;top:0;left:0;right:0;color:#fff}
.glassb{position:absolute;top:52px;inset-inline-start:14px;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.25);backdrop-filter:blur(6px);display:grid;place-items:center;color:#fff;z-index:2}
.cm{margin:6px 0 0;font-size:15px;opacity:.9}
.lift{margin-top:-22px;position:relative;z-index:3}
.cov.full .cap{padding-bottom:40px}
.startc{padding:12px}
/* rows */
.drow{display:flex;align-items:center;gap:14px;padding:12px;padding-inline-end:14px}
.thumb{position:relative;width:64px;height:64px;border-radius:14px;overflow:hidden;flex:none;background:#222}
.thumb .tk,.pt .tk{position:absolute;inset:auto 6px 6px auto;width:26px;height:26px;border-radius:50%;background:var(--q);color:var(--qo);display:grid;place-items:center}
.dtx{display:flex;flex-direction:column;gap:3px;line-height:1.2}
.dtx small{font:600 13px Barlow,sans-serif;color:var(--sub)}
[dir=rtl] .dtx small{font-family:Vazirmatn}
.dtx b{font:600 17px Barlow,sans-serif}
.dtx .chip{height:24px;font-size:12px;padding:0 8px;width:max-content}
.donel{display:inline-flex;align-items:center;gap:5px;font:600 13px Barlow,sans-serif;color:var(--qi)}
[dir=rtl] .donel{font-family:Vazirmatn}
.isdone b{color:var(--sub)}
/* habits */
.hh{display:flex;align-items:center;gap:14px}
.ring{position:relative;display:inline-grid;place-items:center;flex:none}
.ring svg{position:absolute;inset:0}
.ring .rt{fill:none;stroke:var(--qt);stroke-width:7}
.ring .rf{fill:none;stroke:var(--q);stroke-width:7;stroke-linecap:round}
.ring.yel .rf{stroke:var(--y)}
.ring.yel .rt{stroke:color-mix(in srgb,var(--y) 30%,transparent)}
.ring b{font:800 22px 'Barlow Condensed',sans-serif;position:relative}
[dir=rtl] .ring b{font-family:Vazirmatn}
.hgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.hp{display:flex;align-items:center;gap:8px;min-height:52px;padding:8px 10px;border-radius:14px;background:var(--flat);font:600 13.5px/1.15 Barlow,sans-serif}
[dir=rtl] .hp{font-family:Vazirmatn;font-weight:600}
.hpi{color:var(--qi)}
.dC .hpi{color:var(--sub)}
.hpn{display:flex;flex-direction:column;white-space:nowrap}
.scr[dir=rtl] .hpn{white-space:normal}
.hpn small{font-weight:500;color:var(--sub);font-size:12.5px}
.hk{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--hair);margin-inline-start:auto;display:grid;place-items:center;flex:none}
.hk.ok{background:var(--q);color:var(--qo);box-shadow:none}
.dC .hk.ok{background:var(--y);color:var(--yo)}
/* tab bar */
.tb{display:grid;grid-template-columns:repeat(4,1fr);background:var(--cd);border-top:1px solid var(--hair);padding:8px 8px 22px}
.tbi{display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--sub);font:600 11.5px Barlow,sans-serif;padding:6px 0;border-radius:14px}
[dir=rtl] .tbi{font-family:Vazirmatn}
.tbi.on{color:var(--ink)}
.dA .tbi.on{background:var(--flat)}
.dB .tbi.on,.dC .tbi.on{color:var(--qi)}
.dB .tbi.on{background:var(--qt)}
/* day blocks */
.fold{display:flex;align-items:center;gap:12px;padding:12px 14px}
.bsq{width:30px;height:30px;border-radius:9px;background:var(--qt);color:var(--qi);display:grid;place-items:center;flex:none}
.bsq.big{width:42px;height:42px;border-radius:12px}
.neutralsq{background:var(--flat);color:var(--sub)}
.exn{display:flex;flex-direction:column;gap:2px;line-height:1.25}
.exn b{font:600 17px Barlow,sans-serif}
.exn small{font-size:14px;color:var(--sub)}
.bh{display:flex;align-items:center;gap:10px;margin:24px 20px 10px}
.bh b{font:700 18px Barlow,sans-serif}
.bh small{margin-inline-start:auto;color:var(--sub);font-size:13.5px}
.exc{display:flex;align-items:center;gap:12px;padding:12px;padding-inline-start:14px}
.num{width:36px;height:36px;border-radius:50%;background:var(--qt);color:var(--qi);display:grid;place-items:center;font:800 18px 'Barlow Condensed',sans-serif;flex:none}
.num.on{background:rgba(255,255,255,.2);color:#fff}
.ib{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 13px Georgia,serif;font-style:italic;flex:none}
.ib.plain{box-shadow:inset 0 0 0 1.5px var(--hair);color:var(--sub)}
.ib.q-amir{background:var(--q);color:#fff}
.ib + .arr{margin-inline-start:4px}
.exc .ib{margin-inline-start:auto}
.ndot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--q);margin-inline-start:6px;vertical-align:middle}
.exo{padding:0;overflow:hidden}
.exh{display:flex;align-items:center;gap:12px;padding:14px 12px 4px 14px;background:var(--q);color:var(--qo)}
.exh .exn b{font-size:19px;font-weight:700}
.exh .ib{margin-inline-start:auto;box-shadow:0 0 0 2px rgba(255,255,255,.9)}
.exh .ndot{box-shadow:0 0 0 2px rgba(255,255,255,.8)}
.nums{display:grid;grid-template-columns:1.3fr 1fr 1.3fr 1fr;background:var(--q);color:var(--qo);padding:8px 14px 14px;gap:6px}
.nums span{display:flex;flex-direction:column;border-top:1px solid rgba(255,255,255,.25);padding-top:8px}
.nums b{font:800 22px 'Barlow Condensed',sans-serif}
.nums small{font-size:12px;opacity:.85}
.exb{padding:14px}
.cnote{display:flex;gap:8px;align-items:flex-start}
.qm{font:900 34px/0.8 'Barlow Condensed',sans-serif;color:var(--q)}
.cnote p{margin:0;font-size:15px;line-height:1.4}
.cnote u{color:var(--qi);text-decoration:none;font-weight:700}
.dA .cnote u,.dB .cnote u,.dC .cnote u{color:#B5461F}
.dk .cnote u{color:#E9825F}
.seth{display:grid;grid-template-columns:40px 1fr 1fr 40px;gap:10px;margin-top:14px;font:600 12.5px Barlow,sans-serif;color:var(--sub);padding:0 2px}
.setr{display:grid;grid-template-columns:40px 1fr 1fr 40px;gap:10px;align-items:center;margin-top:8px}
.sn{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 15px Barlow,sans-serif;box-shadow:inset 0 0 0 1.5px var(--hair);color:var(--sub)}
.setr.live .sn{background:var(--q);color:var(--qo);box-shadow:none}
.box{height:44px;border-radius:12px;box-shadow:inset 0 0 0 1.5px var(--hair);display:flex;align-items:center;justify-content:center;gap:5px;color:var(--sub);font:500 16px Barlow,sans-serif}
.box small{font-size:10.5px;font-weight:700;text-transform:uppercase}
.setr.live .box{box-shadow:inset 0 0 0 2px var(--q);background:var(--cd)}
.tick{width:32px;height:32px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--hair);justify-self:center}
.doors{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.door{display:flex;align-items:center;gap:6px;height:46px;padding:0 10px;border-radius:12px;background:var(--qt);color:var(--qi);font:700 14px Barlow,sans-serif}
.door .i:last-child{margin-inline-start:auto}
/* progress */
.segs{display:flex;gap:5px;margin-top:12px;max-width:220px}
.segs i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.28)}
.segs i.f{background:#fff}
.segs i.h{background:linear-gradient(90deg,#fff 50%,rgba(255,255,255,.28) 50%)}
.verdict{display:inline-flex;align-items:center;gap:8px;margin-top:12px;background:rgba(255,255,255,.18);border-radius:12px;padding:8px 12px;font:700 16px Barlow,sans-serif}
.goal{display:flex;align-items:center;gap:12px;margin-top:12px;padding:14px}
.goal .exn small{color:var(--qi);font-weight:600}
.ntiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.nt{background:var(--flat);border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:2px;color:var(--ink)}
.nt .i{color:var(--sub)}
.dA .nt.q-str .i,.dA .nt.q-habit .i{color:var(--qi)}
.dA .nt.q-str,.dA .nt.q-habit{background:var(--qt)}
.dB .nt{background:var(--qt)}.dB .nt .i{color:var(--qi)}
.nt b{font:800 30px/1.05 'Barlow Condensed',sans-serif;margin-top:4px}
.nt small{font-size:13.5px;color:var(--sub)}
.ach{display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px 14px}
.gs{padding:14px 14px 12px}
.gst{display:flex;align-items:flex-start;gap:12px}
.bign{font:800 30px 'Barlow Condensed',sans-serif!important}
.bign em{font-style:normal;color:var(--sub);font-size:22px}
.spark{width:100%;height:70px;display:block;margin-top:6px}
.spark polyline{fill:none;stroke:var(--q);stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.spark circle{fill:var(--q)}
.dC .spark circle{fill:var(--y);stroke:#15171C;stroke-width:2}
.gsl{display:flex;justify-content:space-between;font-size:12px;color:var(--sub);margin-top:4px}
.brow{display:flex;align-items:center;gap:12px;padding:12px 14px}
/* Direction B: the tab band */
.dB .band{background:var(--q);color:#fff;padding:0 20px 18px}
.dB .band .sb{padding:0 10px}
.dB .band .hdr p{color:rgba(255,255,255,.85)}
.dB .band .av{background:rgba(255,255,255,.2);color:#fff;box-shadow:none}
.wk.onband{background:rgba(255,255,255,.14);border-radius:18px;padding:12px 14px}
.wk.onband .wkt{justify-content:space-between}
.wk.onband .wkt span{display:inline-flex;gap:5px;align-items:center;font:600 13.5px Barlow,sans-serif}
.dB .wk.onband .wt{background:rgba(255,255,255,.16);color:#fff}
.dB .wk.onband .wt.done{background:#fff;color:var(--qi)}
.dB .wk.onband .wt.next{background:transparent;box-shadow:inset 0 0 0 2.5px #fff}
.dB .note{margin-top:16px}
.dB.t-prog .band{padding-bottom:44px}
/* Direction C: photo first */
.dC .cd{border-radius:24px}
.dC .btn{border-radius:999px}
.big{padding:0;overflow:hidden}
.cov.tall{min-height:420px}
.cov.full.tall{min-height:500px}
.dC .cap .btn{margin-top:16px}
.dC .cap h3{font-size:40px;max-width:320px}
.wkc{display:flex;align-items:center;gap:14px;margin-bottom:6px}
.wtiles.small{display:flex;gap:6px;margin:0}
.wtiles.small .wt{width:44px;height:44px;border-radius:50%;font-size:19px;background:var(--flat);color:var(--sub)}
.wtiles.small .wt small{display:none}
.dC .wt.done{background:var(--y);color:var(--yo)}
.dC .wt.next{background:var(--cd);box-shadow:inset 0 0 0 2.5px var(--q);color:var(--qi)}
.wkct{display:flex;flex-direction:column;line-height:1.25}
.wkct b{font:700 16px Barlow,sans-serif}
.wkct span{font-size:13.5px;color:var(--sub)}
.ptrow{display:flex;gap:12px;overflow:hidden;padding:0 20px}
.pt{position:relative;flex:none;width:168px;height:212px;border-radius:22px;overflow:hidden;color:#fff;box-shadow:0 2px 4px rgba(16,24,40,.06),0 10px 24px rgba(16,24,40,.12)}
.pt .tk{background:var(--y);color:var(--yo);inset:12px 12px auto auto}
.ptc{position:absolute;inset:auto 0 0 0;padding:14px;display:flex;flex-direction:column;line-height:1.15}
.ptc small{font:600 13px Barlow,sans-serif;opacity:.9}
.ptc b{font:800 20px 'Barlow Condensed',sans-serif;text-transform:uppercase}
.dC .verdict{background:var(--y);color:var(--yo)}
.dC .segs i.f{background:var(--y)}
.dC .segs i.h{background:linear-gradient(90deg,var(--y) 50%,rgba(255,255,255,.28) 50%)}
.dC .nt b{font-size:36px}
.dC .nt{background:transparent;border:1.5px solid var(--hair);border-radius:20px}
.dC .exh,.dC .nums{background:#15171C;color:#fff}
.dC.dk .exh,.dC.dk .nums{background:#22252C}
.dC .exh .num.on{background:var(--y);color:var(--yo)}
.dC .door{border-radius:999px}
/* minis on the spec panels */
.mini{width:340px!important;zoom:.86}
.aims{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.aim{display:flex;flex-direction:column;gap:10px;background:var(--qt);border-radius:16px;padding:12px;font:600 15px/1.2 Barlow,sans-serif}
.dB .aim{background:var(--flat)}.dB .aim .bsq{background:var(--qt);color:var(--qi)}
.dC .aim{background:var(--flat)}.dC .aim .bsq{background:var(--y);color:var(--yo)}
.twochips{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.minic{display:flex;align-items:center;gap:8px;padding:10px 10px 10px 14px;font:600 14.5px Barlow,sans-serif}
.minic .arr{width:28px;height:28px}
.ltrow{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.lt{position:relative;height:150px;border-radius:18px;overflow:hidden;color:#fff;background:var(--qd)}
.dB .lt,.dC .lt{background:#222}
.ltc{position:absolute;inset:auto 0 0 0;padding:10px;display:flex;flex-direction:column;gap:2px;line-height:1.15}
.ltc .chip{height:24px;padding:0 7px;font-size:0;gap:0;width:max-content;margin-bottom:4px}
.ltc .chip .i{width:14px;height:14px}
.ltc b{font:800 15px 'Barlow Condensed',sans-serif;text-transform:uppercase}
.ltc small{font-size:12px;opacity:.85}
.dC .lt{height:190px;border-radius:22px}
@media (prefers-reduced-motion:no-preference){.row{scroll-behavior:smooth}}
'''

# ---------------- page ----------------
DIRS = {
    'A': dict(name='رنگِ نوعِ تمرین', en='Training Colours', badge='linear-gradient(135deg,#2B55F0 0 25%,#FFC21A 0 50%,#D92A63 0 75%,#08795A 0)',
              one='هر نوع تمرین رنگ خودش رو داره: قدرت آبی، توان و سرعت زرد، استقامت سرخابی، ریکاوری سبز، عادت‌ها بنفش. همین رنگ روی روزها، بلوک‌ها، کتابخانه و حلقه‌ها می‌شینه.'),
    'B': dict(name='رنگِ هر تب', en='Tab Colours', badge='#CC3D0A',
              one='هر تب رنگ خودش رو داره: خانه نارنجی، پیشرفت آبی، کتابخانه بنفش، مربی سبز، کرو صورتی. بالای هر تب یه نوار رنگی بزرگه.'),
    'C': dict(name='اول عکس', en='Photo First', badge='linear-gradient(135deg,#1F4FE0 0 55%,#D7F23C 0)',
              one='عکس‌های بزرگ همه‌جا جلو هستن، مثل Nike Training Club. فقط یه جفت رنگ: آبیِ زمین برای هر چیزی که لمس می‌شه، زردِ توپ برای «انجام شد» و بردها.'),
}

PROS = {
    'A': (['رنگ معنی داره: ورزشکار بعد از یه هفته بدون خوندن می‌فهمه امروز چه نوع روزیه. این همون «کمتر متن» ه.',
           'همه‌جا یکیه: اسکوات تو خانه، روز، پیشرفت و کتابخانه همیشه آبیه.',
           'دو رنگ برند می‌مونن: خاکی برای صدای تو (نکته، Because، چیزی که ازشون می‌خوای)، سبز برای ریکاوری.',
           'کتابخانه خودبه‌خود مرتب می‌شه: هر قفسه رنگ نوعش.'],
          ['شش رنگ نیاز به نظم داره، وگرنه رنگین‌کمون می‌شه. قانون: هر صفحه نهایتاً سه رنگ.',
           'هر روز و بلوک باید نوعش معلوم باشه. بیشترشون از اسم بلوک و کلمهٔ art در میان؛ چندتا رو باید دستی برچسب بزنیم.',
           'برنامهٔ خودت تو Forge بیشترش قدرته، پس بیشترش آبیه. یه هفتهٔ پر از قدرت آبی دیده می‌شه، و این درسته.',
           'برای کوررنگی، رنگ هیچ‌وقت تنها نیست: همیشه آیکون و کلمه کنارشه.']),
    'B': (['ساده‌ترین برای ساختن: یه رنگ عوض می‌شه، بقیه همونه.',
           'همیشه معلومه کجای اپی.',
           'خیلی شاد و پر انرژیه، از همون اول.'],
          ['رنگ هیچی دربارهٔ تمرین نمی‌گه: اسکوات تو خانه نارنجیه، تو پیشرفت آبی. چیزی یاد نمی‌ده.',
           'نارنجیِ خانه کنار خاکیِ «نگاه کن» گم می‌شه؛ دکمهٔ i خاکی روی کارت باز رو ببین، تقریباً دیده نمی‌شه.',
           'پنج نوار رنگی بزرگ می‌تونه حس پنج اپ جدا بده.',
           'صفحهٔ روز که از خانه باز می‌شه نارنجیه، که ربطی به نوع روز نداره.']),
    'C': (['زنده‌ترین و حرفه‌ای‌ترین حس، نزدیک‌ترین به Nike Training Club.',
           'عکس به‌جای حرف توضیح می‌ده. قانون رنگ خیلی ساده‌ست: آبی یعنی لمس کن، زرد یعنی انجام شد.',
           'زرد توپ تنیس از دنیای خود ورزش میاد.'],
          ['کاملاً به عکس‌ها وابسته‌ست: هر جلسهٔ جدید کتابخانه بدون عکس زشت می‌شه.',
           'سنگین‌تر برای اینترنت کند ایران: عکس‌های بزرگ‌تر، با اینکه فقط یه بار دانلود می‌شن.',
           'اطلاعات کمتری تو یه صفحه جا می‌شه؛ اسکرول بیشتر.',
           'رنگ‌ها چیزی دربارهٔ نوع تمرین نمی‌گن.']),
}

PICS = {
    'A': 'عکس طبیعی، و پایینش یه موج از رنگ نوعِ تمرین که متن روش خوندنی بمونه. ریزعکس کنار هر روز، کاشی رنگی برای هر قفسهٔ کتابخانه.',
    'B': 'عکس طبیعی با سایهٔ تیرهٔ ساده پایینش؛ رنگ از نوار بالای تب میاد، نه از عکس. ریزعکس کنار هر روز.',
    'C': 'عکس قهرمان صفحه‌ست: کارت ۴:۵ برای «بعدی»، کاشی‌های عکس برای روزهای دیگه و کتابخانه، کاور بلند برای روز. بیشترین تعداد عکس رو لازم داره.',
}

TYPE = {
    'A': 'Barlow Condensed درشت فقط برای عددها و اسم روز؛ بقیه Barlow با حروف عادی. حروف Space Mono و برچسب‌های تمام‌بزرگ حذف می‌شن. فارسی: Vazirmatn.',
    'B': 'همون خانواده؛ عنوان تب درشت و سفید روی نوار رنگی. Space Mono حذف. فارسی: Vazirmatn.',
    'C': 'اسم روز خیلی درشت (۴۰px) روی عکس؛ دکمه‌ها قرصی. Space Mono حذف. فارسی: Vazirmatn.',
}

def direction_section(d, alt):
    D = DIRS[d]
    rec = '<span class="rec">پیشنهاد من</span>' if d == 'A' else ''
    phones = (phone(home(d), 'خانه') + phone(day(d), 'روز تمرین، یه کارت باز و یه بسته') + phone(progress(d), 'پیشرفت')
              + phone(home(d, dark=True), 'تم تیره', 'peek'))
    legend = ''
    if d == 'A':
        legend = '<div class="legend">' + ''.join(f'<span><i style="background:{r[3]}"></i>{r[2]}</span>' for r in ROLES['A']) + '</div>'
    pros, cons = PROS[d]
    return f'''<section class="{"alt" if alt else ""}" id="dir-{d.lower()}"><div class="wrap">
<div class="dl"><span class="lt-badge" style="background:{D["badge"]}">{d}</span><div><b>{d}. {D["name"]}</b>{rec}<p dir="ltr" style="text-align:right">{D["en"]}</p></div></div>
<p class="lead">{D["one"]}</p>{legend}
<div class="row">{phones}</div>
<div class="grid2">
 <div class="panel"><h3>رنگ‌ها، با عدد کنتراست</h3><p>«متن» یعنی همین رنگ به‌عنوان نوشته روی کارت روشن، بعد روی کارت تیره. «روی رنگ» یعنی نوشته روی خود رنگ. همه ۴٫۵ یا بیشتر.</p>{swatches(d)}</div>
 <div class="panel"><h3>کارت‌ها: چی لمس می‌شه، چی فقط خبره</h3>{tok_table(d)}{tapflat(d)}
  <h3 style="margin-top:18px">حروف</h3><p>{TYPE[d]}</p></div>
 <div class="panel"><h3>همون کارتِ پرمتنِ امروز، بعد</h3><p>هدف‌های چرخه: چهار جمله شدن چهار کاشی، حرف تو پشت یه لمس، دو بخش تاشو شدن دو دکمه.</p>{after_card(d)}</div>
 <div class="panel"><h3>عکس‌ها</h3><p>{PICS[d]}</p>{lib_strip(d)}
  <div class="pros" style="margin-top:16px"><div class="good"><h4>نقطهٔ قوت</h4><ul>{"".join(f"<li>{x}</li>" for x in pros)}</ul></div><div class="bad"><h4>نقطهٔ ضعف</h4><ul>{"".join(f"<li>{x}</li>" for x in cons)}</ul></div></div></div>
</div></div></section>'''

PLAN = [
    ('اول: کست ثابت ۶ نفره', '۳ زن و ۳ مرد، ۱۶ تا ۵۰ ساله، بازیکن تنیس و پدل و باشگاه. ساختگی، شبیه هیچ آدم واقعی نیستن، و همه‌ی عکس‌ها بعداً از روی همین‌ها ساخته می‌شن تا صورت‌ها یکی بمونن.', 6),
    ('کاورِ روزهای تمرین', '۸ نوع (پایین‌تنه، بالاتنه، توان، استقامت، میان‌تنه، ریکاوری، تمام‌بدن، عمومی)، هر کدوم ۲ نسخه، که دو روز هم‌نوع تو یه هفته هیچ‌وقت عکس یکسان نداشته باشن. الان روز ۱ و روز ۳ خودت هر دو «پایین‌تنه»ن و یه عکس دارن.', 16),
    ('جلسه‌های کتابخانه', 'هر جلسه عکس خودش: قدرت ۵، استقامت ۷، داخل زمین ۸، تحرک ۷، ریکاوری ۷، تنفس ۳، مراقبت ۷. نوار هر قفسه عکس اولین جلسه‌ش رو می‌گیره (رایگان).', 44),
    ('کاورِ چرخه‌ها', '۱۰ خانواده (bedrock، iron، build، armour، voltage، spring، brakes، engine، reset، peak). ۱۶۱ چرخه همین ۱۰ تا رو شریکن.', 10),
    ('لحظه‌ها', 'جلسه تموم شد ۳، رکورد تازه ۳، خوش‌آمد ۱.', 7),
    ('قفسه‌های خواندنی', 'تغذیه، خواب، ذهن…: همون عکس‌های اشیاء فعلی می‌مونن. خرجی نداره.', 0),
]

CAST = [('#F2B48A', '#9B5B3A', 'زن، ۲۶، تنیس'), ('#E9C3A0', '#7A4A2E', 'زن، ۴۲، پدل'), ('#D9A07A', '#5E3A24', 'دختر، ۱۶، تنیس'),
        ('#C98E6A', '#4D2E1C', 'مرد، ۳۴، تنیس'), ('#E2B391', '#6E432A', 'مرد، ۴۸، پدل'), ('#B97E5C', '#3E2416', 'مرد، ۲۲، باشگاه')]

BIN = [
    ('A1', 'رنگ برای هر نوع تمرین (۵ رنگ + خاکی برای تو)'), ('A2', 'کارت باز تمرین رنگ بلوکش رو می‌گیره'), ('A3', 'کاشی‌های رنگی روزهای هفته تو خانه'),
    ('A4', 'قفسه‌های کتابخانه به رنگ نوعشون'), ('A5', 'حلقهٔ عادت‌ها بنفش، با سطح وسطش'), ('A6', 'موج رنگی پایین عکس کاور'),
    ('B1', 'نوار رنگی بزرگ بالای هر تب'), ('B2', 'تب فعال به رنگ خودش'), ('B3', 'هفتهٔ این هفته روی نوار رنگی'),
    ('C1', 'کارت عکس بزرگ ۴:۵ برای «بعدی»'), ('C2', 'روزهای دیگه به‌شکل کاشی عکس افقی'), ('C3', 'زرد توپ برای «انجام شد» و رکورد'),
    ('C4', 'کاور بلند روز با دکمهٔ شروع روی عکس'), ('C5', 'دکمه‌های قرصی'),
    ('S1', 'همه: لمسی = کارت سفید با سایه و دایرهٔ فلش؛ خبر = زمینهٔ کم‌رنگ بدون سایه'), ('S2', 'همه: یه خط پیدا، بقیه پشت یه لمس'),
    ('S3', 'همه: ریزعکس کنار هر روز'), ('S4', 'همه: Space Mono و برچسب‌های تمام‌بزرگ حذف'),
]

def page():
    top = ''.join(
        f'<div><div class="dl"><span class="lt-badge" style="background:{DIRS[d]["badge"]}">{d}</span><div><b>{DIRS[d]["name"]}</b>{"<span class=rec>پیشنهاد من</span>" if d == "A" else ""}</div></div>'
        f'{phone(home(d), "")}</div>' for d in 'ABC')
    plan_rows = ''.join(f'<tr><td><b>{a}</b><br><span class="note-s">{b}</span></td><td class="n">{fa(str(n))}</td><td class="n">{fa(str(n * 3))}</td></tr>' for a, b, n in PLAN)
    tot = sum(n for _, _, n in PLAN)
    phase1 = 6 + 16 + 10 + 7
    cast = ''.join(f'<span><i style="--a:{a};--b:{b}"></i>{t}</span>' for a, b, t in CAST)
    bin_ = ''.join(f'<span><b dir="ltr">{k}</b>{v}</span>' for k, v in BIN)
    return f'''<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Athlete App Redesign</title>
<meta name="claude:search" content="A design board comparing three visual directions for a coaching app: colour by training type, colour per tab, and photo-first. Phone mockups of the home, training day and progress screens in light and dark, colour swatches with contrast numbers, card rules, a costed picture plan and three questions. Written in Farsi, with English and one right-to-left Farsi mockup.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@700;800;900&family=Vazirmatn:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{CSS}
{dir_css()}</style></head><body>{SPRITE}
<section><div class="wrap">
<h1>سه مسیر برای ظاهر تازهٔ اپ</h1>
<p class="lead">چیزی که خواستی: متن کمتر، عکس بیشتر، هر تیکه اطلاعات تو کارت جدای خودش، معلوم باشه چی لمس می‌شه، و رنگ‌های شاد به‌جای فقط سبز. هر سه مسیر روی همون سه صفحه با برنامهٔ Forge خودت کشیده شدن. انتخاب با حرف: A، B یا C.</p>
<ul class="asks"><li>متن کمتر</li><li>عکس با آدم</li><li>کارت‌های جدا</li><li>لمسی معلوم باشه</li><li>رنگ شاد</li><li>تیره و روشن</li></ul>
<div class="top3">{top}</div>
<p class="note-s" style="margin-top:14px">عکس‌ها فعلاً همون عکس‌های تیرهٔ بدون آدمِ امروزن (کمی روشن‌تر شدن). عکس‌های تازه روشن و با ورزشکارن؛ برنامه‌شون پایین صفحه‌ست. عددهای صفحهٔ پیشرفت نمونه‌ان.</p>
</div></section>

<section class="alt"><div class="wrap">
<h2 class="sec">امروز، و چیزی که هر سه درست می‌کنن</h2>
<div class="grid2" style="align-items:start">
<div class="today">
 <figure><img src="img/today-home.webp" alt="Today's Home screen in the demo" loading="lazy" width="390" height="844"><figcaption>خانهٔ امروز: یه بلوک سبز، بقیه متن روی کاغذ</figcaption></figure>
 <figure><img src="img/today-day.webp" alt="Today's training day with the squat card open" loading="lazy" width="390" height="844"><figcaption>روز تمرین امروز: ردیف‌های شماره‌دار با خط نازک</figcaption></figure>
</div>
<div class="base">
 <div><b>کارت جدا</b><span>هر تیکه تو کارت خودش، ۱۲ پیکسل فاصله. دیگه ردیف با خط نازک نداریم.</span></div>
 <div><b>لمسی معلومه</b><span>کارت سفید با سایه و دایرهٔ فلش. چیزی که فقط خبره، صاف و کم‌رنگه.</span></div>
 <div><b>یه خط متن</b><span>هر کارت یه خط پیدا داره؛ بقیه پشت یه لمس.</span></div>
 <div><b>کارت تمرین شلوغ‌تر نمی‌شه</b><span>همون تیکه‌ها: شماره، اسم، یه خط عدد، i، فلش. فقط رنگ و کارت جدا.</span></div>
</div></div>
<div class="ba" style="margin-top:24px">
 <figure><img class="shot" src="img/today-aims.webp" alt="Today's aims block: four sentences, a quote and two folds" loading="lazy" width="390" height="570"><figcaption>کارت پرمتن امروز (هدف‌های چرخه). بعدش رو تو هر مسیر ببین.</figcaption></figure>
</div>
</div></section>

{direction_section("A", False)}
{direction_section("B", True)}
{direction_section("C", False)}

<section class="alt" id="farsi"><div class="wrap">
<h2 class="sec">مسیر A به فارسی، راست‌به‌چپ</h2>
<p class="lead">همون خانه با Vazirmatn و عددهای فارسی. فلش‌ها برعکس، عکس‌ها سمت راست، نوار پیشرفت از راست پر می‌شه. اسم روزها و حرکت‌ها انگلیسی می‌مونن، مثل الان.</p>
<div class="row">{phone(home("A", "fa"), "خانه، فارسی")}{phone(home("A", "fa", dark=True), "خانه، فارسی، تیره", "peek")}</div>
</div></section>

<section id="pictures"><div class="wrap">
<h2 class="sec">برنامهٔ عکس: هیچی ساخته نمی‌شه تا بگی آره</h2>
<p class="lead">ورزشکارهای طبیعی، به حال‌وهوای Nike Training Club، هیچ‌وقت اغراق‌شده. هر روز تمرین عکس خودش، هر جلسهٔ کتابخانه عکس خودش، مثل قبل.</p>
<div class="grid2">
 <div class="panel"><h3>چی و چندتا</h3>
 <table class="plan"><thead><tr><th>تیکه</th><th class="n">عکس</th><th class="n">اعتبار Higgsfield</th></tr></thead><tbody>{plan_rows}</tbody>
 <tfoot><tr><td>جمع</td><td class="n">{fa(str(tot))}</td><td class="n">{fa(str(tot * 3))}</td></tr></tfoot></table>
 <p class="note-s">برای هر جا سه نسخه می‌سازیم و بهترین رو برمی‌داریم. <b>دو راه پرداخت:</b> <b>Codex روی پلن ChatGPT خودت</b> (پیشنهاد من): از اعتبار مشترک Higgsfield هیچی کم نمی‌شه؛ کندتره، هر عکس ۱ تا ۲ دقیقه، پس تو پس‌زمینه ساخته می‌شه. اول کست رو باهاش امتحان می‌کنم، چون هنوز معلوم نیست صورت‌ها رو بین عکس‌ها یکی نگه داره. یا <b>Higgsfield</b>: هر عکس medium یک اعتبار (از مهارت /image)، یعنی ستون بالا، با ۱۰٪ ذخیره برای دوباره‌سازی حدود {fa(str(round(tot * 3 * 1.1)))}.</p>
 <p class="note-s"><b>دو مرحله:</b> اول چیزی که هر هفته دیده می‌شه (کست، روزها، چرخه‌ها، لحظه‌ها: {fa(str(phase1))} عکس، {fa(str(phase1 * 3))} اعتبار). بعد کتابخانه ({fa("44")} عکس، {fa(str(44 * 3))} اعتبار).</p></div>
 <div class="panel"><h3>سبک</h3><ul class="rules">
 <li>ورزشکار واقعی و طبیعی: بین دو ست، گچ زدن دست، راه رفتن تو زمین. ژست تبلیغاتی و عضلهٔ اغراق‌شده نداریم.</li>
 <li>صورت دیده می‌شه، ولی شبیه هیچ آدم واقعی یا مشهوری نیست: فقط کست ساختگی خودمون.</li>
 <li>لباس ساده و یک‌رنگ. لوگوی هیچ برند واقعی (نایکی و…) نه، چون یعنی اون برند پشت اپه. علامت AA فقط اگه بعداً بخوای.</li>
 <li>نور روشن و طبیعی: روز، باشگاه روشن، زمین تنیس و پدل. رنگ زنده، نه سایه‌های تیرهٔ فعلی. رنگ تو لباس، زمین و آسمونه، نه دیوار رنگ‌شده (اولین امتحان Codex با دیوار نارنجی و بنفش ساختگی به نظر می‌رسید).</li>
 <li>هیچ متن، عدد یا لوگویی تو عکس.</li>
 <li>فرم اجرای حرکت رو نشون نمی‌دیم (عکس حال‌وهواست، نه آموزش)، که فرم غلط هیچ‌وقت تو اپ نیاد.</li>
 <li>سوژه یه طرف قاب، طرف دیگه جای متن. برای فارسی همون عکس آینه می‌شه.</li>
 <li>هر عکس WebP حدود ۵۰ کیلوبایت؛ هر صفحه فقط عکس‌های خودش رو یه بار دانلود می‌کنه.</li></ul>
 <h3 style="margin-top:16px">کست</h3><div class="cast">{cast}</div></div>
</div></div></section>

<section class="alt" id="parts"><div class="wrap">
<h2 class="sec">قطعه‌ها</h2>
<p class="lead">هر تیکه از هر مسیر شماره داره. اگه چیزی از یه مسیر دیگه خواستی، شماره‌ش رو بگو. چیزی که انتخاب نشه همین‌جا می‌مونه.</p>
<div class="bin">{bin_}</div>
</div></section>

<section id="questions"><div class="wrap">
<h2 class="sec">سه سؤال</h2>
<ol class="qs">
<li>کدوم مسیر؟ A، B یا C<small>پیشنهاد من A ه: رنگ معنی داره، پس متن کمتری لازمه، و دو رنگ برند سر جاشون می‌مونن.</small></li>
<li>تیکه‌ای از یه مسیر دیگه می‌خوای؟<small>با شماره بگو، مثلاً C1 یا C3.</small></li>
<li>برنامهٔ عکس: آره یا نه؟ و زن‌ها تو عکس‌ها با حجاب ورزشی، بدون حجاب، یا هر دو؟<small>{fa(str(tot))} عکس در دو مرحله، با Codex روی پلن ChatGPT خودت (یا اگه بخوای Higgsfield، حدود {fa(str(tot * 3))} اعتبار). تا نگی آره، هیچ عکسی ساخته نمی‌شه.</small></li>
</ol>
<p class="note-s" style="margin-top:16px">ساختنِ مسیر انتخاب‌شده بعد از این شروع می‌شه که هفت باگ جلسهٔ دیگه روی اپ زنده رفت.</p>
</div></section>
</body></html>'''

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    html = page()
    with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print('bytes', len(html.encode('utf-8')))
