"""Round 5: the exercise page (the ⓘ About sheet, How to do it, Your history), three directions, look only.

a  the bands redrawn: one long page, a card per question
b  one page, three tabs (How · Why · History): the card's three doors open the same page at their own tab
c  cards you swipe: one question per card
R is round2's module, set before any frame is drawn.
"""
import re
import icons3 as I3

R = None
BODY = open(__file__.replace('expage5.py', 'bodymap.svg'), encoding='utf-8').read()
LIT = {'quads': '1', 'glutes': '1', 'hamstrings': 'h', 'adductors': 'h', 'core': 'h'}


def _body_symbol():
    inner = re.sub(r'^<svg[^>]*>|</svg>$', '', BODY.strip())
    inner = re.sub(r'data-g="([a-z]+)"', lambda m: m.group(0) + (f' data-l="{LIT[m.group(1)]}"' if m.group(1) in LIT else ''), inner)
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="x5body" viewBox="0 0 1659 1722">{inner}</symbol></svg>'


DEFS = _body_symbol()


def body(h=150):
    return f'<svg class="x5bm" viewBox="0 0 1659 1722" style="height:{h}px" aria-hidden="true"><use href="#x5body"/></svg>'


def feel():
    return ('<div class="x5feel">Mostly your <i class="m"></i><b>quads</b> and <i class="m"></i><b>glutes</b>. '
            'Your <i class="h"></i><b>hamstrings</b> and <i class="h"></i><b>core</b> help.</div>')


REASON = 'Your legs drive every serve and every split step. This is where that strength gets built.'


def reason(compact=False):
    return (f'<div class="x5why"><div class="x5wq"><small>Why am I doing this?</small><span class="x5tag">Your game</span></div>'
            f'<div class="x5rt">{REASON}</div><div class="x5sig"><span class="av sm">AA</span><em>Amir</em></div></div>')


def builds():
    return ('<div class="x5builds">'
            f'<span class="x5q k-str">{I3.oc("kettlebell", 30)}<b>Strength</b>{R.chev()}</span>'
            f'<span class="x5q k-pow">{I3.oc("bolt", 30)}<b>Power</b>{R.chev()}</span></div>')


def court():
    return ('<div class="x5court"><svg viewBox="0 0 120 60" aria-hidden="true"><rect x="4" y="4" width="112" height="52" rx="3"/>'
            '<path d="M60 4v52M4 18h112M4 42h112M30 18v24M90 18v24M30 30h60"/></svg>'
            '<div class="x5ct">Stronger legs give you a lower, steadier split step and a faster first push.</div></div>')


SWAPS = [('Too hard?', 'Easier', ['Goblet Squat', 'Box Squat']),
         ('Too easy?', 'Harder', ['Front Squat', 'Pause Back Squat']),
         ('Other kit?', 'Other kit', ['Leg Press', 'Dumbbell Split Squat'])]


def swaps_table():
    cols = ''.join(f'<div class="x5sc"><small>{q}</small>' + ''.join(f'<span class="x5ln">{n}{R.chev()}</span>' for n in ns) + '</div>'
                   for q, _, ns in SWAPS)
    return f'<div class="x5swaps">{cols}</div>'


def swaps_tiles():
    t = ''.join(f'<span class="x5st"><small>{q}</small><b>{lab}</b><em>{len(ns)} moves</em></span>' for q, lab, ns in SWAPS)
    return f'<div class="x5stiles">{t}</div>'


def history_row():
    return (f'<div class="cd tap x5hrow">{I3.oc("calendar", 30)}<span><b>4 sessions</b><small>Last time 70 kg × 6 · 6 · 5</small></span>{R.chev()}</div>')


def head(name_only=False):
    return (f'<div class="x5head"><span class="f4ib wh">{R.ic("back", 18)}</span></div>'
            f'<div class="x5title"><span class="chip k-str">{R.ic("str", 13)}Squat</span><h3>Barbell Back Squat</h3></div>')


def q(title, inner, cls=''):
    return f'<div class="cd x5card {cls}"><h4>{title}</h4>{inner}</div>'


def frame(inner, cls='', lean='lean-str', h=None, lang='en'):
    st = f' style="height:{h}px"' if h else ''
    rtl = ' dir="rtl" lang="fa"' if lang == 'fa' else ''
    return f'<div class="scr mini f4f x5f {cls}"{st}{rtl}><div class="aur top {lean}"><span class="aurl"></span></div>{R.status(lang)}{inner}</div>'


