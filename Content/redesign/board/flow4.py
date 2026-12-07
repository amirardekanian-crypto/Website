"""Round 4: the session flow, three pieces x three directions, look only.

1 during the session (the bar with the clock, Pause, the menu; logging a set)
2 the rest timer
3 the finish (rate, note, Done) and what comes after Done
R is round2's module, set by round2 before any frame is drawn.
"""
import icons3 as I3

R = None
PAUSE = '<svg class="i" viewBox="0 0 24 24" width="{s}" height="{s}" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor"/></svg>'
SOUND = ('<svg class="i iz" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>'
         '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>')
MINI = '<svg class="i iz" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>'
CLOSE = '<svg class="i iz" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>'
MORE = '<svg class="i" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>'


def pause(s=16):
    return PAUSE.format(s=s)


def ring(size, frac, stroke, k='str', inner='', cls=''):
    r = (size - stroke) / 2
    C = 2 * 3.14159 * r
    c = size / 2
    fill = (f'<circle class="rf" cx="{c}" cy="{c}" r="{r:.1f}" stroke-width="{stroke}" stroke-dasharray="{C * frac:.1f} {C:.1f}" '
            f'transform="rotate(-90 {c} {c})"/>') if frac > 0 else ''
    return (f'<span class="f4ring k-{k} {cls}" style="width:{size}px;height:{size}px"><svg viewBox="0 0 {size} {size}">'
            f'<circle class="rt" cx="{c}" cy="{c}" r="{r:.1f}" stroke-width="{stroke}"/>{fill}</svg><span class="f4ri">{inner}</span></span>')


def day_bits(closed_next=True):
    out = R.block_head('Primary', 'str', '2 exercises') + R.ex_open('b')
    if closed_next:
        out += R.ex_closed(2, 'Dumbbell Romanian Deadlift', '4 × 10 · Effort 8/10', 'str', 'b')
    return out


def frame(inner, cls='', lean='lean-str', lang='en'):
    rtl = ' dir="rtl" lang="fa"' if lang == 'fa' else ''
    return f'<div class="scr mini f4f {cls}"{rtl}><div class="aur top {lean}"><span class="aurl"></span></div>{R.status(lang)}{inner}</div>'


# ---------------- 1 · during the session ----------------
def prog(frac):
    return f'<i class="f4prog"><b style="width:{frac * 100:.0f}%"></b></i>'


def during(v):
    if v == 'a':
        bar = (f'<div class="f4bar"><span class="f4ib">{R.ic("back", 18)}</span><span class="f4clk">24:18</span>'
               f'<span class="f4pp">{pause(13)}Pause</span><span class="f4ib">{MORE}</span>{prog(.31)}</div>')
        return frame(bar + day_bits(), 'f4-a1')
    if v == 'b':
        top = (f'<div class="f4top"><span class="f4ib wh">{R.ic("back", 18)}</span>'
               f'<span class="f4tt"><small>Day 1</small><b>The Squat Is Back</b></span></div>')
        dock = (f'<div class="f4dock"><span class="f4clk">24:18</span><span class="f4dt"><b>5 of 16 sets</b>{prog(.31)}</span>'
                f'<span class="f4db">{pause(14)}</span><span class="f4db" title="Rest">{I3.ct("timer", 19)}</span><span class="f4db">{MORE}</span></div>')
        return frame(top + day_bits() + dock, 'f4-b1')
    head = (f'<div class="f4rh cd">{ring(66, .31, 6, "str", "<b>5</b><small>of 16</small>")}'
            f'<span class="f4rt"><small>Sets done</small><b class="f4clk">24:18</b></span>'
            f'<span class="f4ib round">{pause(14)}</span><span class="f4ib round">{MORE}</span></div>')
    return frame(head + day_bits(), 'f4-c1')


# ---------------- 2 · the rest timer ----------------
GAMES = [('Split Step', 'cond'), ('Off the Glass', 'pow'), ('Between Sets', 'habit'), ('The Lob', 'str')]


def games(compact=False):
    if compact:
        dots = ''.join(f'<i class="k-{k}"></i>' for n, k in GAMES)
        return f'<div class="f4gdoor"><span class="f4dots">{dots}</span>Play while you rest</div>'
    g = ''.join(f'<span class="f4g k-{k}"><i></i>{n}</span>' for n, k in GAMES)
    return f'<div class="f4games"><small>Play while you rest</small><div>{g}</div></div>'


