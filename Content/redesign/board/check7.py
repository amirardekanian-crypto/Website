# The readiness check, redesigned (Amir, 2026-12-07: "change the check up the way you like, add or remove questions,
# those are gonna change the training later"). A card on the day page, not a window in front of Start.
# Kept: sleep, energy, sore muscles (now with where). New: anything hurting (with where), court in the last 24 hours.
# Gone: stress (the app does nothing with it) and "overall" (it repeats the other four).
R = None

REGIONS = ['Ankle & calf', 'Knee', 'Hip & groin', 'Hamstring', 'Low back', 'Shoulder', 'Elbow & wrist']


def dots(sel, k):
    return '<span class="c7d">' + ''.join(f'<i class="{"on k-" + k if i == sel else ""}"></i>' for i in range(1, 6)) + '</span>'


def scale(label, lo, hi, sel, k):
    return (f'<div class="c7r"><div class="c7l"><b>{label}</b></div>{dots(sel, k)}'
            f'<div class="c7e"><small>{lo}</small><small>{hi}</small></div></div>')


def chips(label, opts, sel, sub=''):
    cs = ''.join(f'<span class="c7c{" on" if o == sel else ""}">{o}</span>' for o in opts)
    s = f'<small class="c7s">{sub}</small>' if sub else ''
    return f'<div class="c7r"><div class="c7l"><b>{label}</b>{s}</div><div class="c7cs">{cs}</div></div>'


def where(sel):
    cs = ''.join(f'<span class="c7c sm{" on" if r in sel else ""}">{r}</span>' for r in REGIONS)
    return f'<div class="c7w"><small>Where?</small><div class="c7cs">{cs}</div></div>'


def court_row():
    return ('<div class="c7r"><div class="c7l"><b>Court, last 24 hours</b><small class="c7s">from your Court Log</small></div>'
            '<div class="c7log"><span>Padel · 90 min · hard</span><u>Change</u></div>'
            '<small class="c7s c7nl">Nothing logged? It asks Played? None · Light · Hard, and saves it to the Court Log.</small></div>')


def cover():
    return ('<div class="c7cov"><span class="chip k-pow">Power</span><span class="chip k-str">Strength</span>'
            '<small>Day 1</small><h3>Acceleration and squat strength</h3></div>')


def asking():
    card = ('<div class="cd c7card"><div class="c7h"><b>How are you walking in?</b>'
            '<small>Ten seconds. It changes today\'s targets, never your programme.</small></div>'
            + scale('Sleep', 'poor', 'great', 4, 'habit')
            + scale('Energy', 'empty', 'full', 3, 'pow')
            + scale('Sore muscles', 'very', 'not at all', 2, 'cond') + where({'Hamstring'})
            + chips('Anything hurting?', ['No', 'Yes'], 'No', 'Pain, not soreness')
            + court_row()
            + '</div>')
    start = '<div class="l6go">Start</div>'
    return (f'<div class="scr mini f4f c7f"><div class="aur top lean-str"><span class="aurl"></span></div>{R.status()}'
            f'{cover()}{card}{start}</div>')


def answered():
    card = ('<div class="cd c7done"><div class="c7dh"><b>Walking in</b><span class="c7edit">Change</span></div>'
            '<div class="c7tags"><span>Slept well</span><span>Half full</span><span>Sore hamstrings</span><span>No pain</span><span>Padel yesterday, hard</span></div>'
            '<div class="c7eff"><b>Today</b><span>Jumps and landings halved, because you are sore.</span>'
            '<u>Train as written</u></div></div>')
    start = '<div class="l6go">Start</div>'
    cards = (R.ex_closed(1, 'Box Jump', '2 × 4 · halved today · rest 90 s', 'pow')
             + R.ex_closed(2, 'Barbell Back Squat', '4 × 6 · effort 7 · rest 2 min 30 s', 'str'))
    return (f'<div class="scr mini f4f c7f"><div class="aur top lean-str"><span class="aurl"></span></div>{R.status()}'
            f'{cover()}{card}{start}{cards}</div>')


RULES = [
    ('Sleep · Energy', 'کم', 'هر «effort» یکی کمتر، هیچ‌وقت زیر ۶؛ روز خیلی بد فقط گرم کردن، اولین حرکت توانی و اولین حرکت اصلی (مثل الان)', 'now'),
    ('Sore muscles + کجا', 'کوفته', 'پرش و فرود نصف، خیلی کوفته حذف (مثل الان). «کجا» تازه است: فقط حرکت‌هایی که به همون جا بار می‌دن سبک می‌شن', 'now'),
    ('Anything hurting? + کجا', 'آره', 'تازه: حرکت‌هایی که به همون جا بار می‌دن «عوضش کن یا ردش کن» می‌گیرن، و به تو خبر می‌ده. درد با کوفتگی فرق داره (همون مقاله‌ی Sore or Hurt)', 'new'),
    ('Court, last 24 hours', 'از Court Log', 'سؤال جدا نیست: همون فعالیتیه که توی Court Log ثبت شده (امروز هم چکاپ دیروز رو نشون می‌ده). اگه چیزی ثبت نشده، می‌پرسه و توی Court Log ذخیره می‌کنه، که به قدم‌ها هم اضافه می‌شه. فعلاً چیزی رو عوض نمی‌کنه (REC-7)؛ قانونش بعداً با تو', 'later'),
]


