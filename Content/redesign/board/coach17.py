# Round 16, helper 2: Amir's notes, the cycles, the outcomes and the road (prefix n17).
import icons3 as I3

R = None

LOCK = ('<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/>'
        '<path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')
TICK = ('<svg viewBox="0 0 24 24" width="{s}" height="{s}" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')
FLAG = ('<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M6 21V4m0 1h11l-2.5 3.6L17 12H6" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>')


def tick(s=12):
    return TICK.replace('{s}', str(s))


def aa(cls=''):
    return f'<span class="av inv n17aa {cls}">AA</span>'


def frame(inner, lean, tabs, cls='', head=''):
    return (f'<div class="scr mini n17f {cls}"><div class="aur top lean-{lean}"><span class="aurl"></span></div>{R.status()}'
            f'{head}{inner}{R.tabbar(tabs)}</div>')


def hdr(small, big, right='<span class="av">AR</span>'):
    return f'<div class="hdr"><div><small>{small}</small><h2>{big}</h2></div>{right}</div>'


# ---- the notes (title, summary, object, kind, shows-when) ----
NOTES = {
    'tempo': ('Understanding tempo', '3-1-1 means three seconds down, one hold, one up.', 'wind', 'recov', 'Shows on your first tempo day'),
    'effort': ('Understanding effort', 'Effort 7 means about three reps left in the tank.', 'flame', 'pow', 'Shows in week 1 of a cycle'),
    'priority': ('Priority area this month', 'Your shoulder: the serve has to hold up.', 'star', 'str', 'Shows on the 1st of the month'),
    'medball': ('The med ball work', 'Every throw at full intent, then full rest.', 'bolt', 'pow', 'Shows on your first med ball day'),
    'deload': ('Week 4 – deload', 'Same exercises, about 40% fewer sets, no jumps.', 'lotus', 'recov', 'Shows in week 4'),
    'between': ('Between sessions', 'Walk, sleep, eat. That is the work too.', 'roller', 'habit', 'Shows after a session'),
    'rough': ('Rough days', 'Bad sleep or sore? Drop one set, keep the session.', 'moon', 'cond', 'Shows when you sleep badly'),
}


def tile(key, new=False, when=False):
    t, s, o, k, w = NOTES[key]
    n = '<i class="n17new"></i>' if new else ''
    ww = f'<em>{w}</em>' if when else ''
    return f'<span class="n17nt k-{k}">{I3.oc(o, 26)}<b>{t}</b><small>{s}</small>{ww}{n}</span>'


def road(names=True):
    labs = ['Forge', 'Build', 'Power', 'Peak', 'Recovery']
    dots = ''
    for i, l in enumerate(labs):
        cls = 'done' if i == 0 else ('now' if i == 1 else '')
        inner = tick(11) if i == 0 else ''
        dots += f'<span class="n17st {cls}"><span class="n17dot">{inner}</span><small>{l}</small></span>'
    return f'<div class="n17road"><span class="n17rl"></span>{dots}</div>'


def pips(on, total=4):
    return '<span class="n17pips">' + ''.join(f'<i class="{"on" if i < on else ""}">{tick(8) if i < on else ""}</i>' for i in range(total)) + '</span>'


# ---------------- a · all in the Coach tab ----------------
def dir_a():
    cyc = ('<div class="cd n17cyc"><small class="n17eb">This cycle</small><b class="n17ct">Cycle 2 of 5 · Load &amp; Build</b>'
           + road()
           + f'<div class="n17oc"><b>Outcomes</b><span>2 of 4 on track</span>{pips(2)}</div></div>')
    notes = ('<div class="sl n17sl"><span>Notes</span><span class="n17more">7 ›</span></div><div class="n17g">'
             + tile('tempo') + tile('effort') + tile('deload', True) + tile('rough', True) + '</div>')
    peek = '<div class="n17pk"><div class="m10bb">Big week. The squat goes up a set, the jumps stay the same.</div></div>'
    return frame(cyc + notes + peek, 'str', 3, 'n17-a', hdr('Your coach', 'Amir', aa()))


