# Round 11 of the redesign board: motion (2026-12-08).
# Live today: the exercise card opens on its own height and its row stays put (Amir's pick 2026-10-19, after "i feel like everything
# moves"); +XP pops (habPop); toasts rise (aaToastIn); the big moment pops with rays and a sweep (hlPop, hlRay, hlSweep); cheers burst
# (crBurst, crHeart); sheets rise from the bottom; the tour rings a button (tourRing). Reduced motion is honoured in 23 places.
# Each cell below is a looping CSS demo of one moment, drawn three ways. Nothing here is a video: it is the motion itself.
import math
import icons3 as I3

R = None
LOOP = '4.8s'


def arcs(r=19, c=23, n=4, done=2, anim=3):
    """The ring round an exercise number: n segments, `done` filled, segment `anim` (1-based) the one that fills in the demo."""
    seg, gap = 360 / n, 18
    out = ''
    for i in range(n):
        a0 = -90 + i * seg + gap / 2
        a1 = a0 + seg - gap
        x0, y0 = c + r * math.cos(math.radians(a0)), c + r * math.sin(math.radians(a0))
        x1, y1 = c + r * math.cos(math.radians(a1)), c + r * math.sin(math.radians(a1))
        d = f'M{x0:.2f} {y0:.2f} A{r} {r} 0 0 1 {x1:.2f} {y1:.2f}'
        ln = r * math.radians(seg - gap)
        out += f'<path d="{d}" stroke="#E7E7EE" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
        if i < done:
            out += f'<path d="{d}" stroke="var(--f)" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
        elif i == anim - 1:
            out += f'<path class="mo-s" d="{d}" stroke="var(--f)" stroke-width="4.5" fill="none" stroke-linecap="round" style="--L:{ln:.1f}"/>'
    return f'<svg class="mo-ring" viewBox="0 0 46 46" width="46" height="46">{out}<text x="23" y="28" text-anchor="middle" font-size="15" font-weight="600" fill="currentColor">2</text></svg>'


def cell(d, inner, lean='habit'):
    return (f'<div class="scr mini mo mo-{d}"><div class="aur top lean-{lean}"><span class="aurl"></span></div>'
            f'<div class="mo-in">{inner}</div></div>')


def tap(cls):
    return f'<span class="mo-tap {cls}"></span>'


# 1 · a + on a habit tile
def demo_tile(d):
    pips = ''.join(f'<i class="{"on" if j < 6 else ("p7" if j == 6 else "")}"><b></b></i>' for j in range(8))
    tile = (f'<div class="mo-tile k-habit"><span class="mo-ob">{I3.oc("drop", 34)}</span>'
            f'<span class="mo-num"><span class="mo-roll"><b class="n0">6</b><b class="n1">7</b></span><em>/8</em></span>'
            f'<small>Water · glasses</small><span class="mo-pips">{pips}</span>'
            f'<span class="mo-plus">+</span><span class="mo-rip"></span>{tap("t-plus")}</div>'
            '<span class="mo-xp">+5 XP</span>')
    return cell(d, f'<div class="mo-cap">Your day</div><div class="cd mo-card">{tile}</div>')


# 2 · a set ticked on the card (the ring round the number fills one step)
def demo_set(d):
    spark = ''.join(f'<i style="--a:{a}deg"></i>' for a in (0, 72, 144, 216, 288))
    card = (f'<div class="cd mo-ex k-str"><span class="mo-rw">{arcs()}<span class="mo-sp">{spark}</span></span>'
            f'<span class="mo-exb"><b>Barbell Back Squat</b><span class="mo-roll sm"><small class="n0">Set 3 of 4 · 6 reps</small><small class="n1">Set 4 of 4 · 6 reps</small></span></span>'
            f'<span class="mo-tk">{R.ic("check", 15)}</span>{tap("t-tick")}</div>')
    ghost = '<div class="cd mo-gh"></div><div class="cd mo-gh"></div>'
    return cell(d, f'<div class="mo-cap">Day 1 · in the session</div>{card}{ghost}', 'str')


