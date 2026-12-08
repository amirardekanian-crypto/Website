# Round 16, the road drawn again (prefix r19).
# Amir, 2026-12-08: "I didn't understand how you designed the road map and how it gets more attractive."
# In notes direction b the road was only the five-pill strip; the real road was direction c. This section
# puts c's road inside b, as Progress's road, and makes it a journey: pictures, colours, a path, results.
import icons3 as I3

R = None

K = {'habit': '#5CC2FF', 'str': '#7C83FF', 'pow': '#FFA552', 'cond': '#FF7EB3', 'recov': '#B08CFF'}
DEEP = {'habit': '#0B6FA8', 'str': '#3D44D6', 'pow': '#B45A00', 'cond': '#C2306E', 'recov': '#6C2FE0'}
TINT = {'habit': '#E6F6FF', 'str': '#ECEDFF', 'pow': '#FFF1E3', 'cond': '#FFEAF3', 'recov': '#F2ECFF'}

TICK = ('<svg viewBox="0 0 24 24" width="{s}" height="{s}" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" '
        'stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')
LOCK = ('<svg viewBox="0 0 24 24" width="{s}" height="{s}" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4" fill="none" '
        'stroke="currentColor" stroke-width="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" '
        'stroke-linecap="round"/></svg>')
FLAG = ('<svg viewBox="0 0 24 24" width="{s}" height="{s}" aria-hidden="true"><path d="M6 21V4m0 1h11l-2.5 3.6L17 12H6" fill="currentColor" '
        'stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>')
BACK = ('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" '
        'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')