# ---------------- b · on time, in front of the eyes ----------------
def b_home():
    nx = ('<div class="cd n17nx"><span class="pic real"><img src="img/w3-strength.webp" alt=""></span>'
          '<span class="n17nxs"></span><div class="n17nxt"><small>Next up · Day 1</small><b>Acceleration &amp; Squat Strength</b></div>'
          f'<span class="n17pl">{R.ic("play", 16)}</span></div>')
    wk = ('<div class="n17wk"><div class="n17wkh">' + aa('sm3') + '<small>For this week</small></div>'
          '<p>Week 4 is a deload. Same exercises, about 40% fewer sets, no jumps. You get stronger this week by recovering.</p>'
          '<div class="n17bt"><span class="w">Got it</span><span class="o">Read the note</span></div></div>')
    hb = ('<div class="n17hb"><span class="k-habit"><i></i>Water</span><span class="k-recov"><i></i>Sleep</span></div>')
    return frame(nx + wk + hb, 'pow', 0, 'n17-b', hdr('Good evening', 'Alex'))


def b_coach():
    th = ('<div class="n17th"><div class="m10bb">Big week. The squat goes up a set, the jumps stay the same.</div>'
          '<div class="m10bb">Week 4 is a deload. Same exercises, fewer sets.</div></div>')
    pb = ('<div class="sl n17sl"><span>Amir’s playbook</span></div><div class="n17col">'
          + tile('deload', True, True) + tile('rough', True, True) + tile('tempo', False, True) + tile('between', False, True) + '</div>')
    return frame(th + pb, 'str', 3, 'n17-b', hdr('Your coach', 'Amir', aa()))


# ---------------- c · the road ----------------
def stop(cls, inner, small=False):
    return f'<div class="n17s {cls}"><span class="n17sd">{inner}</span><div class="n17sb">{small}</div></div>'


def dir_c():
    s1 = ('<div class="n17s done"><span class="n17sd">' + tick(11) + '</span><div class="n17sb"><b>Foundation Forge</b><small>Taught you to move well</small></div></div>')
    aims = ''.join(f'<li><i>{i}</i>{t}</li>' for i, t in enumerate(
        ['Progress the squat and hinge with real load.', 'Build the rotational power behind every shot.',
         'Armour the shoulder so the serve holds up.', 'Sharpen the first step to the ball.'], 1))
    outs = [('Squat and RDL stronger', 1), ('Sharper first step', 0), ('Pain-free overhead pressing and serving', 1), ('More rotational power', 0)]
    flags = ''.join(f'<span class="n17fl{" on" if o else ""}">{FLAG}{t}</span>' for t, o in outs)
    s2 = ('<div class="n17s now"><span class="n17sd"></span><div class="n17sb"><div class="cd n17ncard">'
          '<div class="n17nh"><b>Load &amp; Build</b><span class="n17nw">Week 2 of 5</span></div>'
          f'<ol class="n17aims">{aims}</ol><div class="n17lb">Outcomes</div><div class="n17fls">{flags}</div>'
          '<div class="n17lb">Amir’s notes for this stop</div><div class="n17chips"><span>Tempo</span><span>Med ball work</span></div></div></div></div>')
    more = [('3', 'Power Translation', 'Turns force into speed', False), ('4', 'Peak Performance', 'Sharpens it for the season', True),
            ('5', 'Active Recovery', 'Resets you', True)]
    s3 = ''.join(f'<div class="n17s {"lock" if l else ""}"><span class="n17sd">{LOCK if l else ""}</span><div class="n17sb"><b>{t}</b><small>{s}</small></div></div>' for n, t, s, l in more)
    body = f'<div class="n17vroad"><span class="n17vl"></span>{s1}{s2}{s3}</div>'
    return frame(f'<div class="sl n17sl"><span>Your road</span></div>' + body, 'recov', 1, 'n17-c', hdr('Alex Rivera', 'Progress'))


