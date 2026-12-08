# Round 16, section 3: the card at the top of Progress (three ways to make one card out of three places).
import icons3 as I3

R = None

GOAL = 'Hit all 3 sessions every week and log your effort on every set.'
AIM1 = 'Progress the squat and hinge with real load.'
TOP = 'Cycle 2 · Load &amp; Build · Week 2 of 5'


def emb(name, size=22):
    return f'<span class="g18em">{I3.oc(name, size)}</span>'


def emblems(size=24):
    return f'<span class="g18ems">{emb("flame", size)}{emb("trophy", size)}</span>'


def ring(num, den, size=64, done=False, label=True):
    r = 26
    c = 2 * 3.14159 * r
    frac = 1 if done else num / den
    mid = (f'<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
           if done else f'<b>{num}<i>/{den}</i></b>')
    return (f'<span class="g18rg k-recov" style="width:{size}px;height:{size}px"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="{r}" class="t"/>'
            f'<circle cx="32" cy="32" r="{r}" class="v" stroke-dasharray="{c * frac:.1f} {c:.1f}" transform="rotate(-90 32 32)"/></svg>'
            f'<span class="g18rm">{mid}</span></span>')


def seg5(on=2, cls=''):
    return '<span class="g18sg ' + cls + '">' + ''.join(f'<i class="{"on" if i < on else ""}{" now" if i == on - 1 else ""}"></i>' for i in range(5)) + '</span>'


def frame(inner, cls=''):
    return (f'<div class="scr mini g18f {cls}"><div class="aur top lean-recov"><span class="aurl"></span></div>{R.status()}'
            f'<div class="hdr"><div><small>Alex Rivera</small><h2>Progress</h2></div><span class="av">AR</span></div>'
            f'{inner}{R.tabbar(1)}</div>')


def arrow_up(size=18):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" '
            f'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def ticks(n=4, on=2):
    return '<span class="g18tk">' + ''.join(
        f'<i class="{"on" if i < on else ""}"><svg viewBox="0 0 12 12" width="9" height="9"><path d="M2.5 6.3l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></i>'
        for i in range(n)) + '</span>'


# ---------------- a · one tall card ----------------
def dir_a():
    lifts = [('Med ball rotational throw', '+3.5 kg'), ('Back squat', '+5 kg'), ('RDL', '+7.5 kg')]
    rows = ''.join(f'<div class="g18lr"><span>{n}</span><b>{arrow_up(12)}{v}</b></div>' for n, v in lifts)
    body = (f'<div class="cd g18ca"><div class="g18band"><img src="img/w3-strength.webp" alt=""><span class="g18bt"><small>Cycle 2 of 5</small><b>Load &amp; Build</b></span></div>'
            '<div class="g18ar g18first"><div class="g18rl"><span class="g18lab">December goal <em>· from Amir</em></span></div>'
            f'<div class="g18gg">{ring(2, 4, 44)}<p>{GOAL}</p></div></div>'
            '<div class="g18ar"><div class="g18rl"><span class="g18lab">This cycle</span><em class="g18r">1 Dec – 4 Jan</em></div>'
            f'<div class="g18wk"><b>Week 2 of 5</b>{seg5(2)}</div>'
            '<div class="g18wk"><b>6 of 15 sessions</b><span class="g18th"><i style="width:40%"></i></span></div></div>'
            f'<div class="g18ar"><div class="g18rl"><span class="g18lab">3 lifts up</span></div>{rows}</div>'
            f'<div class="g18ar g18bd"><span class="g18lab">2 new badges</span>{emblems(24)}<em class="g18r">8 of 33</em></div></div>')
    return frame(body, 'g18-a')


# ---------------- b · the goal first ----------------
def hero_card(top, label, text, right, tiles, foot, cls='', show_av=True, rglab=''):
    av = '<span class="av inv sm">AA</span><em>from Amir</em>' if show_av else ''
    lab = f'<small class="g18rgl">{rglab}</small>' if right else ''
    return (f'<div class="cd g18cb {cls}"><div class="g18top"><span>{top}</span>{seg5(2, "thin")}</div>'
            f'<div class="g18hero"><div class="g18hmain"><div class="g18hl"><span class="g18hlab">{label}</span>{av}</div><p class="g18big">{text}</p></div>{right}{lab}</div>'
            f'<div class="g18tiles">{tiles}</div>{foot}</div>')


def tile(k, inner, label):
    return f'<span class="g18tl k-{k}"><span class="g18ti">{inner}</span><small>{label}</small></span>'


TILES_B = (tile('str', f'<span class="g18up">{arrow_up(20)}<b>3</b></span>', '3 lifts up')
           + tile('pow', emblems(20), '2 new badges')
           + tile('recov', ticks(4, 2), 'Outcomes 2 of 4'))