# ---------------- a · the bands redrawn ----------------
def dir_a():
    inner = (head() + reason()
             + q('What does it do?', '<div class="x5p">Builds strength in your legs and hips, the base for jumping and changing direction.</div>' + builds())
             + q('How does it help on court?', court())
             + q('Where will I feel it?', body(140) + feel())
             + q('Too hard? Too easy? Other kit?', swaps_table()))
    return frame(inner, 'x5-a', h=760)


# ---------------- b · one page, three tabs ----------------
def hero():
    return (f'<div class="x5hero k-str"><span class="x5play">{R.ic("play", 22)}</span><span class="x5dur">0:42</span>'
            f'<span class="f4ib wh x5bk">{R.ic("back", 18)}</span></div>')


def tabs(active):
    names = [('how', 'How'), ('why', 'Why'), ('hist', 'History')]
    return '<div class="x5tabs">' + ''.join(f'<span class="{"on" if k == active else ""}">{n}</span>' for k, n in names) + '</div>'


def title_b():
    return f'<div class="x5title b"><span class="chip k-str">{R.ic("str", 13)}Squat</span><h3>Barbell Back Squat</h3></div>'


def tab_why():
    return (reason()
            + q('What does it do?', '<div class="x5p">Builds strength in your legs and hips, the base for jumping and changing direction.</div>' + builds())
            + q('On court', court(), 'x5court-card')
            + q('Where will I feel it?', '<div class="x5bodyrow">' + body(118) + '</div>' + feel())
            + q('Swap it', swaps_tiles()))


def tab_how():
    steps = ['Set the bar on your upper back, hands just outside your shoulders.', 'Feet shoulder width, toes turned out a little.',
             'Sit down and back until your hips are just below your knees.', 'Drive up through your whole foot.']
    st = ''.join(f'<li><i>{i}</i><span>{t}</span></li>' for i, t in enumerate(steps[:3], 1))
    need = ''.join(f'<span class="x5need">{n}</span>' for n in ['Barbell', 'Rack', 'Plates'])
    return (f'<div class="x5needs"><small>You need</small>{need}</div>'
            + q('Steps', f'<ol class="x5steps">{st}</ol><span class="x5more">Show all 4 steps</span>')
            + q('Think about', f'<div class="x5cue ok">{R.ic("check", 14)}<span>Chest proud, bar over the middle of your foot.</span></div>'
                f'<div class="x5cue ok">{R.ic("check", 14)}<span>Feel your whole foot pressing the floor.</span></div>')
            + q('People get this wrong', '<div class="x5cue bad"><b>Knees cave in.</b><span>Push them out over your toes.</span></div>'))


def tab_hist():
    chart = ('<svg class="spark" viewBox="0 0 280 70" preserveAspectRatio="none">'
             '<path class="sa" d="M0 60 90 48 180 30 280 12V70H0z"/><polyline points="0,60 90,48 180,30 280,12"/><circle cx="276" cy="13" r="4.5"/></svg>')
    rows = [('Thu 4 Dec', '70 × 6 · 6 · 5', True), ('Mon 1 Dec', '67.5 × 6 · 6 · 6', False), ('Thu 27 Nov', '65 × 6 · 6 · 6', False),
            ('Mon 24 Nov', '62.5 × 6 · 6 · 6', False)]
    lst = ''.join(f'<div class="x5hl"><small>{d}</small><b>{v} kg</b>{I3.oc("trophy", 20) if pr else ""}</div>' for d, v, pr in rows)
    return (f'<div class="cd x5card gs k-str"><small class="x5sm">4 sessions · up from 62.5 to 70 kg</small>'
            f'<b class="bign">70 kg <em>× 6</em></b>{chart}</div><div class="cd x5card x5list">{lst}</div>')


def hero_small():
    """Amir left the video to me (2026-12-07): big only on How; on Why and History it shrinks to a thumbnail by the name."""
    return (f'<div class="aur top lean-str"><span class="aurl"></span></div>{R.status()}'
            f'<div class="x5mini"><span class="f4ib wh">{R.ic("back", 18)}</span>'
            f'<span class="x5thumb">{R.ic("play", 16)}<em>0:42</em></span>'
            f'<span class="x5mt"><span class="chip k-str">{R.ic("str", 13)}Squat</span><b>Barbell Back Squat</b></span></div>')


def dir_b(active='why'):
    body_ = {'why': tab_why, 'how': tab_how, 'hist': tab_hist}[active]()
    top = hero() + title_b() if active == 'how' else hero_small()
    inner = top + tabs(active) + body_
    return f'<div class="scr mini f4f x5f x5-b">{inner}</div>'


