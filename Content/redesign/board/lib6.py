# Round 6 of the redesign board: the Library, three ways (2026-12-07).
# Real content from the live demo: the 44 sessions on 7 shelves, the 27 Playbook reads, 457 exercises.
# Nothing generated: a shelf card's "picture" is its kind's pastel tint with the little object on it.
import icons3 as I3

R = None  # round2, set in page()

SEARCH = ('<svg class="i iz" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">'
          '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/>'
          '<path d="M15.5 15.5 20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')

# id: (name, minutes, kit, kind, object)
W = {
    'fbp': ('Full-Body Power', '50 min', 'Barbell', 'str', 'kettlebell'),
    'arm': ('Serve Armour', '40 min', 'Dumbbells', 'str', 'kettlebell'),
    'band': ('Banded Lower Burner', '40 min', 'Bands', 'str', 'kettlebell'),
    'eng': ('Engine Builder', '35 min', 'Bike', 'cond', 'flame'),
    'roll': ('Rolling Start', '15 min', 'No kit', 'cond', 'flame'),
    'floor': ('Floor Engine', '20 min', 'No kit', 'cond', 'flame'),
    'twu': ('Tennis Warm-Up Routine', '15 min', 'No kit', 'pow', 'sneaker'),
    'fss': ('First-Step Speed', '25 min', 'Court', 'pow', 'sneaker'),
    'cut': ('Cut & Recover', '25 min', 'Court', 'pow', 'sneaker'),
    'turn': ('Turnaround', '10 min', 'No kit', 'recov', 'lotus'),
    'fw': ('Final Whistle', '18 min', 'No kit', 'habit', 'wind'),
    'lo': ('Lights Out', '10 min', 'No kit', 'habit', 'moon'),
    'spine': ('Steady Spine', '30 min', 'No kit', 'cond', 'heart'),
    'racket': ('Racket Arm', '12 min', 'Roller', 'cond', 'heart'),
}
# Playbook reads: (title, plain line from the article's own seoTitle, minutes)
A = {
    'twu': ('The Tennis Warm-Up', '4 steps in 10 to 15 minutes', '5 min'),
    'mat': ('Match Again Tomorrow', 'Recovery between matches', '5 min'),
    'sore': ('Sore or Hurt', 'Soreness or injury? Red flags', '5 min'),
    'pick': ('Pick Your Weight', 'How to choose the right weight', '6 min'),
    'feel': ('Train By Feel', 'Training on your period', '5 min'),
    'spurt': ('Spurt Season', 'Training through a growth spurt', '5 min'),
    'edge': ('Keep Your Edge', 'Strength training in a match week', '5 min'),
    'sleep': ('Sleep Is Training', 'How much sleep do you need?', '5 min'),
}


def wcard(i):
    n, m, kit, k, o = W[i]
    return (f'<div class="cd tap l6c k-{k}"><span class="l6p">{I3.oc(o, 40)}</span>'
            f'<span class="l6b"><b>{n}</b><small>{m} · {kit}</small></span></div>')


def acard(i):
    t, line, m = A[i]
    return (f'<div class="tap l6c l6a"><span class="l6ak">Read · {m}</span>'
            f'<span class="l6b"><b>{t}</b><small>{line}</small></span><span class="av inv sm">AA</span></div>')


def shelf(title, items, n=None, more=True):
    cnt = f'<small>{n}</small>' if n else ''
    al = '<em>All</em>' if more else ''
    cards = ''.join(acard(x[2:]) if x.startswith('a:') else wcard(x) for x in items)
    return f'<div class="l6sh"><b>{title}</b>{cnt}{al}</div><div class="l6row">{cards}</div>'


def head():
    return ('<div class="hdr l6hdr"><div><h2>Library</h2></div><span class="av">AA</span></div>')


def search(ph='Workouts, reads, exercises'):
    return f'<div class="cd l6s">{SEARCH}<span>{ph}</span></div>'


