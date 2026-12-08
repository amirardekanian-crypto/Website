# Round 10 of the redesign board: messages (2026-12-07).
# Live today: Amir's words live in four places. Home's week note (the Front Page: "Alex," his note, the drawn signature and photo);
# the Coach tab (YOUR COACH / COACH AMIR / STRENGTH & CONDITIONING COACH, a "This is me" card, the WhatsApp card with his photo,
# the number again, How the app works, then NOTES FROM AMIR: seven closed rows); the Inbox (the tray beside the initials: crew
# cheers, replies, likes, joins, his Mailbag answers, phone-made rows for a new week note, note or cycle, and the app's news as
# "Amir: What's new in the app" with every title joined by dots); and the news sheet ("From Amir · 7 December", bullets, "Amir").
# Reminders: four switches (Train, Log your habits, The crew, A new cycle), an hour that moves one per tap, 8am to 10pm.
import icons3 as I3

R = None

BELL = ('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
        '<path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>')
TRAY = ('<path d="M4 13l2.2-7h11.6L20 13v5H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
        '<path d="M4 13h4.5l1.2 2h4.6l1.2-2H20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>')
COPY = ('<rect x="8" y="8" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>'
        '<path d="M5 15V6.5A1.5 1.5 0 0 1 6.5 5H15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>')


def svg(body, size=18):
    return f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true">{body}</svg>'


def amir(size=''):
    return f'<span class="av inv m10a {size}">A</span>'


def face(letter, k, badge=''):
    b = f'<span class="m10bd k-{badge[0]}">{I3.oc(badge[1], 14)}</span>' if badge else ''
    return f'<span class="m10fc k-{k}">{letter}{b}</span>'


def frame(inner, cls='', lean='recov', tabs=True):
    tb = R.tabbar(3) if tabs else ''
    return (f'<div class="scr mini f4f m10f {cls}"><div class="aur top lean-{lean}"><span class="aurl"></span></div>{R.status()}'
            f'{inner}{tb}</div>')


def day(t):
    return f'<div class="m10day">{t}</div>'


# ---------------- a · today's places, redrawn ----------------
def irow(fc, line, sub='', act='', new=False):
    a = f'<span class="m10act">{act}</span>' if act else ''
    s = f'<small>{sub}</small>' if sub else ''
    n = '<i class="m10new"></i>' if new else ''
    return f'<div class="m10row">{fc}<span class="m10rb"><b>{line}</b>{s}</span>{a}{n}</div>'


def dir_a():
    head = (f'<div class="m10hd"><span class="m10bk">{R.ic("back", 16)}</span><span class="m10ht"><small>Last 7 days</small><b>Inbox</b></span></div>')
    body = ('<div class="cd m10list">'
            + day('Today')
            + irow(amir('sm2'), 'What’s new · 4 things', 'A quieter Inbox, and 3 more', '', True)
            + irow(face('M', 'cond', ('pow', 'flame')), '<em>Mina</em> cheered you', '', 'Cheer back', True)
            + day('Yesterday')
            + irow(amir('sm2'), 'Amir wrote your week note', '“Big week. The squat goes up a set…”')
            + irow(face('R', 'str', ('cond', 'heart')), '<em>Reza</em> and 3 others liked your post')
            + day('Saturday')
            + irow(face('S', 'habit'), '<em>Sara</em> joined the crew', '', 'Say hello')
            + irow(amir('sm2'), 'Amir answered your question', 'Padel the day after legs?')
            + '</div>')
    return frame(head + body, 'm10-a', 'recov', tabs=False)


# ---------------- b · the Coach tab is Amir ----------------
KEEP = [('Effort', 'flame', 'pow'), ('Tempo', 'wind', 'recov'), ('Rough days', 'lotus', 'recov'), ('Med ball', 'bolt', 'pow')]


def keep_shelf(new='Med ball'):
    return ('<div class="m10keep">' + ''.join(
        f'<span class="m10kt k-{k}">{I3.oc(o, 30)}<small>{n}</small>{"<i class=m10new></i>" if n == new else ""}</span>' for n, o, k in KEEP)
        + '</div>')