# ---------------- panels ----------------
WHEN = [('Understanding tempo', 'the first day with a tempo'), ('Understanding effort', 'the first week of a cycle'),
        ('Priority area this month', 'the first day of the month'), ('The med ball work', 'the first day with a med ball'),
        ('Week 4 – deload', 'Home, all of week 4'), ('Between sessions', 'after you finish a session'),
        ('Rough days', 'when the check-in says sleep or energy is low')]


def strip():
    links = ['Taught you to move well', 'Teaches you to make force', 'Turns force into speed', 'Sharpens it for the season', 'Resets you']
    names = ['Foundation Forge', 'Load &amp; Build', 'Power Translation', 'Peak Performance', 'Active Recovery']
    st = ['done', 'now', 'next', 'lock', 'lock']
    cells = ''
    for i in range(5):
        ic_ = tick(13) if i == 0 else (LOCK if i >= 3 else '')
        tag = {'done': 'Done', 'now': 'Now', 'next': 'Next', 'lock': ''}[st[i]]
        cells += (f'<div class="n17pc {st[i]}"><span class="n17pill"><em>{i + 1}</em><b>{names[i]}</b>{ic_}</span>'
                  f'<small>{links[i]}</small></div>')
    return f'<div class="n17strip"><span class="n17sline"></span>{cells}</div>'


