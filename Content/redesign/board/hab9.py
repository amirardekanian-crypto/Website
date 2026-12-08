# Round 9 of the redesign board: the habits on Home (2026-12-07).
# Live today: Home's Today card is The Ring (segments = the day's habits, career level in the middle), "N LEFT" beside it,
# Fri/Sat/Sun/Today chips (the days you may still fill in), then one row per habit: its icon circle (the tick), name, what is
# left, a pip meter, − value +. The five are the same for everyone (session, steps, sleep, protein, water), up to 3 of their own.
import icons3 as I3

R = None

# id: (name, object, kind, value, target, unit, done)
H = [('Session', 'kettlebell', 'str', 1, 1, '', True),
     ('Steps', 'sneaker', 'pow', 7200, 10000, 'steps', False),
     ('Sleep', 'moon', 'recov', 7.5, 7.5, 'h', True),
     ('Protein', 'egg', 'cond', 2, 3, 'meals', False),
     ('Water', 'drop', 'habit', 6, 8, 'glasses', False)]
FILL = {'str': '#7C83FF', 'pow': '#FFA552', 'cond': '#FF7EB3', 'recov': '#B08CFF', 'habit': '#5CC2FF'}


def num(v):
    return f'{v:,}' if isinstance(v, int) and v >= 1000 else (f'{v:g}')


def ring(size=104, level=True):
    """Five segments, one per habit, in its colour; a done habit full, a part one partly."""
    import math
    cx = cy = size / 2
    r = size / 2 - 9
    seg = 360 / 5
    gap = 8
    out = ''
    for i, (n, o, k, v, t, u, d) in enumerate(H):
        frac = 1 if d else min(1, v / t)
        a0 = -90 + i * seg + gap / 2
        a1 = a0 + seg - gap

        def pt(a):
            return cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))
        x0, y0 = pt(a0); x1, y1 = pt(a1)
        out += f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" stroke="#EDEDF2" stroke-width="10" fill="none" stroke-linecap="round"/>'
        if frac > 0:
            af = a0 + (seg - gap) * frac
            xf, yf = pt(af)
            out += f'<path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {xf:.1f} {yf:.1f}" stroke="{FILL[k]}" stroke-width="10" fill="none" stroke-linecap="round"/>'
    mid = (f'<text x="{cx}" y="{cy + 3}" text-anchor="middle" font-size="24" font-weight="600" fill="currentColor">12</text>'
           f'<text x="{cx}" y="{cy + 18}" text-anchor="middle" font-size="9.5" fill="#5F636E">level</text>') if level else ''
    return f'<svg class="h9ring" viewBox="0 0 {size} {size}" width="{size}" height="{size}">{out}{mid}</svg>'


def pips(v, t, k):
    n = int(t) if t <= 20 else 10
    on = round(n * min(1, v / t))
    return '<span class="h9pips">' + ''.join(f'<i class="{"on k-" + k if j < on else ""}"></i>' for j in range(n)) + '</span>'


def missed():
    return ('<div class="h9miss"><small>Missed a day? Fill it in</small><span>Fri</span><span>Sat</span><span>Sun</span></div>')


def row(h):
    n, o, k, v, t, u, d = h
    if n == 'Session':
        ctrl = f'<span class="h9auto k-{k}">{R.ic("check", 14)}</span>'
        line = 'Ticks itself when you finish today’s session'
    else:
        left = t - v
        uu = u[:-1] if left == 1 and u.endswith('s') else u
        line = (f'{num(left) if not isinstance(left, float) else f"{left:g}"} {uu} to go' if not d else 'Done')
        ctrl = (f'<span class="h9ctl"><i>−</i><b>{num(v)}</b><i>+</i></span>' if not d else f'<span class="h9auto k-{k}">{R.ic("check", 14)}</span>')
    meter = pips(v, t, k) if n not in ('Session',) and not d else ''
    return (f'<div class="h9row"><span class="h9ob k-{k}{" done" if d else ""}">{I3.oc(o, 30)}</span>'
            f'<span class="h9b"><b>{n}</b><small>{line}</small>{meter}</span>{ctrl}</div>')


def card_head(title='Today'):
    return f'<div class="h9head"><b>{title}</b><span class="chip plain h9lv">{R.ic("flame", 12)}6 days in a row</span></div>'


def frame(inner, cls=''):
    return (f'<div class="scr mini f4f h9f {cls}"><div class="aur top lean-habit"><span class="aurl"></span></div>{R.status()}'
            f'<div class="sl h9sl">Your day</div>{inner}</div>')


