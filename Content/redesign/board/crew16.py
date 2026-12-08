# Round 16 of the redesign board: the Crew tab (2026-12-08). Three ways to make a 3400 px page short and alive.
R = None

PEOPLE = {'You': ('AR', 'habit'), 'Sara M.': ('SM', 'str'), 'Ali B.': ('AB', 'pow'), 'Mehraneh Z.': ('MZ', 'recov'),
          'Dela K.': ('DK', 'cond'), 'Nina P.': ('NP', 'habit'), 'Omid R.': ('OR', 'str')}


def face(name, size=28, ring='', plus=False, you=False):
    ini, k = PEOPLE[name]
    cls = f'c16f k-{k}' + (f' c16ring {ring}' if ring else '')
    p = '<i class="c16plus">+</i>' if plus else ''
    return f'<span class="{cls}" style="--s:{size}px">{ini}{p}</span>'


def frame(inner, extra_cls=''):
    return (f'<div class="scr mini c16fr {extra_cls}"><div class="aur top lean-cond"><span class="aurl"></span></div>{R.status()}'
            f'<div class="hdr"><div><small>Train together</small><h2>Crew</h2></div><span class="av">AR</span></div>'
            f'<div class="c16bd">{inner}</div>{R.tabbar5(3)}</div>')


def heart(size=15):
    return R.ic('cond', size)


def composer():
    return (f'<div class="cd c16comp">{face("You", 30)}<span class="c16ct">Share something with the crew</span>'
            f'<span class="c16cam">{R.ic("cam", 17)}</span></div>')


def moment(kind, icon, title, sub):
    return (f'<div class="c16mom k-{kind}"><span class="c16mb">{R.ic(icon, 20)}</span>'
            f'<span class="c16mt"><b>{title}</b><small>{sub}</small></span><span class="c16hrt">{heart(17)}</span></div>')


def post():
    return (f'<div class="cd c16post"><div class="c16ph">{face("Dela K.", 28)}<span><b>Dela K.</b><small>2h</small></span></div>'
            f'<p>Hill sprints before the lifts today. Legs are gone.</p>'
            f'<div class="c16pa"><span>{heart(15)} 4</span><span>Reply</span></div></div>')


def feed():
    return moment('str', 'trophy', 'New best', 'Sara M. · Barbell Back Squat') + moment('pow', 'flame', '5 weeks in a row', 'Mehraneh Z.') + post()


# ---------- a ----------
def dir_a():
    week_faces = ''.join(face(n, 26, ring='on' if n != 'Omid R.' and n != 'Nina P.' else '') for n in PEOPLE)
    wk = (f'<div class="cd c16c"><div class="c16lab">This week</div>'
          f'<div class="c16nums"><span><b>11</b><small>sessions</small></span><span><b>4</b><small>weeks held</small></span></div>'
          f'<div class="c16fl">{week_faces}<em>In the crew ›</em></div></div>')
    race = ('<div class="cd c16c"><div class="c16lab">The race</div>'
            '<div class="c16seg"><span class="on">7 days</span><span>Month</span><span>Season</span></div>'
            + ''.join(f'<div class="c16row{" me" if n == "You" else ""}"><b class="c16rk">{i}</b>{face(n, 24)}<span class="c16rn">{n}</span><span class="c16rp">{p}</span></div>'
                      for i, (n, p) in enumerate([('Mehraneh Z.', '1,250'), ('Ali B.', '1,100'), ('You', '950')], 1))
            + '<div class="c16gap">150 behind Ali for 2nd</div></div>')
    tiles = [('Amir’s question', 'Warm-up first or straight to the lifts?', 'str'), ('Amir’s pick', 'Nina P.', 'pow'),
             ('Honours', '4 winners', 'cond'), ('The Open', 'Wall sit · you 98 s', 'recov')]
    month = ('<div class="c16lab c16lab2">This month</div><div class="c16grid">'
             + ''.join(f'<div class="c16tl k-{k}"><small>{a}</small><b>{b}</b></div>' for a, b, k in tiles) + '</div>')
    bell = f'<div class="c16lab c16lab2">The Bell</div>{composer()}<div class="cd c16post peek"><div class="c16ph">{face("Dela K.", 26)}<span><b>Dela K.</b><small>2h</small></span></div><p>Hill sprints before the lifts today.</p></div>'
    return frame(wk + race + month + bell, 'c16fa')