SHARE = '<div class="g18sh">Share a win <span>›</span></div>'


def dir_b():
    card = (f'<div class="cd g18cb"><div class="g18top"><span>{TOP}</span>{seg5(2, "thin")}</div>'
            f'<div class="g18hero"><div class="g18hmain"><div class="g18hl"><span class="g18hlab">December goal</span><span class="av inv sm">AA</span><em>from Amir</em></div>'
            f'<p class="g18big">{GOAL}</p></div>{ring(2, 4, 62)}<small class="g18rgl">2 of 4 weeks</small></div>'
            f'<div class="g18tiles">{TILES_B}</div>{SHARE}</div>')
    peek = '<div class="sl g18peek">Your numbers</div><div class="cd g18pk"><span><b>3</b><small>weeks held</small></span><span><b>26</b><small>sessions</small></span><span><b>12</b><small>personal bests</small></span></div>'
    return frame(card + peek, 'g18-b')


# ---------------- c · the scoreboard ----------------
def big(k, num, den, label):
    d = f'<i>/{den}</i>' if den else ''
    return f'<span class="g18bg k-{k}"><b>{num}{d}</b><small>{label}</small></span>'


def dir_c():
    body = (f'<div class="g18sl">{TOP}</div>'
            '<div class="g18grid">' + big('recov', '2', '4', 'December goal, weeks') + big('str', '6', '15', 'Sessions')
            + big('pow', '3', '', 'Lifts up') + big('cond', '2', '', 'New badges') + '</div>')
    return frame(body, 'g18-c')


# ---------------- the other states of b ----------------
def states():
    s1 = hero_card("Cycle 2 · Load &amp; Build · Week 2 of 5", "This cycle", AIM1, "", TILES_B, SHARE, "g18-sm", False)
    s2 = hero_card('Cycle 2 · Load &amp; Build · Week 4 of 5', 'December goal', GOAL, ring(4, 4, 52, True),
              TILES_B, '<div class="g18sh btn">Share</div>', 'g18-sm', True, 'Done')
    s2 = s2.replace(seg5(2, 'thin'), seg5(4, 'thin'))
    s3 = hero_card('Load &amp; Build · 5 days left', 'December goal', GOAL, ring(3, 4, 52), TILES_B, SHARE, 'g18-sm', True, '3 of 4 weeks')
    s3 = s3.replace(seg5(2, 'thin'), seg5(5, 'thin'))
    rec = (tile('str', '<span class="g18up"><b>3</b><i>/4</i></span>', 'outcomes hit') + tile('pow', f'<span class="g18up">{arrow_up(18)}<b>4</b></span>', 'lifts up')
           + tile('cond', f'<span class="g18up"><b>3</b></span>', 'new badges'))
    s4 = (f'<div class="cd g18cb g18-sm"><div class="g18top"><span>Cycle 2 done · Finished 4 Jan</span>{seg5(5, "thin")}</div>'
          f'<div class="g18hero"><div class="g18hmain"><div class="g18hl"><span class="g18hlab">Your cycle</span></div>'
          f'<p class="g18big">Load &amp; Build</p></div>{emb("trophy", 44)}</div>'
          f'<div class="g18tiles">{rec}</div><div class="g18sh btn">Share your cycle</div></div>')
    caps = ['هدف هنوز تعیین نشده', 'هدف انجام شد', 'هفته‌ی آخر', 'چرخه تموم شد']
    return ''.join(f'<figure>{c}<figcaption>{t}</figcaption></figure>' for c, t in zip([s1, s2, s3, s4], caps))


