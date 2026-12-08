# The missing screens, high priority (prefix z23), Amir 2026-12-08 "start your fixes", step 2.
# Every element and every word comes from today's program.html (origin/main, read 2026-12-08): nothing is invented, only
# placed, ordered and drawn in the picked look with the build rules (one big black block per screen, 12 px floor,
# 4 · 8 · 12 · 16 · 24). The app confirms with a second tap, never a dialog, and that stays.
import icons3 as I3
import flow4 as F4
import msg10 as M10
import road19 as R19
import whole20 as W20
import fix22 as Z22
import prog18 as G18
import re as _re

R = None

WA = ('<svg class="i" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4.5 19.5l1.2-3.6A7.6 7.6 0 1 1 8.4 18.4z" '
      'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>')
OFF = ('<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M14 34h21a8 8 0 0 0 1-15.9A11 11 0 0 0 15.3 16 9 9 0 0 0 14 34z" '
       'fill="#E9EAFF" stroke="#7C83FF" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 9l30 30" stroke="#17171C" stroke-width="2.6" stroke-linecap="round"/></svg>')
CLOUD = ('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7.2 8.5 4.5 4.5 0 0 0 7 18z" '
         'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>')
EYE = ('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" '
       'fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>')
X = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'


def scr(inner, lean='lean-pow', cls=''):
    return R.screen(inner, lean, False, 'en', 'w20s z22s z23s ' + cls)


def tall(inner, lean='lean-str', cls='', h=600):
    return f'<div class="scr mini f4f z23f {cls}" style="height:{h}px"><div class="aur top {lean}"><span class="aurl"></span></div>{R.status()}{inner}</div>'


def sheet(inner):
    return f'<div class="f4dim"></div><div class="f4sheet z23sh"><i class="f4grab"></i>{inner}</div>'


def mini(inner, cls=''):
    return f'<div class="scr mini z23mini {cls}">{inner}</div>'


def hdr(small='Thursday · Load &amp; Build, week 2', big='Morning, Alex'):
    return f'<div class="hdr"><div><small>{small}</small><h2>{big}</h2></div><span class="av">AR</span></div>'


# ---------------- 1 · first open ----------------
def signin(err=False):
    pic = f'<div class="cov z23cov">{R.pic("pow", "", "", True, "n1-overcast-tennis")}</div>'
    e = (' bad' if err else '')
    msg = ('<div class="z23err">That username or password is not right. Check the message Amir sent you.</div>' if err else '')
    body = (f'<div class="z23si"><small>AA Performance</small><h2>A coach in your pocket.</h2><p>A path to your target.</p>'
            f'<label class="z23fd{e}"><span>Username</span><b>alex.r</b></label>'
            f'<label class="z23fd{e}"><span>Password</span><b>••••••••</b><i>{EYE}</i></label>{msg}'
            '<div class="start z23go">Sign in</div>'
            '<p class="z23help">Lost your details? <b>Message Amir</b> and he’ll send new ones.</p>'
            '<p class="z23foot">amirardekani.com</p></div>')
    return scr(pic + body, 'lean-pow', 'z23nob')


def welcome():
    behind = hdr() + '<div class="z23ghost"></div><div class="z23ghost s"></div>'
    body = ('<div class="z23wel"><span class="av inv z23big">AA</span><small>You’re in</small><h3>Welcome, Alex.</h3>'
            '<p>Your plan is ready. First up is <b>Load &amp; Build</b>, 5 weeks.</p>'
            '<p>Any questions, message me on WhatsApp. The button is in the Coach tab.</p><em>Amir</em>'
            f'<div class="start">{R.ic("play", 16)}Open Day 1</div><u>Look around first</u></div>')
    return tall(behind + sheet(body), 'lean-pow')


def offline_error():
    body = (f'<div class="z23er"><span class="z23eri">{OFF}</span><h3>No connection</h3>'
            '<p>The app couldn’t reach the server, and this phone hasn’t saved your plan yet. Try again when you have signal.</p>'
            '<p class="z23sub">Once it has opened with a connection, it opens without one too.</p>'
            '<div class="start">Try again</div></div>')
    return tall(body, 'lean-pow', 'z23erf', 560)


def loading():
    return mini('<div class="z23ld"><span class="av inv">AA</span><i class="z23spin"></i><small>Loading your plan</small></div>', 'z23ldm')


def serve_line():
    C = 2 * 3.14159 * 13
    return (f'<div class="cd tap z23serve"><span class="z23sr"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" class="t"/>'
            f'<circle cx="16" cy="16" r="13" class="f" stroke-dasharray="{C * .2:.1f} {C:.1f}" transform="rotate(-90 16 16)"/></svg><b>1/5</b></span>'
            '<span class="exn"><b>First serve</b><small>Next: add the app to your Home Screen</small></span>'
            f'{R.chev()}</div>')


def home_first():
    html = Z22.home()
    return html.replace('<div class="z22am">', serve_line() + '<div class="z22am">', 1)


SERVE = [('Finish your first session', True), ('Add the app to your Home Screen', False), ('Turn on notifications', False),
         ('Join the crew', False), ('Add your photo', False)]


def serve_sheet():
    rows = ''.join(f'<div class="z23st{" done" if d else ""}"><span>{R.ic("check", 12) if d else i + 1}</span><b>{t}</b>'
                   f'{"" if d else R.chev()}</div>' for i, (t, d) in enumerate(SERVE))
    body = (f'<small class="z23eb">Your first week</small><h3 class="z23t">First serve</h3><div class="z23sts">{rows}</div>'
            '<p class="z23note">Home shows you one at a time. It goes when you have done them all, or after your first two weeks.</p>')
    return tall(hdr() + sheet(body), 'lean-pow')