# ---------- b ----------
def today_row():
    names = list(PEOPLE)
    ring = {'Sara M.': 'str', 'Ali B.': 'pow', 'Dela K.': 'cond', 'Mehraneh Z.': 'recov'}
    out = ''
    for n in names:
        r = ring.get(n)
        out += (f'<span class="c16st">{face(n, 34, ring="kind k-" + r if r else "grey", plus=(n == "You"))}</span>')
    return (f'<div class="c16lab c16lab2" style="margin-top:2px">Today</div><div class="c16story">{out}</div>'
            '<div class="c16hint">Tap a face for their page. Double-tap to cheer.</div>')


def week_card():
    mini = ''.join(f'<div class="c16mr"><b>{i}</b>{face(n, 18)}<span>{n.split()[0]}</span></div>'
                   for i, n in enumerate(['Mehraneh Z.', 'Ali B.', 'You'], 1))
    return (f'<div class="c16swipe"><div class="cd c16sc"><div class="c16lab">This week</div><div class="c16scb"><span class="c16big"><b>3rd</b>'
            f'<small>150 behind Ali</small></span><span class="c16mini">{mini}</span></div></div>'
            f'<div class="cd c16sc next"><div class="c16lab">Amir’s question</div></div></div>'
            '<div class="c16dots"><i class="on"></i><i></i><i></i><i></i></div>')


def dir_b():
    body = (today_row() + week_card() + '<div class="c16lab c16lab2" style="margin-top:6px">The Bell</div>' + composer()
            + moment('str', 'trophy', 'New best', 'Sara M. · Barbell Back Squat')
            + moment('pow', 'flame', '5 weeks in a row', 'Mehraneh Z.') + post())
    return frame(body, 'c16fb')


# ---------- c ----------
def dir_c():
    seg = '<div class="c16seg big"><span class="on">Feed</span><span>Board</span><span>Challenges</span></div>'
    return frame(seg + composer() + moment('str', 'trophy', 'New best', 'Sara M. · Barbell Back Squat')
                 + moment('pow', 'flame', '5 weeks in a row', 'Mehraneh Z.') + post(), 'c16fc')


# ---------- panel: the five cards and the Player Page ----------
def small_cards():
    c1 = ('<div class="c16sm"><div class="c16lab">The race</div><span class="c16big"><b>3rd</b><small>150 behind Ali</small></span>'
          '<div class="c16foot">Mehraneh 1,250 · Ali 1,100</div></div>')
    c2 = ('<div class="c16sm"><div class="c16lab">Amir’s question</div><div class="c16half"><span>Warm-up first</span><span>Straight to the lifts</span></div>'
          '<div class="c16foot">Closes Sunday</div></div>')
    c3 = (f'<div class="c16sm"><div class="c16lab">Amir’s pick</div><div class="c16pk">{face("Nina P.", 30)}<b>Nina P.</b></div>'
          '<p>Came back after a rough month and never missed a session.</p><span class="c16btn">Cheer Nina</span></div>')
    op = ''.join(f'<span class="c16op">{face(n, 22)}<small>{s} s</small></span>' for n, s in [('Mehraneh Z.', 112), ('Ali B.', 104), ('You', 98), ('Sara M.', 91)])
    c4 = (f'<div class="c16sm"><div class="c16lab">The Open · Wall sit</div><div class="c16ops">{op}</div>'
          '<span class="c16btn ink">Send a better one</span></div>')
    c5 = ('<div class="c16sm"><div class="c16lab">This week</div><p class="c16em">No one has trained yet this week. Be the first.</p>'
          '<span class="c16btn ink">Start today’s session</span></div>')
    caps = ['١. مسابقه', '٢. سؤال امیر', '٣. انتخاب امیر', '۴. چالش <bdi>Open</bdi>', '۵. هفته‌ی خالی']
    return ''.join(f'<figure class="c16cf">{c}<figcaption>{t}</figcaption></figure>' for c, t in zip([c1, c2, c3, c4, c5], caps))