def frame(inner, cls=''):
    return (f'<div class="scr mini f4f l6f {cls}"><div class="aur top lean-habit"><span class="aurl"></span></div>'
            f'{R.status()}{inner}{R.tabbar(2)}</div>')


# ---------------- a · three tabs, redrawn ----------------
def dir_a():
    seg = ('<div class="x5tabs l6seg"><span class="on">Workouts <i>44</i></span><span>Reads <i>27</i></span>'
           '<span>Exercises <i>457</i></span></div>')
    inner = (head() + seg + shelf('Strength', ['fbp', 'arm', 'band'], '5')
             + shelf('On court', ['twu', 'fss', 'cut'], '8') + shelf('Conditioning', ['eng', 'roll', 'floor'], '7'))
    return frame(inner, 'l6-a')


# ---------------- b · by the moment ----------------
def now_card():
    return (f'<div class="cd tap l6now k-recov">{I3.oc("lotus", 36)}<span><small>Sore today</small>'
            f'<b>Day After</b><em>15 min · no kit · keep moving, tonight or tomorrow</em></span>{R.chev()}</div>')


def dir_b():
    inner = (head() + search() + now_card()
             + shelf('Before you play', ['twu', 'a:twu', 'roll'])
             + shelf('Between matches', ['turn', 'a:mat', 'fw'])
             + shelf('Something hurts', ['spine', 'a:sore', 'racket']))
    return frame(inner, 'l6-b')


# ---------------- c · tiles and search ----------------
TILES = [('Strength', '5 workouts', 'str', 'kettlebell'), ('Conditioning', '7 workouts', 'cond', 'flame'),
         ('On court', '8 workouts', 'pow', 'sneaker'), ('Mobility', '7 workouts', 'recov', 'roller'),
         ('Recovery', '7 workouts', 'recov', 'lotus'), ('Breath', '3 workouts', 'habit', 'wind'),
         ('Care', '7 workouts', 'cond', 'heart'), ('Every exercise', '457', '', 'bolt')]


def dir_c():
    reads = (f'<div class="tap l6rd"><span><small>From me</small><b>27 reads</b><em>Latest: The Practice Ladder</em></span>'
             f'<span class="av inv">AA</span></div>')
    tiles = ''.join(f'<div class="l6t{" k-" + k if k else " l6tw"}">{I3.oc(o, 34)}<b>{n}</b><small>{c}</small></div>'
                    for n, c, k, o in TILES)
    inner = head() + search() + reads + f'<div class="l6grid">{tiles}</div>'
    return frame(inner, 'l6-c')


# ---------------- what follows from the picks already made ----------------
def workout_page():
    hero = (f'<div class="l6wh k-str">{I3.oc("kettlebell", 64)}<span class="f4ib wh l6bk">{R.ic("back", 18)}</span></div>')
    title = (f'<div class="l6wt"><span class="chip k-str">{R.ic("str", 13)}Strength</span><h3>Full-Body Power</h3>'
             f'<small>50 min · barbell · legs, jumps and back</small></div>')
    why = ('<div class="cnote"><span class="av inv sm">AA</span><div>Built around the back squat, jumps first while you are fresh. '
           'Heavy enough to matter, light enough to keep your week.</div></div>')
    safe = (f'<div class="cd tap l6safe"><span><b>Before you start</b><small>3 checks for this session</small></span>{R.chev()}</div>'
            f'<div class="l6stop">When to stop: the same for every session ›</div>')
    start = '<div class="l6go">Start</div>'
    cards = (R.ex_closed(1, 'Countermovement Jump', '4 × 3 · rest 1 min', 'pow')
             + R.ex_closed(2, 'Barbell Back Squat', '4 × 5 · effort 7–8 · rest 3 min', 'str'))
    return f'<div class="scr mini f4f l6f l6wp">{hero}{title}{why}{safe}{start}{cards}</div>'