def rest_next():
    return '<div class="f4next"><small>Next</small><b>Barbell Back Squat · set 3 of 4</b><span>8 reps</span></div>'


def rest_btns():
    return f'<div class="f4btns"><span class="pp">{pause(14)}Pause</span><span>+15s</span><span>Reset</span></div>'


def rest(v):
    if v == 'a':
        top = (f'<div class="f4rtop"><span class="f4ib round">{SOUND}</span><span class="f4sp"><small>Rest</small><b>Barbell Back Squat</b></span>'
               f'<span class="f4ib round">{MINI}</span><span class="f4ib round">{CLOSE}</span></div>')
        big = ring(210, .68, 12, 'str', '<b class="f4big">1:42</b><small>of 2:30</small>', 'f4-bigr')
        return frame(top + big + rest_next() + rest_btns() + games(), 'f4-a2 f4full')
    if v == 'b':
        sheet = (f'<div class="f4sheet"><i class="f4grab"></i><div class="f4srow">'
                 f'{ring(104, .68, 9, "str", "<b class=f4mid>1:42</b>")}'
                 f'<span class="f4sr"><small>Rest · of 2:30</small>{rest_next()}</span></div>{rest_btns()}{games(True)}'
                 f'<p class="f4hint">{MINI}Swipe down to keep training. The time keeps going.</p></div>')
        return frame(day_bits(False) + '<div class="f4dim"></div>' + sheet, 'f4-b2')
    dock = (f'<div class="f4dock rest k-str"><i class="f4drain" style="width:68%"></i><span class="f4clk">1:42</span>'
            f'<span class="f4dt"><b>Rest</b><small>Next: set 3 of 4</small></span><span class="f4db lt">+15</span><span class="f4db lt">{CLOSE}</span></div>')
    top = (f'<div class="f4top"><span class="f4ib wh">{R.ic("back", 18)}</span>'
           f'<span class="f4tt"><small>Day 1</small><b>The Squat Is Back</b></span></div>')
    return frame(top + day_bits() + dock, 'f4-c2')


# ---------------- 3 · the finish ----------------
KEYC = ['habit', 'habit', 'str', 'str', 'recov', 'recov', 'cond', 'cond', 'pow', 'pow']


def keys(sel=7, big=False, lang='en'):
    d = (lambda n: str(n)) if lang == 'en' else (lambda n: R.fa(str(n)))
    ks = ''.join(f'<span class="f4k k-{KEYC[n - 1]}{" on" if n == sel else ""}">{d(n)}</span>' for n in range(1, 11))
    lab = ('<span>1 = very easy</span><span>10 = maximum effort</span>' if lang == 'en'
           else '<span>۱ = خیلی راحت</span><span>۱۰ = بیشترین شدت</span>')
    return f'<div class="f4keys{" big" if big else ""}">{ks}</div><div class="f4kl">{lab}</div>'


def note_box(lang='en'):
    t = 'How it went, anything that felt off…' if lang == 'en' else 'چطور گذشت، چیزی که حس خوبی نداشت…'
    return f'<div class="f4note">{t}</div>'


def done_btn(lang='en'):
    t = 'Done · send to coach' if lang == 'en' else 'تمام · برای مربی بفرست'
    return f'<span class="f4done">{t}{R.ic("check", 16)}</span>'


def earn():
    return (f'<div class="f4earn"><b>+120 XP</b><span>{I3.oc("medal", 22)}Paper Trail 10 of 10 · bronze</span>'
            f'<span>{I3.oc("calendar", 22)}Century 24 of 25</span></div>')