def section():
    rows = ''.join(f'<tr><td><bdi dir="ltr">{q}</bdi></td><td>{a}</td><td>{t}</td></tr>' for q, a, t, _ in RULES)
    return ('<h2>۴. چکاپ آمادگی، از نو</h2>'
            '<p class="ns">به من سپردی. حالا یه کارت روی صفحه‌ی روزه، بالای «شروع»، نه پنجره‌ای که جلوی شروع رو بگیره. '
            'اگه بدون جواب «شروع» رو بزنن، یه بار همین کارت به‌شکل نیم‌صفحه میاد، با «بدون این شروع کن». '
            'هر سؤال یه کاری با تمرین امروز می‌کنه؛ سؤالی که کاری نمی‌کنه رفت.</p>'
            '<div class="phones">'
            + R.phone(asking(), 'جواب دادن: پنج سؤال، ده ثانیه')
            + R.phone(answered(), 'بعد از جواب: یه خط، و چی عوض شد')
            + '</div>'
            '<div class="grid2 f4after"><div class="panel"><h3>هر جواب چی کار می‌کنه</h3>'
            f'<table class="tok c7rules"><tr><th>سؤال</th><th>جواب</th><th>امروز</th></tr>{rows}</table></div>'
            '<div class="panel"><h3>چی رفت، چی اومد</h3><ul class="rules">'
            '<li><b>رفت:</b> «استرس»: اپ هیچ کاری باهاش نمی‌کرد و خیلی‌ها نمی‌دونن چی جواب بدن؛ توی پیام‌هات می‌تونی بپرسی.</li>'
            '<li><b>رفت:</b> «روی هم رفته»: همون چهار تای قبله.</li>'
            '<li><b>اومد:</b> «جایی درد می‌کنه؟» با «کجا»، جدا از کوفتگی. «کجا» همون جاهای بدنه که هر حرکت توی Spine داره، پس اپ می‌دونه کدوم حرکت به اون جا بار می‌ده.</li>'
            '<li><b>درستش کردم:</b> «زمین، ۲۴ ساعت گذشته» رو دور قبل یه سؤال جدا کشیده بودم؛ اپ همین الان Court Log داره و چکاپ ورزش دیروز رو ازش نشون می‌ده. پس جای دوم ثبت نمی‌شه: همون رو نشون می‌ده، و اگه خالیه همون‌جا ثبتش می‌کنه.</li>'
            '<li>«تمرین مثل برنامه» همه‌چیز رو برمی‌گردونه، مثل الان. جواب‌ها برای برنامه‌ی هفته‌ی بعد هم به تو می‌رسن.</li>'
            '<li>جواب‌های قدیمی (با استرس و روی هم رفته) توی داشبوردت می‌مونن و خونده می‌شن.</li></ul></div></div>')


CSS = '''
.c7f{height:auto;padding-bottom:14px}
.c7cov{margin:6px 3px 12px}.c7cov .chip{margin-right:4px}.c7cov small{display:block;font-size:12px;color:var(--sub);margin-top:8px}
.c7cov h3{font-size:22px;font-weight:600;line-height:1.15;margin:2px 0 0}
.c7card{padding:13px 13px 6px;margin-bottom:12px}
.c7h{margin-bottom:6px}.c7h b{display:block;font-size:15.5px}.c7h small{font-size:11.5px;color:var(--sub);line-height:1.35;display:block;margin-top:2px}
.c7r{padding:9px 0;border-top:1px solid var(--hair)}
.c7l{display:flex;align-items:baseline;gap:6px;margin-bottom:7px}.c7l b{font-size:13.5px;font-weight:600}.c7s{font-size:11px;color:var(--sub)}
.c7d{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.c7d i{display:block;height:30px;border-radius:99px;background:#EDEDF2}
.c7d i.on{background:var(--f)}
.c7e{display:flex;justify-content:space-between;margin-top:3px}.c7e small{font-size:10.5px;color:var(--sub)}
.c7cs{display:flex;flex-wrap:wrap;gap:6px}
.c7c{font-size:12.5px;font-weight:600;padding:7px 14px;border-radius:99px;background:#EDEDF2;color:var(--ink)}
.c7c.on{background:var(--act);color:var(--acton)}
.c7c.sm{font-size:11.5px;padding:5px 10px}
.c7w{margin:9px 0 2px}.c7w small{display:block;font-size:11px;color:var(--sub);margin-bottom:5px}
.c7done{padding:12px 13px;margin-bottom:12px}
.c7dh{display:flex;justify-content:space-between;align-items:baseline}.c7dh b{font-size:14px}.c7edit{font-size:12px;font-weight:600;color:var(--sub);text-decoration:underline}
.c7tags{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 10px}.c7tags span{font-size:11.5px;font-weight:600;padding:4px 9px;border-radius:99px;background:#EDEDF2}
.c7eff{display:flex;flex-direction:column;gap:2px;border-left:4px solid #FFA552;padding:2px 0 2px 10px;font-size:12.5px}
.scr[dir=rtl] .c7eff{border-left:0;border-right:4px solid #FFA552;padding:2px 10px 2px 0}
.c7eff b{font-size:12px;color:#B4460C}.c7eff u{font-size:12px;font-weight:600;margin-top:4px;color:var(--sub)}
.c7log{display:flex;justify-content:space-between;align-items:center;background:#EDEDF2;border-radius:12px;padding:9px 11px;font-size:13px;font-weight:600}
.c7log u{font-size:12px;color:var(--sub)}.c7nl{display:block;margin-top:5px;line-height:1.35}
.c7rules td{font-size:13px;line-height:1.6;vertical-align:top}
'''