def read_rows():
    rows = ''.join(f'<div class="l6rr"><span class="l6rt k-{k}">{I3.oc(o, 26)}</span><span><b>{A[i][0]}</b>'
                   f'<small>{A[i][1]} · {A[i][2]}</small></span></div>'
                   for i, k, o in [('feel', 'cond', 'heart'), ('spurt', 'pow', 'sneaker'), ('pick', 'str', 'kettlebell'),
                                   ('edge', 'pow', 'sneaker'), ('sleep', 'habit', 'moon')])
    return f'<div class="scr mini l6mini"><div class="sl">Recovery · 9 reads</div><div class="cd l6rl">{rows}</div></div>'


def ex_rows():
    def row(name, pat, kit, plan):
        tick = f'<span class="l6in">{R.ic("check", 12)}In your plan</span>' if plan else ''
        return (f'<div class="l6xr"><span><b>{name}</b><small><span class="chip k-str">{pat}</span> {kit}</small></span>'
                f'{tick}{R.chev()}</div>')
    today = ('<div class="l6old"><small>Today</small><b>Barbell Back Squat</b><span>GYM</span><span>KNEE</span>'
             '<span>HIP &amp; GROIN</span><span>LOW BACK</span><span class="g">IN YOUR PLAN</span></div>')
    rows = (row('Barbell Back Squat', 'Squat', 'gym', True) + row('Barbell Hip Thrust', 'Hinge', 'gym', True)
            + row('Goblet Squat', 'Squat', 'one dumbbell', False))
    return f'<div class="scr mini l6mini">{today}<div class="sl">After</div><div class="cd l6rl">{rows}</div></div>'


def section():
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">پیشنهاد من</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    shots = [("lib-sessions.webp", "جلسه‌ها"), ("lib-workout.webp", "یه جلسه، باز"), ("lib-playbook.webp", "Playbook"), ("lib-exercises.webp", "حرکت‌ها")]
    strip = ('<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(
        f'<figure class="f4today"><img src="img/{f}" alt="" loading="lazy"><figcaption>{c}</figcaption></figure>' for f, c in shots) + '</div>')
    return ('<h2>۳. کتابخونه: سه راه</h2>'
            '<p class="ns">امروز سه تب داره: ۴۴ جلسه روی ۷ قفسه، ۲۷ مقاله‌ی Playbook، و ۴۵۷ حرکت. هر سه راه همون محتوا رو نشون می‌ده؛ '
            'فرقشون اینه که ورزشکار از کجا شروع کنه. قفسه‌ها کارت‌های عکس‌دار کشویی‌ان، مثل «روزهای دیگه»ی خانه. '
            'مقاله‌ها کارت مشکی‌ان، چون حرف خود تو ـن.</p>'
            + strip + '<div class="three">'
            + opt('a · سه تب، از نو', dir_a(), 'آشنا: همون سه تب امروز. هر قفسه یه ردیف کارت عکس‌دار که کنار می‌لغزه، پس صفحه کوتاه‌تر می‌شه.',
                  'هنوز باید بدونی دنبال «جلسه»ای یا «مقاله» یا «حرکت»؛ مقاله و جلسه‌ی یه موضوع (مثلاً گرم کردن) سه تب از هم دورن.')
            + opt('b · بر اساس لحظه', dir_b(),
                  'از سؤال بازیکن شروع می‌کنه، نه از نوع محتوا: «قبل از بازی»، «بین دو مسابقه»، «یه جام درد می‌کنه». '
                  'هر قفسه جلسه و مقاله‌ی همون لحظه رو کنار هم داره. یه جستجو برای هر سه. کارت «امروز کوفته‌ای» که الان فقط ته جلسه میاد، بالای کتابخونه هم دیده می‌شه.',
                  'هر جلسه و مقاله باید یه یا دو «لحظه» بگیره (یه بار کار، من انجامش می‌دم). یه جلسه ممکنه توی دو قفسه بیاد. لیست ۴۵۷ حرکت می‌ره پشت جستجو و یه ردیف «همه‌ی حرکت‌ها».', True)
            + opt('c · کاشی‌ها و جستجو', dir_c(), 'کوتاه‌ترین و رنگی‌ترین: همه‌چیز توی یه صفحه، بدون اسکرول. شبیه صفحه‌ی «مرور» اپ‌های موسیقی.',
                  'صفحه‌ی اول هیچ جلسه‌ای نشون نمی‌ده؛ همه‌چیز یه لمس دورتره. قفسه‌ها هنوز بر اساس نوع‌ان، نه لحظه.')
            + '</div>'
            '<div class="grid2 f4after"><div class="panel"><h3>از انتخاب‌های قبلیت میاد، سؤال نیست</h3>'
            '<p class="ns">صفحه‌ی هر جلسه همون صفحه‌ی روز تمرینه که انتخاب کردی: عکس بالا، دکمه‌ی مشکی، کارت‌های حلقه‌دار. '
            '«چرا این جلسه» اول میاد، با صدای تو (مشکی). هشدارها یه ردیف تاشو می‌شن (پایین‌تر، توی «چیزهایی که دیدم»، دلیلش هست).</p>'
            f'<div class="f4pair">{workout_page()}</div></div>'
            '<div class="panel"><h3>ردیف مقاله و ردیف حرکت</h3>'
            '<p class="ns">زیر اسم هر مقاله یه خط ساده که بگه درباره‌ی چیه. این خط همین الان توی فایل هر مقاله هست (اسم ساده‌اش برای گوگل)؛ '
            'نوشتن تازه لازم نداره. فارسی‌ها خودشون ساده‌ان. توی لیست حرکت‌ها، به‌جای برچسب مفصل‌ها، نوع حرکت و وسیله.</p>'
            f'<div class="f4pair">{read_rows()}{ex_rows()}</div></div></div>')