def install_toast():
    after = Z22.after_done()
    toast = ('<div class="z23toast"><b>Install app</b><p>Put it on your home screen: one tap to today, and it opens with no signal.</p>'
             '<div><span class="z23blk">Install</span><u>Not now</u></div></div>')
    after = after.replace('class="scr mini f4f f4-after"', 'class="scr mini f4f f4-after" style="height:560px"', 1)
    return after[:-6] + toast + '</div>'


# ---------------- 2 · one set at a time ----------------
def guided():
    top = (f'<div class="z23gt"><span class="f4ib round">{X}</span><span class="z23gtt"><small>Exercise 3 of 5</small><b>Set 2 of 4</b></span>'
           '<span class="f4ib round z23q">?</span></div>')
    name = ('<div class="z23gn"><h3>Barbell Back Squat</h3><span class="ib amir">i</span></div>'
            '<p class="z23gl">4 × 6 · effort 7 · 3 s down slow · rest 2:00</p>')
    eff = ''.join(f'<span>{n}</span>' for n in range(6, 11))
    now = (f'<div class="cd z23gs"><div class="z23gb"><label><small>Weight</small><b class="z23ph">kg</b><em>kg ▾</em></label>'
           f'<label><small>Reps</small><b class="z23ph">6</b></label></div>'
           f'<div class="z23gh"><small>How hard?</small><div>{eff}</div></div></div>')
    last = '<p class="z23last">Last time: 60 kg × 6 · effort 7</p>'
    sets = ('<div class="z23gsl"><div class="d"><b>1</b><span>62.5 kg × 6 · effort 7</span>' + R.ic("check", 14) + '</div>'
            '<div class="on"><b>2</b><span>now</span></div><div><b>3</b><span>6 reps</span></div><div><b>4</b><span>6 reps</span></div></div>')
    foot = f'<div class="z23gf"><span class="z23prev">‹ Prev</span><span class="z23blk wide">{R.ic("check", 16)}Done · start rest</span></div>'
    return tall(top + name + now + last + sets + foot, 'lean-str', 'z23g', 620)


def guided_done():
    body = (f'<div class="z23er"><span class="z23ok">{R.ic("check", 30)}</span><small class="z23eb">Guided session</small><h3>Every set logged.</h3>'
            '<p>Finish the session to rate it and send it to your coach.</p>'
            f'<div class="start">{R.ic("check", 16)}Finish session</div><u class="z23u">Exit</u></div>')
    return tall(body, 'lean-str', 'z23erf', 560)


# ---------------- 3 · the ⋯ menu ----------------
def menu(armed=False):
    reset = ('<div class="z23mi red arm">Tap again to clear today’s sets</div>' if armed
             else '<div class="z23mi red">Reset</div>')
    return (f'<div class="z23menu"><div class="z23mi">{F4.pause(15)}Pause</div>'
            f'<div class="z23mi"><span class="w20tg"><i></i></span>One set at a time</div>'
            f'<div class="z23mi">{WA}Ask Amir about Barbell Back Squat</div><hr>'
            f'<div class="z23mi">Stop here</div>{reset}</div>')


def more_open(armed=False):
    html = W20.fix(F4.during('b'))
    return html.replace('<div class="f4dock">', '<div class="f4dim"></div>' + menu(armed) + '<div class="f4dock">', 1)


# ---------------- 4 · something feels wrong ----------------
def pain_card():
    body = ('<small class="z23eb">If something feels wrong</small><h3 class="z23t">Sore is fine. Sharp is not.</h3>'
            '<p class="z23p">Sore muscles from last time: train, it eases as you warm up. A sharp or growing pain in a joint: stop that '
            'exercise, finish the rest of the day without it, and tell me.</p>'
            '<p class="z23sample">Amir’s own card from his notes; these words are a sample.</p>'
            f'<div class="start">{WA}Tell me about it</div><p class="z23note c">On WhatsApp, with the day.</p>')
    return tall(Z22.cover('en') + sheet(body), 'lean-str', 'z23pc', 620)


def early_stop():
    chips = ''.join(f'<span class="{"on" if c == "Pain" else ""}">{c}</span>' for c in ['Out of time', 'Pain', 'Too tired', 'No kit'])
    keys = ''.join(f'<span class="{"on" if n == 6 else ""}">{n}</span>' for n in range(1, 11))
    inner = (f'<div class="z23fh"><span class="f4ib round">{R.ic("back", 18)}</span><b>Stopped at 9 of 16 sets</b></div>'
             f'<div class="cd z23card"><b>What stopped you? <small>Optional</small></b><div class="z23chips">{chips}</div>'
             f'<div class="z23lk">What to do about pain <span>›</span></div><div class="z23lk">{WA}Tell me about it, on WhatsApp <span>›</span></div></div>'
             f'<div class="cd z23card"><b>Session effort</b><div class="z23keys">{keys}</div><small class="z23cap">1 = very easy · 10 = maximum effort</small></div>'
             '<div class="cd z23card z23nt"><small>Notes for Coach (optional)</small><p>Left knee sharp on the 3rd squat set.</p></div>'
             f'<div class="start">{R.ic("check", 16)}Done</div><u class="z23u">Keep going</u>')
    return tall(inner, 'lean-str', '', 640)