def finish(v, lang='en'):
    en = lang == 'en'
    if v == 'a':
        card = (f'<div class="cd f4fin">'
                f'<div class="f4fh">{ring(54, 1, 5, "str", R.ic("check", 20), "full")}<span><b>All done with Day 1</b><small>16 of 16 sets · 52 min</small></span></div>'
                f'<div class="f4q">How hard was that session?</div>{keys()}{note_box()}{earn()}{done_btn()}</div>')
        tail = R.ex_closed(4, 'Standing Machine Calf Raise', '4 × 12 · Effort 8/10', 'str', 'b', done=True)
        return frame(tail + card, 'f4-a3')
    tiles = [('timer', '52', 'min' if en else 'دقیقه'), ('check', '16/16' if en else '۱۶/۱۶', 'sets' if en else 'ست'),
             ('kettlebell', '3,840' if en else '۳٬۸۴۰', 'kg lifted' if en else 'کیلو جابه‌جا شد'),
             ('trophy', '1' if en else '۱', 'record' if en else 'رکورد')]
    if not en:
        tiles[0] = ('timer', '۵۲', 'دقیقه')

    def tile(i, n, l):
        icon = I3.oc(i, 30) if i in I3.OBJ else f'<span class="f4ti">{I3.ct(i, 18)}</span>'
        return f'<span class="f4tile">{icon}<b>{n}</b><small>{l}</small></span>'
    stats = '<div class="f4tiles">' + ''.join(tile(*t) for t in tiles) + '</div>'
    if v == 'b':
        hero = (f'<div class="f4hero">{R.pic("str", "", "", True)}<span class="f4bigtick">{R.ic("check", 30)}</span></div>'
                f'<div class="f4ht"><small>{"The Squat Is Back" if en else "<bdi>The Squat Is Back</bdi>"}</small>'
                f'<h3>{"Day 1 done" if en else "روز ۱ تموم شد"}</h3></div>')
        q = 'How hard was that session?' if en else 'اون جلسه چقدر سخت بود؟'
        body = f'<div class="f4fb">{stats}<div class="f4q">{q}</div>{keys(7, False, lang)}{note_box(lang)}{done_btn(lang)}</div>'
        rtl = ' dir="rtl" lang="fa"' if not en else ''
        return f'<div class="scr mini f4f f4-b3"{rtl}>{hero}{body}</div>'
    back = (f'<div class="f4ht f4top2"><h3>Day 1 done</h3><small>The Squat Is Back</small></div>{stats}'
            + '<div class="f4dim"></div>')
    sheet = (f'<div class="f4sheet tall"><i class="f4grab"></i><div class="f4q big">How hard was that session?</div>'
             f'{keys(7, True)}<p class="f4pick"><b>7</b> of 10</p><span class="f4link">{I3.ct("note", 16)}Add a note for Amir</span>{done_btn()}</div>')
    return frame(back + sheet, 'f4-c3')


def after():
    inner = (f'<div class="f4ht f4top2"><h3>Day 1 done</h3><small>Session duration 52:10</small></div>'
             f'<div class="f4sent">{R.ic("check", 15)}With your coach · 10:12</div>'
             f'<div class="cd f4bands"><div class="f4band">{I3.oc("medal", 40)}<span><small>New</small><b>Paper Trail · bronze</b></span><span class="f4share">Share</span></div>'
             f'<div class="f4band">{I3.oc("calendar", 40)}<span><small>Century</small><b>24 of 25 sessions</b><i class="f4prog k-str"><b style="width:96%"></b></i></span></div></div>'
             f'<div class="cd f4rate"><small>Session effort</small><b>7 of 10</b><span class="f4edit">Change</span></div>'
             f'<p class="f4reset">Reset session</p>')
    return frame(inner, 'f4-after', 'lean-recov')


def today_thumb(src, cap):
    return f'<figure class="f4today"><img src="img/{src}" alt="" loading="lazy"><figcaption>{cap}</figcaption></figure>'