def thread():
    cyc = (f'<div class="m10cyc">{R.pic("pow", "", "m10pic", True, "sample-2-padel")}<span class="m10cyt"><small>Cycle 3 · 30 Nov to 4 Jan</small><b>Whip Crack</b></span></div>')
    return ('<div class="m10th">'
            + day('Mon 30 Nov')
            + cyc
            + '<div class="m10bb">Five weeks of speed. The med ball is back and the squat gets heavier.</div>'
            + day('Mon 7 Dec')
            + '<div class="m10bb"><small>Week 2</small>Big week. The squat goes up a set, the jumps stay the same.</div>'
            + '<div class="m10me">You asked: padel the day after legs?</div>'
            + '<div class="m10bb">Yes, easy. Keep it to an hour.<small class="m10tag">Answered for the crew</small></div>'
            + f'<div class="m10news one">{I3.oc("sparkle", 18)}<b>What’s new in the app · 4 things</b><span class="m10chv">›</span></div>'
            + '</div>')


def dir_b():
    head = (f'<div class="m10ch">{amir("big")}<span class="m10ct"><b>Amir</b><small>Your coach</small></span></div>')
    bar = f'<div class="m10reply">{R.ic("coach", 16)}Reply on WhatsApp</div>'
    return frame(head + keep_shelf() + thread() + bar, 'm10-b', 'recov')


# ---------------- c · one bell ----------------
def dir_c():
    bg = (f'<div class="m10hm"><span class="m10hi"><small>Good evening</small><b>Alex</b></span>'
          f'<span class="m10bell">{svg(BELL, 18)}<i>7</i></span></div>'
          '<div class="cd m10ghost"></div><div class="cd m10ghost s"></div>')
    sheet = ('<div class="m10sheet"><span class="m10grab"></span>'
             '<div class="m10seg"><span class="on">Amir <i>3</i></span><span>Crew <i>4</i></span></div>'
             + irow(amir('sm2'), 'Your week note', '“Big week. The squat goes up a set…”', '', True)
             + irow(amir('sm2'), 'He answered your question', 'Padel the day after legs?', '', True)
             + irow(amir('sm2'), 'What’s new · 4 things', 'A quieter Inbox, and 3 more', '', True)
             + irow(amir('sm2'), 'Your new cycle', 'Whip Crack · 30 Nov')
             + '</div>')
    return frame(bg + sheet, 'm10-c', 'pow', tabs=False)


# ---------------- b's second half: the Inbox, people only ----------------
def inbox_people():
    head = (f'<div class="m10hd"><span class="m10bk">{R.ic("back", 16)}</span><span class="m10ht"><small>Last 7 days</small><b>Inbox</b></span></div>')
    body = ('<div class="cd m10list">'
            + day('Today')
            + irow(face('M', 'cond', ('pow', 'flame')), '<em>Mina</em> cheered you', '', 'Cheer back', True)
            + irow(face('K', 'pow', ('cond', 'heart')), '<em>Kian</em> liked your new mark', 'Box Jump · 60 cm', '', True)
            + day('Yesterday')
            + irow(face('R', 'str', ('cond', 'heart')), '<em>Reza</em> and 3 others liked your post')
            + irow(face('N', 'recov', ('habit', 'sparkle')), '<em>Nima</em> replied to you', '“Same, my legs are gone”')
            + day('Saturday')
            + irow(face('S', 'habit'), '<em>Sara</em> joined the crew', '', 'Say hello')
            + '</div>')
    return frame(head + body, 'm10-in', 'cond', tabs=False)


def coach_top():
    """The top of b's Coach tab when the thread is scrolled up: the keep shelf whole, the WhatsApp card once, the number copied."""
    head = (f'<div class="m10ch">{amir("big")}<span class="m10ct"><b>Amir</b><small>Your coach</small></span></div>')
    wa = (f'<div class="m10wa"><b>Questions, swaps, anything that hurts</b><small>Form videos welcome. I answer on WhatsApp, not in the app.</small>'
          f'<span class="m10wab">{R.ic("coach", 15)}Open WhatsApp</span><span class="m10cp">{svg(COPY, 14)}Copy number</span></div>')
    keep = ('<div class="m10sl">To keep</div><div class="m10grid">' + ''.join(
        f'<span class="m10kt k-{k}">{I3.oc(o, 30)}<small>{n}</small></span>' for n, o, k in
        KEEP + [('Between sessions', 'roller', 'habit'), ('This month', 'star', 'str')]) + '</div>')
    how = '<div class="m10how"><b>How the app works</b><span class="m10chv">›</span></div>'
    peek = (day('Mon 30 Nov') + f'<div class="m10cyc">{R.pic("pow", "", "m10pic", True, "sample-2-padel")}'
            '<span class="m10cyt"><small>Cycle 3 · 30 Nov to 4 Jan</small><b>Whip Crack</b></span></div>')
    return frame(head + wa + keep + how + f'<div class="m10peek">{peek}</div>', 'm10-top', 'recov')