# ---------------- a · the ring and the list ----------------
def dir_a():
    top = (f'<div class="h9top">{ring()}<span class="h9tt"><b>2 left</b><small>Protein and water</small>'
           f'<em class="h9xp">+36 XP</em></span></div>')
    card = f'<div class="cd h9card">{top}{missed()}' + ''.join(row(h) for h in H) + '</div>'
    return frame(card, 'h9-a')


# ---------------- b · tiles ----------------
def tile(h):
    n, o, k, v, t, u, d = h
    if n == 'Session':
        big, sub = 'Done', 'ticks itself'
    else:
        big = 'Done' if d else f'{num(v)}<em>/{num(t)}</em>'
        sub = '' if not d else f'{num(t)} {u}'
    plus = '' if d or n == 'Session' else f'<span class="h9plus">+</span>'
    tick = f'<span class="h9tk k-{k}">{R.ic("check", 12)}</span>' if d else ''
    meter = pips(v, t, k) if not d and n != 'Session' else ''
    return (f'<div class="h9tile k-{k}{" done" if d else ""}">{tick}{I3.oc(o, 38)}<b>{big}</b><small>{n} · {sub}</small>{meter}{plus}</div>')


def dir_b():
    top = (f'<div class="h9btop"><span class="h9bt"><b>3 of 5</b><small>Protein and water to go</small></span>'
           f'<span class="h9mini">{ring(64, False)}<i>12</i></span></div>')
    tiles = ''.join(tile(h) for h in H) + '<div class="h9tile h9add"><span>+</span><small>Add your own</small></div>'
    card = f'<div class="cd h9card">{top}<div class="h9grid">{tiles}</div>{missed()}</div>'
    return frame(card, 'h9-b')


# ---------------- c · a row of rings ----------------
def small_ring(h, sel=False):
    n, o, k, v, t, u, d = h
    frac = 1 if d else min(1, v / t)
    c = 2 * 3.14159 * 24
    return (f'<span class="h9sr{" sel" if sel else ""}"><svg viewBox="0 0 56 56" width="56" height="56"><circle cx="28" cy="28" r="24" stroke="#EDEDF2" stroke-width="5" fill="none"/>'
            f'<circle cx="28" cy="28" r="24" stroke="{FILL[k]}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="{c * frac:.1f} {c:.1f}" transform="rotate(-90 28 28)"/></svg>'
            f'<span class="h9so">{I3.oc(o, 26)}</span><small>{n}</small></span>')


def dir_c():
    rings = '<div class="h9rings">' + ''.join(small_ring(h, h[0] == 'Water') for h in H) + '</div>'
    panel = (f'<div class="h9panel k-habit"><div class="h9ph"><b>Water</b><small>6 of 8 glasses</small></div>{pips(6, 8, "habit")}'
             '<div class="h9big"><i>−</i><b>6</b><i>+</i></div></div>')
    top = '<div class="h9btop"><span class="h9bt"><b>3 of 5</b><small>Level 12 · tap a ring to log it</small></span></div>'
    card = f'<div class="cd h9card">{top}{rings}{panel}{missed()}</div>'
    return frame(card, 'h9-c')


# ---------------- logging, the same in all three ----------------
def sheets():
    sleep = ('<div class="scr mini h9sh"><div class="h9shd"></div><div class="h9sheet">'
             f'<span class="h9ob k-recov">{I3.oc("moon", 30)}</span><b>How long did you sleep?</b><small>Last night</small>'
             '<div class="h9chips"><span>6</span><span>6.5</span><span>7</span><span class="on">7.5</span><span>8</span><span>9+</span></div>'
             '<u>Type it</u></div></div>')
    steps = ('<div class="scr mini h9sh"><div class="h9shd"></div><div class="h9sheet">'
             f'<span class="h9ob k-pow">{I3.oc("sneaker", 30)}</span><b>Steps today</b>'
             '<div class="h9type">7,200</div><small>2,000 walked + 5,200 from Padel</small>'
             '<div class="h9chips"><span>+1,000</span><span>+2,500</span><span>+5,000</span></div><u>Add an activity</u></div></div>')
    return (f'<div class="h9sheets"><figure>{sleep}<figcaption>خواب: یه لمس، نه ۱۵ بار +</figcaption></figure>'
            f'<figure>{steps}<figcaption>قدم: تایپ یا چند دکمه‌ی بزرگ، و ورزشت جدا</figcaption></figure></div>')