def section(today):
    """today: dict piece -> list of (file, caption) screenshots of the live app, may be empty."""
    def opt(title, body, pro, con, rec=False):
        badge = '<span class="badge">پیشنهاد من</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'

    def strip(piece):
        shots = today.get(piece) or []
        if not shots:
            return ''
        return '<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(today_thumb(f, c) for f, c in shots) + '</div>'

    s1 = ('<h3 class="f4h">۱ · وسط جلسه: ساعت، مکث، منو</h3>'
          '<p class="ns">امروز یه نوار سبز بالای صفحه است: برگشت، ساعت، مکث، و ⋯ (مکث، راهنما، از نو، زودتر تموم کن، از امیر بپرس). یه خط نازک زیرش با هر ست پر می‌شه. نوار پایین تو جلسه پنهون می‌شه.</p>'
          + strip('during') + '<div class="three">'
          + opt('a · نوار سفید بالا', during('a'), 'کمترین تغییر؛ همون جا که الان هست، فقط سفید و سبک.', 'ساعت و دکمه‌ها بالای صفحه‌ان، دور از شست.')
          + opt('b · نوار پایین، جای نوار تب‌ها', during('b'), 'زیر شست. ساعت، ست‌ها و دکمه‌ی استراحت یه جا. بالای صفحه برای هاله و اسم روز آزاد می‌مونه. استراحتِ کوچیک‌شده هم همین‌جا میاد.', 'یه چیز تازه که باید یاد بگیرن؛ روی آیفون باید از نوار خونه‌ی گوشی فاصله بگیره.', True)
          + opt('c · حلقه‌ی بزرگ بالا', during('c'), 'پیشرفت جلسه با یه نگاه؛ همون حلقه‌ی کارت تمرین، بزرگ‌تر.', 'جا می‌گیره؛ با اسکرول باید کوچیک بشه، وگرنه کارت‌ها پایین می‌رن.')
          + '</div>')
    s2 = ('<h3 class="f4h">۲ · تایمر استراحت</h3>'
          '<p class="ns">امروز یه صفحه‌ی کامل سبزه: صدا، کوچیک‌کردن، ✕، مکث، ‎+15s‎، از نو، و «تو استراحت بازی کن» با چهار بازی. کوچیک‌شده‌اش یه نوار سبز پایین صفحه است. با «راهنما» صفحه‌ی استراحت جای ثبت ست هم هست (اونجا کوچیک‌کردن نداره، همین‌طور می‌مونه).</p>'
          + strip('rest') + '<div class="three">'
          + opt('a · تمام صفحه', rest('a'), 'بزرگ‌ترین عدد، از دور خونده می‌شه؛ نزدیک‌ترین به امروز.', 'کارت و ست‌ها پنهون می‌شن؛ برای دیدنشون باید ببندیش یا کوچیکش کنی.')
          + opt('b · نیم‌صفحه از پایین', rest('b'), 'کارت تمرین بالاش دیده می‌شه؛ با کشیدن به پایین می‌ره توی نوار پایین و زمان ادامه داره. با «راهنما» همین نیم‌صفحه بالا میاد و ثبت ست توشه.', 'عدد کوچیک‌تر از تمام صفحه است.', True)
          + opt('c · فقط توی نوار پایین', rest('c'), 'هیچ چیزی جلوی کارت رو نمی‌گیره؛ نوار با زمان خالی می‌شه.', 'خیلی کوچیکه؛ بازی‌ها و دکمه‌ها جا نمی‌شن مگه بازش کنی.')
          + '</div>')
    s3 = ('<h3 class="f4h">۳ · آخر جلسه: امتیاز، یادداشت، تمام</h3>'
          '<p class="ns">امروز یه کارت ته روزه: «همه انجام شد»، ده دکمه برای شدت جلسه (بدون اون «تمام» کار نمی‌کنه، چون بار تمرین از همین درمیاد)، یادداشت، امتیاز و نشان‌ها، و «تمام · برای مربی بفرست». ده دکمه از آبی (راحت) تا نارنجی (سخت) رنگ گرفتن؛ انتخاب‌شده سیاهه، مثل بقیه‌ی کارهای اصلی.</p>'
          + strip('finish') + '<div class="three">'
          + opt('a · کارت ته روز', finish('a'), 'همون جای امروز؛ کسی گیج نمی‌شه.', 'یه کارت شلوغ: امتیاز، یادداشت، نشان‌ها، دکمه، همه با هم.')
          + opt('b · صفحه‌ی پایان', finish('b'), 'لحظه‌ی جایزه‌ی جلسه: عکس روز، تیک بزرگ، چهار عدد به‌جای جمله. شدت و یادداشت زیرش، «تمام» آخرش.', 'یه صفحه‌ی کامل اضافه؛ باید مطمئن بشیم «زودتر تموم کن» هم همین‌جا میاد.', True)
          + opt('c · دو قدم', finish('c'), 'هر بار فقط یه سؤال؛ دکمه‌ها درشت.', 'یه لمس بیشتر؛ یادداشت پشت یه لینک قایم می‌شه و کمتر نوشته می‌شه.')
          + '</div>'
          '<div class="grid2 f4after"><div class="panel"><h3>بعد از «تمام»، برای هر سه یکی</h3>'
          '<p class="ns">جمله‌ی وضعیت می‌مونه («تو گوشی ذخیره شد، با آنتن می‌ره» یا «✓ پیش مربی · ۱۰:۱۲»)، نشان تازه با دکمه‌ی اشتراک، و شدت جلسه که هنوز قابل تغییره. «از نو» کوچیک و خاکستری ته صفحه، با دو لمس.</p>'
          f'<div class="f4pair">{after()}{finish("b", "fa")}</div></div>'
          '<div class="panel"><h3>چیزهایی که عوض نمی‌شن</h3><ul class="rules">'
          '<li>هیچ جلسه‌ی تموم‌شده‌ای تو راه سرور گم نمی‌شه؛ صف و صندوق خروجی گوشی همون‌ان.</li>'
          '<li>«تمام» بدون شدت جلسه کار نمی‌کنه.</li>'
          '<li>یه جلسه در یک زمان؛ «زودتر تموم کن» و «از نو» دو لمسی می‌مونن.</li>'
          '<li>تایمر از روی ساعت گوشی حساب می‌کنه، صفحه روشن می‌مونه، صدا و لرزش سر صفر، و ۱۰ ثانیه مونده اعلان روی گوشی.</li>'
          '<li>تیک زدن ست خودش استراحت رو باز نمی‌کنه (حرف خودت)؛ دکمه‌ی استراحت روی کارت (و توی b روی نوار پایین) هست.</li>'
          '<li>«شروع» اول آمادگی امروز رو می‌پرسه، مثل الان.</li>'
          '<li>روی کارت کار، پیشنهاد وزن نمی‌دیم.</li>'
          '<li>توی فارسی همه‌چیز آینه می‌شه؛ ساعت و عددها با رقم فارسی.</li></ul></div></div>')
    return ('<h2>۳. جریان جلسه: سه تیکه، هر کدوم سه راه</h2>'
            '<p class="ns">فقط ظاهر. هر چیزی که امروز کار می‌کنه سر جاش می‌مونه (پایین‌تر فهرستش هست). انتخاب‌های قبلی همه این‌جا هستن: کارت تمرین b با حلقه، آیکون‌های c.</p>'
            + s1 + s2 + s3)