# ---------------- notifications, the same in all three ----------------
def lock():
    n = [('Day 2 is waiting', 'Upper Body & Shoulder Armour', 'now'),
         ('Mina cheered you', 'and 4 more things on the Bell', '12m'),
         ('Amir wrote your week note', 'Big week. The squat goes up a set…', '1h')]
    rows = ''.join(f'<div class="m10ln"><span class="m10lg">AA</span><span class="m10lb"><b>{t}</b><small>{s}</small></span><em>{w}</em></div>' for t, s, w in n)
    return (f'<div class="scr mini m10lock dk"><div class="aur top lean-str"><span class="aurl"></span></div>{R.status()}'
            f'<div class="m10clk"><small>Monday 7 December</small><b>9:41</b></div>{rows}</div>')


SW = [('Train', 'When a session is waiting and a couple of days have passed', 'kettlebell', 'str', True),
      ('Your habits', 'Once a day, at the time you pick', 'drop', 'habit', True),
      ('The crew', 'Cheers, replies and posts, a few at a time', 'heart', 'cond', True),
      ('From Amir', 'Your week note, a new cycle, his answer', 'calendar', 'recov', True)]


def settings():
    rows = ''.join(f'<div class="m10sw"><span class="h9ob k-{k}">{I3.oc(o, 26)}</span><span class="m10swb"><b>{n}</b><small>{s}</small></span>'
                   f'<span class="m10tg{" on" if on else ""}"><i></i></span></div>' for n, s, o, k, on in SW)
    chips = ''.join(f'<span class="{"on" if t == "Evening" else ""}">{t}<small>{h}</small></span>' for t, h in
                    [('Morning', '9:00'), ('Midday', '13:00'), ('Evening', '18:00'), ('Night', '21:00')])
    return ('<div class="scr mini m10set"><div class="m10sh2"><span class="m10grab"></span>'
            '<b class="m10st">Reminders</b><small class="m10ss">On. Nothing before 8am or after 10pm, never more than two a day.</small>'
            f'{rows}<div class="m10sl">Time of day</div><div class="m10tm">{chips}</div><u>Turn them all off</u></div></div>')


def ask():
    return ('<div class="scr mini m10ask"><div class="m10dim"><small>Good evening</small><b>Alex</b></div>'
            '<div class="m10sh2"><span class="m10grab"></span>'
            '<div class="m10ln lite"><span class="m10lg">AA</span><span class="m10lb"><b>Day 2 is waiting</b><small>Upper Body & Shoulder Armour</small></span><em>now</em></div>'
            '<b class="m10st">A nudge when Day 2 is waiting?</b>'
            '<small class="m10ss">Your phone asks you once. Nothing before 8am or after 10pm.</small>'
            '<span class="m10on">Turn them on</span><u>Not now</u></div></div>')