def section():
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    return ('<div id="g18"><h2>۳. کارت بالای <bdi>Progress</bdi>: انتخاب تو b</h2>'
            '<p class="ns">امروز سه جای جدا: کارت سبز بزرگ (اسم چرخه، تاریخ، هفته، جلسه‌ها، یه جمله‌ی تو، سه حرکتی که بالا رفته)، زیرش یه کارت سفید جدا برای هدف ماه '
            '(اگه تعیین نشده باشه هیچی نیست)، و دستاوردها ۸۰۰ پیکسل پایین‌تر توی «اعداد تو». هدف‌های چرخه هم ته صفحه، بسته. '
            'هر سه راه این‌ها رو یه کارت می‌کنن، روی همون رنگ یاسی Progress، نه سبز.</p>'
            '<div class="panel f4after"><h3>امروز</h3><figure class="g18today"><img src="img/r16-prog-today.webp" alt="">'
            '<figcaption>Progress امروز (با داده‌ی ساختگی): کارت سبز، کارت هدف، و دستاوردها پایین‌تر</figcaption></figure></div>'
            '<div class="three">'
            + opt('a · یه کارت، همه‌چیز زیر هم', dir_a(), 'هیچی جا نمی‌مونه.', 'بلنده و چشم نمی‌دونه اول کجا بره.')
            + opt('b · اول هدف ماه', dir_b(),
                  'اول اون یه کار مهم ماه دیده می‌شه، که خودت براش گذاشتی؛ سه عدد این چرخه با یه نگاه، هر کدوم یه ضربه تا جزئیات.',
                  'جمله‌ی تو درباره‌ی چرخه از این کارت میره توی نقشه‌ی چرخه‌ها.', True)
            + opt('c · تابلوی امتیاز', dir_c(), 'سریع‌ترین برای یه نگاه، کم‌نوشته‌ترین.',
                  'خود هدف دیده نمی‌شه، فقط عددش؛ بازیکن باید بزنه تا بفهمه هدف چیه.')
            + '</div>'
            '<div class="panel f4after"><h3>b توی حالت‌های دیگه</h3>'
            f'<div class="g18states">{states()}</div></div>'
            '<div class="panel f4after"><h3>توی هر سه</h3><ul class="rules">'
            '<li>یه کارت به‌جای سه جا؛ رنگ یاسی Progress، نه سبز.</li>'
            '<li>هدف ماه رو همیشه تو می‌ذاری (از گزارش آخر چرخه). اگه نذاشته باشی، اولین هدف چرخه جاش رو می‌گیره، نه یه جای خالی.</li>'
            '<li>هدف ماه قبل که انجام شده، یه هفته کوچیک زیر کارت می‌مونه، نه یه کارت دوم.</li>'
            '<li>همه‌ی دستاوردها و اعداد هنوز پایین‌تر توی «اعداد تو» هستن؛ این کارت فقط این چرخه رو نشون می‌ده.</li></ul></div></div>')