def section(today):
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    strip = ('<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(
        f'<figure class="f4today"><img src="img/{f}" alt="" loading="lazy"><figcaption>{c}</figcaption></figure>' for f, c in today) + '</div>')
    return ('<h2>۳. عادت‌ها: انتخاب تو b</h2>'
            '<p class="ns">کارت عادت‌های خانه. امروز: حلقه (هر تیکه یه عادت، سطح وسطش)، «۵ مونده» درشت کنارش، روزهای پر نشده، '
            'و یه ردیف برای هر عادت با دایره‌ی آیکون، اسم، نوار نقطه‌ای و − / +. پنج تا برای همه یکی‌ان، تا سه تا مال خودشون. '
            'هر سه راه همون پنج تا رو با شیءهای کوچیک نشون می‌ده: جلسه کتل‌بل، قدم کفش، خواب ماه، پروتئین تخم‌مرغ، آب قطره.</p>'
            + strip + '<div class="three">'
            + opt('a · حلقه و لیست', dir_a(), 'همون ساختار امروز، رنگی: حلقه با رنگ هر عادت، سطح وسطش، و هر ردیف با شیء خودش.',
                  'هنوز پنج ردیف نوشته است؛ بلندترین کارت خانه.')
            + opt('b · کاشی‌ها', dir_b(),
                  'کم‌نوشته‌ترین و رنگی‌ترین: هر عادت یه کاشی به رنگ خودش، عدد درشت، و یه + که با یه لمس یه لیوان یا یه وعده اضافه می‌کنه. '
                  'حلقه کوچیک بالای کارت می‌مونه. «عادت خودت» یه کاشی خالی کنارشونه. همون حرف خودت: «نوشته کمتر، رنگ بیشتر».',
                  'جای کمتری برای توضیح زیر هر عادت؛ برای خواب و قدم، لمس کاشی یه نیم‌صفحه باز می‌کنه (پایین).', True)
            + opt('c · ردیف حلقه‌ها', dir_c(), 'کوتاه‌ترین: پنج حلقه‌ی کوچیک مثل ساعت اپل؛ یکی رو بزنی، فقط همون زیرش باز می‌شه.',
                  'هر بار فقط یکی دیده می‌شه؛ برای ثبت آب و پروتئین یه لمس بیشتر.')
            + '</div>'
            '<div class="panel f4after"><h3>ثبت کردن، توی هر سه یکیه</h3>'
            '<p class="ns">امروز خواب از ۰ شروع می‌شه و هر + نیم ساعته، پس ۷.۵ ساعت یعنی ۱۵ بار + (یا تایپ). قدم هر + پونصد تاست. '
            'پیشنهاد: خواب چند دکمه‌ی آماده؛ قدم تایپ یا چند دکمه‌ی بزرگ، و ورزش (پدل، تنیس) جدا زیرش، همون «Court Log» که خودش به قدم اضافه می‌شه.</p>'
            f'{sheets()}</div>'
            '<div class="panel f4after"><h3>چیزهایی که عوض نمی‌شن</h3><ul class="rules">'
            '<li>پنج تا برای همه یکی‌ان، تا سه تا مال خودشون؛ خاموش کردن یکی امتیازهاش رو نگه می‌داره.</li>'
            '<li>هر تیک «+۳۶ XP» از روی خودش بلند می‌شه و می‌ره؛ هیچ‌وقت پنجره‌ی پیغام نه.</li>'
            '<li>جلسه خودش تیک می‌خوره وقتی جلسه تموم بشه، و پولش رو جلسه می‌ده، نه عادت.</li>'
            '<li>عدد قدم همون عددیه که حساب می‌شه، با ورزش روش؛ تا هدف امتیاز داره، بیشترش فقط نشون داده می‌شه.</li>'
            '<li>تا چهار روز قبل رو می‌شه پر کرد.</li>'
            '<li>حلقه و عدد بالای کارت همون یه چیز رو می‌شمرن: عادت‌های مونده.</li>'
            '<li>توی حالت تیره رنگ کم‌رنگ پشت شیءها برداشته می‌شه و فقط حلقه‌ی رنگی می‌مونه.</li></ul></div>')