# ---------------- c · cards you swipe ----------------
def dir_c():
    card = (f'<div class="x5big"><small>3 of 6</small><h4>Where will I feel it?</h4>{body(210)}{feel()}</div>'
            f'<div class="x5peek"><small>4 of 6</small><h4>Swap it</h4></div>')
    dots = '<div class="x5dots">' + ''.join(f'<i class="{"on" if i == 2 else ""}"></i>' for i in range(6)) + '</div>'
    chips = '<div class="x5jump">' + ''.join(f'<span class="{"on" if i == 2 else ""}">{n}</span>'
                                            for i, n in enumerate(['Why', 'What', 'Feel', 'Swap', 'On court', 'History'])) + '</div>'
    inner = head() + chips + '<div class="x5deck">' + card + '</div>' + dots
    return frame(inner, 'x5-c', h=760)


def section(today):
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    shots = today or []
    strip = ('<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(
        f'<figure class="f4today"><img src="img/{f}" alt="" loading="lazy"><figcaption>{c}</figcaption></figure>' for f, c in shots) + '</div>') if shots else ''
    return ('<h2>۵. صفحه‌ی حرکت: انتخاب تو b</h2>'
            '<p class="ns">امروز سه جای جدا داره: ⓘ (صفحه‌ی «درباره»: چرا، چی کار می‌کنه، تو زمین، کجا حسش می‌کنی، آسون‌تر و سخت‌تر)، '
            'در «چطور انجامش بدم» (ویدیو، قدم‌ها، نکته‌ها) و در «سابقه‌ات». بدن همون نقشه‌ی عضله‌ی خود اپه، این بار به رنگ نوع تمرین.</p>'
            + strip + '<div class="three">'
            + opt('a · بندها، از نو', dir_a(), 'همون ترتیب امروز؛ هر سؤال یه کارت سفید با جوابش. حرف تو بالای صفحه، سیاه، با امضات.',
                  'هنوز یه صفحه‌ی بلنده؛ «چطور انجامش بدم» و «سابقه» جدا می‌مونن.')
            + opt('b · یه صفحه، سه تب', dir_b('why'),
                  'سه جای امروز می‌شن یکی: ویدیو بالا، زیرش «چطور · چرا · سابقه». هر در کارت همین صفحه رو سر تب خودش باز می‌کنه '
                  '(ⓘ ← چرا، «چطور انجامش بدم» ← چطور، «سابقه‌ات» ← سابقه). هر تب کوتاهه.',
                  'یه تغییر ساختاری. ویدیو رو به من سپردی: فقط توی «چطور» بزرگه؛ توی «چرا» و «سابقه» یه عکس کوچیک کنار اسمه که با یه لمس پخش می‌شه.', True)
            + opt('c · کارت‌های کشویی', dir_c(), 'هر بار فقط یه سؤال، بزرگ و پر از تصویر؛ مثل استوری.',
                  'چیزی که دنبالشن ممکنه کارت پنجم باشه؛ کشیدن پشت سر هم بین ست‌ها خسته‌کننده است.')
            + '</div>'
            '<div class="grid2 f4after"><div class="panel"><h3>b کامل: ویدیو فقط توی «چطور» بزرگه</h3>'
            '<p class="ns">چرا: کسی که «سابقه» رو باز کرده دنبال عدده و کسی که «چرا» رو باز کرده دنبال حرف تو؛ ویدیوی ۱۷۰ پیکسلی هر دو رو می‌بره زیر صفحه، بین دو ست. ویدیو هیچ‌وقت خودش پخش نمی‌شه، که اینترنت کسی بی‌خبر خرج نشه. «چطور»: لازم داری، قدم‌ها (بعد از سه تا تا می‌شه)، دو نکته‌ی درست، اشتباه رایج با نوار نارنجی. «سابقه»: نمودار و هر جلسه با وزنش؛ رکورد با جام کوچیک.</p>'
            f'<div class="f4pair">{dir_b("how")}{dir_b("hist")}</div></div>'
            '<div class="panel"><h3>چیزهایی که عوض نمی‌شن</h3><ul class="rules">'
            '<li>حرف تو («چرا این کار رو می‌کنم؟») فقط وقتی هست که خودت نوشتی؛ امضات و عکست پاش.</li>'
            '<li>سؤالی که جوابی نداره پرسیده نمی‌شه.</li>'
            '<li>قدم‌ها و نکته‌ها همون Spine ـن؛ نوشته‌شده‌ها دیگه عوض نمی‌شن.</li>'
            '<li>اسمی که هنوز تو اپ نیست: «هنوز تو اپ نیست».</li>'
            '<li>دکمه‌ی واتس‌اپ و اطلاعات ضربه روی این صفحه نیست.</li>'
            '<li>کادر «زیر ۱۶ سال · محدود» برای نوجوون‌ها می‌مونه، با همون نوار نارنجی.</li>'
            '<li>هر اسم آسون‌تر، سخت‌تر یا وسیله‌ی دیگه صفحه‌ی همون حرکت رو باز می‌کنه.</li>'
            '<li>از کتابخونه که باز بشه، «تو برنامه‌ی منه؟» پایینش میاد.</li>'
            '<li>کارت تمرین بسته هیچ سابقه‌ای نشون نمی‌ده؛ وزن دفعه‌ی قبل فقط توی خونه‌ی کیلو.</li>'
            '<li>توی فارسی همه‌چیز آینه می‌شه.</li></ul></div></div>')