# ---------------- 5 · offline and saving ----------------
def after_offline():
    html = Z22.after_done()
    return html.replace(f'<div class="f4sent">{R.ic("check", 15)}With your coach · 10:12</div>',
                        f'<div class="z23pend">{CLOUD}<span>Saved on your phone. It goes to your coach when you have signal.</span></div>', 1)


def send_states():
    rows = [('wait', CLOUD, 'Sending to your coach…', ''),
            ('wait', CLOUD, 'Saved on your phone. It goes to your coach when you have signal.', ''),
            ('bad', CLOUD, 'Saved on your phone. It didn’t reach your coach yet.', '<u>Try again</u>'),
            ('ok', R.ic('check', 15), 'With your coach · 10:12', ''),
            ('ok', R.ic('check', 15), 'With your coach · 10:12', '<u>Send the update to your coach</u>')]
    out = ''.join(f'<div class="z23ss {k}">{i}<span>{t}</span>{a}</div>' for k, i, t, a in rows)
    return mini(f'<small class="z23eb">After Done, one line, five states</small>{out}', 'z23ssm')


def banners():
    b = [('Offline', 'Your plan as saved on this phone, 9:12', ''),
         ('Heads up', 'The server didn’t confirm your plan. Your sets are saved on this phone.', ''),
         ('Update', 'Your plan was updated', '<u>Refresh</u>')]
    out = ''.join(f'<div class="z23bn"><b>{t}</b><span>{s}</span>{a}</div>' for t, s, a in b)
    toast = '<div class="z23bn dark"><b>New version</b><span>A new version of the app is ready</span><u>Reload</u></div>'
    return mini(f'<small class="z23eb">Home, under the greeting</small>{out}<small class="z23eb">A toast, never during a session</small>{toast}', 'z23ssm')


# ---------------- 6 · empty and between cycles ----------------
def week_done_card():
    return ('<div class="cd z23wd"><span class="z23ok sm">' + R.ic('check', 22) + '</span><div><b>All 4 sessions done this week</b>'
            '<small>Next week opens Monday.</small></div></div>'
            '<div class="sl">Want more?</div><div class="cd tap z23ex"><span class="z23exi k-recov">' + I3.oc('lotus', 34) + '</span>'
            '<span class="exn"><b>Hips &amp; Ankles Flow</b><small>From the Library · 20 min · no kit</small></span>' + R.chev() + '</div>')


def home_week_done():
    segs = ''.join(f'<i class="done k-{k}"></i>' for k in ['pow', 'cond', 'str', 'str'])
    wk = (f'<div class="z22wk"><div class="z22wkt"><b>4 of 4</b><span>this week</span><em>{R.ic("flame", 13)}5 weeks in a row</em></div>'
          f'<div class="z22bar">{segs}</div></div>')
    days = ''.join(W20.day_card((n, nm, k, 'done', w, src), 'en').replace('class="cd tap dcard"', 'class="cd tap dcard z22dim"')
                   for n, nm, k, w, src in [(1, 'Acceleration &amp; Squat Strength', 'str', ('Mon', ''), 'w3-strength'),
                                            (2, 'Power From The Hips', 'pow', ('Tue', ''), 'w2-padel'),
                                            (3, 'Engine Room', 'cond', ('Thu', ''), 'w4-everyday'),
                                            (4, 'Upper Body &amp; Shoulder Armour', 'str', ('Sat', ''), 'u1-tennis-same')])
    inner = (R.status() + hdr('Sunday · Load &amp; Build, week 2', 'Evening, Alex') + wk + week_done_card()
             + '<div class="sl">This week</div><div class="odays">' + days + '</div>' + '<div class="pad"></div>' + W20.tabs5(0, 'en'))
    return R.screen(inner, 'lean-pow', False, 'en', 'w20s z22s z23s')


def between():
    done = ('<div class="cd tap z23cy"><img src="img/w3-strength.webp" alt=""><span class="z23cyt"><small>Cycle 2 complete</small>'
            '<b>Load &amp; Build</b><em>Finished 4 Jan · see it on Progress</em></span></div>')
    card = _re.sub(r'<span class="r19c2">.*?</span>', '', R19.c_card(2), count=1, flags=_re.S)
    nxt = ('<div class="sl">Up next</div><div class="cd z23nx">' + card.replace('class="r19cc', 'class="r19cc z23rc', 1) + '</div>'
           '<div class="z23ask"><p><b>Ready for Cycle 3?</b> Message Amir to start it.</p>'
           f'<div class="start">{WA}Message Amir</div></div>')
    keep = ('<div class="sl">Between cycles</div><p class="z23p s">No new week until Cycle 3 starts. Want to keep moving? Any session from Load &amp; Build still works.</p>'
            '<div class="cd tap z23ex"><span class="z23exi k-str">' + I3.oc('kettlebell', 34) + '</span><span class="exn"><b>Upper Body &amp; Shoulder Armour</b>'
            '<small>The one you did least this cycle. A good one to repeat.</small></span>' + R.chev() + '</div>'
            '<div class="cd tap fold z22fold"><span class="exn"><b>Repeat a session</b><small>Cycle 2 · 4 sessions</small></span>' + R.chev(down=True) + '</div>')
    inner = R.status() + hdr('Monday · between cycles', 'Morning, Alex') + done + nxt + keep + '<div class="pad"></div>' + W20.tabs5(0, 'en')
    return R.screen(inner, 'lean-pow', False, 'en', 'w20s z22s z23s')