ARROW = ('<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" '
         'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def ic(svg, s=12):
    return svg.replace('{s}', str(s))


# key, name, the line under it (the cycle's tagline), kind, picture, state, chip, centre (x, y) on a 306 x 520 road
STOPS = [
    ('forge', 'Foundation Forge', 'Taught you to move well', 'habit', 's1-loft-shuffle', 'done', '3 of 4 hit', (60, 36)),
    ('build', 'Load &amp; Build', 'Teaches you to make force', 'str', 'w3-strength', 'now', 'Week 2 of 5', (226, 140)),
    ('power', 'Power Translation', 'Turns force into speed', 'pow', 's3-dark-studio-padel', 'next', 'Starts 5 Jan', (62, 250)),
    ('peak', 'Peak Performance', 'Sharpens it for the season', 'cond', 'n1-overcast-tennis', 'lock', 'February', (232, 336)),
    ('recov', 'Active Recovery', 'Resets you', 'recov', 'u3-group-cooldown', 'lock', 'March', (62, 418)),
]
FINISH = (232, 488)
W, H = 306, 520


def frame(inner, tabs=1, cls='', lean='recov'):
    return (f'<div class="scr mini r19f {cls}"><div class="aur top lean-{lean}"><span class="aurl"></span></div>{R.status()}'
            f'{inner}{R.tabbar(tabs)}</div>')


def pct(x):
    return f'{x / W * 100:.2f}%'


def curve(a, b):
    (x1, y1), (x2, y2) = a, b
    d = (y2 - y1) * 0.58
    return f'M{x1} {y1} C{x1} {y1 + d:.0f} {x2} {y2 - d:.0f} {x2} {y2}'


def medal(stop):
    key, name, line, k, pic, st, chip, (x, y) = stop
    r = 42 if st == 'now' else 27
    badge = ''
    if st == 'done':
        badge = f'<span class="r19bd done">{ic(TICK, 12)}</span>'
    elif st == 'lock':
        badge = f'<span class="r19bd lock">{ic(LOCK, 12)}</span>'
    ring = ''
    if st == 'now':
        c = 2 * 3.1416 * 49
        ring = (f'<svg class="r19arc" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="49" fill="none" stroke="{TINT[k]}" stroke-width="5"/>'
                f'<circle cx="52" cy="52" r="49" fill="none" stroke="{K[k]}" stroke-width="5" stroke-linecap="round" '
                f'stroke-dasharray="{c * 0.4:.1f} {c:.1f}" transform="rotate(-90 52 52)"/></svg>'
                '<span class="av r19me">AR</span>')
    return (f'<span class="r19m {st}" style="left:{pct(x)};top:{y}px;--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]};width:{2 * r}px;height:{2 * r}px">'
            f'{ring}<span class="r19ph"><img src="img/{pic}.webp" alt=""></span>{badge}</span>')


def label(stop):
    key, name, line, k, pic, st, chip, (x, y) = stop
    r = 42 if st == 'now' else 27
    left = x < W / 2
    pos = (f'left:calc({pct(x)} + {r + 10}px);right:0;text-align:left' if left
           else f'right:calc({(W - x) / W * 100:.2f}% + {r + 10}px);left:0;text-align:right')
    top = y - (40 if st == 'now' else 25)
    extra = ''
    if st == 'now':
        pips = ''.join(f'<i class="{"on" if i < 2 else ""}"></i>' for i in range(4))
        extra = f'<span class="r19oc">Outcomes <span class="r19pp">{pips}</span> 2 of 4</span>'
    chip_ic = ic(TICK, 10) if st == 'done' else (ic(LOCK, 10) if st == 'lock' else '')
    return (f'<div class="r19l {st}" style="{pos};top:{top}px;--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}">'
            f'<b>{name}</b><small>{line}</small><span class="r19c">{chip_ic}{chip}</span>{extra}</div>')


def road():
    pts = [s[7] for s in STOPS] + [FINISH]
    defs = (f'<defs><linearGradient id="r19g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{K["habit"]}"/>'
            f'<stop offset="1" stop-color="{K["str"]}"/></linearGradient></defs>')
    segs = ''
    for i in range(len(pts) - 1):
        d = curve(pts[i], pts[i + 1])
        if i == 0:
            segs += f'<path d="{d}" fill="none" stroke="url(#r19g)" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
        elif i == 1:
            segs += f'<path d="{d}" fill="none" stroke="{K["str"]}" stroke-opacity=".55" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11" vector-effect="non-scaling-stroke"/>'
        else:
            segs += f'<path d="{d}" fill="none" stroke="#C9CAD6" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11" vector-effect="non-scaling-stroke"/>'
    svg = f'<svg class="r19svg" viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true">{defs}{segs}</svg>'
    fx, fy = FINISH
    fin = (f'<span class="r19fin" style="left:{pct(fx)};top:{fy}px">{ic(FLAG, 20)}</span>'
           f'<div class="r19l fin" style="right:calc({(W - fx) / W * 100:.2f}% + 34px);left:0;text-align:right;top:{fy - 26}px">'
           '<small class="r19eb">The goal</small><b>A full spring season, pain-free and first to the ball</b><span class="r19c">Ends 30 May</span></div>')
    body = svg + ''.join(medal(s) for s in STOPS) + ''.join(label(s) for s in STOPS) + fin
    return f'<div class="r19road" style="height:{H}px">{body}</div>'


def overview():
    head = ('<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>'
            '<div class="r19sum"><span>Stop 2 of 5</span><span>7 of 25 weeks</span></div>')
    return frame(head + road(), 1, 'r19-ov')


def flags(items, k):
    out = ''
    for t, proof in items:
        on = proof is not None
        tail = f'<em>{proof}</em>' if on else '<em class="no">Not yet</em>'
        mark = f'<span class="r19fk">{ic(TICK, 10)}</span>' if on else f'<span class="r19fk">{ic(FLAG, 10)}</span>'
        out += f'<span class="r19fl{" on" if on else ""}" style="--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}">{mark}<b>{t}</b>{tail}</span>'
    return f'<div class="r19fls">{out}</div>'


def stop_page():
    k = 'str'
    seg = ''.join(f'<i class="{"on" if i < 2 else ""}"></i>' for i in range(5))
    hero = (f'<div class="r19hero"><img src="img/w3-strength.webp" alt=""><span class="r19hs"></span>'
            f'<span class="r19tag">Stop 2 of 5 · Now</span>'
            f'<div class="r19ht"><b>Load &amp; Build</b><small>Week 2 of 5 · 1 Dec – 4 Jan</small><span class="r19seg">{seg}</span></div></div>')
    amir = ('<div class="r19am"><span class="av inv r19aa">AA</span><div><p>This is where the body starts genuinely changing.</p>'
            '<span>Read my whole note ›</span></div></div>')
    link = (f'<div class="r19lb">How it connects</div><div class="r19cx">'
            f'<span class="r19cp done" style="--k:{K["habit"]};--kd:{DEEP["habit"]};--kt:{TINT["habit"]}">{ic(TICK, 10)}<b>Forge</b><small>you move well</small></span>{ARROW}'
            f'<span class="r19cp now" style="--k:{K["str"]};--kd:{DEEP["str"]};--kt:{TINT["str"]}"><b>Build</b><small>you make force</small></span>{ARROW}'
            f'<span class="r19cp" style="--k:{K["pow"]};--kd:{DEEP["pow"]};--kt:{TINT["pow"]}"><b>Power</b><small>into speed</small></span></div>')
    outs = flags([('Squat and RDL stronger', 'Squat +7.5 kg'), ('Pain-free serving', '3 weeks so far'),
                  ('Sharper first step', None), ('More rotational power', None)], k)
    notes = (f'<div class="r19lb">Amir’s notes for this stop</div><div class="r19nc">'
             f'<span>{I3.oc("wind", 20)}Tempo</span><span>{I3.oc("bolt", 20)}Med ball work</span></div>')
    top = f'<div class="r19back">{BACK}<span>Your road</span></div>'
    body = top + hero + amir + link + f'<div class="r19lb">Outcomes · 2 of 4</div>' + outs + notes
    return frame(body, 1, 'r19-sp')


def done_card():
    outs = flags([('Squat pattern clean at bodyweight', 'Week 3'), ('Hinge without back pain', 'Week 2'),
                  ('Land a jump quietly', 'Week 4'), ('Hold a side plank 45 s', None)], 'habit')
    return (f'<div class="cd r19card" style="--k:{K["habit"]};--kd:{DEEP["habit"]};--kt:{TINT["habit"]}">'
            f'<div class="r19dh"><img src="img/s1-loft-shuffle.webp" alt=""><span class="r19tsh"></span>'
            f'<div class="r19tt"><small>Stop 1 · Done 30 Nov</small><b>Foundation Forge</b></div>'
            f'<span class="r19bd2 done">{ic(TICK, 12)}</span></div>'
            '<div class="r19st"><span><b>3/4</b><small>outcomes hit</small></span><span><b>14/15</b><small>sessions</small></span><span><b>4</b><small>lifts up</small></span></div>'
            + outs +
            '<p class="r19gave">It gave you clean movement. Load &amp; Build puts weight on it.</p>'
            '<div class="r19sh">Share this stop <span>›</span></div></div>')


def lock_card():
    return (f'<div class="cd r19card lockc" style="--k:{K["cond"]};--kd:{DEEP["cond"]};--kt:{TINT["cond"]}">'
            f'<div class="r19lk"><img src="img/n1-overcast-tennis.webp" alt=""><span class="r19lki">{ic(LOCK, 22)}</span></div>'
            '<small class="r19eb">Stop 4 · February</small><b class="r19lt">Peak Performance</b>'
            '<p class="r19tz">“This is the cycle where you feel fast on court.”</p>'
            '<div class="r19un">Opens when Power Translation ends</div></div>')


def fin_card():
    dots = ''.join(f'<i style="background:{K[s[3]]}"></i>' for s in STOPS)
    return ('<div class="r19card finc"><span class="r19fi">' + ic(FLAG, 22) + '</span>'
            '<small class="r19eb">The goal · end of the road</small>'
            '<b class="r19ft">A full spring season, pain-free and first to the ball</b>'
            f'<div class="r19fd">{dots}</div><p>5 stops · 25 weeks · ends 30 May</p>'
            '<div class="r19fa"><span class="av inv r19aa">AA</span>Set by Amir on day one</div></div>')


# ---------------- a + c's big pictures (Amir, 2026-12-08: "I liked A, but I loved C's big pictures") ----------------
CX = {'l': 119, 'r': 187, 'f': 153}   # centre of a left / right / full-width tile on a 306-wide road


def conn(a, b, kind='ahead', h=34):
    x1, x2 = CX[a], CX[b]
    d = f'M{x1} 0 C{x1} {h * .55:.0f} {x2} {h * .45:.0f} {x2} {h}'
    if kind == 'done':
        st = f'stroke="url(#r19g2)" stroke-width="7"'
    elif kind == 'next':
        st = f'stroke="{K["str"]}" stroke-opacity=".6" stroke-width="5" stroke-dasharray="1 10"'
    else:
        st = 'stroke="#C9CAD6" stroke-width="5" stroke-dasharray="1 10"'
    return (f'<svg class="r19cn" viewBox="0 0 306 {h}" preserveAspectRatio="none" style="height:{h}px" aria-hidden="true">'
            f'<path d="{d}" fill="none" {st} stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>')


GRAD2 = (f'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="r19g2" x1="0" y1="0" x2="0" y2="1">'
         f'<stop offset="0" stop-color="{K["habit"]}"/><stop offset="1" stop-color="{K["str"]}"/></linearGradient></defs></svg>')


def big_tile(i, align):
    key, name, line, k, pic, st, chip, _ = STOPS[i]
    kv = f'--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}'
    chip_ic = ic(TICK, 10) if st == 'done' else (ic(LOCK, 10) if st == 'lock' else '')
    head = {'done': f'Stop {i + 1} · Done', 'now': f'Stop {i + 1} of 5 · Now', 'next': f'Stop {i + 1} · Up next', 'lock': f'Stop {i + 1}'}[st]
    if st == 'now':
        seg = ''.join(f'<i class="{"on" if j < 2 else ""}"></i>' for j in range(5))
        pips = ''.join(f'<i class="{"on" if j < 2 else ""}"></i>' for j in range(4))
        return (f'<div class="r19bt now f" style="{kv}"><div class="r19bp"><img src="img/{pic}.webp" alt=""><span class="r19tsh"></span>'
                f'<span class="r19tag">{head}</span><span class="av r19me2">AR</span>'
                f'<div class="r19tt"><b>{name}</b><em>{line}</em><span class="r19seg">{seg}</span><small class="r19wk">{chip}</small></div></div>'
                f'<div class="r19bs"><span>Outcomes</span><span class="r19pp">{pips}</span><span>2 of 4</span><b>Open ›</b></div></div>')
    lock = f'<span class="r19lki2">{ic(LOCK, 20)}</span>' if st == 'lock' else ''
    return (f'<div class="r19bt {st} {align}" style="{kv}"><div class="r19bp"><img src="img/{pic}.webp" alt=""><span class="r19tsh"></span>{lock}'
            f'<span class="r19c2">{chip_ic}{chip}</span>'
            f'<div class="r19tt"><small>{head}</small><b>{name}</b><em>{line}</em></div></div></div>')


def big_finish():
    dots = ''.join(f'<i style="background:{K[s[3]]}"></i>' for s in STOPS)
    return ('<div class="r19bt fin f"><div class="r19bfin"><span class="r19fi">' + ic(FLAG, 20) + '</span><div>'
            '<small>The goal · end of the road</small><b>A full spring season, pain-free and first to the ball</b>'
            f'<span class="r19fd">{dots}</span><em>Ends 30 May</em></div></div></div>')


def merged_top():
    head = ('<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>'
            '<div class="r19sum"><span>Stop 2 of 5</span><span>7 of 25 weeks</span></div>')
    road_ = (GRAD2 + big_tile(0, 'l') + conn('l', 'f', 'done') + big_tile(1, 'f') + conn('f', 'l', 'next') + big_tile(2, 'l'))
    return frame(head + f'<div class="r19br">{road_}</div>', 1, 'r19-mg')


def merged_bottom():
    head = '<div class="r19mini"><span>Your road</span><span class="av">AR</span></div>'
    road_ = (big_tile(2, 'l') + conn('l', 'r') + big_tile(3, 'r') + conn('r', 'l') + big_tile(4, 'l') + conn('l', 'f') + big_finish())
    return frame(head + f'<div class="r19br">{road_}</div>', 1, 'r19-mg')


# ---------------- the two other looks, smaller ----------------
def alt_cards():
    rows = ''
    for key, name, line, k, pic, st, chip, _ in STOPS:
        tag = {'done': ic(TICK, 11), 'lock': ic(LOCK, 11)}.get(st, '')
        rows += (f'<div class="r19ar {st}" style="--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}"><span class="r19ap"><img src="img/{pic}.webp" alt=""></span>'
                 f'<div><b>{name}</b><small>{line}</small></div><span class="r19ac">{tag}{chip}</span></div>')
    body = ('<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>'
            f'<div class="r19alist">{rows}</div>')
    return frame(body, 1, 'r19-alt')


def alt_swipe():
    k = 'str'
    pips = ''.join(f'<i class="{"on" if i == 1 else ""}" style="background:{K[s[3]] if i <= 1 else "#D5D6DF"}"></i>' for i, s in enumerate(STOPS))
    card = (f'<div class="r19sw"><div class="r19swc" style="--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}">'
            '<div class="r19swp"><img src="img/w3-strength.webp" alt=""><span class="r19tag">Stop 2 of 5 · Now</span></div>'
            '<b>Load &amp; Build</b><small>Teaches you to make force</small>'
            + flags([('Squat and RDL stronger', 'Squat +7.5 kg'), ('Sharper first step', None)], k) +
            '</div><div class="r19swn"><img src="img/s3-dark-studio-padel.webp" alt=""></div></div>'
            f'<div class="r19dots">{pips}</div><div class="r19swh">Swipe for the next stop</div>')
    body = ('<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>' + card)
    return frame(body, 1, 'r19-alt')


# ---------------- c, the pick (Amir, 2026-12-08: "no, from the earlier ones let's go with direction C") ----------------
# One stop per screen with a big picture, swiped. c's weak point was that the whole road is never seen at once, so:
# a small map of all five stops on top, a line on every card saying what it builds on and what comes next, and a
# last card that shows the whole road.
def kv(k):
    return f'--k:{K[k]};--kd:{DEEP[k]};--kt:{TINT[k]}'


def minimap(view):
    nodes = ''
    for i, (key, name, line, k, pic, st, chip, _) in enumerate(STOPS):
        cls = st + (' view' if i == view else '')
        badge = f'<span class="r19mb">{ic(TICK, 8)}</span>' if st == 'done' else ''
        lock = f'<span class="r19mlk">{ic(LOCK, 9)}</span>' if st == 'lock' else ''
        nodes += f'<span class="r19mn {cls}" style="{kv(k)}"><img src="img/{pic}.webp" alt="">{lock}{badge}</span>'
    fl = ' view' if view == 5 else ''
    nodes += f'<span class="r19mn flag{fl}">{ic(FLAG, 11)}</span>'
    return f'<div class="r19mm"><span class="r19ml"></span><span class="r19ml2"></span>{nodes}</div>'


def dots(view):
    out = ''
    for i in range(6):
        col = K[STOPS[i][3]] if i < 5 else '#17171C'
        on = ' on' if i == view else ''
        out += f'<i class="{on.strip()}" style="background:{col if (i <= 1 or i == view) else "#D5D6DF"}"></i>'
    return f'<div class="r19dots">{out}</div>'


def peek(i, side):
    if i < 0 or i > 4:
        return f'<span class="r19pk {side} none"></span>'
    st = STOPS[i][5]
    return f'<span class="r19pk {side} {st}"><img src="img/{STOPS[i][4]}.webp" alt=""></span>'


def c_card(i):
    key, name, line, k, pic, st, chip, _ = STOPS[i]
    lock = f'<span class="r19lki2">{ic(LOCK, 22)}</span>' if st == 'lock' else ''
    if st == 'now':
        seg = ''.join(f'<i class="{"on" if j < 2 else ""}"></i>' for j in range(5))
        top = (f'<span class="r19tag">Stop 2 of 5 · Now</span><span class="av r19me2">AR</span>'
               f'<div class="r19tt"><b>{name}</b><em>{line}</em><span class="r19seg">{seg}</span><small class="r19wk">{chip}</small></div>')
        body = (f'<div class="r19chain"><span class="d" style="{kv("habit")}">{ic(TICK, 9)}</span>Built on <b>Forge</b>, you move well'
                f'<span class="ar">{ARROW}</span>next <b>Power</b>, into speed</div>'
                '<div class="r19lb">Outcomes · 2 of 4</div>'
                + flags([('Squat and RDL stronger', 'Squat +7.5 kg'), ('Pain-free serving', '3 weeks so far'),
                         ('Sharper first step', None), ('More rotational power', None)], k)
                + f'<div class="r19nc">{"<span>" + I3.oc("wind", 18) + "Tempo</span>"}{"<span>" + I3.oc("bolt", 18) + "Med ball work</span>"}</div>'
                '<div class="r19open">Amir’s note for this stop <span>›</span></div>')
    elif st == 'done':
        top = (f'<span class="r19c2">{ic(TICK, 10)}Done 30 Nov</span>'
               f'<div class="r19tt"><small>Stop 1</small><b>{name}</b><em>{line}</em></div>')
        body = (f'<div class="r19chain">Gave <b>Load &amp; Build</b> clean movement to load<span class="ar">{ARROW}</span></div>'
                '<div class="r19st sm"><span><b>3/4</b><small>outcomes hit</small></span><span><b>14/15</b><small>sessions</small></span><span><b>4</b><small>lifts up</small></span></div>'
                + flags([('Squat pattern clean', 'Week 3'), ('Hinge without back pain', 'Week 2'),
                         ('Land a jump quietly', 'Week 4'), ('Side plank 45 s', None)], k)
                + '<div class="r19open">Share this stop <span>›</span></div>')
    else:
        top = (f'<span class="r19c2">{ic(LOCK, 10)}{chip}</span>'
               f'<div class="r19tt"><small>Stop {i + 1}</small><b>{name}</b><em>{line}</em></div>')
        aims = ''.join(f'<li>{t}</li>' for t in ['Sharpen the first step under fatigue', 'Fast, light power before matches',
                                                  'Keep strength with less work'])
        body = ('<p class="r19tz">“This is the cycle where you feel fast on court.”</p>'
                f'<div class="r19chain">Comes after <b>Power</b>, sharpens that speed for the season</div>'
                f'<div class="r19lb">What it will build</div><ul class="r19aim">{aims}</ul>'
                '<div class="r19un">Opens when Power Translation ends</div>')
    return (f'<div class="r19cc {st}" style="{kv(k)}"><div class="r19cpic"><img src="img/{pic}.webp" alt=""><span class="r19tsh"></span>{lock}{top}</div>'
            f'<div class="r19cb">{body}</div></div>')


def c_frame(i, hint=True):
    head = '<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>'
    deck = f'<div class="r19deck">{peek(i - 1, "l")}{c_card(i)}{peek(i + 1, "r")}</div>'
    tail = dots(i) + ('<div class="r19swh">Swipe for the other stops</div>' if hint else '')
    return frame(head + minimap(i) + deck + tail, 1, 'r19-c')


def c_end():
    rows = ''
    for i, (key, name, line, k, pic, st, chip, _) in enumerate(STOPS):
        mark = ic(TICK, 9) if st == 'done' else (ic(LOCK, 9) if st == 'lock' else ('Now' if st == 'now' else ''))
        cur = ' cur' if st == 'now' else ''
        rows += (f'<div class="r19er {st}{cur}" style="{kv(k)}"><span class="r19ep"><img src="img/{pic}.webp" alt=""></span>'
                 f'<div><b>{name}</b><small>{line}</small></div><span class="r19em">{mark}</span></div>')
    card = ('<div class="r19cc end"><div class="r19eh"><span class="r19fi">' + ic(FLAG, 20) + '</span><div><small>The end of your road</small>'
            '<b>30 May</b></div></div>'
            f'<div class="r19el"><span class="r19ell"></span>{rows}</div><p class="r19ef">5 stops · 25 weeks · you are on stop 2</p></div>')
    head = '<div class="hdr r19h"><div><small>Progress</small><h2>Your road</h2></div><span class="av">AR</span></div>'
    deck = f'<div class="r19deck">{peek(4, "l")}{card}{peek(9, "r")}</div>'
    return frame(head + minimap(5) + deck + dots(5), 1, 'r19-c')


CHANGE = [
    ('کجاست', 'ته <bdi>Progress</bdi>، حدود ۱۲۶۰ پیکسل پایین‌تر، زیر وزن بدن',
     'درست زیر کارت بالای <bdi>Progress</bdi>. کاشی «Outcomes 2 of 4» روی اون کارت، و «بعدی» توی خانه بین دو چرخه، مستقیم میارنت سر ایستگاه الان'),
    ('شکلش', 'پنج ردیف با عدد، چهار تاش خاکستری',
     'هر چرخه یه کارت با عکس بزرگ و رنگ خودش؛ ورق می‌زنی. همیشه روی ایستگاه الان باز می‌شه'),
    ('کل راه یه جا', 'پنج ردیف، ولی هیچ‌کدوم چیزی نمی‌گه',
     'بالای کارت یه نقشه‌ی کوچیک: پنج عکس کوچیک با خط بینشون و پرچم ته، با زدن هر کدوم می‌پری سراغش. ورق آخر کل راه رو زیر هم نشون می‌ده'),
    ('ربط چرخه‌ها به هم', 'دیده نمی‌شه، توی متن طولانی یادداشت قایمه',
     'روی هر کارت یه خط: روی چی ساخته شده و بعدی چیه («Built on Forge, you move well → next Power, into speed»)'),
    ('هدف‌های چرخه (<bdi>Outcomes</bdi>)', 'بسته، سه ضربه دورتر', 'چهار پرچم باز روی کارت؛ هر کدوم که برسه پر می‌شه و کنارش نوشته کی یا چقدر («Squat +7.5 kg»)'),
    ('چرخه‌های تموم‌شده', 'یه ردیف «Done»', 'کارنامه: چند تا از هدف‌ها رسید، جلسه‌ها، وزنه‌هایی که بالا رفت، و دکمه‌ی فرستادن'),
    ('چرخه‌های بعدی', 'خاکستری با قفل', 'عکس محو با قفل، یه جمله‌ی کنجکاوکننده از تو (<bdi>teaser</bdi>) و چیزهایی که قراره بسازه'),
    ('بازیکن کجاست', 'یه برچسب «<bdi>NOW</bdi>»', 'صورتش روی کارت ایستگاه الان، با نوار هفته‌ها'),
]

NEEDS = [
    '<b>پر شدن پرچم‌ها:</b> توی <bdi>Coach’s Box</bdi> هر هدف که رسید رو تیک می‌زنی (یا <bdi>/cycle-report</bdi> پیشنهاد می‌ده). تا تیک نخوره، پرچم خالی می‌مونه. هدف‌هایی که عدد دارن، مثل بالا رفتن اسکوات، بعداً می‌تونن خودشون پر بشن.',
    '<b>عکس هر ایستگاه:</b> از همون دستور عکس‌ها: موضوع از تمرکز چرخه، یه تیکه لباس به رنگ چرخه. عکس‌های این‌جا فقط نمونه‌ان.',
    '<b>جمله‌ی هر ایستگاه، خط «روی چی ساخته شده»، و چیزهایی که قراره بسازه:</b> از همون <bdi>tagline</bdi>، هدف‌ها (<bdi>aims</bdi>) و <bdi>teaser</bdi> هر چرخه که الان توی برنامه‌ها هست.',
    '<b>ورق آخر</b> هم با همون اسم‌ها و تاریخ‌ها ساخته می‌شه؛ چیز تازه‌ای نمی‌خواد.',
]


def section():
    def opt(title, body_, pro, con, rec=False, cls=''):
        badge = '<span class="badge">پیشنهاد من</span>' if rec else ''
        return f'<div class="opt r19o {cls}{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    today = ('<figure class="r19today"><img src="img/r19-road-today.webp" alt="">'
             '<figcaption>امروز: <bdi>Game Plan</bdi>، ته <bdi>Progress</bdi></figcaption></figure>')
    pick = (f'<div class="r19main mg"><figure class="r19fig"><div class="r19cap">۱. باز می‌شه روی ایستگاه الان</div>{c_frame(1)}</figure>'
            f'<figure class="r19fig"><div class="r19cap">۲. ورق به عقب: ایستگاه تموم‌شده</div>{c_frame(0, False)}</figure>'
            f'<figure class="r19fig"><div class="r19cap">۳. ورق به جلو: یه ایستگاه قفل</div>{c_frame(3, False)}</figure></div>'
            f'<div class="r19main mg r19row2"><figure class="r19fig"><div class="r19cap">۴. ورق آخر: کل راه</div>{c_end()}</figure>'
            f'<figure class="r19fig"><div class="r19cap">امروز، برای مقایسه</div>{today}</figure></div>')
    rows = ''.join(f'<tr><th>{a}</th><td>{b}</td><td>{c}</td></tr>' for a, b, c in CHANGE)
    needs = ''.join(f'<li>{n}</li>' for n in NEEDS)
    main = (f'<div class="r19main"><figure class="r19fig"><div class="r19cap">کل راه</div>{overview()}</figure>'
            f'<figure class="r19fig"><div class="r19cap">ایستگاه الان رو بزنی</div>{stop_page()}</figure></div>')
    merged = (f'<div class="r19main mg"><figure class="r19fig"><div class="r19cap">بالای راه</div>{merged_top()}</figure>'
              f'<figure class="r19fig"><div class="r19cap">پایین‌تر، تا پرچم</div>{merged_bottom()}</figure></div>')
    cards = (f'<div class="r19cards"><figure><div class="r19cap">ایستگاه تموم‌شده</div>{done_card()}</figure>'
             f'<figure><div class="r19cap">ایستگاه قفل</div>{lock_card()}</figure>'
             f'<figure><div class="r19cap">پرچم ته راه</div>{fin_card()}</figure></div>')
    return ('<div id="r19"><h2>۳. نقشه‌ی راه: c، انتخاب تو</h2>'
            '<p class="ns">حرف تو: «از قبلیا، همون c رو بریم». پس هر چرخه یه کارت با عکس بزرگه و ورق می‌زنی؛ '
            'همیشه روی ایستگاه الان باز می‌شه. ضعف c این بود که کل راه هیچ‌وقت یه جا دیده نمی‌شد، پس سه چیز اضافه کردم: '
            'بالای کارت یه نقشه‌ی کوچیک از هر پنج ایستگاه با خط بینشون و پرچم ته، روی هر کارت یه خط که می‌گه روی چی ساخته شده و بعدی چیه، '
            'و ورق آخر که کل راه رو زیر هم نشون می‌ده. عکس‌ها نمونه‌ان.</p>'
            '<div class="panel f4after r19p"><h3>c · یه ایستگاه در هر صفحه، ورق بزن <span class="badge">انتخاب تو</span></h3>'
            + pick + '</div>'
            '<div class="panel f4after"><h3>چی عوض می‌شه</h3>'
            f'<table class="tok r19tab"><thead><tr><th></th><th>امروز</th><th>c</th></tr></thead><tbody>{rows}</tbody></table></div>'
            f'<div class="panel f4after"><h3>برای ساختنش چی لازمه</h3><ol class="r19needs">{needs}</ol></div>'
            '<div class="panel f4after"><h3>قطعه‌ها: راه‌هایی که کنار گذاشته شدن</h3>'
            '<p class="ns">a با عکس‌های بزرگ (کارت‌های عکس روی یه خط که پیچ می‌خوره):</p>' + merged + cards
            + '<p class="ns" style="margin-top:22px">a، با دایره‌های کوچیک:</p>' + main
            + '<p class="ns" style="margin-top:22px">b، کارت‌های عکس‌دار زیر هم:</p><div class="r19alts one">'
            + opt('b · کارت‌های عکس‌دار، زیر هم', alt_cards(), 'ساده‌ترین؛ همه‌ی چرخه‌ها یه جا با عکس.',
                  'حس سفر نداره؛ شبیه یه فهرسته، فقط قشنگ‌تر.')
            + '</div></div></div>')