# 3 · the rest sheet goes down into the bar
def demo_rest(d):
    ghost = '<div class="cd mo-gh"></div><div class="cd mo-gh"></div><div class="cd mo-gh s"></div>'
    sheet = ('<div class="mo-sh"><div class="mo-sha"><span class="mo-grab"></span><small>Rest</small><b>1:30</b><u>Skip</u></div>'
             '<div class="mo-shb"><span>Rest <b>1:24</b></span><span>Next: set 4</span></div>' + tap('t-swipe') + '</div>')
    return cell(d, f'<div class="mo-cap">Between sets</div>{ghost}{sheet}', 'str')


# 4 · a big moment opens (b, full size: a finished cycle)
def demo_moment(d):
    conf = ''.join(f'<i style="--x:{x}%;--dl:{dl}s;--c:{c}"></i>' for x, dl, c in
                   [(12, 0, '#FFA552'), (28, .3, '#7C83FF'), (46, .1, '#FF7EB3'), (63, .45, '#5CC2FF'), (80, .2, '#B08CFF'), (90, .6, '#FFA552')])
    nums = ''.join(f'<span><b class="mo-cnt" style="--to:{v}"></b><small>{u}</small></span>' for v, u in
                   [(12, 'sessions'), (5, 'weeks'), (3, 'new marks'), (18, 'kg on squat')])
    m = (f'<div class="mo-m"><div class="mo-mp">{R.pic("pow", "", "mo-pic", True, "sample-3-track")}<span class="mo-rays"></span></div>'
         f'<div class="mo-conf">{conf}</div>'
         f'<div class="mo-mc"><span class="mo-em">{I3.oc("trophy", 34)}</span><small>Cycle 3 · Whip Crack</small><b>Cycle done</b>'
         f'<div class="mo-nums">{nums}</div><span class="mo-share">Share</span></div></div>')
    return cell(d, m, 'pow')


ROWS = [('یه + روی کاشی عادت', demo_tile), ('یه ست تیک می‌خوره', demo_set), ('استراحت می‌ره توی نوار', demo_rest), ('لحظه‌ی بزرگ باز می‌شه', demo_moment)]
DIRS = [('a', 'آروم', 'فقط محو شدن. هیچی جابه‌جا نمی‌شه؛ عدد عوض می‌شه، رنگ میاد. ۱۵۰ میلی‌ثانیه.', False),
        ('b', 'جواب لمس', 'فقط چیزی که لمس کردی جواب می‌ده: دکمه فرو می‌ره، عدد می‌غلته، تیکه‌ی حلقه پر می‌شه، XP بلند می‌شه و می‌ره. '
              'بقیه‌ی صفحه سر جاش. لحظه‌ی بزرگ یه ترتیب داره: عکس، بعد کارت، بعد عددها، آخر دکمه. ۲۰۰ تا ۳۰۰ میلی‌ثانیه.', True),
        ('c', 'زنده', 'همه‌چی کمی فنری: کاشی می‌پره، شیء تکون می‌خوره، هاله آروم حرکت می‌کنه، کاغذرنگی و پرتو روی لحظه‌ها. ۴۰۰ تا ۶۰۰ میلی‌ثانیه.', False)]