def road_done():
    return mini('<div class="z23rdn"><span class="r19mn flag z23flag">' + R19.ic(R19.FLAG, 18) + '</span><small class="z23eb">Roadmap complete</small>'
                '<h3 class="z23t">Five stops, done.</h3><p class="z23p">That was the last cycle of your plan. I’ll be in touch about what comes next.</p>'
                '<div class="start">Share the whole road</div><u class="z23u">What comes next? Message Amir any time.</u></div>', 'z23ssm')


def progress_day_one():
    html = Z22.progress()
    a = html.index('<div class="sl">Your numbers</div>')
    b = html.index('<div class="pad"></div>')
    empty = ('<div class="cd z23empty">' + I3.oc('sparkle', 40) + '<b>Nothing here yet.</b>'
             '<p>Your numbers, your records and your moments fill in as you train.</p></div>')
    html = html[:a] + empty + html[b:]
    html = html.replace(G18.ring(2, 4, 62), G18.ring(0, 4, 62)).replace('2 of 4 weeks', '0 of 4 weeks')
    html = _re.sub(r'<div class="g18tiles">.*?</div>', '', html, count=1, flags=_re.S).replace(G18.SHARE, '')
    return html.replace('2 of 4 outcomes', '0 of 4 outcomes').replace('Week 2 of 5', 'Week 1 of 5')


# ---------------- 7 · the account sheet ----------------
def acct_row(label, val='', arrow=True, cls=''):
    return f'<div class="z23ar {cls}"><b>{label}</b>{val}{R.chev() if arrow else ""}</div>'


def seg(a, b, on=0):
    return f'<span class="z23seg"><span class="{"on" if on == 0 else ""}">{a}</span><span class="{"on" if on == 1 else ""}">{b}</span></span>'


def account(armed=False, waiting=False):
    head = ('<div class="z23ah"><span class="av z23me">AR</span><span><small>Your account</small><b>Alex Rivera</b>'
            '<em>Signed in on this phone.</em></span></div>')
    you = ('<div class="z23grp"><small>You and the crew</small>' + acct_row('Your photo') + acct_row('Your page')
           + acct_row('Your game') + acct_row('What the crew sees') + '</div>')
    app = ('<div class="z23grp"><small>The app</small>' + acct_row('Language', seg('English', 'فارسی'), False)
           + acct_row('Theme', seg('Light', 'Dark'), False) + acct_row('Reminders', '<em>On · 6pm</em>')
           + acct_row('Install the app') + '</div>')
    help_ = '<div class="z23grp"><small>Help</small>' + acct_row('How the app works') + acct_row('Privacy') + '</div>'
    wait = ('<p class="z23wt">' + CLOUD + '1 session report is still waiting for signal. It stays on this phone and goes when you sign in here again.</p>'
            if waiting else '')
    out = ('<div class="z23so">' + wait + ('<span class="z23out arm">Tap again to sign out</span>' if armed else '<span class="z23out">Sign out</span>')
           + '<small>Your training stays saved. Sign in again with your username and password.</small></div>')
    body = head + app + you + help_ + out
    if armed:
        body = f'<div style="margin-top:-318px">{body}</div>'
    return tall(hdr() + sheet(body), 'lean-pow', 'z23acc', 780)


# ---------------- the board section ----------------
def fig(cap, sub, inner):
    return f'<figure class="w20f"><div class="w20cap"><em class="z22new">تازه</em><b>{cap}</b><small>{sub}</small></div>{inner}</figure>'


def row(title, figs):
    return f'<h3 class="w20h">{title}</h3><div class="w20row">{"".join(figs)}</div>'