CSS = '''
.r19p h3 .badge{margin-right:8px}
.r19main{display:grid;grid-template-columns:.82fr 1fr 1fr;gap:16px;align-items:start;margin-top:12px;direction:ltr}
.r19main figure,.r19cards figure{margin:0;min-width:0}
@media (max-width:1000px){.r19main{grid-template-columns:1fr}}
.r19cap{direction:rtl;text-align:center;font-size:13px;font-weight:600;color:var(--mut);margin:0 0 8px}
.r19today{margin:0}.r19today img{display:block;width:100%;max-width:300px;margin:0 auto;border-radius:18px;border:1px solid var(--line)}
.r19today figcaption{direction:rtl;text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.r19f{height:700px;display:flex;flex-direction:column;padding:12px 11px}
.r19f .tb{margin-top:auto;flex:none}
.r19h{margin-bottom:2px}
.r19sum{display:flex;gap:6px;margin:0 3px 10px}.r19sum span{font-size:10.5px;font-weight:700;color:#6C2FE0;background:#F2ECFF;border-radius:99px;padding:3px 9px}
/* the road */
.r19road{position:relative;flex:none;margin:0 1px}
.r19svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.r19m{position:absolute;transform:translate(-50%,-50%);border-radius:50%;z-index:2}
.r19ph{position:absolute;inset:0;border-radius:50%;overflow:hidden;border:3px solid var(--k);background:#fff;box-shadow:0 2px 8px rgba(20,20,40,.18)}
.r19ph img{width:100%;height:100%;object-fit:cover;display:block}
.r19m.now .r19ph{inset:9px;border-width:3px;border-color:#fff;box-shadow:0 4px 16px rgba(61,68,214,.35)}
.r19arc{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px)}
.r19me{position:absolute;right:-6px;top:-4px;width:24px;height:24px;font-size:9.5px;border:2px solid #fff;z-index:3;background:#17171C;color:#fff}
.r19m.next .r19ph{border-style:dashed;filter:saturate(.55)}
.r19m.lock .r19ph{border:2.5px dashed #C9CAD6;filter:grayscale(1) blur(1.2px);opacity:.7}
.r19bd{position:absolute;right:-3px;bottom:-3px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;border:2px solid #fff;z-index:3}
.r19bd.done{background:var(--kd);color:#fff}
.r19bd.lock{background:#EDEDF2;color:#7B7E8C}
.r19l{position:absolute;z-index:2;display:flex;flex-direction:column;gap:1px}
.r19l.left{align-items:flex-start}
.r19l b{font-size:12.5px;font-weight:700;line-height:1.15;color:var(--ink)}
.r19l small{font-size:10.5px;color:var(--sub);line-height:1.25}
.r19l .r19c{align-self:auto;display:inline-flex;align-items:center;gap:3px;margin-top:3px;font-size:9.5px;font-weight:700;border-radius:99px;padding:2px 7px;background:var(--kt);color:var(--kd);width:max-content}
.r19l[style*="text-align:right"] .r19c{margin-left:auto}
.r19l.now b{font-size:15px}
.r19l.now small{font-size:11px;color:var(--ink)}
.r19l.lock b{color:var(--sub)}
.r19l.lock .r19c{background:#EDEDF2;color:#7B7E8C}
.r19oc{display:flex;align-items:center;gap:4px;justify-content:flex-end;margin-top:5px;font-size:10px;font-weight:700;color:var(--kd)}
.r19pp{display:flex;gap:2px}.r19pp i{width:9px;height:9px;border-radius:50%;border:1.5px solid var(--k)}.r19pp i.on{background:var(--k)}
.r19fin{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;background:#17171C;color:#fff;display:grid;place-items:center;z-index:2;box-shadow:0 0 0 4px #fff,0 0 0 6px #17171C}
.r19l.fin b{font-size:12px;max-width:150px;margin-left:auto}
.r19l.fin .r19c{background:#17171C;color:#fff}
.r19eb{display:block;font-size:10px;font-weight:700;color:var(--sub);text-transform:none}
/* the stop page */
.r19back{display:flex;align-items:center;gap:3px;font-size:12px;font-weight:600;color:var(--sub);margin:4px 2px 8px}
.r19hero{position:relative;height:172px;border-radius:22px;overflow:hidden;flex:none}
.r19hero img{width:100%;height:100%;object-fit:cover;display:block}
.r19hs{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(10,10,30,.78))}
.r19tag{position:absolute;left:10px;top:10px;font-size:10px;font-weight:700;background:#fff;color:#3D44D6;border-radius:99px;padding:3px 9px}
.r19ht{position:absolute;left:12px;right:12px;bottom:11px;color:#fff}
.r19ht b{display:block;font-size:21px;font-weight:700;line-height:1.1}.r19ht small{display:block;font-size:11px;opacity:.9;margin:2px 0 7px}
.r19seg{display:flex;gap:3px}.r19seg i{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.3)}.r19seg i.on{background:#fff}
.r19am{display:flex;gap:8px;align-items:flex-start;margin:10px 2px 2px}
.r19aa{width:26px;height:26px;font-size:9.5px;flex:none}
.r19am p{margin:0;font-size:12.5px;line-height:1.35;font-weight:600;font-style:italic}
.r19am span{display:block;font-size:11px;font-weight:600;color:#3D44D6;margin-top:2px}
.r19lb{font-size:10.5px;font-weight:700;color:var(--sub);margin:10px 2px 5px}
.r19cx{display:flex;align-items:center;gap:3px;color:#B5B6C2}
.r19cp{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:0;border-radius:12px;padding:5px 7px;background:#F4F4F7;color:var(--sub);position:relative}
.r19cp b{font-size:11.5px;font-weight:700;color:var(--ink)}.r19cp small{font-size:9.5px;line-height:1.2}
.r19cp.done{background:var(--kt)}.r19cp.done svg{position:absolute;right:6px;top:6px;color:var(--kd)}
.r19cp.now{background:var(--k);color:#fff}.r19cp.now b{color:#fff}
.r19fls{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.r19fl{display:grid;grid-template-columns:16px 1fr;column-gap:5px;align-items:start;border-radius:12px;padding:6px 7px;background:#F4F4F7;color:var(--sub)}
.r19fk{grid-row:1/3;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;background:#E4E4EB;color:#9A9DAA}
.r19fl b{font-size:10.5px;line-height:1.2;font-weight:600}
.r19fl em{font-style:normal;font-size:9.5px;font-weight:700;margin-top:1px}.r19fl em.no{font-weight:500}
.r19fl.on{background:var(--kt);color:var(--kd)}.r19fl.on b{color:var(--ink)}.r19fl.on .r19fk{background:var(--k);color:#fff}
.r19nc{display:flex;gap:6px}.r19nc span{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:600;background:var(--cd);box-shadow:var(--sh);border-radius:99px;padding:3px 10px 3px 4px}
/* the three tap cards */
.r19cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:22px;direction:ltr;align-items:start}
@media (max-width:1000px){.r19cards{grid-template-columns:1fr}}
.r19card{max-width:330px;margin:0 auto;padding:12px;border-radius:22px;font-family:Barlow,system-ui,sans-serif;color:var(--ink);background:#fff;box-shadow:0 1px 3px rgba(20,20,40,.1)}
.r19ch{display:flex;align-items:center;gap:9px}.r19ch small{display:block;font-size:10.5px;font-weight:700;color:var(--kd)}.r19ch b{font-size:16px;font-weight:700}
.r19ch>div{flex:1}
.r19th{width:46px;height:46px;border-radius:50%;overflow:hidden;border:3px solid var(--k);flex:none}.r19th img{width:100%;height:100%;object-fit:cover;display:block}
.r19bd2{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--kd);color:#fff}
.r19st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 8px}
.r19st span{background:var(--kt);border-radius:14px;padding:7px 8px}.r19st b{display:block;font-size:17px;font-weight:700;color:var(--kd)}.r19st small{font-size:10px;color:var(--sub)}
.r19gave{font-size:12px;line-height:1.35;margin:9px 2px 6px}
.r19sh{display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--kd);border-top:1px solid #EEE;padding-top:8px}
.r19lk{position:relative;height:120px;border-radius:16px;overflow:hidden;margin-bottom:9px}
.r19lk img{width:100%;height:100%;object-fit:cover;filter:grayscale(.85) blur(3px);transform:scale(1.08)}
.r19lki{position:absolute;inset:0;display:grid;place-items:center;color:#fff;background:rgba(20,20,35,.35)}
.r19lt{display:block;font-size:17px;font-weight:700}
.r19tz{font-size:13px;line-height:1.35;font-style:italic;margin:6px 0 9px}
.r19un{font-size:11px;font-weight:700;color:var(--kd);background:var(--kt);border-radius:12px;padding:7px 9px}
.r19card.finc{background:#17171C;color:#fff}
.r19fi{width:44px;height:44px;border-radius:50%;background:#fff;color:#17171C;display:grid;place-items:center;margin-bottom:9px}
.r19card.finc .r19eb{color:rgba(255,255,255,.7)}
.r19ft{display:block;font-size:18px;font-weight:700;line-height:1.2;margin:3px 0 10px}
.r19fd{display:flex;gap:4px}.r19fd i{flex:1;height:6px;border-radius:3px}
.r19card.finc p{font-size:11.5px;opacity:.8;margin:7px 0 10px}
.r19fa{display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:600;border-top:1px solid rgba(255,255,255,.15);padding-top:9px}
.r19fa .av{background:#fff;color:#17171C}
/* a + c: big picture tiles on the road */
.r19main.mg{grid-template-columns:repeat(3,1fr)}
@media (max-width:1000px){.r19main.mg{grid-template-columns:1fr}}
.r19br{position:relative;flex:1 1 auto;display:flex;flex-direction:column;overflow:hidden;min-height:0;padding:3px 3px 0;margin:0 -3px}
.r19cn{display:block;width:100%;flex:none;overflow:visible;margin:-1px 0}
.r19bt{position:relative;flex:none;border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 2px 10px rgba(20,20,40,.14)}
.r19bt.l{width:78%;align-self:flex-start}.r19bt.r{width:78%;align-self:flex-end}.r19bt.f{width:100%}
.r19bp{position:relative;height:104px}
.r19bt.now .r19bp{height:190px}
.r19bp img{width:100%;height:100%;object-fit:cover;display:block}
.r19tsh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(10,10,30,.8))}
.r19tt{position:absolute;left:11px;right:11px;bottom:9px;color:#fff;display:flex;flex-direction:column}
.r19tt small{font-size:9.5px;font-weight:700;opacity:.9}
.r19tt b{font-size:14.5px;font-weight:700;line-height:1.15}
.r19tt em{font-style:normal;font-size:10.5px;opacity:.9}
.r19bt.now{box-shadow:0 0 0 3px var(--k),0 6px 18px rgba(61,68,214,.3)}
.r19bt.now .r19tt b{font-size:20px}.r19bt.now .r19tt em{font-size:11.5px;margin-bottom:7px}
.r19wk{position:absolute;right:0;top:-2px;font-size:10px!important;background:rgba(255,255,255,.22);border-radius:99px;padding:2px 8px}
.r19me2{position:absolute;right:10px;top:9px;width:28px;height:28px;font-size:10px;border:2px solid #fff;background:#17171C;color:#fff;z-index:2}
.r19bs{display:flex;align-items:center;gap:6px;padding:8px 11px;font-size:10.5px;font-weight:700;color:var(--kd)}
.r19bs b{margin-left:auto;font-size:11px;color:var(--ink)}
.r19c2{position:absolute;right:8px;top:8px;display:inline-flex;align-items:center;gap:3px;font-size:9.5px;font-weight:700;border-radius:99px;padding:2px 8px;background:#fff;color:var(--kd);z-index:2}
.r19bt.done{box-shadow:0 0 0 2px var(--k),0 2px 10px rgba(20,20,40,.14)}
.r19bt.next .r19bp img{filter:saturate(.7)}
.r19bt.next{box-shadow:0 0 0 2px var(--kt),0 2px 10px rgba(20,20,40,.12)}
.r19bt.lock .r19bp img{filter:grayscale(.9) blur(2.5px);transform:scale(1.08)}
.r19bt.lock .r19c2{background:#EDEDF2;color:#5E6170}
.r19lki2{position:absolute;inset:0;display:grid;place-items:center;color:#fff;z-index:1;padding-bottom:22px}
.r19bt.fin{background:#17171C;color:#fff}
.r19bfin{display:flex;gap:10px;align-items:flex-start;padding:12px}
.r19bfin .r19fi{flex:none;width:40px;height:40px;margin:0}
.r19bfin small{display:block;font-size:10px;font-weight:700;opacity:.7}
.r19bfin b{display:block;font-size:14.5px;font-weight:700;line-height:1.2;margin:2px 0 7px}
.r19bfin .r19fd{display:flex;gap:3px}.r19bfin em{display:block;font-style:normal;font-size:10.5px;opacity:.75;margin-top:6px}
.r19mini{display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:700;margin:4px 3px 10px}
.r19mini .av{width:28px;height:28px;font-size:10px}
.r19dh{position:relative;height:120px;border-radius:16px;overflow:hidden}
.r19dh img{width:100%;height:100%;object-fit:cover;display:block}
.r19dh .r19bd2{position:absolute;right:9px;top:9px;border:2px solid #fff}
.r19dh .r19tt b{font-size:16px}
/* c, the pick: one stop per screen */
.r19row2{margin-top:22px}
.r19-c .hdr{margin-bottom:4px}
.r19mm{position:relative;display:flex;justify-content:space-between;align-items:center;margin:2px 6px 10px;height:38px;flex:none}
.r19ml{position:absolute;left:12px;right:12px;top:50%;border-top:3px dotted #C9CAD6;transform:translateY(-50%)}
.r19ml2{position:absolute;left:12px;width:20%;top:50%;height:4px;border-radius:2px;background:linear-gradient(90deg,#5CC2FF,#7C83FF);transform:translateY(-50%)}
.r19mn{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;border:2px solid var(--k,#C9CAD6);background:#fff;flex:none;display:grid;place-items:center}
.r19mn img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.r19mn.lock{border-color:#C9CAD6;border-style:dashed}.r19mn.lock img{filter:grayscale(1);opacity:.55}
.r19mn.now{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--k)}
.r19mn.view{width:36px;height:36px}
.r19mn.flag{background:#17171C;color:#fff;border-color:#17171C}
.r19mb{position:absolute;right:-4px;bottom:-4px;width:13px;height:13px;border-radius:50%;background:var(--kd);color:#fff;display:grid;place-items:center;border:1.5px solid #fff}
.r19mlk{position:absolute;inset:0;display:grid;place-items:center;color:#5E6170;z-index:1}
.r19deck{position:relative;display:flex;align-items:flex-start;gap:6px;margin:0 -11px;flex:none}
.r19pk{flex:none;width:14px;height:190px;overflow:hidden}
.r19pk.l{border-radius:0 14px 14px 0}.r19pk.r{border-radius:14px 0 0 14px}
.r19pk img{width:200px;height:100%;object-fit:cover;opacity:.75;display:block}
.r19pk.l img{margin-left:-186px}
.r19pk.lock img{filter:grayscale(1) blur(2px)}
.r19pk.none{visibility:hidden}
.r19cc{flex:1;min-width:0;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 2px 12px rgba(20,20,40,.14)}
.r19cc.now{box-shadow:0 0 0 3px var(--k),0 6px 18px rgba(61,68,214,.25)}
.r19cc.done{box-shadow:0 0 0 2px var(--k),0 2px 12px rgba(20,20,40,.14)}
.r19cpic{position:relative;height:190px}
.r19cpic img{width:100%;height:100%;object-fit:cover;display:block}
.r19cc.lock .r19cpic img{filter:grayscale(.9) blur(3px);transform:scale(1.08)}
.r19cc.lock .r19c2{background:#EDEDF2;color:#5E6170}
.r19cc .r19tt b{font-size:17px}.r19cc.now .r19tt b{font-size:20px}.r19cc.now .r19tt em{margin-bottom:7px}
.r19cb{padding:9px 10px 10px}
.r19chain{display:block;font-size:10.5px;color:var(--sub);line-height:1.45;margin-bottom:2px}
.r19chain b{color:var(--ink);font-weight:700}
.r19chain .d{width:15px;height:15px;border-radius:50%;background:var(--k);color:#fff;display:inline-grid;place-items:center;vertical-align:-3px;margin-right:4px}
.r19chain .ar{color:#B5B6C2;display:inline-flex;vertical-align:-2px;margin:0 3px}
.r19cb .r19nc{margin-top:8px}
.r19open{display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;color:var(--kd);border-top:1px solid #EEE;margin-top:9px;padding-top:7px}
.r19st.sm{margin:8px 0 6px}.r19st.sm b{font-size:15px}.r19st.sm span{padding:5px 7px}
.r19cb .r19tz{margin:2px 0 6px}
.r19aim{margin:0 0 8px;padding-left:16px;font-size:11px;line-height:1.45;color:var(--sub)}
.r19cc.lock .r19un{background:#F4F4F7;color:#5E6170}
.r19cc.end{padding:12px;background:#17171C;color:#fff}
.r19eh{display:flex;gap:10px;align-items:center;margin-bottom:12px}.r19eh .r19fi{margin:0;width:40px;height:40px}
.r19eh small{display:block;font-size:10.5px;opacity:.7;font-weight:700}.r19eh b{font-size:20px;font-weight:700}
.r19el{position:relative;display:flex;flex-direction:column;gap:8px}
.r19ell{position:absolute;left:21px;top:18px;bottom:18px;width:2px;background:rgba(255,255,255,.22)}
.r19er{position:relative;display:flex;align-items:center;gap:10px;padding:2px 8px 2px 2px;border-radius:14px}
.r19er.cur{background:rgba(255,255,255,.1)}
.r19ep{width:40px;height:40px;border-radius:50%;overflow:hidden;border:2px solid var(--k);flex:none;position:relative;z-index:1;background:#17171C}
.r19ep img{width:100%;height:100%;object-fit:cover;display:block}
.r19er.lock .r19ep{border-color:#5E6170}.r19er.lock .r19ep img{filter:grayscale(1);opacity:.6}
.r19er>div{flex:1;min-width:0}.r19er b{display:block;font-size:12.5px;font-weight:700}.r19er small{font-size:10.5px;opacity:.75}
.r19em{color:var(--k);font-size:10px;font-weight:700}
.r19er.lock .r19em{color:#8A8DA0}
.r19ef{font-size:11px;opacity:.7;margin:12px 0 0;text-align:center}
.r19alts.one{grid-template-columns:1fr;max-width:420px;margin:10px auto 0}
/* alternates */
.r19alts{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:10px}
@media (max-width:900px){.r19alts{grid-template-columns:1fr}}
.r19o .scr{direction:ltr}
.r19-alt{height:520px}
.r19alist{display:flex;flex-direction:column;gap:7px;margin-top:6px}
.r19ar{display:flex;align-items:center;gap:9px;background:var(--cd);box-shadow:var(--sh);border-radius:18px;padding:7px 9px 7px 7px;border-left:5px solid var(--k)}
.r19ap{width:52px;height:52px;border-radius:12px;overflow:hidden;flex:none}.r19ap img{width:100%;height:100%;object-fit:cover;display:block}
.r19ar>div{flex:1;min-width:0}.r19ar b{display:block;font-size:12.5px;font-weight:700}.r19ar small{font-size:10.5px;color:var(--sub)}
.r19ac{display:inline-flex;gap:3px;align-items:center;font-size:9.5px;font-weight:700;color:var(--kd);background:var(--kt);border-radius:99px;padding:2px 7px;white-space:nowrap}
.r19ar.lock{border-left-color:#D5D6DF}.r19ar.lock .r19ap img{filter:grayscale(1)}.r19ar.lock b{color:var(--sub)}.r19ar.lock .r19ac{background:#EDEDF2;color:#7B7E8C}
.r19ar.now{box-shadow:0 0 0 2px var(--k),var(--sh)}
.r19sw{position:relative;display:flex;gap:8px;margin-top:8px;overflow:hidden}
.r19swc{flex:none;width:84%;background:var(--cd);box-shadow:var(--sh);border-radius:22px;padding:8px 8px 10px}
.r19swc>b{display:block;font-size:16px;font-weight:700;margin:8px 3px 0}.r19swc>small{display:block;font-size:11px;color:var(--sub);margin:0 3px 8px}
.r19swp{position:relative;height:150px;border-radius:16px;overflow:hidden}.r19swp img{width:100%;height:100%;object-fit:cover;display:block}
.r19swn{flex:none;width:30%;border-radius:22px;overflow:hidden;opacity:.6}.r19swn img{width:100%;height:100%;object-fit:cover;display:block}
.r19dots{display:flex;justify-content:center;gap:5px;margin-top:10px}.r19dots i{width:7px;height:7px;border-radius:50%}.r19dots i.on{width:20px;border-radius:4px}
.r19swh{text-align:center;font-size:11px;color:var(--sub);margin-top:6px}
.r19tab th,.r19tab td{vertical-align:top}
.r19tab thead th{text-align:right;font-weight:700}
.r19tab tbody th{width:18%;font-weight:600;text-align:right}
.r19tab td{width:41%;text-align:right}
.r19tab td:nth-child(2){color:var(--mut)}
.r19needs{margin:6px 0 0;padding-right:20px;display:flex;flex-direction:column;gap:8px;line-height:1.7}
'''