CSS = '''
.x5f{background:var(--pg)}
.x5bm{display:block;margin:6px auto 2px;width:auto;max-width:100%}
#x5body .sf{fill:#F1EDF7}#x5body [data-g]{fill:#DCD8E6}
#x5body [data-l="1"]{fill:#7C83FF}#x5body [data-l="h"]{fill:#C9CCFF}
#x5body .ln{fill:#B9B4C8;stroke:#B9B4C8;stroke-width:1.2}#x5body .sil{fill:none;stroke:#B9B4C8;stroke-width:3;stroke-linejoin:round}
#x5body text{font:400 58px Barlow,sans-serif;letter-spacing:6px;fill:#9A95AA;text-anchor:middle}#x5body .ring{display:none}
.x5feel{font-size:12px;color:var(--sub);text-align:center;margin:4px 0 0;line-height:1.5}
.x5feel b{color:var(--ink);font-weight:600}
.x5feel i{display:inline-block;width:8px;height:8px;border-radius:50%;margin:0 3px 0 2px;vertical-align:middle}
.x5feel i.m{background:#7C83FF}.x5feel i.h{background:#C9CCFF}
.x5head{display:flex;margin:4px 0 4px}
.x5title{margin:2px 2px 12px}.x5title h3{font-size:24px;font-weight:600;margin:6px 0 0;line-height:1.1}
.x5why{background:var(--act);color:var(--acton);border-radius:20px;padding:12px 14px 12px;margin-bottom:10px}
.x5wq{display:flex;align-items:center;justify-content:space-between;gap:6px}.x5wq small{font-size:11.5px;opacity:.75}
.x5tag{font-size:11px;font-weight:600;padding:3px 9px;border-radius:99px;background:#FFA552;color:#17171C}
.x5rt{margin:6px 0 8px;font-size:14px;line-height:1.4}
.x5sig{display:flex;align-items:center;gap:7px}.x5sig em{font-family:'Brush Script MT',cursive;font-size:18px;font-style:italic}
.x5card{padding:12px 13px;margin-bottom:10px}
.x5card h4{font-size:13px;color:var(--sub);font-weight:600;margin:0 0 6px}
.x5p{font-size:13.5px;margin:0 0 10px;line-height:1.4}
.x5builds{display:flex;gap:8px}
.x5q{flex:1;display:flex;align-items:center;gap:8px;background:var(--p);border-radius:14px;padding:7px 8px 7px 6px;color:var(--t)}
.x5q b{flex:1;font-size:13px}
.x5court{display:flex;align-items:center;gap:10px}
.x5court svg{width:64px;flex:none;fill:#E6F5FF;stroke:#5CC2FF;stroke-width:1.6}
.x5ct{margin:0;font-size:13px;line-height:1.4}
.x5swaps{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.x5sc small{display:block;font-size:11px;color:var(--sub);margin-bottom:4px}
.x5ln{display:flex;align-items:center;justify-content:space-between;gap:2px;font-size:12px;font-weight:600;padding:5px 0;border-top:1px solid var(--hair)}
.x5ln .arr{width:18px;height:18px}
.x5stiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.x5st{display:flex;flex-direction:column;gap:1px;background:var(--pg);border-radius:14px;padding:9px 9px 8px}
.x5st small{font-size:10.5px;color:var(--sub)}.x5st b{font-size:13.5px}.x5st em{font-style:normal;font-size:11px;color:var(--sub)}
.x5hrow{display:flex;align-items:center;gap:10px;padding:10px 12px}.x5hrow span{flex:1}.x5hrow small{display:block;font-size:12px;color:var(--sub)}
.x5hero{position:relative;height:170px;margin:-12px -12px 0;background:linear-gradient(160deg,#ECEDFF,#C9CCFF 60%,#A9AEFF);display:grid;place-items:center}
.x5play{width:58px;height:58px;border-radius:50%;background:#fff;color:var(--ink);display:grid;place-items:center;box-shadow:0 8px 24px rgba(76,76,216,.25)}
.x5dur{position:absolute;right:12px;bottom:10px;font-size:11.5px;font-weight:600;background:rgba(255,255,255,.85);padding:3px 8px;border-radius:99px}
.x5bk{position:absolute;left:12px;top:12px}
.x5title.b{margin-top:12px}
.x5tabs{display:grid;grid-template-columns:repeat(3,1fr);background:#E9E9EF;border-radius:99px;padding:3px;margin:0 0 12px}
.x5tabs span{text-align:center;padding:7px 0;border-radius:99px;font-size:13px;font-weight:600;color:var(--sub)}
.x5tabs span.on{background:var(--cd);color:var(--ink);box-shadow:var(--sh)}
.x5bodyrow{display:flex;justify-content:center}
.x5needs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 2px 10px}.x5needs small{font-size:12px;color:var(--sub);margin-right:2px}
.x5need{font-size:12px;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--cd);box-shadow:var(--sh)}
.x5steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.x5steps li{display:flex;gap:9px;font-size:13px;line-height:1.35}
.x5steps i{flex:none;width:22px;height:22px;border-radius:50%;background:#ECEDFF;color:#5B5BFF;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700}
.x5more{display:block;margin-top:8px;font-size:12.5px;font-weight:600;text-decoration:underline}
.x5cue{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.35;padding:4px 0}
.x5cue.ok .iz{color:#0B6FD0;margin-top:2px}
.x5cue.bad{flex-direction:column;gap:2px;border-left:4px solid #FFA552;padding:2px 0 2px 10px}.x5cue.bad b{color:#B4460C}
.scr[dir=rtl] .x5cue.bad{border-left:0;border-right:4px solid #FFA552;padding:2px 10px 2px 0}
.x5sm{display:block;font-size:11.5px;color:var(--sub);margin-bottom:2px}
.x5list{padding:4px 13px}
.x5hl{display:flex;align-items:center;gap:8px;padding:9px 0}.x5hl+.x5hl{border-top:1px solid var(--hair)}
.x5hl small{width:76px;font-size:12px;color:var(--sub)}.x5hl b{flex:1;font-size:13.5px;font-weight:500}
.x5jump{display:flex;gap:6px;overflow:hidden;margin:0 0 10px}
.x5jump span{flex:none;font-size:12px;font-weight:600;padding:6px 11px;border-radius:99px;background:var(--cd);box-shadow:var(--sh);color:var(--sub)}
.x5jump span.on{background:var(--act);color:var(--acton)}
.x5deck{display:flex;gap:10px;margin:0 -12px 0 0;overflow:hidden}
.x5big{flex:none;width:250px;background:var(--cd);border-radius:24px;padding:14px;box-shadow:var(--sh)}
.x5big small,.x5peek small{font-size:11px;color:var(--sub)}.x5big h4,.x5peek h4{font-size:18px;margin:2px 0 4px}
.x5peek{flex:none;width:200px;background:var(--cd);border-radius:24px;padding:14px;box-shadow:var(--sh);opacity:.7}
.x5dots{display:flex;justify-content:center;gap:6px;margin:12px 0}.x5dots i{width:7px;height:7px;border-radius:50%;background:#D5D5DE}.x5dots i.on{width:20px;border-radius:5px;background:var(--ink)}
.x5-b{height:640px}
.x5mini{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
.x5thumb{position:relative;flex:none;width:62px;height:62px;border-radius:16px;background:linear-gradient(160deg,#ECEDFF,#C9CCFF 60%,#A9AEFF);display:grid;place-items:center;color:var(--ink)}
.x5thumb em{position:absolute;bottom:4px;right:4px;font-style:normal;font-size:9.5px;font-weight:700;background:rgba(255,255,255,.88);padding:1px 5px;border-radius:99px}
.x5mt{flex:1;min-width:0}.x5mt b{display:block;font-size:18px;font-weight:600;line-height:1.15;margin-top:4px}
.x5-b .x5card{margin-bottom:8px}
'''