NOTES = [
    ('ورود و بار اول', 'همه‌ی کلمه‌ها همون کلمه‌های اپ امروزن. ورود: عکس بالا، نوشته زیرش روی سفید (انتخاب تو)، یه دکمه‌ی مشکی. '
                      'خطا زیر جعبه‌ها، با همون جمله‌ی امروز. صفحه‌ی خطا چهار نوع داره (بدون اینترنت، برنامه قبول نمی‌شه، گیر کرد، دموی دوره)؛ '
                      'همه یه شکل، فقط کلمه‌ها و دکمه فرق دارن. «خوش اومدی» یه نیم‌صفحه با امضای تو؛ «اولین سرویس» یه ردیف روی خانه تا دو هفته.'),
    ('یه ست در هر صفحه', 'امروز این صفحه کل کارت حرکت رو با جدول همه‌ی ست‌ها نشون می‌ده. اینجا فقط ست الان بزرگه: وزن، تکرار، «چقدر سخت؟»؛ '
                         'ست‌های دیگه یه خط کوچیک زیرش. جعبه‌ی وزن خالیه و فقط «دفعه‌ی قبل» رو می‌گه، پیشنهاد وزن نمی‌ده (<bdi>PRG-2</bdi>). '
                         'استراحت همونیه که توی دور جلسه انتخاب کردی.'),
    ('منوی ⋯', 'پنج تا کار، همون پنج تای امروز: مکث، یه ست در هر صفحه، پرسیدن از امیر، «اینجا تموم کن»، از نو. دو تای آخر که برنمی‌گردن جدا و پایین‌ان. '
              'تأیید مثل امروز با لمس دوم، بدون پنجره: دکمه چهار ثانیه قرمز می‌شه و می‌گه چی پاک می‌شه.'),
    ('«یه چیزی درست نیست»', 'امروز هم هست: اگه کارت درد تو توی یادداشت‌ها باشه همونو باز می‌کنه، وگرنه واتساپ. اینجا یه نیم‌صفحه با کارت تو و یه دکمه‌ی مشکی. '
                            'وقتی وسط جلسه «اینجا تموم کن» می‌زنه و «درد» رو انتخاب می‌کنه، همون دو تا راه زیرش باز می‌شن.'),
    ('بدون اینترنت', 'هیچ جلسه‌ای گم نمی‌شه، پس بازیکن باید ببینه جلسه‌اش کجاست. بعد از <bdi>Done</bdi> یه خط با پنج حالت، همون پنج تای امروز. '
                     'روی خانه یه نوار کوچیک زیر سلام. «نسخه‌ی تازه» هیچ‌وقت وسط جلسه نمیاد.'),
    ('خالی و بین چرخه‌ها', 'هفته تموم شد: «بعدی» جاش رو به یه کارت تیک می‌ده و یه پیشنهاد از کتابخونه. بین چرخه‌ها: چرخه‌ی تموم‌شده، ایستگاه بعدی از نقشه‌ی راه، '
                           'و «به امیر پیام بده» تنها دکمه‌ی مشکی. کل نقشه تموم شد: <bdi>Share</bdi>. <bdi>Progress</bdi> روز اول: کارت هدف و راه هستن، عددها هنوز نه.'),
    ('حساب و تنظیمات', 'امروز یه فهرست درازه. اینجا سه دسته: تو و تیم، خود اپ (زبان، تیره، یادآورها، نصب)، کمک. خروج پایین و جدا، با لمس دوم، '
                       'و اگه گزارشی هنوز منتظر اینترنته همون‌جا می‌گه. واحد وزن اینجا نیست، چون روی هر جعبه‌ی وزنه.'),
]

LATER = [
    '✓ جواب تو (۸ دسامبر): کارت روز استراحت نداریم. بازیکن‌ها خودشون انتخاب می‌کنن کدوم روز تمرین کنن و ما بهشون نمی‌گیم استراحت کن (<bdi>SES-17</bdi>).',
    '⏸ «استرس» و «حال کلی»: گفتی حذف بشن، ولی امتیاز روز (<bdi>REC-2</bdi>) میانگین خواب، انرژی، استرس و حال کلیه و بدون این دو تا هیچ روزی زرد یا قرمز نمی‌شه. دوباره پرسیدم: هر پنج تا بمونن توی یه کارت جمع‌وجور (پیشنهاد من)، یا بعداً <bdi>REC-2</bdi> جدا عوض بشه.',
]


def section():
    r1 = [fig('ورود', 'عکس بالا، یه دکمه‌ی مشکی', signin()),
          fig('ورود، اشتباه', 'جمله‌ی امروز، زیر جعبه‌ها', signin(True)),
          fig('خوش اومدی', 'فقط بار اول، با امضای تو', welcome()),
          fig('اولین سرویس', 'یه ردیف روی خانه، دو هفته‌ی اول', home_first()),
          fig('اولین سرویس، باز', 'پنج کار، یکی‌یکی', serve_sheet()),
          fig('بعد از جلسه‌ی اول', 'پیشنهاد نصب', install_toast()),
          fig('بدون اینترنت', 'یکی از چهار صفحه‌ی خطا', offline_error()),
          fig('بارگذاری', '', loading())]
    r2 = [fig('یه ست در هر صفحه', 'فقط ست الان بزرگه', guided()),
          fig('آخرش', 'هیچ‌وقت خودش جلسه رو تموم نمی‌کنه', guided_done())]
    r3 = [fig('منوی ⋯', 'پنج کار، دو تای آخر جدا', more_open()),
          fig('لمس اول روی «از نو»', 'چهار ثانیه، با لمس دوم پاک می‌شه', more_open(True))]
    r4 = [fig('«یه چیزی درست نیست؟»', 'کارت درد تو، از صفحه‌ی روز', pain_card()),
          fig('«اینجا تموم کن» با درد', 'همون دو تا راه زیرش', early_stop())]
    r5 = [fig('بعد از <bdi>Done</bdi>، بدون اینترنت', '', after_offline()),
          fig('اون خط، پنج حالت', '', send_states()),
          fig('نوار خانه و نسخه‌ی تازه', '', banners())]
    r6 = [fig('هفته تموم شد', '', home_week_done()),
          fig('بین چرخه‌ها', '', between()),
          fig('کل نقشه تموم شد', '', road_done()),
          fig('<bdi>Progress</bdi>، روز اول', 'عددها تا اولین جلسه خالی‌ان (روی همون صفحه‌ی الکس کشیده شده)', progress_day_one())]
    r7 = [fig('حساب', 'از دایره‌ی <bdi>AR</bdi>', account()),
          fig('خروج، لمس اول', 'با گزارشی که منتظره', account(True, True)),
          fig('یادآورها', 'همون که توی دور پیام‌ها کشیدیم', M10.settings())]
    notes = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in NOTES)
    later = ''.join(f'<li>{x}</li>' for x in LATER)
    return ('<div id="z23"><h2>۳. صفحه‌هایی که جا افتاده بودن: هفت تای مهم</h2>'
            '<p class="ns">همه‌ی کلمه‌ها و دکمه‌ها از اپ امروز اومدن؛ چیزی اضافه نشده، فقط ترتیب و شکل. قانون‌های ساخت توی همه رعایت شدن. '
            'یه شکل برای هر صفحه، چون همه از زبانی میان که خودت انتخاب کردی؛ جایی که دو راه واقعی بود، پایین پرسیدم.</p>'
            + row('۱. ورود و بار اول', r1) + row('۲. یه ست در هر صفحه', r2) + row('۳. منوی ⋯ وسط جلسه', r3)
            + row('۴. یه چیزی درست نیست', r4) + row('۵. بدون اینترنت و ذخیره', r5) + row('۶. خالی و بین چرخه‌ها', r6)
            + row('۷. حساب و تنظیمات', r7)
            + f'<div class="panel f4after"><h3>چرا این شکلی</h3><table class="tok z22tab"><tbody>{notes}</tbody></table></div>'
            + f'<div class="panel f4after"><h3>برای بعد، جواب داده شد</h3><ul class="v21next">{later}</ul></div></div>')