def notif_panel():
    return ('<div class="panel f4after"><h3>اعلان‌ها، توی هر سه یکیه</h3>'
            '<p class="ns">صفحه‌ی قفل همون چیزیه که بیشتر از همه دیده می‌شه، پس اول اونو طراحی کردم: هر اعلان می‌گه دقیقاً چی منتظره '
            '(اسم جلسه، اسم کسی که تشویق کرده، اولین جمله‌ی یادداشتت). صفحه‌ی یادآورها با همون شیءها و رنگ‌ها، و ساعت با چهار دکمه به‌جای یه ساعت یه ساعت جلو بردن. '
            'پرسیدن هم یه نیم‌صفحه است با پیش‌نمایش اعلان، همون لحظه‌هایی که امروز می‌پرسه (نصب کردن، عضو تیم شدن، لمس خودشون)، به‌جای نوار پایین صفحه؛ '
            'پنجره‌ی خود گوشی فقط بعد از «Turn them on» باز می‌شه، چون یه بار بیشتر شانس نداریم.</p>'
            f'<div class="m10nots"><figure>{lock()}<figcaption>صفحه‌ی قفل: هر کدوم می‌گه چی</figcaption></figure>'
            f'<figure>{settings()}<figcaption>یادآورها: چهار کلید، ساعت با یه لمس</figcaption></figure>'
            f'<figure>{ask()}<figcaption>پرسیدن: نیم‌صفحه، همون لحظه‌های امروز (اینجا: بار اول از صفحه‌ی گوشی)</figcaption></figure></div></div>')


def section(today):
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    strip = ('<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(
        f'<figure class="f4today"><img src="img/{f}" alt="" loading="lazy"><figcaption>{c}</figcaption></figure>' for f, c in today) + '</div>')
    return ('<h2>۳. پیام‌ها: انتخاب تو b</h2>'
            '<p class="ns">حرف‌های تو امروز چهار جای مختلفه: یادداشت هفته روی خانه، تب مربی (کارت واتساپ و هفت یادداشت بسته)، '
            'صندوق پیام کنار حروف اسم (تشویق‌ها و لایک‌های تیم، جواب سؤال‌ها، خبرهای اپ، کنار هم) و برگه‌ی خبر. '
            'سؤال اینه که بازیکن حرف‌های تو رو کجا پیدا کنه، و حرف‌های تیم رو کجا.</p>'
            + strip + '<div class="three">'
            + opt('a · همون جاها، از نو', dir_a(),
                  'کمترین تغییر: صندوق همونه با عکس تو، خبرهای اپ یه خط («۴ چیز تازه»)، تب مربی با کاشی‌های یادداشت.',
                  'حرف‌های تو هنوز سه جاست و توی صندوق قاطی لایک‌های تیم.')
            + opt('b · تب مربی یعنی تو', dir_b(),
                  'هر چی تو می‌گی یه جا، به ترتیب زمان، مثل یه گفت‌وگو: چرخه‌ی تازه با عکسش، یادداشت هفته، جواب سؤالش، خبر اپ. '
                  'حباب‌ها مشکی (صدای تو). یادداشت‌های ماندنی (تلاش، تمپو، روزهای سخت) کاشی‌های بالای صفحه‌ان. '
                  'دکمه‌ی «Reply on WhatsApp» پایین صفحه، چون جواب رو اونجا می‌دی. صندوق فقط آدم‌ها می‌شه (پایین).',
                  'تب مربی کمی شلوغ‌تر از امروز؛ یه نقطه روی تبش لازمه وقتی چیز تازه‌ای نوشتی.', True)
            + opt('c · یه زنگوله', dir_c(),
                  'یه جا برای همه‌ی تازه‌ها، از هر صفحه: زنگوله بالای صفحه، دو بخش «Amir» و «Crew».',
                  'یه آیکون دیگه روی همه‌ی صفحه‌ها؛ یادداشت‌های ماندنی هنوز توی تب مربی‌ان، پس حرف تو دو جاست.')
            + '</div>'
            '<div class="panel f4after"><h3>نیمه‌ی دیگه‌ی b: صندوق، فقط آدم‌ها، و بالای تب مربی</h3>'
            '<p class="ns">توی b صندوق کنار حروف اسم فقط مال تیمه: تشویق، لایک، جواب، عضو تازه، هر کدوم با رنگ و شیء خودش و دکمه‌ی «Cheer back» یا «Say hello». '
            'عددش فقط آدم‌ها رو می‌شمره. بالای تب مربی، وقتی گفت‌وگو رو بالا بکشی: کارت واتساپ یه بار (شماره با «Copy number» توشه)، '
            'و همه‌ی یادداشت‌های ماندنی به‌شکل کاشی.</p>'
            f'<div class="m10pair"><figure>{inbox_people()}<figcaption>صندوق: فقط تیم</figcaption></figure>'
            f'<figure>{coach_top()}<figcaption>بالای تب مربی</figcaption></figure></div></div>'
            + notif_panel()
            + '<div class="panel f4after"><h3>چیزهایی که عوض نمی‌شن</h3><ul class="rules">'
            '<li>حرف زدن با تو توی واتساپه؛ اپ چت نمی‌شه. «Reply on WhatsApp» همون‌جا رو باز می‌کنه.</li>'
            '<li>یادداشت هفته روی خانه می‌مونه (Front Page). توی b همون، تازه‌ترین پیام گفت‌وگو هم هست.</li>'
            '<li>یادداشت روی کارت حرکت و پیام آخر جلسه سر جای خودشون می‌مونن، کنار همون چیزی که درباره‌ش‌ان.</li>'
            '<li>یه اجازه برای اعلان، یه بار شانس: اول نیم‌صفحه‌ی خودمون، پنجره‌ی گوشی فقط بعد از «Turn them on».</li>'
            '<li>نه قبل از ۸ صبح، نه بعد از ۱۰ شب، نه بیشتر از دو تا در روز؛ تیم چند تا با هم.</li>'
            '<li>زیر ۱۳ سال: نه صورت، نه اسم (GAME-9). همه‌چی به دو زبان (COM-1).</li>'
            '<li>کلید «From Amir» هست و هر کسی می‌تونه خاموشش کنه (حرف تو).</li>'
            '<li>دمو مثل خود اپ کار می‌کنه، صندوق و تیم هم، با آدم‌های ساختگی؛ فقط به‌جای فرستادن برای تو، روی گوشی خودشون ذخیره می‌شه (حرف تو).</li></ul></div>')