CSS = '''
.l6f{height:640px}
.scr.l6f>.tb{position:absolute;left:10px;right:10px;bottom:10px;margin:0;z-index:5}
.l6wp .cnote div{font-size:12.5px;line-height:1.4}
.l6hdr{margin:2px 2px 10px}.l6hdr h2{font-size:26px;font-weight:600}
.l6s{display:flex;align-items:center;gap:8px;padding:11px 14px;margin:0 0 12px;color:var(--sub);font-size:13.5px;border-radius:99px}
.l6seg{margin-bottom:6px}.l6seg span{font-size:12.5px}.l6seg i{font-style:normal;font-weight:500;color:var(--sub);font-size:11px}
.l6sh{display:flex;align-items:baseline;gap:6px;margin:12px 3px 7px}.l6sh b{font-size:15px;font-weight:600}
.l6sh small{font-size:12px;color:var(--sub)}.l6sh em{margin-left:auto;font-style:normal;font-size:12.5px;font-weight:600;color:var(--sub)}
.scr[dir=rtl] .l6sh em{margin-left:0;margin-right:auto}
.l6row{display:flex;gap:9px;overflow:hidden;margin:0 -12px;padding:2px 12px 4px}
.l6c{flex:none;width:128px;overflow:hidden;display:flex;flex-direction:column}
.l6p{display:grid;place-items:center;height:78px;background:var(--p)}
.l6b{display:flex;flex-direction:column;gap:2px;padding:8px 10px 10px}.l6b b{font-size:13px;font-weight:600;line-height:1.2}
.l6b small{font-size:11px;color:var(--sub);line-height:1.3}
.l6a{position:relative;background:var(--act);color:var(--acton);border-radius:20px;box-shadow:var(--sh)}
.l6a .l6ak{display:block;padding:12px 10px 0;font-size:11px;font-weight:600;opacity:.7;height:66px}
.l6a .l6b small{color:inherit;opacity:.72}
.l6a .av{position:absolute;top:10px;right:10px}
.l6now{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--p);box-shadow:none}
.l6now>span:not(.arr){flex:1;display:flex;flex-direction:column;gap:1px}.l6now small{font-size:11px;font-weight:600;color:var(--t)}
.l6now b{font-size:14.5px}.l6now em{font-style:normal;font-size:11.5px;color:var(--sub)}
.l6rd{display:flex;align-items:center;gap:10px;background:var(--act);color:var(--acton);border-radius:20px;padding:12px 14px;margin-bottom:9px}
.l6rd>span:first-child{flex:1;display:flex;flex-direction:column;gap:1px}.l6rd small{font-size:11px;opacity:.7}.l6rd b{font-size:16px}
.l6rd em{font-style:normal;font-size:11.5px;opacity:.75}
.l6grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.l6t{display:grid;grid-template-columns:34px 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;background:var(--p);border-radius:18px;padding:10px 10px}
.l6t .io{grid-row:1/3}.l6t b{font-size:13.5px;font-weight:600;line-height:1.2}.l6t small{font-size:11px;color:var(--sub);line-height:1.2}
.l6tw{background:var(--cd);box-shadow:var(--sh)}
.l6wp{height:auto;padding-bottom:14px}
.l6wh{position:relative;height:150px;margin:-12px -12px 0;background:linear-gradient(160deg,#ECEDFF,#C9CCFF 60%,#A9AEFF);display:grid;place-items:center}
.l6bk{position:absolute;left:12px;top:12px}
.l6wt{margin:12px 2px 10px}.l6wt h3{font-size:24px;font-weight:600;margin:6px 0 2px;line-height:1.1}.l6wt small{font-size:12.5px;color:var(--sub)}
.l6wp .cnote{margin-bottom:9px}
.l6safe{display:flex;align-items:center;gap:8px;padding:10px 12px;border-left:4px solid #FFA552}
.scr[dir=rtl] .l6safe{border-left:0;border-right:4px solid #FFA552}
.l6safe>span:first-child{flex:1;display:flex;flex-direction:column}.l6safe b{font-size:13.5px}.l6safe small{font-size:11.5px;color:var(--sub)}
.l6stop{font-size:12px;color:var(--sub);margin:7px 4px 10px;text-decoration:underline}
.l6go{background:var(--act);color:var(--acton);border-radius:99px;text-align:center;font-weight:600;font-size:15px;padding:12px;margin:0 0 12px}
.l6mini{padding:12px}
.l6rl{padding:2px 12px}
.l6rr{display:flex;align-items:center;gap:10px;padding:9px 0}.l6rr+.l6rr{border-top:1px solid var(--hair)}
.l6rr>span:last-child{display:flex;flex-direction:column;gap:1px}.l6rr b{font-size:13.5px;font-weight:600}.l6rr small{font-size:11.5px;color:var(--sub)}
.l6rt{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--p)}
.l6xr{display:flex;align-items:center;gap:8px;padding:10px 0}.l6xr+.l6xr{border-top:1px solid var(--hair)}
.l6xr>span:first-child{flex:1;display:flex;flex-direction:column;gap:3px}.l6xr b{font-size:13.5px;font-weight:600}
.l6xr small{font-size:11.5px;color:var(--sub)}
.l6in{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:600;color:#0B6FD0}
.l6old{background:#EDEDF2;border-radius:16px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.l6old small{width:100%;font-size:11px;color:var(--sub)}.l6old b{width:100%;font-size:13.5px;margin-bottom:2px}
.l6old span{font-size:9.5px;font-weight:700;letter-spacing:.04em;border:1px solid #C9CAD3;border-radius:99px;padding:2px 6px;color:#5F636E}
.l6old span.g{border-color:#7C83FF;color:#5B5BFF}
'''