CSS = '''
#z23 .w20h{margin:26px 4px 8px;font-size:17px}
#z23 .w20row{display:flex;gap:18px;overflow-x:auto;align-items:flex-start;padding:4px 4px 16px;direction:ltr;scroll-snap-type:x proximity}
#z23 .w20f{flex:0 0 316px;margin:0;scroll-snap-align:start}
#z23 .w20f>.scr{margin:0 auto}
#z23 .w20cap{direction:rtl;text-align:right;margin:0 6px 8px;min-height:62px}
#z23 .w20cap b{display:block;font-size:14.5px}
#z23 .w20cap small{display:block;font-size:12px;color:var(--mut);line-height:1.55}
.z23f{background:var(--pg);overflow:hidden;position:relative}
.z23mini{padding:12px!important;background:var(--pg)}
.z23eb{display:block;font-size:12px;font-weight:600;color:var(--sub);margin:4px 0 8px}
.z23t{font-size:20px;font-weight:600;margin:0 0 8px;line-height:1.2}
.z23p{font-size:13.5px;line-height:1.55;margin:0 0 12px;color:var(--ink)}
.z23p.s{font-size:13px;color:var(--sub);margin:0 4px 12px}
.z23note{font-size:12px;color:var(--sub);line-height:1.5;margin:12px 0 0}
.z23note.c{text-align:center;margin-top:8px}
.z23sample{font-size:11.5px;color:#B4460C;background:#FFF1E6;border-radius:8px;padding:4px 8px;margin:0 0 12px}
.z23u{display:block;text-align:center;text-decoration:none;font-size:13px;font-weight:600;color:var(--sub);margin-top:12px}
.z23blk{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#17171C;color:#fff;border-radius:99px;height:40px;padding:0 18px;font-weight:600;font-size:14px}
.z23blk.wide{flex:1;height:48px;font-size:15px}
.z23sh{padding:8px 16px 20px}
.z23sh .start{margin:12px 0 0}
/* sign-in */
.z23nob .tb{display:none}
.z23cov{height:220px}
.z23si{margin:16px 4px 4px}
.z23si>small{font-size:12px;font-weight:700;color:#C2410C}
.z23si h2{font-size:26px;font-weight:600;line-height:1.15;margin:4px 0 2px}
.z23si>p{font-size:14px;color:var(--sub);margin:0 0 16px}
.z23fd{display:flex;align-items:center;gap:8px;background:var(--cd);border-radius:14px;padding:8px 14px;margin-bottom:8px;box-shadow:inset 0 0 0 1.5px var(--hair)}
.z23fd span{font-size:12px;color:var(--sub);width:72px;flex:none}
.z23fd b{flex:1;font-size:15px;font-weight:500}
.z23fd i{color:var(--sub);display:grid}
.z23fd.bad{box-shadow:inset 0 0 0 1.5px #E5487F}
.z23err{font-size:12.5px;line-height:1.45;color:#B0185A;background:#FDEBF2;border-radius:12px;padding:8px 12px;margin:0 0 4px}
.z23go{margin:12px 0 0!important}
.z23help{font-size:12.5px;color:var(--sub);text-align:center;margin:12px 0 0}
.z23help b{color:var(--ink)}
.z23foot{font-size:12px;color:var(--sub);text-align:center;margin:24px 0 8px}
/* welcome, errors */
.z23ghost{height:150px;border-radius:20px;background:var(--cd);margin:16px 0 0;opacity:.7}
.z23ghost.s{height:90px;margin-top:12px}
.z23wel{text-align:center;padding:8px 4px 0}
.z23big{width:56px;height:56px;font-size:16px;margin:0 auto 8px}
.z23wel small{display:block;font-size:12px;font-weight:600;color:var(--sub)}
.z23wel h3{font-size:24px;font-weight:600;margin:2px 0 8px}
.z23wel p{font-size:13.5px;line-height:1.5;margin:0 0 8px}
.z23wel em{display:block;font-family:Georgia,serif;font-size:16px;margin:4px 0 4px}
.z23wel u{display:block;text-decoration:none;font-size:13px;font-weight:600;color:var(--sub);margin-top:12px}
.z23er{text-align:center;padding:96px 16px 0}
.z23eri{display:inline-grid;place-items:center;width:84px;height:84px;border-radius:50%;background:var(--cd);box-shadow:var(--sh);margin-bottom:16px}
.z23er h3{font-size:22px;font-weight:600;margin:0 0 8px}
.z23er p{font-size:13.5px;line-height:1.55;margin:0 0 8px}
.z23er p.z23sub{font-size:12.5px;color:var(--sub)}
.z23er .start{margin-top:24px}
.z23ok{display:inline-grid;place-items:center;width:72px;height:72px;border-radius:50%;background:#7C83FF;color:#fff;margin-bottom:12px}
.z23ok.sm{width:44px;height:44px;margin:0;flex:none}
.z23ldm{height:240px;display:grid;place-items:center}
.z23ld{display:flex;flex-direction:column;align-items:center;gap:12px}
.z23ld small{font-size:12.5px;color:var(--sub)}
.z23spin{width:22px;height:22px;border-radius:50%;border:2.5px solid #E3E4EC;border-top-color:#17171C}
/* first serve */
.z23serve{display:flex;align-items:center;gap:12px;padding:10px 12px;margin-top:12px}
.z23sr{position:relative;width:36px;height:36px;display:grid;place-items:center;flex:none}
.z23sr svg{position:absolute;inset:0}
.z23sr circle{fill:none;stroke-width:3.5}
.z23sr .t{stroke:#ECEDF2}.z23sr .f{stroke:#FFA552;stroke-linecap:round}
.z23sr b{font-size:12px;font-weight:700}
.z23sts{display:flex;flex-direction:column}
.z23st{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--hair)}
.z23st:first-child{border-top:0}
.z23st>span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;box-shadow:inset 0 0 0 1.5px var(--hair);flex:none}
.z23st.done>span{background:#FFA552;color:#fff;box-shadow:none}
.z23st b{flex:1;font-size:14px;font-weight:600}
.z23st.done b{color:var(--sub);text-decoration:line-through}
.scr>.z23toast,.z23toast{position:absolute;left:10px;right:10px;bottom:12px;z-index:6;background:var(--cd);border-radius:20px;padding:16px;box-shadow:0 10px 30px rgba(23,23,28,.22)}
.z23toast b{font-size:15px}
.z23toast p{font-size:13px;line-height:1.5;margin:4px 0 12px;color:var(--sub)}
.z23toast div{display:flex;align-items:center;gap:16px}
.z23toast u{text-decoration:none;font-size:13px;font-weight:600;color:var(--sub)}
/* guided */
.z23gt{display:flex;align-items:center;gap:8px;margin:4px 0 12px}
.z23gtt{flex:1;text-align:center;display:flex;flex-direction:column}
.z23gtt small{font-size:12px;color:var(--sub)}
.z23gtt b{font-size:16px}
.z23q{font-weight:700;font-size:15px}
.z23gn{display:flex;align-items:center;gap:8px;margin:0 4px}
.z23gn h3{font-size:22px;font-weight:600;flex:1}
.z23gl{font-size:13px;color:var(--sub);margin:4px 4px 12px}
.z23gs{padding:16px}
.z23gb{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.z23gb label{display:flex;flex-direction:column;gap:4px;background:var(--pg);border-radius:14px;padding:10px 12px;position:relative}
.z23gb small{font-size:12px;color:var(--sub)}
.z23gb b{font-size:30px;font-weight:300;line-height:1.1}
.z23gb b.z23ph{color:#C3C5CF}
.z23gb em{position:absolute;right:10px;top:10px;font-style:normal;font-size:12px;font-weight:600;background:var(--cd);border-radius:99px;padding:2px 8px}
.z23gh{margin-top:12px}
.z23gh small{font-size:12px;color:var(--sub)}
.z23gh div{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:4px}
.z23gh span{text-align:center;font-size:14px;font-weight:600;padding:8px 0;border-radius:10px;background:var(--pg)}
.z23last{font-size:12.5px;color:var(--sub);margin:8px 4px 8px}
.z23gsl{display:flex;flex-direction:column;gap:4px;margin:0 4px}
.z23gsl div{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub);padding:4px 0}
.z23gsl b{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;box-shadow:inset 0 0 0 1.5px var(--hair)}
.z23gsl .d b{background:#7C83FF;color:#fff;box-shadow:none}
.z23gsl .on{color:var(--ink);font-weight:700}
.z23gsl .on b{box-shadow:inset 0 0 0 2px #7C83FF}
.z23gsl span{flex:1}
.scr>.z23gf,.z23gf{position:absolute;left:10px;right:10px;bottom:12px;display:flex;align-items:center;gap:12px}
.z23prev{font-size:13px;font-weight:600;color:var(--sub);padding:0 4px}
/* the more menu */
.scr>.z23menu,.z23menu{position:absolute;right:12px;bottom:78px;z-index:6;width:236px;background:var(--cd);border-radius:18px;padding:6px;box-shadow:0 10px 30px rgba(23,23,28,.22)}
.z23mi{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:600;padding:11px 10px;border-radius:12px}
.z23mi .w20tg{width:28px;height:17px}.z23mi .w20tg i{width:13px;height:13px}
.z23mi.red{color:#C81E63}
.z23mi.arm{background:#C81E63;color:#fff;font-size:12.5px}
.z23menu hr{border:0;border-top:1px solid var(--hair);margin:4px 8px}
/* pain, early stop */
.z23fh{display:flex;align-items:center;gap:12px;margin:4px 0 12px}
.z23fh b{font-size:17px}
.z23card{padding:12px 16px;margin-bottom:12px}
.z23card>b{font-size:14px;display:block}
.z23card>b small{font-weight:400;color:var(--sub);font-size:12px}
.z23chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.z23chips span{font-size:13px;font-weight:600;padding:6px 12px;border-radius:99px;background:var(--pg)}
.z23chips span.on{background:#7C83FF;color:#fff}
.z23lk{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#3D44D6;padding:8px 0;border-top:1px solid var(--hair)}
.z23lk span{margin-left:auto}
.z23keys{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin:8px 0 4px}
.z23keys span{text-align:center;font-size:12.5px;font-weight:600;padding:7px 0;border-radius:8px;background:var(--pg)}
.z23keys span.on{background:#17171C;color:#fff}
.z23cap{font-size:12px;color:var(--sub)}
.z23nt small{font-size:12px;color:var(--sub)}
.z23nt p{font-size:13px;margin:4px 0 0}
/* offline */
.z23pend{display:flex;align-items:center;gap:8px;margin:0 8px 12px;background:#FFF4E5;color:#8A3B00;border-radius:14px;padding:10px 12px;font-size:12.5px;font-weight:600;line-height:1.4}
.z23pend svg{flex:none}
.z23ss{display:flex;align-items:center;flex-wrap:wrap;gap:8px;background:var(--cd);border-radius:14px;padding:10px 12px;margin-bottom:8px;font-size:12.5px;font-weight:600;line-height:1.4}
.z23ss span{flex:1;min-width:160px}
.z23ss.wait{background:#FFF4E5;color:#8A3B00}
.z23ss.bad{background:#FDEBF2;color:#B0185A}
.z23ss u{text-decoration:none;font-weight:700;color:#3D44D6}
.z23ss.ok svg{color:#3D44D6}
.z23ssm{width:300px}
.z23bn{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;background:var(--cd);border-radius:14px;padding:10px 12px;margin-bottom:8px;font-size:12.5px;line-height:1.4}
.z23bn b{font-weight:700}
.z23bn span{flex:1;color:var(--sub);min-width:150px}
.z23bn u{text-decoration:none;font-weight:700;color:#3D44D6}
.z23bn.dark{background:#17171C;color:#fff}.z23bn.dark span{color:#C9CAD6}.z23bn.dark u{color:#fff}
/* empty and between */
.z23wd{display:flex;align-items:center;gap:12px;padding:16px;margin-top:16px}
.z23wd b{font-size:15px;display:block}
.z23wd small{font-size:12.5px;color:var(--sub)}
.z23ex{display:flex;align-items:center;gap:12px;padding:10px 12px}
.z23exi{width:48px;height:48px;border-radius:14px;background:var(--p);display:grid;place-items:center;flex:none}
.z23cy{position:relative;height:150px;overflow:hidden;margin-top:16px}
.z23cy img{width:100%;height:100%;object-fit:cover;display:block}
.z23cyt{position:absolute;left:0;right:0;bottom:0;background:var(--cd);padding:10px 14px;display:flex;flex-direction:column}
.z23cyt small{font-size:12px;font-weight:700;color:#3D44D6}
.z23cyt b{font-size:17px}
.z23cyt em{font-style:normal;font-size:12px;color:var(--sub)}
.z23nx{background:transparent;box-shadow:none}
.z23rc .r19cpic{height:150px}
.z23rc .r19cb{display:none}
.z23ask{margin:12px 0 0}
.z23ask p{font-size:13.5px;margin:0 4px}
.z23ask .start{margin:12px 0 0}
.z23rdn{text-align:center;padding:16px 8px}
.z23flag{width:52px!important;height:52px!important;margin:0 auto 8px}
.z23empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:24px 16px;margin-top:24px}
.z23empty b{font-size:16px}
.z23empty p{font-size:13px;color:var(--sub);margin:0;line-height:1.5}
/* account */
.z23acc .z23sh{top:96px;overflow:hidden}
.z23ah{display:flex;align-items:center;gap:12px;margin:4px 0 12px}
.z23me{width:52px;height:52px;font-size:15px}
.z23ah span:last-child{display:flex;flex-direction:column}
.z23ah small{font-size:12px;color:var(--sub);font-weight:600}
.z23ah b{font-size:18px}
.z23ah em{font-style:normal;font-size:12px;color:var(--sub)}
.z23grp{background:var(--pg);border-radius:16px;padding:2px 12px;margin-bottom:12px}
.z23grp>small{display:block;font-size:12px;font-weight:600;color:var(--sub);padding:8px 0 2px}
.z23ar{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--hair);font-size:13.5px}
.z23grp>small+.z23ar{border-top:0}
.z23ar b{flex:1;font-weight:600}
.z23ar em{font-style:normal;font-size:12.5px;color:var(--sub)}
.z23seg{display:inline-flex;background:var(--cd);border-radius:99px;padding:2px}
.z23seg span{font-size:12px;font-weight:600;padding:4px 10px;border-radius:99px;color:var(--sub)}
.z23seg span.on{background:#17171C;color:#fff}
.z23so{text-align:center;padding:4px 0 0}
.z23out{display:inline-block;font-size:14px;font-weight:700;color:#C81E63;padding:8px 16px;border-radius:99px}
.z23out.arm{background:#C81E63;color:#fff}
.z23so small{display:block;font-size:12px;color:var(--sub);margin-top:4px;line-height:1.45}
.z23wt{display:flex;gap:8px;align-items:flex-start;text-align:left;font-size:12.5px;line-height:1.45;color:#8A3B00;background:#FFF4E5;border-radius:12px;padding:8px 12px;margin:0 0 8px}
.z23wt svg{flex:none;margin-top:2px}
'''