CSS = '''
.h9f{height:640px}
.h9sl{margin-top:8px}
.h9card{padding:12px}
.h9head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.h9head b{font-size:15px}
.h9top{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.h9ring{flex:none;color:var(--ink)}
.h9tt{display:flex;flex-direction:column;position:relative}.h9tt b{font-size:28px;font-weight:500;line-height:1}.h9tt small{font-size:12px;color:var(--sub);margin-top:3px}
.h9xp{position:absolute;right:-36px;top:-4px;font-style:normal;font-size:11.5px;font-weight:700;color:#0B6FD0;background:#E6F5FF;border-radius:99px;padding:2px 8px}
.h9miss{display:flex;align-items:center;gap:5px;margin:2px 0 6px;flex-wrap:wrap}.h9miss small{font-size:11px;color:var(--sub);margin-right:2px}
.h9miss span{font-size:11px;font-weight:600;padding:3px 9px;border-radius:99px;background:#EDEDF2}
.h9row{display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid var(--hair)}
.h9ob{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--p);box-shadow:inset 0 0 0 2px var(--f)}
.h9ob.done{box-shadow:inset 0 0 0 2px var(--f),0 0 0 3px var(--p)}
.h9b{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.h9b b{font-size:13.5px;font-weight:600}.h9b small{font-size:11px;color:var(--sub);line-height:1.25}
.h9pips{display:flex;gap:2px;margin-top:2px}.h9pips i{flex:1;max-width:14px;height:5px;border-radius:3px;background:#EDEDF2}.h9pips i.on{background:var(--f)}
.h9ctl{display:flex;align-items:center;gap:4px}.h9ctl i{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--pg);font-style:normal;font-weight:600}
.h9ctl b{min-width:38px;text-align:center;font-size:13px}
.h9auto{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--f);color:#fff}
.h9btop{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.h9bt{display:flex;flex-direction:column}.h9bt b{font-size:26px;font-weight:500;line-height:1}.h9bt small{font-size:12px;color:var(--sub);margin-top:3px}
.h9mini{position:relative;display:grid;place-items:center}.h9mini i{position:absolute;font-style:normal;font-size:15px;font-weight:600}
.h9grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
.h9tile{position:relative;display:flex;flex-direction:column;gap:2px;background:var(--p);border-radius:18px;padding:10px 11px 11px;min-height:112px}
.h9tile .io{margin-bottom:4px}.h9tile b{font-size:21px;font-weight:600;line-height:1.05}.h9tile b em{font-style:normal;font-size:13px;font-weight:500;color:var(--sub)}
.h9tile small{font-size:11px;color:var(--sub)}
.h9plus{position:absolute;right:9px;bottom:9px;width:32px;height:32px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:700;font-size:18px;color:var(--t);box-shadow:var(--sh)}
.h9tile .h9pips{width:62%}
.h9tk{position:absolute;right:10px;top:10px;width:22px;height:22px;border-radius:50%;background:var(--f);color:#fff;display:grid;place-items:center}
.h9add{background:transparent;border:2px dashed #D9DAE2;align-items:center;justify-content:center;color:var(--sub)}.h9add span{font-size:24px;font-weight:500}
.h9rings{display:flex;justify-content:space-between;margin:0 0 10px}
.h9sr{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;border-radius:14px}
.h9sr.sel{background:var(--pg)}.h9sr small{font-size:10.5px;font-weight:600;color:var(--sub)}
.h9so{position:absolute;top:4px;left:50%;margin-left:-28px;width:56px;height:56px;display:grid;place-items:center}
.h9panel{background:var(--p);border-radius:18px;padding:11px 12px;margin-bottom:8px}
.h9ph{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.h9ph b{font-size:15px}.h9ph small{font-size:12px;color:var(--sub)}
.h9big{display:flex;align-items:center;justify-content:center;gap:16px;margin-top:10px}
.h9big i{width:44px;height:44px;border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-size:20px;font-weight:600;box-shadow:var(--sh)}
.h9big b{font-size:30px;font-weight:500;min-width:40px;text-align:center}
.h9sheets{display:flex;gap:16px;flex-wrap:wrap}.h9sheets figure{margin:0;flex:1;min-width:260px}
.h9sheets figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.h9sh{height:400px;font-family:Barlow,sans-serif;direction:ltr;background:#DADBE3}
.h9shd{height:120px}
.h9sheet{position:absolute !important;left:0;right:0;bottom:0;background:var(--cd);border-radius:24px 24px 0 0;padding:16px 16px 18px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}
.h9sheet b{font-size:17px;margin-top:4px}.h9sheet small{font-size:12px;color:var(--sub)}.h9sheet u{font-size:12.5px;font-weight:600;color:var(--sub);margin-top:8px}
.h9chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}
.h9chips span{font-size:14px;font-weight:600;padding:9px 13px;border-radius:99px;background:#EDEDF2}.h9chips span.on{background:#17171C;color:#fff}
.h9type{font-size:34px;font-weight:500;border-bottom:2px solid #17171C;padding:0 12px;margin:4px 0}
'''