def section():
    head = ''.join(f'<div class="mo-dh{" rec" if rec else ""}"><b>{k} · {n}</b>{"<span class=badge>انتخاب تو</span>" if rec else ""}<p>{t}</p></div>'
                   for k, n, t, rec in DIRS)
    rows = ''.join(f'<div class="mo-rl">{label}</div>' + ''.join(f'<div class="mo-cl{" rec" if rec else ""}">{fn(k)}</div>' for k, n, t, rec in DIRS)
                   for label, fn in ROWS)
    return ('<h2>۳. حرکت: انتخاب تو b</h2>'
            '<p class="ns">هر خونه پایین خود حرکته، نه عکس: هر چند ثانیه یه بار تکرار می‌شه. چهار لحظه‌ای که بیشتر از همه پیش میان، هر کدوم به سه شکل. '
            'امروز: کارت حرکت روی ارتفاع خودش باز می‌شه و ردیفش سر جاش می‌مونه (انتخاب خودت در مهر، بعد از «حس می‌کنم همه‌چی تکون می‌خوره»)، '
            '+XP بلند می‌شه، پیغام‌ها از پایین میان، لحظه‌ی بزرگ با پرتو و برق باز می‌شه، تشویق‌ها می‌ترکن. '
            'حرف اون روزت رو گذاشتم پایه‌ی هر سه: چیزی که لمس نکردی تکون نمی‌خوره.</p>'
            f'<div class="mo-grid"><div class="mo-rl"></div>{head}{rows}</div>'
            '<div class="panel f4after"><h3>چیزهایی که عوض نمی‌شن</h3><ul class="rules">'
            '<li>کارت حرکت همون‌طور که انتخاب کردی باز می‌شه: ردیف سر جاش، کارت روی ارتفاع خودش.</li>'
            '<li>روی خانه هیچی خودبه‌خود تکون نمی‌خوره؛ فقط جواب لمس تو.</li>'
            '<li>گوشی‌ای که «کاهش حرکت» رو روشن کرده توی هر سه راه فقط محو شدن می‌بینه (همون a).</li>'
            '<li>یه لحظه‌ی تمام‌صفحه در هر بار باز کردن اپ، و فقط برای چرخه، نقشه و دستاورد نادر (انتخاب قبلی تو).</li>'
            '<li>عوض کردن صفحه‌ها: محو شدن کوتاه، بدون کشیدن به پهلو؛ توی فارسی هم همین، پس جهت مهم نیست.</li></ul></div>')