CSS = '''
.m10f{height:640px;display:flex;flex-direction:column}
.m10f .tb{margin-top:auto}
.m10a{font-size:13px}.m10a.sm2{width:30px;height:30px;font-size:11px}.m10a.big{width:46px;height:46px;font-size:17px}
.m10fc{position:relative;flex:none;width:30px;height:30px;border-radius:50%;background:var(--p);color:var(--t);display:grid;place-items:center;font:700 12px Barlow,sans-serif}
.m10bd{position:absolute;right:-5px;bottom:-5px;width:18px;height:18px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 0 0 1.5px #fff}
.m10hd{display:flex;align-items:center;gap:10px;margin:6px 4px 10px}
.m10bk{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.85);display:grid;place-items:center;flex:none}
.m10ht{display:flex;flex-direction:column}.m10ht small{font-size:11.5px;color:var(--sub);font-weight:600}.m10ht b{font-size:24px;font-weight:600;line-height:1.1}
.m10list{padding:4px 12px 6px}
.m10day{font-size:11.5px;font-weight:600;color:var(--sub);margin:10px 2px 4px}
.m10list .m10day:first-child{margin-top:6px}
.m10row{position:relative;display:flex;align-items:center;gap:9px;padding:7px 0}
.m10rb{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.m10rb b{font-size:13px;font-weight:500;line-height:1.25}.m10rb b em{font-style:normal;font-weight:700}
.m10rb small{font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m10act{flex:none;font-size:11.5px;font-weight:600;background:var(--act);color:var(--acton);border-radius:99px;padding:6px 10px}
.m10new{position:absolute;left:-8px;top:50%;margin-top:-3px;width:6px;height:6px;border-radius:50%;background:#FF7EB3}
.m10ch{display:flex;align-items:center;gap:10px;margin:6px 4px 8px}
.m10ct{display:flex;flex-direction:column}.m10ct b{font-size:21px;font-weight:600;line-height:1.1}.m10ct small{font-size:12px;color:var(--sub)}
.m10keep{display:flex;gap:7px;margin:0 0 6px;overflow:hidden}
.m10kt{position:relative;flex:none;width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;background:var(--p);border-radius:16px;padding:8px 4px 7px}
.m10kt small{font-size:10.5px;font-weight:600;color:var(--ink);text-align:center;line-height:1.1}
.m10kt .m10new{left:auto;right:6px;top:8px;margin:0}
.m10th{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;overflow:hidden;padding:4px 0 6px;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 34px);mask-image:linear-gradient(to bottom,transparent 0,#000 34px)}
.m10th .m10day{text-align:center;margin:4px 0 0}
.m10cyc{position:relative;border-radius:18px;overflow:hidden;height:80px;flex:none;max-width:84%}
.m10cyc .pic{position:absolute;inset:0;height:100%;border-radius:0}
.m10cyt{position:absolute;left:10px;bottom:8px;display:flex;flex-direction:column;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.4)}
.m10cyt small{font-size:10.5px;font-weight:600}.m10cyt b{font-size:18px;font-weight:600}
.m10bb{align-self:flex-start;max-width:84%;background:var(--act);color:var(--acton);border-radius:18px 18px 18px 6px;padding:8px 11px;font-size:12.5px;line-height:1.3;flex:none}
.m10bb small{display:block;font-size:10.5px;font-weight:700;opacity:.7;margin-bottom:2px}
.m10bb small.m10tag{margin:4px 0 0;font-weight:600}
.m10me{align-self:flex-end;max-width:78%;background:var(--cd);box-shadow:var(--sh);border-radius:18px 18px 6px 18px;padding:8px 11px;font-size:12.5px;flex:none}
.m10news{align-self:flex-start;max-width:84%;background:var(--cd);box-shadow:var(--sh);border-radius:18px;padding:9px 11px;display:flex;flex-direction:column;gap:4px;flex:none}
.m10news b{font-size:12.5px}.m10news.one{flex-direction:row;align-items:center;gap:7px;padding:8px 11px}.m10news.one b{font-weight:600}.m10news span{display:flex;align-items:center;gap:6px;font-size:12px}.m10news u{font-size:11.5px;color:var(--sub);font-weight:600}
.m10reply{display:flex;align-items:center;justify-content:center;gap:7px;background:var(--act);color:var(--acton);border-radius:99px;height:42px;font-weight:600;font-size:14px;flex:none;margin:2px 0 8px}
.m10f.m10-b .tb{margin-top:0}
.m10hm{display:flex;justify-content:space-between;align-items:center;margin:6px 4px 10px}
.m10hi{display:flex;flex-direction:column}.m10hi small{font-size:12px;font-weight:500}.m10hi b{font-size:24px;font-weight:600}
.m10bell{position:relative;width:38px;height:38px;border-radius:50%;background:var(--cd);box-shadow:var(--sh);display:grid;place-items:center}
.m10bell i{position:absolute;right:-3px;top:-3px;min-width:18px;height:18px;border-radius:9px;background:#FF7EB3;color:#fff;font:700 10.5px Barlow,sans-serif;font-style:normal;display:grid;place-items:center;padding:0 4px}
.m10ghost{height:150px;margin-bottom:10px;opacity:.6}.m10ghost.s{height:90px}
.scr>.m10sheet{position:absolute;left:0;right:0;bottom:0;background:var(--cd);border-radius:24px 24px 0 0;padding:8px 14px 14px;box-shadow:0 -10px 30px -12px rgba(23,23,40,.35);z-index:3}
.m10-c:after{content:"";position:absolute;inset:0;background:rgba(15,16,21,.28);z-index:2}
.m10grab{display:block;width:38px;height:4px;border-radius:2px;background:#D9DAE2;margin:0 auto 10px}
.m10seg{display:flex;background:var(--pg);border-radius:99px;padding:3px;margin-bottom:6px}
.m10seg span{flex:1;text-align:center;font-size:13px;font-weight:600;padding:7px 0;border-radius:99px;color:var(--sub)}
.m10seg span.on{background:var(--act);color:var(--acton)}
.m10seg i{font-style:normal;font-size:11px;opacity:.75;margin-left:3px}
.m10pair{display:flex;gap:18px;flex-wrap:wrap;justify-content:center}.m10pair figure{margin:0;flex:1;min-width:270px;max-width:340px}
.m10pair figcaption,.m10nots figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.m10wa{background:var(--act);color:var(--acton);border-radius:20px;padding:12px 13px;display:flex;flex-direction:column;gap:4px;margin-bottom:4px}
.m10wa b{font-size:15px;line-height:1.2}.m10wa small{font-size:11.5px;opacity:.8}
.m10wab{display:flex;align-items:center;justify-content:center;gap:6px;background:var(--acton);color:var(--act);border-radius:99px;height:38px;font-weight:600;font-size:13.5px;margin-top:6px}
.m10cp{display:flex;align-items:center;justify-content:center;gap:5px;font-size:12px;font-weight:600;opacity:.85;margin-top:4px}
.m10sl{font-size:12.5px;font-weight:600;color:var(--sub);margin:10px 4px 6px;display:flex;justify-content:space-between}
.m10grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.m10grid .m10kt{width:auto;padding:10px 4px 8px}
.m10chv{font-size:16px}
.m10how{display:flex;justify-content:space-between;align-items:center;background:var(--cd);box-shadow:var(--sh);border-radius:16px;padding:11px 13px;margin-top:8px;font-size:13px}
.m10peek{margin-top:4px}.m10peek .m10day{text-align:center}.m10peek .m10cyc{max-width:none}
.m10nots{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}.m10nots figure{margin:0;flex:1;min-width:250px;max-width:320px}
.m10lock{height:470px;background:#0F1015;color:#F1F2F5}
.m10lock .aur.top{height:300px;opacity:.55}
.m10clk{display:flex;flex-direction:column;align-items:center;margin:14px 0 22px}.m10clk small{font-size:13px;font-weight:500}.m10clk b{font-size:58px;font-weight:500;line-height:1}
.m10ln{display:flex;align-items:center;gap:9px;background:rgba(255,255,255,.14);backdrop-filter:blur(8px);border-radius:18px;padding:9px 10px;margin-bottom:7px}
.m10ln.lite{background:var(--pg);color:var(--ink);margin:2px 0 12px;width:100%}
.m10lg{flex:none;width:30px;height:30px;border-radius:8px;background:#17171C;color:#fff;font:700 10px Barlow,sans-serif;display:grid;place-items:center;box-shadow:0 0 0 1px rgba(255,255,255,.25)}
.m10lb{flex:1;min-width:0;display:flex;flex-direction:column;text-align:left}.m10lb b{font-size:12.5px}.m10lb small{font-size:11.5px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m10ln em{font-style:normal;font-size:10.5px;opacity:.7;align-self:flex-start}
.m10set,.m10ask{height:470px;background:#DADBE3;font-family:Barlow,sans-serif;direction:ltr}
.scr>.m10sh2{position:absolute;left:0;right:0;bottom:0;background:var(--cd);border-radius:24px 24px 0 0;padding:10px 14px 14px;display:flex;flex-direction:column;align-items:stretch}
.m10st{font-size:18px;font-weight:600;text-align:center}.m10ss{font-size:11.5px;color:var(--sub);text-align:center;margin:3px 0 6px;line-height:1.3}
.m10sw{display:flex;align-items:center;gap:9px;padding:6px 0;border-top:1px solid var(--hair)}
.m10sw .h9ob{width:36px;height:36px}
.m10swb{flex:1;display:flex;flex-direction:column;min-width:0}.m10swb b{font-size:13px}.m10swb small{font-size:10.5px;color:var(--sub);line-height:1.2}
.m10tg{flex:none;width:40px;height:24px;border-radius:12px;background:#D9DAE2;position:relative}.m10tg i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff}
.m10tg.on{background:#17171C}.m10tg.on i{left:19px}
.m10tm{display:flex;gap:5px}.m10tm span{flex:1;display:flex;flex-direction:column;align-items:center;background:#EDEDF2;border-radius:14px;padding:6px 0;font-size:11.5px;font-weight:600}
.m10tm span small{font-size:10px;font-weight:500;color:var(--sub)}.m10tm span.on{background:#17171C;color:#fff}.m10tm span.on small{color:#C9CBD3}
.m10set u,.m10ask u{font-size:12px;font-weight:600;color:var(--sub);text-align:center;margin-top:10px}
.m10dim{display:flex;flex-direction:column;align-items:center;margin-top:60px;color:#5F636E}.m10dim b{font-size:22px;color:#17171C}.m10dim small{font-size:12px}
.m10on{display:flex;align-items:center;justify-content:center;background:#17171C;color:#fff;border-radius:99px;height:44px;font-weight:600;font-size:14.5px;margin-top:8px}
'''