def player_page():
    tiles = [('Sessions', 14, 'str'), ('Weeks held', 6, 'pow'), ('Personal bests', 9, 'cond'), ('Comebacks', 1, 'recov')]
    t = ''.join(f'<div class="c16nt k-{k}"><b>{v}</b><small>{n}</small></div>' for n, v, k in tiles)
    dots = ''.join(f'<i class="{"on" if i < 4 else ""}"></i>' for i in range(7))
    emb = ''.join(f'<span class="c16em2 k-{k}">{R.ic(i, 18)}</span>' for i, k in [('trophy', 'str'), ('flame', 'pow'), ('trophy', 'cond'), ('flame', 'recov')])
    return (f'<div class="scr mini c16fr c16pp"><div class="aur top lean-cond"><span class="aurl"></span></div>{R.status()}'
            f'<div class="c16bk">{R.ic("back", 16)}</div>'
            f'<div class="c16who">{face("Sara M.", 72)}<b>Sara M.</b><small>Tennis · in the crew since Oct</small></div>'
            f'<div class="c16nts">{t}</div>'
            f'<div class="cd c16c"><div class="c16lab">This week</div><div class="c16wd">{dots}</div></div>'
            f'<div class="cd c16c"><div class="c16lab">Trophies</div><div class="c16emb">{emb}</div></div>'
            f'<span class="c16cheer">Cheer Sara</span>{R.tabbar5(3)}</div>')


def section():
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    return ('<div id="c16"><h2>۱. <bdi>Crew</bdi>: انتخاب تو b</h2>'
            '<p class="ns">امروز صفحه‌ی Crew حدود ۳۴۰۰ پیکسل قده و هشت بلوک با هم رقابت می‌کنن: هفته، مسابقه، سؤال هفته، انتخاب ماه، افتخارها، Open، و تازه بعدش Bell. '
            'بیشترش نوشته‌ست و برچسب‌های ریز. هر سه راه پایین همون آدم‌ها و همون اطلاعات رو دارن، کوتاه‌تر و زنده‌تر. سر صفحه صورتی، رنگ خود Crew.</p>'
            '<div class="panel f4after"><h3>امروز</h3><figure class="c16today"><img src="img/r16-crew-today.webp" alt="" loading="lazy">'
            '<figcaption>صفحه‌ی Crew امروز، سه تیکه کنار هم (با آدم‌های ساختگی)</figcaption></figure></div>'
            '<div class="three">'
            + opt('a · همون بلوک‌ها، مرتب', dir_a(), 'هیچی گم نمی‌شه، فقط نصف قد امروز.',
                  'هنوز همه‌چیز با هم داد می‌زنه، و Bell، جایی که آدم‌ها هر روز میان، ته صفحه‌ست.')
            + opt('b · اول آدم‌ها', dir_b(),
                  'صفحه با آدم‌ها شروع می‌شه. Bell، که هر روز عوض می‌شه، وسط صفحه‌ست؛ کارهای هفتگی یه نوار کوچیک می‌شن که ورق می‌خوره. حدود یک‌سوم قد امروز.',
                  'افتخارهای ماه از این صفحه می‌رن به لحظه‌ی آخر ماه و صفحه‌ی هر نفر.', True)
            + opt('c · سه تب', dir_c(), 'هر تب کوتاه و مرتب.',
                  'نصف چیزها پشت تب‌ها قایم می‌شن؛ کمتر کسی تب دوم و سوم رو باز می‌کنه.')
            + '</div>'
            '<div class="panel f4after"><h3>توی b: کارت‌های این هفته و صفحه‌ی هر نفر</h3>'
            f'<div class="c16pn"><div class="c16cards">{small_cards()}</div><figure class="c16ppf">{player_page()}<figcaption>صفحه‌ی هر نفر (نمونه: سارا)</figcaption></figure></div></div>'
            '<div class="panel f4after"><h3>توی هر سه، عوض نمی‌شه</h3><ul class="rules">'
            '<li>همون داده‌ها و همون کارها: Bell، جدول، صفحه‌ی هر نفر، Cheer، کد دعوت. هیچ قابلیتی حذف نمی‌شه.</li>'
            '<li>یه ضربه روی صورت صفحه‌اش رو باز می‌کنه، دو ضربه Cheer می‌فرسته.</li>'
            '<li>هفته‌ی خالی یه دعوت نشون می‌ده، نه جدول خالی.</li>'
            '<li>کارت «صفحه‌ات اینجاست» فقط یه بار میاد؛ بعدش در صفحه‌ی خودت توی ردیف امروز (صورت خودت).</li>'
            '<li>توی دمو Crew با آدم‌های ساختگی کار می‌کنه و همه‌چیز توی مرورگر خود بازدیدکننده ذخیره می‌شه.</li></ul></div></div>')