CSS = '''
.scr>.f4dock,.scr>.f4sheet,.scr>.f4dim{position:absolute}
.scr>.f4dim{z-index:3}.scr>.f4sheet{z-index:4}.scr>.f4dock{z-index:5}
.f4h{font-size:16px;margin:26px 0 4px}
.f4f{height:600px;overflow:hidden;background:var(--pg);padding-bottom:0}
.f4f .aur.top{height:240px}
.f4ib{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;color:var(--ink);flex:none}
.f4ib.round{background:var(--cd);box-shadow:var(--sh)}.f4ib.wh{background:rgba(255,255,255,.8)}
.f4clk{font-variant-numeric:tabular-nums;font-weight:300;letter-spacing:-.01em}
.f4prog{display:block;height:4px;border-radius:4px;background:var(--trk);overflow:hidden}
.f4prog b{display:block;height:100%;border-radius:4px;background:var(--f,#7C83FF)}
.f4bar{position:relative;display:flex;align-items:center;gap:6px;background:var(--cd);border-radius:22px;padding:6px 6px 12px;box-shadow:var(--sh);margin:4px 0 12px}
.f4bar .f4clk{font-size:24px;flex:1;text-align:center}
.f4bar .f4prog{position:absolute;left:16px;right:16px;bottom:5px;height:3px}
.f4pp{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:99px;box-shadow:inset 0 0 0 1.5px var(--hair);font-size:13px;font-weight:600}
.f4top{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
.f4tt small{display:block;font-size:11.5px;color:var(--sub)}.f4tt b{font-size:16px}
.f4dock{position:absolute;left:12px;right:12px;bottom:14px;z-index:5;display:flex;align-items:center;gap:10px;background:var(--act);color:var(--acton);
 border-radius:26px;padding:8px 8px 8px 16px;box-shadow:0 10px 30px rgba(23,23,28,.25)}
.f4dock .f4clk{font-size:24px}
.f4dt{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.f4dt b{font-size:12.5px;font-weight:600}
.f4dock .f4prog{background:rgba(255,255,255,.18)}
.f4db{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;flex:none}
.f4dock.rest{background:var(--cd);color:var(--ink);overflow:hidden;box-shadow:0 10px 30px rgba(23,23,28,.18)}
.f4drain{position:absolute;left:0;top:0;bottom:0;background:var(--p)}
.f4dock.rest>*:not(.f4drain){position:relative}
.f4dock.rest .f4dt small{font-size:11px;color:var(--sub)}
.f4db.lt{background:var(--pg);color:var(--ink);font-size:12.5px;font-weight:600}
.f4rh{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;margin:4px 0 12px}
.f4rt{flex:1}.f4rt small{display:block;font-size:11.5px;color:var(--sub)}.f4rt .f4clk{font-size:28px}
.f4ring{position:relative;display:inline-block;flex:none}
.f4ring svg{width:100%;height:100%;display:block}
.f4ring .rt{fill:none;stroke:var(--trk)}.f4ring .rf{fill:none;stroke:var(--f);stroke-linecap:round}
.f4ring.full .rt{stroke:var(--f)}
.f4ri{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;color:var(--ink)}
.f4ri b{font-size:20px;font-weight:400}.f4ri small{font-size:10.5px;color:var(--sub)}
.f4ring.full .f4ri{color:var(--t)}
.f4rtop{display:flex;gap:6px;align-items:center;margin:6px 0 4px}.f4sp{flex:1;text-align:center;line-height:1.2}.f4sp small{display:block;font-size:11px;color:var(--sub)}.f4sp b{font-size:13px}
.f4-bigr{display:block;margin:10px auto 6px}
.f4big{font-size:58px!important;font-weight:200!important;letter-spacing:-.02em}
.f4mid{font-size:30px!important;font-weight:300!important}
.f4next{text-align:center;margin:8px 0}.f4next small{display:block;font-size:11.5px;color:var(--sub)}.f4next b{display:block;font-size:14px}.f4next span{font-size:12.5px;color:var(--sub)}
.f4btns{display:flex;justify-content:center;gap:8px;margin:10px 0}
.f4btns span{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:99px;background:var(--cd);box-shadow:var(--sh);font-size:13px;font-weight:600}
.f4btns .pp{background:var(--act);color:var(--acton)}
.f4games{margin-top:12px}.f4games small{display:block;font-size:11.5px;color:var(--sub);margin:0 2px 6px}
.f4games div{display:flex;gap:6px}
.f4g{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;background:var(--cd);border-radius:16px;padding:10px 4px;font-size:11.5px;font-weight:600;box-shadow:var(--sh)}
.f4g i{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#fff 0 18%,var(--f) 60%,var(--t))}
.f4games.sm .f4g{flex-direction:row;padding:7px 8px;gap:6px;font-size:11px;justify-content:center}.f4games.sm .f4g i{width:16px;height:16px}
.f4gdoor{display:flex;align-items:center;justify-content:center;gap:8px;margin:10px auto 0;width:max-content;padding:8px 14px 8px 10px;border-radius:99px;background:var(--pg);font-size:12.5px;font-weight:600}
.f4dots{display:flex}.f4dots i{width:14px;height:14px;border-radius:50%;background:var(--f);box-shadow:0 0 0 2px var(--cd)}.f4dots i+i{margin-left:-4px}
.f4games div{flex-wrap:wrap}.f4g{flex:1 1 40%}
.f4dim{position:absolute;inset:0;background:rgba(23,23,28,.28);z-index:3}
.f4sheet{position:absolute;left:0;right:0;bottom:0;z-index:4;background:var(--cd);border-radius:28px 28px 0 0;padding:8px 14px 16px;box-shadow:0 -10px 30px rgba(23,23,28,.12)}
.f4sheet.tall{padding-top:8px}
.f4grab{display:block;width:40px;height:5px;border-radius:5px;background:var(--hair);margin:0 auto 10px}
.f4srow{display:flex;align-items:center;gap:12px}.f4sr{flex:1}.f4sr>small{font-size:11.5px;color:var(--sub)}
.f4sr .f4next{text-align:left;margin:2px 0 0}.f4sr .f4next small{display:none}
.scr[dir=rtl] .f4sr .f4next{text-align:right}
.f4sheet .f4btns{margin:12px 0 4px}
.f4hint{display:flex;align-items:center;justify-content:center;gap:4px;font-size:11px;color:var(--sub);margin:10px 0 0}
.f4fin{padding:14px 12px 12px;margin-top:10px}
.f4fh{display:flex;align-items:center;gap:10px}.f4fh b{display:block;font-size:16px}.f4fh small{font-size:12px;color:var(--sub)}
.f4q{font-size:14px;font-weight:600;margin:14px 2px 8px}.f4q.big{font-size:19px;text-align:center;margin:6px 0 12px}
.f4keys{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}
.f4k{display:grid;place-items:center;height:32px;border-radius:10px;background:var(--p);color:var(--t);font-weight:600;font-size:13.5px}
.f4k.on{background:var(--act);color:var(--acton);box-shadow:0 0 0 2px var(--cd),0 0 0 4px var(--f)}
.f4keys.big{grid-template-columns:repeat(5,1fr);gap:8px}.f4keys.big .f4k{height:46px;font-size:18px;border-radius:14px}
.f4kl{display:flex;justify-content:space-between;font-size:10.5px;color:var(--sub);margin:5px 2px 0}
.f4note{margin-top:10px;border-radius:14px;background:var(--pg);padding:11px 12px;font-size:12.5px;color:var(--sub);min-height:40px}
.f4earn{display:flex;flex-direction:column;gap:5px;margin-top:10px;font-size:12px}
.f4earn b{font-size:13px}.f4earn span{display:flex;align-items:center;gap:6px;color:var(--sub)}
.f4done{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;background:var(--act);color:var(--acton);border-radius:99px;padding:13px;font-weight:600;font-size:14.5px}
.f4hero{position:relative;height:200px;margin:-8px -11px 0}
.f4hero .pic{position:absolute;inset:0}
.f4hero .plab{display:none}
.f4bigtick{position:absolute;left:50%;bottom:-28px;transform:translateX(-50%);width:58px;height:58px;border-radius:50%;background:var(--act);color:#fff;display:grid;place-items:center;box-shadow:0 0 0 5px var(--pg)}
.f4ht{text-align:center;margin-top:34px}.f4ht small{display:block;font-size:12px;color:var(--sub)}.f4ht h3{margin:2px 0 0;font-size:24px;font-weight:600}
.f4ht.f4top2{margin:14px 0 12px}
.f4fb{padding:0 1px}
.f4tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}
.f4tile{display:flex;flex-direction:column;align-items:center;text-align:center;background:var(--cd);border-radius:16px;padding:9px 3px 8px;box-shadow:var(--sh)}
.f4tile b{font-size:17px;font-weight:400;margin-top:4px}.f4tile small{font-size:10px;color:var(--sub);line-height:1.2}
.f4ti{display:grid;place-items:center;width:30px;height:30px;color:var(--ink)}
.f4pick{text-align:center;margin:10px 0 0;font-size:13px;color:var(--sub)}.f4pick b{font-size:22px;color:var(--ink)}
.f4link{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:600;margin-top:10px}
.f4sent{display:flex;align-items:center;justify-content:center;gap:6px;width:max-content;margin:0 auto 12px;background:var(--cd);border-radius:99px;padding:7px 14px;font-size:12.5px;font-weight:600;box-shadow:var(--sh)}
.f4bands{padding:6px 12px}
.f4band{display:flex;align-items:center;gap:10px;padding:8px 0}.f4band+.f4band{border-top:1px solid var(--hair)}
.f4band>span:not(.f4share){flex:1;display:flex;flex-direction:column;gap:3px}.f4band small{font-size:11px;color:var(--sub)}.f4band b{font-size:14px}
.f4share{padding:7px 12px;border-radius:99px;background:var(--act);color:var(--acton);font-size:12px;font-weight:600}
.f4rate{display:flex;align-items:center;gap:8px;padding:12px 14px;margin-top:10px}.f4rate small{font-size:12px;color:var(--sub)}.f4rate b{flex:1;font-size:14px}
.f4edit{font-size:12.5px;font-weight:600;text-decoration:underline}
.f4reset{text-align:center;font-size:12px;color:var(--sub);margin-top:16px}
.f4strip{display:flex;align-items:flex-start;gap:10px;overflow-x:auto;margin:8px 0 10px;padding-bottom:4px}
.f4sl{font-size:12px;font-weight:600;color:var(--sub);writing-mode:vertical-rl;transform:rotate(180deg);align-self:center}
.f4today{margin:0;flex:none;width:150px}
.f4today img{width:150px;height:auto;border-radius:12px;box-shadow:0 0 0 1px var(--hair);display:block}
.f4today figcaption{font-size:11px;color:var(--sub);margin-top:4px}
.f4pair{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.f4after{margin-top:14px}
.f4f.f4-after{height:auto;padding-bottom:18px}
.f4dock{gap:7px}.f4dock .f4db{width:36px;height:36px}
'''