CSS = '''
.g18f{height:640px;display:flex;flex-direction:column;overflow:hidden;padding-bottom:12px}
.g18f .tb{margin-top:auto;flex:none}
.g18today{margin:6px 0 0}.g18today img{width:100%;max-width:900px;height:auto;border-radius:18px;display:block;border:1px solid var(--line)}
.g18today figcaption{font-size:13px;color:var(--mut);margin-top:6px}
.g18em{display:inline-grid;place-items:center;flex:none}.g18em svg{display:block}
.g18ems{display:inline-flex;gap:3px;align-items:center}
.g18sg{display:flex;gap:3px;flex:1;min-width:0}.g18top .g18sg{flex:none;width:100%}.g18sg i{flex:1;height:7px;border-radius:4px;background:var(--trk)}
.g18sg i.on{background:#B08CFF}.g18sg i.now{background:linear-gradient(90deg,#B08CFF 50%,#E3D6FF 50%)}
.g18sg.thin i{height:4px}
/* a */
.g18ca{margin-top:12px;overflow:hidden;flex:1;min-height:0}
.g18band{position:relative;height:118px}.g18band img{width:100%;height:100%;object-fit:cover;object-position:50% 30%;display:block}
.g18band::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,20,.05) 20%,rgba(10,10,20,.72) 100%)}
.g18bt{position:absolute;left:14px;bottom:10px;z-index:2;color:#fff;display:flex;flex-direction:column}.g18bt small{font-size:12px;font-weight:600;opacity:.9}.g18bt b{font-size:24px;font-weight:600;line-height:1.1}
.g18ar{padding:10px 14px 9px;border-top:1px solid var(--hair)}.g18ar.g18first{border-top:0}
.g18rl{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}
.g18lab{font-size:12.5px;font-weight:700}.g18lab em{font-style:normal;font-weight:500;color:var(--sub)}.g18r{font-style:normal;font-size:12px;color:var(--sub);font-weight:600}
.g18gg{display:flex;gap:10px;align-items:center}.g18gg p{font-size:13.5px;font-weight:500;line-height:1.3}
.g18wk{display:flex;align-items:center;gap:8px;margin-top:5px}.g18wk b{font-size:13px;font-weight:600;flex:none;width:104px}
.g18th{flex:1;height:5px;border-radius:3px;background:var(--trk);overflow:hidden}.g18th i{display:block;height:100%;background:#B08CFF;border-radius:3px}
.g18lr{display:flex;justify-content:space-between;font-size:13px;padding:3px 0}.g18lr b{display:inline-flex;align-items:center;gap:2px;color:#3A8F5C;font-weight:700}
.g18bd{display:flex;align-items:center;gap:10px}.g18bd .g18r{margin-left:auto}
/* ring */
.g18rg{position:relative;display:inline-block;flex:none}.g18rg svg{width:100%;height:100%;display:block}
.g18rg .t{fill:none;stroke:var(--trk);stroke-width:7}.g18rg .v{fill:none;stroke:#B08CFF;stroke-width:7;stroke-linecap:round}
.g18rm{position:absolute;inset:0;display:grid;place-items:center;color:var(--t)}.g18rm b{font-size:15px;font-weight:600;color:var(--ink)}.g18rm i{font-style:normal;font-size:10px;color:var(--sub)}
/* b */
.g18cb{margin-top:12px;padding:12px 14px 10px}
.g18top{display:flex;flex-direction:column;gap:6px;font-size:11.5px;font-weight:600;color:var(--sub);margin-bottom:12px}
.g18hero{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:start}
.g18hmain{min-width:0}
.g18hl{display:flex;align-items:center;gap:6px;margin-bottom:6px}.g18hlab{font-size:12px;font-weight:700;color:var(--t);background:var(--p);padding:2px 8px;border-radius:99px;font-family:inherit}
.g18hl em{font-style:normal;font-size:11.5px;color:var(--sub);font-weight:500}
.g18hlab{--t:#6B3FD6;--p:#EFE8FF}
.g18big{font-size:20px;font-weight:600;line-height:1.22;letter-spacing:-.005em}
.g18rgl{grid-column:2;font-size:10.5px;color:var(--sub);text-align:center;margin-top:3px;font-weight:600}
.g18tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:14px}
.g18tl{background:var(--p);border-radius:16px;padding:9px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:5px;color:var(--t)}
.g18tl small{font-size:10.5px;font-weight:600;color:var(--ink);text-align:center;line-height:1.15}
.g18ti{height:30px;display:flex;align-items:center;justify-content:center}
.g18up{display:inline-flex;align-items:center;gap:1px;color:var(--t)}.g18up b{font-size:26px;font-weight:600;line-height:1}.g18up i{font-style:normal;font-size:12px;color:var(--ink);opacity:.6}
.g18tk{display:inline-flex;gap:4px}.g18tk i{width:16px;height:16px;border-radius:50%;border:1.6px solid var(--t);display:grid;place-items:center;color:transparent;opacity:.55}
.g18tk i.on{background:var(--t);color:#fff;opacity:1}
.g18sh{margin-top:10px;text-align:center;font-size:12.5px;font-weight:600;color:var(--sub);padding:3px 0}.g18sh span{font-size:15px}
.g18sh.btn{margin-top:10px;background:var(--act);color:var(--acton);border-radius:99px;padding:9px;font-size:13px}
.g18peek{margin:14px 4px 6px}
.g18pk{height:90px;display:flex;gap:8px;padding:10px;opacity:.75}.g18pk span{flex:1;border-radius:12px;background:var(--pg)}
/* c */
.g18sl{font-size:12px;font-weight:600;color:var(--sub);margin:12px 4px 0}
.g18grid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}
.g18bg{background:var(--p);color:var(--t);border-radius:22px;aspect-ratio:1/1.2;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px}
.g18bg b{font-size:58px;font-weight:300;line-height:1;letter-spacing:-.02em}.g18bg b i{font-style:normal;font-size:26px;opacity:.55}
.g18bg small{font-size:12.5px;font-weight:600;color:var(--ink);text-align:center;padding:0 8px}
/* states */
.g18states{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:6px;align-items:stretch}
.g18states figure{margin:0;background:var(--bgp);border-radius:20px;padding:6px 10px 10px;direction:ltr;--pg:#F4F4F7;--cd:#fff;--ink:#17171C;--sub:#5F636E;--hair:#E6E6EC;--trk:#E7E7EE;--act:#17171C;--acton:#fff;--sh:0 1px 2px rgba(23,23,40,.05),0 8px 22px -12px rgba(23,23,40,.20);font-family:Barlow,system-ui,sans-serif;line-height:1.25;color:var(--ink);background:#F4F4F7}
.g18states figcaption{direction:rtl;text-align:center;font:600 13px/1.6 Vazirmatn,sans-serif;color:#2C2F38;margin-top:6px}
.g18-sm .g18big{font-size:16px}.g18-sm .g18tiles{margin-top:10px}.g18-sm .g18up b{font-size:22px}
.g18rgw{display:flex;flex-direction:column;align-items:center}
.g18dn{font-size:11px;font-weight:700;color:#6B3FD6;margin-bottom:2px}
.g18states .g18cb{min-height:262px;display:flex;flex-direction:column}.g18states .g18sh{margin-top:auto}
.g18states .g18tiles{margin-bottom:10px}
@media (max-width:1000px){.g18states{grid-template-columns:1fr 1fr}}
@media (max-width:560px){.g18states{grid-template-columns:1fr}}
.g18pk span{display:flex;flex-direction:column;justify-content:center;padding:0 10px}.g18pk span b{font-size:20px;font-weight:600;line-height:1.1}.g18pk span small{font-size:11px;color:var(--sub)}
'''