def section():
    def opt(title, body_, pro, con, rec=False, cls=''):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt n17o {cls}{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    today = ('<div class="panel f4after"><h3>امروز</h3><figure class="n17today"><img src="img/r16-coach-today.webp" alt="">'
             '<figcaption>تب Coach امروز: یادداشت‌ها زیر همه‌چیز، بسته</figcaption></figure></div>')
    rows = ''.join(f'<tr><th>{a}</th><td>{b}</td></tr>' for a, b in WHEN)
    b_body = f'<div class="n17pair"><figure>{b_home()}</figure><figure>{b_coach()}</figure></div>'
    return ('<div id="n17"><h2>۲. یادداشت‌ها و نقشه‌ی چرخه‌ها: انتخاب تو b</h2>'
            '<p class="ns">حرف تو: یادداشت‌های هر بازیکن، چرخه‌هاش، هدف‌های هر چرخه و ربطشون به هم دیده نمی‌شن. '
            'امروز یادداشت‌ها هفت ردیف بسته‌ان، ته تب Coach، زیر واتساپ و دو تا در، و هیچ‌کدوم نمی‌گه کدوم تازه‌ست. '
            'هدف‌های چرخه (Expected outcomes) سه ضربه دورن، بسته، ته Progress. صفحه‌ی تمرین هیچ‌کدوم رو نشون نمی‌ده، '
            'و خانه نقشه‌ی چرخه‌ها رو فقط بین دو چرخه نشون می‌ده. قبلاً گفتیم تب Coach خود توئه (پیام‌ها b)؛ این سه راه روی همونه.</p>'
            + today + '<div class="n17three">'
            + opt('a · همه توی تب Coach', dir_a(), 'یه جا برای همه‌ی حرف‌های تو.',
                  'هنوز بازیکن باید خودش بیاد تب Coach؛ کسی که نیاد نمی‌بینه.')
            + opt('b · سر وقتش، جلوی چشم', b_body,
                  'یادداشت خودش سراغ بازیکن میاد، همون روزی که به کارش میاد. لازم نیست کسی دنبالش بگرده. هدف‌های چرخه هم میرن بالای Progress (بخش «کارت بالای Progress»).',
                  'برای هر یادداشت باید بگیم کی نشون داده بشه؛ یه انتخاب «کی» کنار هر یادداشت توی Coach’s Box.', True)
            + opt('c · نقشه‌ی راه', dir_c(), 'داستان چرخه‌ها و ربطشون به هم رو از همه بهتر می‌گه.',
                  'یه صفحه‌ی بلند دیگه؛ یادداشت‌های کلی (روزهای سخت، بین جلسه‌ها) جای روشنی ندارن.')
            + '</div>'
            '<div class="panel f4after"><h3>توی b، هر یادداشت کی میاد</h3>'
            f'<table class="tok n17tab"><tbody>{rows}</tbody></table>'
            '<p class="ns">هر یادداشت فقط یه بار سر وقتش میاد و بعد میره توی کتابچه‌ی تب Coach، با نقطه‌ی «تازه» تا خونده بشه.</p></div>'
            '<div class="panel f4after"><h3>نقشه‌ی چرخه‌ها، توی هر سه</h3>'
            '<p class="ns">به همین شکل هر جا که نقشه ظاهر بشه: انجام‌شده، الان، بعدی، و دو تا قفل.</p>'
            + strip() + '</div></div>')


CSS = '''
#n17 .n17three{display:grid;grid-template-columns:1fr 1.62fr 1fr;gap:14px;margin-top:14px;align-items:start}
@media (max-width:1000px){#n17 .n17three{grid-template-columns:1fr}}
.n17o{min-width:0}
.n17today{margin:8px 0 0;direction:ltr}.n17today img{display:block;width:100%;max-width:900px;border-radius:16px;border:1px solid var(--line);margin:0 auto}
.n17today figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px;direction:rtl}
.n17f{height:700px;display:flex;flex-direction:column;padding:12px 11px}
.n17f .tb{margin-top:auto;flex:none}
.n17f .hdr{margin-bottom:8px}
.n17aa{font-size:12px}.n17aa.sm3{width:22px;height:22px;font-size:9px}
.n17sl{display:flex;justify-content:space-between;margin:10px 4px 6px}.n17sl .n17more{font-weight:500}
.n17eb{display:block;font-size:11px;font-weight:600;color:var(--sub)}
/* a: the pinned cycle card */
.n17cyc{padding:12px 12px 12px}.n17ct{display:block;font-size:15.5px;font-weight:600;margin:1px 0 12px}
.n17road{position:relative;display:flex;justify-content:space-between;padding:0 6px}
.n17rl{position:absolute;left:20px;right:20px;top:9px;height:2px;background:#E7E7EE}
.n17st{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:5px;width:48px}
.n17dot{width:18px;height:18px;border-radius:50%;background:#fff;border:2px solid #D5D6DF;display:grid;place-items:center;color:#fff}
.n17st.done .n17dot{background:var(--act);border-color:var(--act)}
.n17st.now .n17dot{width:24px;height:24px;margin:-3px 0;background:#7C83FF;border:4px solid #fff;box-shadow:0 0 0 2px #7C83FF}
.n17st small{font-size:9.5px;color:var(--sub);font-weight:600;white-space:nowrap}.n17st.now small{color:var(--ink);margin-top:3px}
.n17oc span{white-space:nowrap}.n17oc{display:flex;align-items:center;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid var(--hair);font-size:11.5px}
.n17oc b{font-weight:600}.n17oc span:nth-child(2){color:var(--sub);flex:1}
.n17pips{display:flex;gap:3px}.n17pips i{width:14px;height:14px;border-radius:50%;border:1.5px solid #D5D6DF;display:grid;place-items:center;color:#fff}
.n17pips i.on{background:#7C83FF;border-color:#7C83FF}
.n17g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.n17nt{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;background:var(--cd);box-shadow:var(--sh);border-radius:18px;padding:10px 10px 11px}
.n17nt .io{margin-bottom:2px}
.n17nt b{font-size:12.5px;font-weight:600;line-height:1.2}
.n17nt small{font-size:11px;color:var(--sub);line-height:1.3}
.n17nt em{font-style:normal;font-size:10px;font-weight:600;color:var(--t);background:var(--p);border-radius:99px;padding:2px 8px;margin-top:3px}
.n17new{position:absolute;right:10px;top:10px;width:8px;height:8px;border-radius:50%;background:#FF7EB3;box-shadow:0 0 0 2px #fff}
.n17pk{margin-top:10px}.n17pk .m10bb{max-width:92%}
/* b */
.n17pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.n17pair figure{margin:0;min-width:0}
.n17pair .scr.mini{max-width:none;padding:10px 9px}
.n17pair .hdr{margin:4px 3px 8px}.n17pair .hdr h2{font-size:21px}.n17pair .tb{padding:4px}.n17pair .tbi{padding:7px 8px}.n17pair .tbi.on{padding:7px 10px}.n17pair .tbi b{font-size:11.5px}
.n17pair .sb{padding:2px 8px 4px}
.n17nx{position:relative;height:150px;overflow:hidden;border-radius:20px;flex:none}
.n17nx .pic{position:absolute;inset:0;height:100%}.n17nx .plab{display:none}
.n17nxs{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.7))}
.n17nxt{position:absolute;left:11px;right:50px;bottom:10px;color:#fff}.n17nxt small{display:block;font-size:10.5px;font-weight:600;opacity:.9}.n17nxt b{font-size:14.5px;font-weight:600;line-height:1.2;display:block}
.n17pl{position:absolute;right:10px;bottom:10px;width:34px;height:34px;border-radius:50%;background:#fff;display:grid;place-items:center;color:var(--ink)}
.n17wk{margin-top:9px;background:#17171C;color:#fff;border-radius:20px;padding:11px 11px 11px;flex:none}
.n17wkh{display:flex;align-items:center;gap:7px}.n17wkh .av{background:#fff;color:#17171C}.n17wkh small{font-size:11px;font-weight:600;opacity:.8}
.n17wk p{font-size:12px;line-height:1.38;margin:7px 0 10px;color:#fff}
.n17bt{display:flex;gap:6px}.n17bt span{flex:1;text-align:center;border-radius:99px;padding:7px 0;font-size:11.5px;font-weight:600;white-space:nowrap}
.n17bt .w{background:#fff;color:#17171C}.n17bt .o{border:1.5px solid rgba(255,255,255,.55);color:#fff}
.n17hb{display:flex;gap:7px;margin-top:9px;overflow:hidden}
.n17hb span{flex:1;min-width:0;height:110px;border-radius:18px;background:var(--p);color:var(--t);font-size:12px;font-weight:600;padding:10px}
.n17hb i{display:block;width:22px;height:22px;border-radius:50%;background:var(--f);margin-bottom:48px}
.n17th{display:flex;flex-direction:column;gap:6px;margin-bottom:2px}.n17th .m10bb{background:#17171C;color:#fff;max-width:92%;font-size:12px;padding:8px 10px}
.n17col{display:flex;flex-direction:column;gap:7px}
.n17col .n17nt{display:grid;grid-template-columns:30px 1fr;column-gap:8px;row-gap:1px;padding:9px 12px 9px 9px;align-items:start}
.n17col .n17nt .io{grid-row:1/4;margin:1px 0 0}
.n17col .n17nt b{font-size:12px}.n17col .n17nt small{font-size:10.5px}
.n17col .n17nt em{background:none;padding:0;font-size:10px;color:var(--sub);font-weight:500;margin:1px 0 0;align-self:start}
.n17col .n17new{right:9px;top:9px}
/* c */
.n17vroad{position:relative;padding-left:2px}
.n17vl{position:absolute;left:12px;top:12px;bottom:26px;width:2px;background:#E1E1EA}
.n17s{position:relative;display:flex;gap:10px;margin-bottom:7px}
.n17sd{position:relative;z-index:1;flex:none;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid #D5D6DF;display:grid;place-items:center;color:#fff;margin-top:1px}
.n17s.done .n17sd{background:var(--act);border-color:var(--act)}
.n17s.now .n17sd{background:#B08CFF;border:4px solid #fff;box-shadow:0 0 0 2px #B08CFF}
.n17s.lock .n17sd{color:var(--sub);background:#F0F0F5}
.n17sb{flex:1;min-width:0}.n17sb>b{display:block;font-size:13px;font-weight:600;line-height:1.25}.n17sb>small{display:block;font-size:11.5px;color:var(--sub)}
.n17s.lock .n17sb>b{color:var(--sub)}
.n17ncard{padding:9px 10px 9px;margin-top:-1px}
.n17nh{display:flex;align-items:center;justify-content:space-between}.n17nh b{font-size:15px;font-weight:600}
.n17nw{font-size:10.5px;font-weight:700;color:#8A4DFF;background:#F2ECFF;border-radius:99px;padding:3px 9px}
.n17aims{list-style:none;margin:8px 0 2px;display:flex;flex-direction:column;gap:3px}
.n17aims li{display:flex;gap:7px;font-size:11px;line-height:1.25}
.n17aims i{flex:none;width:16px;height:16px;border-radius:50%;background:#F2ECFF;color:#8A4DFF;font:700 10px Barlow,sans-serif;font-style:normal;display:grid;place-items:center;margin-top:0}
.n17lb{font-size:10.5px;font-weight:700;color:var(--sub);text-transform:uppercase;letter-spacing:.04em;margin:7px 0 4px}
.n17fls{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.n17fl{display:flex;gap:5px;align-items:flex-start;font-size:10.5px;line-height:1.25;font-weight:600;padding:4px 7px;border-radius:10px;background:#F4F4F7;color:var(--sub)}
.n17fl svg{flex:none;margin-top:0}
.n17fl.on{background:#F2ECFF;color:#6C2FE0}
.n17chips{display:flex;gap:6px}.n17chips span{font-size:11px;font-weight:600;border:1.5px solid #D9DAE2;border-radius:99px;padding:4px 10px}
.n17s:not(.now):not(.done):not(.lock) .n17sd{border-color:#B08CFF}
/* the strip */
.n17strip{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:14px;direction:ltr}
.n17sline{position:absolute;left:5%;right:5%;top:22px;height:3px;background:#DADBE3;z-index:0}
.n17pc{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.n17pill{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;width:100%;border-radius:22px;padding:6px 10px;background:#fff;border:2px solid #D5D6DF;font-size:13px;font-weight:600;line-height:1.2;color:var(--ink);font-family:Barlow,system-ui,sans-serif}
.n17pill em{font-style:normal;font-size:11px;font-weight:700;width:20px;height:20px;border-radius:50%;background:#F0F0F5;display:grid;place-items:center;flex:none}
.n17pc.done .n17pill{background:#17171C;color:#fff;border-color:#17171C}.n17pc.done .n17pill em{background:rgba(255,255,255,.2)}
.n17pc.now .n17pill{background:#7C83FF;border-color:#7C83FF;color:#fff;box-shadow:0 0 0 4px #ECEDFF}.n17pc.now .n17pill em{background:rgba(255,255,255,.28)}
.n17pc.next .n17pill{border-color:#7C83FF;color:#4040D0}
.n17pc.lock .n17pill{background:#F0F0F5;color:var(--sub);border-style:dashed}
.n17pc small{font-size:12.5px;color:var(--mut);font-family:Barlow,system-ui,sans-serif;line-height:1.3;max-width:130px}
@media (max-width:900px){.n17strip{grid-template-columns:1fr;gap:6px}.n17sline{display:none}.n17pc{flex-direction:row;gap:10px}.n17pill{width:230px}.n17pc small{text-align:left}}
.n17tab th{width:38%}.n17tab thead th{font-weight:700}.n17tab td{text-align:right}
.n17tab tbody th{font-family:Barlow,system-ui,sans-serif;direction:ltr;text-align:left;font-weight:600}
.n17tab tbody td{direction:ltr;text-align:left;font-family:Barlow,system-ui,sans-serif}
.n17tab thead th{text-align:right}.n17tab thead td{text-align:right}
'''