CSS = '''
.mo-grid{display:grid;grid-template-columns:110px repeat(3,1fr);gap:12px;align-items:start}
.mo-dh{background:var(--card,#fff);border-radius:16px;padding:12px 14px;border:1px solid var(--line)}
.mo-dh.rec{border:2px solid #17171C}.mo-dh b{font-size:15px}.mo-dh .badge{margin-right:8px}.mo-dh p{font-size:12.5px;color:var(--mut);margin:6px 0 0;line-height:1.7}
.mo-rl{font-size:13.5px;font-weight:700;padding-top:12px;line-height:1.6}
.mo-cl{display:flex;justify-content:center}
.mo-cl.rec .mo{box-shadow:0 0 0 2px #17171C}
@media (max-width:820px){.mo-grid{grid-template-columns:1fr}.mo-rl{padding-top:16px}}
.scr.mo{height:270px;max-width:270px;padding:0}
.scr>.mo-in{position:absolute;inset:0;padding:12px;z-index:1}
.mo-cap{font-size:12px;font-weight:600;color:var(--sub);margin:4px 2px 8px}
.mo-card{padding:10px}
.mo-tile{position:relative;width:150px;height:126px;border-radius:18px;background:var(--p);padding:10px 11px;display:flex;flex-direction:column;gap:2px;overflow:visible}
.mo-ob{display:inline-block;width:max-content}
.mo-num{display:flex;align-items:baseline;font-size:22px;font-weight:600;line-height:1}.mo-num em{font-style:normal;font-size:13px;font-weight:500;color:var(--sub)}
.mo-roll{position:relative;display:inline-block;height:1.05em;overflow:hidden;min-width:.62em}
.mo-roll b,.mo-roll small{display:block}
.mo-roll .n1{position:absolute;left:0;top:0;opacity:0}
.mo-roll.sm{height:15px;min-width:150px}
.mo-tile small{font-size:11px;color:var(--sub)}
.mo-pips{display:flex;gap:2px;width:62%;margin-top:3px}.mo-pips i{flex:1;height:5px;border-radius:3px;background:#E3E4EA;position:relative;overflow:hidden}
.mo-pips i.on{background:var(--f)}.mo-pips i b{position:absolute;inset:0;background:var(--f);opacity:0}
.mo-plus{position:absolute;right:9px;bottom:9px;width:32px;height:32px;border-radius:50%;background:#fff;display:grid;place-items:center;font-weight:700;font-size:18px;color:var(--t);box-shadow:var(--sh)}
.mo-rip{position:absolute;right:9px;bottom:9px;width:32px;height:32px;border-radius:50%;border:2px solid var(--f);opacity:0}
.mo-tap{position:absolute;width:30px;height:30px;border-radius:50%;background:rgba(23,23,28,.28);opacity:0;pointer-events:none}
.t-plus{right:10px;bottom:10px}
.mo-xp{position:absolute;left:150px;top:56px;font-size:12px;font-weight:700;color:#0B6FD0;background:#E6F5FF;border-radius:99px;padding:2px 8px;opacity:0}
.mo-ex{position:relative;display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px}
.mo-rw{position:relative;flex:none;color:var(--ink)}
.mo-exb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.mo-exb b{font-size:13.5px}.mo-exb small{font-size:11.5px;color:var(--sub)}
.mo-tk{flex:none;width:34px;height:34px;border-radius:50%;background:var(--act);color:var(--acton);display:grid;place-items:center}
.t-tick{right:14px;top:50%;margin-top:-15px}
.mo-sp{position:absolute;left:50%;top:50%}.mo-sp i{position:absolute;width:5px;height:5px;border-radius:50%;background:var(--f);left:-2.5px;top:-2.5px;opacity:0}
.mo-gh{height:46px;margin-bottom:8px;opacity:.75}.mo-gh.s{height:30px}
.mo-sh{position:absolute;left:0;right:0;bottom:0;height:150px;background:var(--cd);border-radius:22px 22px 0 0;box-shadow:0 -10px 30px -8px rgba(23,23,40,.38),0 0 0 1px rgba(23,23,40,.05);overflow:hidden}
.mo-sha{display:flex;flex-direction:column;align-items:center;padding-top:8px}
.mo-grab{width:36px;height:4px;border-radius:2px;background:#D9DAE2;margin-bottom:10px}
.mo-sha small{font-size:12px;color:var(--sub);font-weight:600}.mo-sha b{font-size:44px;font-weight:500;line-height:1.1}.mo-sha u{font-size:12px;color:var(--sub);font-weight:600;margin-top:4px}
.mo-shb{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 16px;color:#fff;font-size:12.5px;opacity:0}
.mo-shb b{font-weight:600}
.t-swipe{left:50%;margin-left:-15px;top:30px}
.mo-m{position:absolute;inset:0}
.mo-mp{position:absolute;left:0;right:0;top:0;height:132px;overflow:hidden}
.mo-mp .pic{position:absolute;inset:0;height:100%;border-radius:0}
.mo-rays{position:absolute;left:50%;top:60%;width:320px;height:320px;margin:-160px 0 0 -160px;background:repeating-conic-gradient(rgba(255,255,255,.28) 0 8deg,transparent 8deg 22deg);border-radius:50%;opacity:0}
.mo-conf{position:absolute;inset:0;pointer-events:none;overflow:hidden}.mo-conf i{position:absolute;left:var(--x);top:-10px;width:6px;height:9px;border-radius:2px;background:var(--c);opacity:0}
.mo-mc{position:absolute;left:10px;right:10px;bottom:10px;background:var(--cd);border-radius:20px;padding:24px 12px 10px;display:flex;flex-direction:column;align-items:center;box-shadow:var(--sh)}
.mo-em{position:absolute;top:-24px;width:46px;height:46px;border-radius:50%;background:#FFF0E2;display:grid;place-items:center;box-shadow:0 0 0 3px #fff}
.mo-mc small{font-size:11px;color:var(--sub)}.mo-mc>b{font-size:19px;font-weight:600}
.mo-nums{display:flex;gap:4px;margin:6px 0 8px;width:100%}.mo-nums span{flex:1;display:flex;flex-direction:column;align-items:center;background:var(--pg);border-radius:10px;padding:4px 0}
.mo-nums small{font-size:9px;color:var(--sub);white-space:nowrap}
@property --n{syntax:'<integer>';initial-value:0;inherits:false}
.mo-cnt{--n:var(--to);counter-reset:n var(--n);font-size:15px;font-weight:600}.mo-cnt::after{content:counter(n)}
.mo-share{align-self:stretch;text-align:center;background:#17171C;color:#fff;border-radius:99px;padding:8px 0;font-size:13px;font-weight:600}

/* ---------- a · quiet: fades only ---------- */
.mo-a .t-plus,.mo-a .t-tick{animation:moTap '''+LOOP+''' infinite}
.mo-a .mo-tile .n0,.mo-a .mo-ex .n0{animation:aOut '''+LOOP+''' infinite}
.mo-a .mo-tile .n1,.mo-a .mo-ex .n1{animation:aIn '''+LOOP+''' infinite}
.mo-a .p7 b{animation:aIn '''+LOOP+''' infinite}
.mo-a .mo-xp{left:96px;top:-2px;animation:aXp '''+LOOP+''' infinite}
.mo-a .mo-s{animation:aIn '''+LOOP+''' infinite}
.mo-a .t-swipe{animation:moSwipe '''+LOOP+''' infinite}
.mo-a .mo-sha{animation:aShOut '''+LOOP+''' infinite}
.mo-a .mo-sh{animation:aSh '''+LOOP+''' infinite}
.mo-a .mo-shb{animation:aBarIn '''+LOOP+''' infinite}
.mo-a .mo-m{animation:aMom '''+LOOP+''' infinite}
@keyframes moTap{0%,16%{opacity:0;transform:scale(.6)}20%{opacity:1;transform:scale(1)}26%,100%{opacity:0;transform:scale(1.2)}}
@keyframes aOut{0%,24%{opacity:1}29%,90%{opacity:0}96%,100%{opacity:1}}
@keyframes aIn{0%,24%{opacity:0}29%,90%{opacity:1}96%,100%{opacity:0}}
@keyframes aXp{0%,26%{opacity:0}31%,60%{opacity:1}66%,100%{opacity:0}}
@keyframes moSwipe{0%,24%{opacity:0;transform:translateY(0)}28%{opacity:1;transform:translateY(0)}38%{opacity:1;transform:translateY(60px)}42%,100%{opacity:0;transform:translateY(60px)}}
@keyframes aShOut{0%,38%{opacity:1}42%,92%{opacity:0}97%,100%{opacity:1}}
@keyframes aSh{0%,38%{background:var(--cd);height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;opacity:1}
 42%{opacity:0;height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}
 43%{opacity:0;height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 47%,92%{opacity:1;height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 96%{opacity:0;height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 97%,100%{opacity:1;height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}}
@keyframes aBarIn{0%,43%{opacity:0}47%,92%{opacity:1}96%,100%{opacity:0}}
@keyframes aMom{0%,10%{opacity:0}16%,86%{opacity:1}92%,100%{opacity:0}}

/* ---------- b · answers the touch ---------- */
.mo-b .t-plus,.mo-b .t-tick{animation:moTap '''+LOOP+''' infinite}
.mo-b .mo-plus,.mo-b .mo-tk{animation:bPress '''+LOOP+''' infinite}
.mo-b .mo-tile .n0,.mo-b .mo-ex .n0{animation:bRollOut '''+LOOP+''' infinite cubic-bezier(.2,.8,.2,1)}
.mo-b .mo-tile .n1,.mo-b .mo-ex .n1{animation:bRollIn '''+LOOP+''' infinite cubic-bezier(.2,.8,.2,1)}
.mo-b .p7 b{transform-origin:left;animation:bFill '''+LOOP+''' infinite}
.mo-b .mo-xp{animation:bXp '''+LOOP+''' infinite cubic-bezier(.2,.8,.2,1)}
.mo-b .mo-s{stroke-dasharray:var(--L) 200;animation:bDraw '''+LOOP+''' infinite cubic-bezier(.3,.7,.2,1)}
.mo-b .t-swipe{animation:moSwipe '''+LOOP+''' infinite}
.mo-b .mo-sh{animation:bSh '''+LOOP+''' infinite cubic-bezier(.3,.7,.2,1)}
.mo-b .mo-sha{animation:bShaOut '''+LOOP+''' infinite}
.mo-b .mo-shb{animation:bBarIn '''+LOOP+''' infinite}
.mo-b .mo-m{animation:aMom '''+LOOP+''' infinite}
.mo-b .mo-mp{animation:bPic '''+LOOP+''' infinite}
.mo-b .mo-mc{animation:bCard '''+LOOP+''' infinite cubic-bezier(.2,.8,.2,1)}
.mo-b .mo-em{animation:bEm '''+LOOP+''' infinite cubic-bezier(.3,1.4,.5,1)}
.mo-b .mo-cnt{animation:bCount '''+LOOP+''' infinite}
.mo-b .mo-share{animation:bShare '''+LOOP+''' infinite}
@keyframes bPress{0%,19%{transform:scale(1)}22%{transform:scale(.86)}27%,100%{transform:scale(1)}}
@keyframes bRollOut{0%,23%{transform:translateY(0);opacity:1}30%,90%{transform:translateY(-100%);opacity:0}91%,100%{transform:translateY(0);opacity:1}}
@keyframes bRollIn{0%,23%{transform:translateY(100%);opacity:0}30%,90%{transform:translateY(0);opacity:1}91%,100%{transform:translateY(100%);opacity:0}}
@keyframes bFill{0%,23%{opacity:1;transform:scaleX(0)}32%,90%{opacity:1;transform:scaleX(1)}91%,100%{opacity:0;transform:scaleX(0)}}
@keyframes bXp{0%,25%{opacity:0;transform:translateY(6px)}30%{opacity:1;transform:translateY(0)}48%{opacity:1;transform:translateY(-16px)}56%,100%{opacity:0;transform:translateY(-22px)}}
@keyframes bDraw{0%,23%{stroke-dashoffset:var(--L)}34%,90%{stroke-dashoffset:0}91%,100%{stroke-dashoffset:var(--L)}}
@keyframes bSh{0%,38%{opacity:1;height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}
 50%,92%{opacity:1;height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 96%{height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C;opacity:0}
 97%{height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd);opacity:0}100%{opacity:1}}
@keyframes bShaOut{0%,38%{opacity:1;transform:translateY(0)}44%,96%{opacity:0;transform:translateY(20px)}100%{opacity:1;transform:none}}
@keyframes bBarIn{0%,46%{opacity:0}52%,92%{opacity:1}95%,100%{opacity:0}}
@keyframes bPic{0%,10%{opacity:0}17%,100%{opacity:1}}
@keyframes bCard{0%,16%{opacity:0;transform:translateY(34px)}26%,100%{opacity:1;transform:translateY(0)}}
@keyframes bEm{0%,22%{transform:scale(.4)}30%,100%{transform:scale(1)}}
@keyframes bCount{0%,27%{--n:0}40%,100%{--n:var(--to)}}
@keyframes bShare{0%,38%{opacity:0}44%,100%{opacity:1}}

/* ---------- c · alive ---------- */
.mo-c .aurl{animation:cAur 6s ease-in-out infinite alternate}
.mo-c .t-plus,.mo-c .t-tick{animation:moTap '''+LOOP+''' infinite}
.mo-c .mo-tile{animation:cBounce '''+LOOP+''' infinite}
.mo-c .mo-ob{animation:cWob '''+LOOP+''' infinite}
.mo-c .mo-rip{animation:cRip '''+LOOP+''' infinite}
.mo-c .mo-tile .n0,.mo-c .mo-ex .n0{animation:bRollOut '''+LOOP+''' infinite cubic-bezier(.3,1.5,.5,1)}
.mo-c .mo-tile .n1,.mo-c .mo-ex .n1{animation:bRollIn '''+LOOP+''' infinite cubic-bezier(.3,1.5,.5,1)}
.mo-c .p7 b{transform-origin:left;animation:bFill '''+LOOP+''' infinite}
.mo-c .mo-xp{animation:cXp '''+LOOP+''' infinite}
.mo-c .mo-s{stroke-dasharray:var(--L) 200;animation:bDraw '''+LOOP+''' infinite cubic-bezier(.3,1.4,.5,1)}
.mo-c .mo-rw svg{animation:cPulse '''+LOOP+''' infinite}
.mo-c .mo-sp i{animation:cSpark '''+LOOP+''' infinite}
.mo-c .mo-ex{animation:cNudge '''+LOOP+''' infinite}
.mo-c .t-swipe{animation:moSwipe '''+LOOP+''' infinite}
.mo-c .mo-sh{animation:cSh '''+LOOP+''' infinite}
.mo-c .mo-shb{animation:cBar '''+LOOP+''' infinite}
.mo-c .mo-sha{animation:bShaOut '''+LOOP+''' infinite}
.mo-c .mo-m{animation:aMom '''+LOOP+''' infinite}
.mo-c .mo-rays{animation:cRays '''+LOOP+''' infinite linear}
.mo-c .mo-conf i{animation:cConf 2.4s infinite linear;animation-delay:var(--dl)}
.mo-c .mo-mc{animation:cCard '''+LOOP+''' infinite cubic-bezier(.3,1.5,.5,1)}
.mo-c .mo-em{animation:cEm '''+LOOP+''' infinite cubic-bezier(.3,1.5,.5,1)}
.mo-c .mo-cnt{animation:bCount '''+LOOP+''' infinite}
@keyframes cAur{0%{transform:translateX(-14px) scale(1.05)}100%{transform:translateX(14px) scale(1.12)}}
@keyframes cBounce{0%,22%{transform:scale(1) rotate(0)}27%{transform:scale(1.07) rotate(-2deg)}33%{transform:scale(.97) rotate(1deg)}40%,100%{transform:scale(1) rotate(0)}}
@keyframes cWob{0%,24%{transform:rotate(0)}29%{transform:rotate(-14deg)}35%{transform:rotate(10deg)}41%{transform:rotate(-5deg)}47%,100%{transform:rotate(0)}}
@keyframes cRip{0%,22%{opacity:0;transform:scale(1)}24%{opacity:.9;transform:scale(1)}40%,100%{opacity:0;transform:scale(2.6)}}
@keyframes cXp{0%,25%{opacity:0;transform:translateY(8px) scale(.6)}31%{opacity:1;transform:translateY(-6px) scale(1.25)}55%{opacity:1;transform:translate(10px,-42px) scale(1)}62%,100%{opacity:0;transform:translate(14px,-50px) scale(.8)}}
@keyframes cPulse{0%,26%{transform:scale(1)}32%{transform:scale(1.16)}40%,100%{transform:scale(1)}}
@keyframes cSpark{0%,27%{opacity:0;transform:rotate(var(--a)) translateY(0)}31%{opacity:1;transform:rotate(var(--a)) translateY(-18px)}42%,100%{opacity:0;transform:rotate(var(--a)) translateY(-30px)}}
@keyframes cNudge{0%,26%{transform:translateX(0)}29%{transform:translateX(-3px)}32%{transform:translateX(3px)}35%,100%{transform:translateX(0)}}
@keyframes cSh{0%,38%{transform:translateY(0);opacity:1;height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}
 46%{transform:translateY(170px);opacity:1;height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}
 47%{transform:translateY(60px);height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 54%{transform:translateY(-8px);height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 58%,92%{transform:translateY(0);height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C;opacity:1}
 96%{opacity:0;transform:translateY(0);height:42px;left:10px;right:10px;bottom:10px;border-radius:21px;background:#17171C}
 97%,100%{opacity:1;transform:translateY(0);height:150px;left:0;right:0;bottom:0;border-radius:22px 22px 0 0;background:var(--cd)}}
@keyframes cBar{0%,47%{opacity:0}52%,92%{opacity:1}95%,100%{opacity:0}}
@keyframes cRays{0%,10%{opacity:0;transform:rotate(0)}18%{opacity:1}86%{opacity:1;transform:rotate(80deg)}92%,100%{opacity:0;transform:rotate(90deg)}}
@keyframes cConf{0%{opacity:1;transform:translateY(0) rotate(0)}100%{opacity:1;transform:translateY(290px) rotate(540deg)}}
@keyframes cCard{0%,14%{opacity:0;transform:translateY(80px) scale(.9)}26%,100%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes cEm{0%,20%{transform:scale(0) rotate(-200deg)}32%,100%{transform:scale(1) rotate(0)}}
'''