CSS = '''
.c16today{margin:0}.c16today img{display:block;width:100%;max-width:900px;border-radius:18px;margin:0 auto}
.c16today figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:8px}
.c16fr{height:700px;display:flex;flex-direction:column;padding-bottom:10px}
.c16fr .tb{margin-top:auto;flex:none}
.c16bd{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:7px;padding:8px 0 8px;-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 22px),transparent)}
.c16bd>*{flex:none}
.c16f{position:relative;flex:none;width:var(--s);height:var(--s);border-radius:50%;background:var(--p);color:var(--t);display:grid;place-items:center;font:700 calc(var(--s)*.38) Barlow,sans-serif;direction:ltr}
.c16f.c16ring{box-shadow:0 0 0 2px #fff,0 0 0 4px #E2E3EA}
.c16f.c16ring.on{box-shadow:0 0 0 2px #fff,0 0 0 4px #FF7EB3}
.c16f.c16ring.kind{box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--f)}
.c16f.c16ring.grey{box-shadow:0 0 0 2.5px #fff,0 0 0 5px #D9DAE2}
.c16plus{position:absolute;right:-4px;bottom:-4px;width:16px;height:16px;border-radius:50%;background:#17171C;color:#fff;font:700 13px/15px Barlow,sans-serif;text-align:center;font-style:normal;box-shadow:0 0 0 2px #fff}
.c16c{padding:9px 12px}.c16fa .c16bd{gap:5px}.c16fa .c16tl{min-height:46px;padding:7px 10px}.c16fa .c16lab2{margin:3px 4px 0}.c16fa .c16seg{margin-bottom:3px}.c16fa .c16gap{margin-top:3px}
.c16lab{font-size:13px;font-weight:600;color:var(--sub);margin:0 0 6px}
.c16lab2{margin:6px 4px 0}
.c16nums{display:flex;gap:26px;margin-bottom:7px}.c16nums span{display:flex;align-items:baseline;gap:6px}
.c16nums b{font:600 34px/1 Barlow,sans-serif}.c16nums small{font-size:12px;color:var(--sub)}
.c16fl{display:flex;align-items:center;gap:5px;padding:3px 3px 3px}.c16fl em{margin-left:auto;font-style:normal;font-size:12px;font-weight:600;color:var(--sub);white-space:nowrap}
.c16fl .c16f.c16ring{box-shadow:0 0 0 1.5px #fff,0 0 0 3px #E2E3EA}.c16fl .c16f.c16ring.on{box-shadow:0 0 0 1.5px #fff,0 0 0 3px #FF7EB3}
.c16seg{display:flex;background:var(--pg);border-radius:99px;padding:3px;margin-bottom:6px}
.c16seg span{flex:1;text-align:center;font-size:12px;font-weight:600;padding:5px 0;border-radius:99px;color:var(--sub)}
.c16seg span.on{background:var(--act);color:var(--acton)}
.c16seg.big{background:#fff;box-shadow:var(--sh);margin:2px 0 4px}.c16seg.big span{font-size:13px;padding:8px 0}
.c16row{display:flex;align-items:center;gap:9px;padding:3px 6px;border-radius:12px}
.c16row.me{background:#FFE8F2}
.c16rk{width:14px;font:600 14px Barlow,sans-serif}.c16rn{flex:1;font-size:13px;font-weight:500}.c16rp{font:600 14px Barlow,sans-serif}
.c16gap{font-size:12px;color:var(--sub);margin:5px 2px 0}
.c16grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.c16tl{border-radius:16px;background:var(--p);padding:9px 10px;min-height:54px;display:flex;flex-direction:column;gap:3px}
.c16tl small{font-size:11px;font-weight:600;color:var(--t)}.c16tl b{font-size:12.5px;font-weight:600;line-height:1.25;color:var(--ink)}
.c16comp{display:flex;align-items:center;gap:9px;padding:8px 10px}
.c16ct{flex:1;font-size:12.5px;color:var(--sub)}
.c16cam{width:32px;height:32px;border-radius:50%;background:var(--pg);display:grid;place-items:center;color:var(--ink)}
.c16mom{display:flex;align-items:center;gap:10px;background:var(--p);border-radius:18px;padding:10px 12px}
.c16mb{width:36px;height:36px;border-radius:50%;background:var(--f);color:#fff;display:grid;place-items:center;flex:none}
.c16mt{flex:1;display:flex;flex-direction:column;min-width:0}.c16mt b{font-size:14.5px;font-weight:600}.c16mt small{font-size:12px;color:var(--ink);opacity:.72}
.c16hrt{color:var(--t)}
.c16post{padding:10px 12px}
.c16post.peek{padding-bottom:30px}
.c16ph{display:flex;align-items:center;gap:8px}.c16ph span:last-child{display:flex;flex-direction:column;line-height:1.2}.c16ph b{font-size:13px}.c16ph small{font-size:11px;color:var(--sub)}
.c16post p{margin:6px 0 0;font-size:13px;line-height:1.35}
.c16pa{display:flex;gap:16px;margin-top:7px;font-size:12px;font-weight:600;color:var(--sub)}.c16pa span{display:flex;align-items:center;gap:5px}
.c16story{display:flex;gap:6px;justify-content:space-between;padding:6px 5px 4px}
.c16st{display:flex}
.c16hint{font-size:11px;color:var(--sub);margin:2px 4px 2px}
.c16swipe{display:flex;gap:8px;margin-right:-12px;overflow:hidden}
.c16sc{flex:none;width:84%;padding:10px 12px}.c16sc.next{width:60%;opacity:.9}
.c16scb{display:flex;align-items:center;justify-content:space-between;gap:8px}
.c16big{display:flex;flex-direction:column}.c16big b{font:600 42px/1 Barlow,sans-serif}.c16big small{font-size:12px;color:var(--sub);margin-top:3px}
.c16mini{display:flex;flex-direction:column;gap:4px;flex:1;max-width:118px}
.c16mr{display:flex;align-items:center;gap:6px;font-size:11.5px;background:var(--pg);border-radius:10px;padding:3px 6px}.c16mr b{font:600 11px Barlow,sans-serif;width:8px}
.c16dots{display:flex;gap:5px;justify-content:center}.c16dots i{width:6px;height:6px;border-radius:50%;background:#D9DAE2}.c16dots i.on{background:#17171C;width:16px;border-radius:3px}
.c16fc .c16bd{gap:12px}
.c16fc .c16mom{padding:24px 16px}.c16fc .c16mb{width:44px;height:44px}.c16fc .c16mt b{font-size:16px}.c16fc .c16post{padding:16px}.c16fc .c16post p{font-size:14.5px}.c16fc .c16comp{padding:14px 12px}.c16fc .c16seg.big span{padding:10px 0}
.c16pn{display:flex;gap:26px;flex-wrap:wrap;align-items:flex-start;justify-content:center}
.c16cards{display:flex;flex-wrap:wrap;gap:14px 12px;flex:1;min-width:300px;max-width:600px;justify-content:center;align-content:flex-start}
.c16cf{margin:0;width:170px}.c16cf figcaption{text-align:center;font-size:12.5px;color:var(--mut);margin-top:5px}
.c16sm{background:var(--pg);background:#fff;border:1px solid var(--line);border-radius:18px;padding:11px;height:218px;display:flex;flex-direction:column;gap:7px;direction:ltr;font-family:Barlow,sans-serif;text-align:left;box-shadow:0 1px 3px rgba(23,23,40,.06)}
.c16sm .c16lab{margin:0}
.c16sm p{margin:0;font-size:12px;line-height:1.35}
.c16foot{margin-top:auto;font-size:11px;color:var(--sub)}
.c16sm .c16big b{font-size:44px}
.c16half{display:flex;flex-direction:column;gap:6px;flex:1}
.c16half span{flex:1;display:grid;place-items:center;text-align:center;font-size:12px;font-weight:600;border-radius:12px;background:#ECEDFF;color:#5B5BFF;padding:4px}
.c16half span+span{background:#FFF0E2;color:#B4460C}
.c16pk{display:flex;align-items:center;gap:8px}.c16pk b{font-size:14px}
.c16btn{margin-top:auto;display:grid;place-items:center;height:34px;border-radius:99px;background:#FF7EB3;color:#fff;font-size:12.5px;font-weight:600}
.c16btn.ink{background:#17171C}
.c16ops{display:grid;grid-template-columns:1fr 1fr;gap:8px 6px;margin:2px 0 auto}
.c16op{display:flex;align-items:center;gap:5px}.c16op small{font:600 12px Barlow,sans-serif}
.c16em{font-size:13.5px!important;font-weight:600;line-height:1.35!important;margin:auto 0!important;text-align:center}
.c16ppf{margin:0;flex:none;width:330px}.c16ppf figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.c16pp{gap:8px}
.c16bk{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.85);display:grid;place-items:center;margin-top:6px}
.c16who{display:flex;flex-direction:column;align-items:center;gap:3px;margin:-2px 0 4px}.c16who b{font-size:22px;font-weight:600;margin-top:6px}.c16who small{font-size:12px;color:var(--sub)}
.c16who .c16f{box-shadow:0 0 0 4px #fff,0 6px 16px -6px rgba(23,23,40,.3)}
.c16nts{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.c16nt{background:var(--p);border-radius:16px;padding:8px 11px;display:flex;flex-direction:column}.c16nt b{font:600 28px/1.1 Barlow,sans-serif;color:var(--ink)}.c16nt small{font-size:11.5px;font-weight:600;color:var(--t)}
.c16wd{display:flex;justify-content:space-between;padding:2px 4px}.c16wd i{width:26px;height:26px;border-radius:50%;background:#EDEDF2}.c16wd i.on{background:#FF7EB3}
.c16emb{display:flex;gap:12px;padding:2px 2px}
.c16em2{width:40px;height:40px;border-radius:50%;background:var(--f);color:#fff;display:grid;place-items:center}
.c16cheer{display:grid;place-items:center;height:46px;border-radius:99px;background:#FF7EB3;color:#fff;font-weight:600;font-size:15px;margin-top:auto;margin-bottom:8px;flex:none}
.c16pp .c16c{padding:9px 12px}
@media (max-width:900px){.c16fr{max-width:340px}}
'''
