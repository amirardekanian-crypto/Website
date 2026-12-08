# Round 12 of the redesign board: the picture mood (2026-12-08).
# Live today: program.html's pictures are green-black stills with no people (IMAGES.md §0), the Next up picture is near black under
# its green wash, and Amir's own photo on the Coach tab is tinted green with the word COACH printed on it. The redesign's plan
# (round 1-2) has a cast of six made-up people and ~140 pictures; round 2's three Codex samples are the only ones made so far.
# Nothing is generated in this round: a uses the samples as they are, b maps the same samples to two colours of the training
# kind with an SVG filter, c draws the glossy objects of the icons (round 3 c) big.
import icons3 as I3

R = None

DUO = {'str': ('#23266B', '#DDE0FF'), 'pow': ('#6B2A05', '#FFE2C2'), 'cond': ('#6E1340', '#FFD6E8'),
       'recov': ('#3A1E7A', '#EDE2FF'), 'habit': ('#0B3E6E', '#D6EEFF')}


def _h(c):
    return [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]


def defs():
    out = ''
    for k, (d, l) in DUO.items():
        dr, dg, db = _h(d)
        lr, lg, lb = _h(l)
        out += (f'<filter id="duo-{k}" color-interpolation-filters="sRGB">'
                '<feColorMatrix type="matrix" values="0.30 0.59 0.11 0 0 0.30 0.59 0.11 0 0 0.30 0.59 0.11 0 0 0 0 0 1 0"/>'
                f'<feComponentTransfer><feFuncR type="table" tableValues="{dr:.3f} {lr:.3f}"/><feFuncG type="table" tableValues="{dg:.3f} {lg:.3f}"/>'
                f'<feFuncB type="table" tableValues="{db:.3f} {lb:.3f}"/></feComponentTransfer></filter>')
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true">{out}</svg>'


NATSRC = {'sample-1-gym': 'n2-gym-window', 'sample-3-track': 'n4-track-morning', 'sample-2-padel': 'n3-padel-club'}


NTCSRC = {'sample-1-gym': 's4-concrete-sled', 'sample-3-track': 's1-loft-shuffle', 'sample-2-padel': 's3-dark-studio-padel'}


TSRC = {'sample-1-gym': 't2-tennis-big', 'sample-3-track': 't4-group-warmup', 'sample-2-padel': 't1-padel-doubles'}


def picture(d, src, kind, obj, size=96, cls=''):
    if d == 't':
        src = 't3-everyday-client' if 'p12th' in cls else TSRC.get(src, src)
    if d == 'n':
        src = 's2-window-shadow' if 'p12th' in cls else NTCSRC.get(src, src)
    if d == 'a':
        src = 'n1-overcast-tennis' if 'p12th' in cls else NATSRC.get(src, src)
    if d == 'c':
        return (f'<span class="p12p p12o aur lean-{kind} {cls}"><span class="aurl"></span><span class="p12ob">{I3.oc(obj, size)}</span></span>')
    flt = f' style="filter:url(#duo-{kind})"' if d == 'b' else ''
    return f'<span class="p12p {cls}"><img src="img/{src}.webp" alt="" loading="lazy" decoding="async"{flt}></span>'


def frame(d):
    nx = (f'<div class="p12nx">{picture(d, "sample-1-gym", "str", "kettlebell", 110)}'
          f'<span class="p12nt"><small>Next up · Day 1</small><b>Acceleration &amp; Squat Strength</b></span>'
          f'<span class="p12go">{R.ic("play", 16)}</span></div>')
    tiles = ''.join(f'<div class="p12tl">{picture(d, s, k, o, 64)}<b>{n}</b></div>' for n, s, k, o in
                    [('Conditioning' if d == 't' else 'Power &amp; speed', 'sample-3-track', 'pow', 'bolt'), ('Court days', 'sample-2-padel', 'cond', 'sneaker')])
    cyc = (f'<div class="cd p12cy">{picture(d, "sample-2-padel", "pow", "flame", 40, "p12th")}'
           '<span class="p12cb"><b>Cycle 3 · Whip Crack</b><small>Week 2 of 5</small></span></div>')
    return (f'<div class="scr mini f4f p12f"><div class="aur top lean-pow"><span class="aurl"></span></div>{R.status()}'
            f'<div class="hdr"><div><small>Good evening</small><h2>Alex</h2></div><span class="av">AR</span></div>'
            f'{nx}{cyc}<div class="sl">Library</div><div class="p12tls">{tiles}</div>{R.tabbar(0)}</div>')


def same_three():
    """One picture, the moment's hero, three ways side by side."""
    cells = ''.join(f'<figure><div class="p12big">{picture(d, "sample-3-track", "pow", "trophy", 120)}'
                    f'<span class="p12bt"><small>Cycle 3</small><b>Cycle done</b></span></div><figcaption>{c}</figcaption></figure>'
                    for d, c in [('a', 'a · واقعی و طبیعی'), ('b', 'b · دو رنگِ نوع تمرین'), ('c', 'c · شیء، بدون آدم')])
    return f'<div class="p12same">{cells}</div>'


def section():
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    tot = sum(p[2] for p in R.PLAN)
    return (defs() + '<h2>۴. عکس‌ها: انتخاب تو a، حال‌وهوای معمولی</h2>'
            '<p class="ns">آخرین سؤالِ قبل از ساختن عکس‌ها. امروز عکس‌های اپ سبز و تقریباً سیاهن و هیچ آدمی توشون نیست. '
            'طرح تازه یه کست شش‌نفره‌ی ساختگی داره و حدود ' + R.fa(str(tot)) + ' عکس. هنوز هیچی ساخته نشده: a همون سه نمونه‌ی دور ۲ است، '
            'b همون نمونه‌ها با دو رنگِ نوع تمرین (با یه فیلتر روی بورد)، c شیءهای براقِ آیکون‌ها، بزرگ. هر سه روی همون خانه.</p>'
            '<div class="three">'
            + opt('a · واقعی و طبیعی', frame('a'),
                  'زنده‌ترین و نزدیک‌ترین به حس بازی: نور طبیعی، زمین و باشگاه واقعی، آدم‌هایی که بازیکن خودش رو توشون می‌بینه. '
                  'رنگِ نوع تمرین از هاله‌ی دور عکس میاد، پس عکس آزاده رنگ خودش رو داشته باشه.',
                  'از همه سخت‌تر برای یکدست نگه داشتن؛ هر عکس باید با کست و نور یکی بخونه.', True)
            + opt('b · دو رنگِ نوع تمرین', frame('b'),
                  'از همه رنگی‌تر و یکدست‌تر: هر عکس رنگ نوع خودش رو داره، نوشته روش همیشه خوانا، و عکس‌های جدا از هم یه خانواده می‌شن.',
                  'صورت‌ها و نور جون کمتری دارن؛ حس عکس پوستر، نه لحظه‌ی واقعی.')
            + opt('c · شیء، بدون آدم', frame('c'),
                  'همون زبان آیکون‌هایی که انتخاب کردی، بزرگ. هیچ صورتی نیست، پس هیچ خطری از شباهت به آدم واقعی هم نیست؛ ساختنش هم از همه کمتره.',
                  'آدم نداره؛ برای اپی که مربی و بازیکن‌ها قلبشن، سردترینه.')
            + '</div>'
            + plain_panel() + ntc_panel() + natural_panel() +
            '<div class="panel f4after"><h3>یه عکس، سه جور: لحظه‌ی «چرخه تموم شد»</h3>'
            '<p class="ns">بزرگ‌ترین جایی که یه عکس دیده می‌شه، کنار هم.</p>'
            f'{same_three()}</div>'
            '<div class="panel f4after"><h3>چیزهایی که توی هر سه عوض نمی‌شن</h3><ul class="rules">'
            '<li>زن‌ها بدون حجاب. هیچ لوگوی واقعی؛ راکت، کفش و لباس ساده. هیچ صورتی شبیه آدم واقعی یا معروف. بچه ساخته نمی‌شه.</li>'
            '<li>نوشته و عدد توی عکس نیست؛ اسم روز و عدد همیشه روی عکس با کد میاد.</li>'
            '<li>عکس هیچ‌وقت حرکت ورزشی رو آموزش نمی‌ده؛ اون کار ویدیوی خودته.</li>'
            '<li>ساختن آخر از همه، وقتی تو بگی، و اول با چند نمونه.</li>'
            '<li>عکس خودت همه‌جا با رنگ طبیعی (بخش «چیزهایی که توی راه دیدم»).</li></ul></div>')


NAT = [('n1-overcast-tennis', '۱ · ابری، بیرون', 'تنیس روی زمین سخت، آسمون خاکستری، نور پخش و یکدست.'),
       ('n2-gym-window', '۲ · نور پنجره', 'باشگاه، فقط نور روز از پنجره‌های بلند، بین دو ست.'),
       ('n3-padel-club', '۳ · چراغ‌های باشگاه', 'پدل سرپوشیده، شب، زیر چراغ‌های سفید خود باشگاه.'),
       ('n4-track-morning', '۴ · صبح زود، خاکستری', 'پیست دوومیدانی، صبح ابری، نفس توی هوای سرد.')]


def natural_panel():
    cells = ''.join(f'<figure class="p12n"><img src="img/{f}.webp" alt="" loading="lazy"><figcaption>{_cap(n)}{t}</figcaption></figure>' for f, n, t in NAT)
    old = ''.join(f'<img src="img/{f}.webp" alt="" loading="lazy">' for f in ('sample-1-gym', 'sample-2-padel', 'sample-3-track'))
    return ('<div class="panel f4after p12nat"><h3>چهار نمونه‌ی دور قبل: طبیعی، نه آفتابی</h3>'
            '<p class="ns">همون a، با حرف تو: نور طبیعی، بدون آفتاب طلایی. هر کدوم یه جور نور طبیعیه، با آدم‌های ساختگی. '
            'زیرشون نمونه‌های آفتابی دور ۲ برای مقایسه.</p>'
            f'<div class="p12ns">{cells}</div><div class="p12old"><small>دور ۲، آفتابی (کنار گذاشته)</small>{old}</div></div>')


NTC = [('s1-loft-shuffle', '۵ · نور پنجره، لوفت سفید', 'جابه‌جایی کناری، مثل پوشش زمین. تاپ نارنجی، همون رنگ «توان».'),
       ('s2-window-shadow', '۶ · سایه‌ی پنجره روی دیوار', 'بین دو ست، دمبل دستش. خاکستری، با یه رک آبی پشتش.'),
       ('s3-dark-studio-padel', '۷ · استودیوی تیره، یه نور کناری', 'حالت آماده با راکت پدل. دراماتیک‌ترین؛ به نظرم فقط برای لحظه‌های بزرگ.'),
       ('s4-concrete-sled', '۸ · بتن خام، نور سخت', 'هل دادن سورتمه، تاپ قرمز تیره.')]

MINE = [('نور', 'روز، آفتاب هم خوبه. رنگ‌ها واقعی؛ نه نارنجی غروب، نه زیادی پررنگ.'),
        ('حال‌وهوا', 'معمولی و واقعی: تمرکز یا آرامش. نه خنده‌ی ژستی و تبلیغاتی، که ایراد عکس‌های اول بود.'),
        ('آدم‌ها', 'گاهی یه بازیکن بزرگ توی قاب، گاهی چند نفر با هم. بازیکن تنیس و پدل، و ورزشکار عادی هم، چون مشتری عادی هم داری.'),
        ('لباس', 'لباس تمرین معمولی، هر رنگی.'),
        ('لحظه', 'دور و بر تمرین، نه وسط یه حرکت؛ فرم توی عکس ساختگی معمولاً یه جاش غلطه.')]

TNEW = [('t2-tennis-big', '۹ · یه بازیکن، بزرگ', 'تنیس، روز آفتابی، اسپلیت‌استپ قبل از برگشت.'),
        ('t1-padel-doubles', '۱۰ · دو نفر', 'پدل دونفره، بعدازظهر آفتابی، هر دو آماده کنار تور.'),
        ('t3-everyday-client', '۱۱ · مشتری عادی', 'باشگاه محله، صبح آفتابی، استراحت بین دو ست.'),
        ('t4-group-warmup', '۱۲ · چند نفر', 'پارک، صبح روشن، سه نفر با سن‌های مختلف، گرم کردن با دویدن آروم.')]


def plain_panel():
    cells = ''.join(f'<figure class="p12n"><img src="img/{f}.webp" alt="" loading="lazy"><figcaption>{_cap(n)}{t}</figcaption></figure>' for f, n, t in TNEW)
    mine = ''.join(f'<li><b>{h}.</b> {t}</li>' for h, t in MINE)
    return ('<div class="panel f4after p12nat"><h3>چهار نمونه‌ی تازه، با حرف تو</h3>'
            '<p class="ns">حرف تو: آفتاب و روز مشکلی نداره؛ عکس‌های اول زیادی شاد بودن. گاهی یه بازیکن بزرگ، گاهی چند نفر، ورزشکار عادی هم؛ '
            'لباس هر رنگی. این چهارتا با همین ساخته شدن. آدم‌ها ساختگی‌ان و هیچ لوگویی نیست.</p>'
            f'<div class="p12ns">{cells}</div>'
            '<div class="p12mine"><figure>' + frame('t') + '<figcaption>همون خانه، با ۹، ۱۰، ۱۲ (و ۱۱ کوچیک)</figcaption></figure>'
            f'<div class="cd p12op"><h4>قانون عکس‌ها، با حرف تو</h4><ol>{mine}</ol></div></div></div>')


def _cap(n):
    if ' · ' in n:
        num, name = n.split(' · ', 1)
        return f'<b><i class="p12no">{num}</i>{name}</b>'
    return f'<b>{n}</b>'


def ntc_panel():
    cells = ''.join(f'<figure class="p12n"><img src="img/{f}.webp" alt="" loading="lazy"><figcaption>{_cap(n)}{t}</figcaption></figure>' for f, n, t in NTC)
    return ('<div class="panel f4after p12nat"><h3>چهار نمونه‌ی دور قبل، با حس عکس‌های Nike</h3>'
            '<p class="ns">از اون عکس‌ها این‌ها رو گرفتم: نور نرم پنجره یا یه نور کناری، لباس سیاه و خاکستری با یه رنگ پررنگ، بازیکن بزرگ توی قاب، '
            'دوربین پایین، عرق واقعی. خود عکس‌های Nike روی بورد نمیان، فقط حسشون. هیچ لوگویی نیست، و آدم‌ها ساختگی‌ان.</p>'
            f'<div class="p12ns">{cells}</div>'
            '</div>')


CSS = '''
.p12f{height:640px;display:flex;flex-direction:column}.p12f .tb{margin-top:auto}
.p12p{position:relative;display:block;overflow:hidden;background:#E8E8EE}
.p12p img{width:100%;height:100%;object-fit:cover;display:block}
.p12o{display:grid;place-items:center;background:#F7F0F5}
.p12o .p12ob{position:relative;z-index:1;filter:drop-shadow(0 10px 14px rgba(23,23,40,.18))}
.p12nx{position:relative;height:200px;border-radius:24px;overflow:hidden;margin:8px 0 10px;box-shadow:var(--sh)}
.p12nx .p12p{position:absolute;inset:0}
.p12nx:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.55),transparent 55%);z-index:1}
.p12f.dkpic .p12nx:after{display:none}
.p12nt{position:absolute;left:14px;bottom:14px;right:66px;z-index:2;color:#fff;display:flex;flex-direction:column}
.p12nt small{font-size:11.5px;font-weight:600;opacity:.9}.p12nt b{font-size:19px;font-weight:600;line-height:1.15}
.p12go{position:absolute;right:12px;bottom:14px;width:44px;height:44px;border-radius:50%;background:var(--act);color:var(--acton);display:grid;place-items:center;z-index:2}
.p12cy{display:flex;align-items:center;gap:10px;padding:8px;border-radius:18px}
.p12th{flex:none;width:48px;height:48px;border-radius:12px}
.p12cb{display:flex;flex-direction:column}.p12cb b{font-size:13.5px}.p12cb small{font-size:11.5px;color:var(--sub)}
.p12tls{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.p12tl{position:relative;height:118px;border-radius:20px;overflow:hidden;box-shadow:var(--sh)}
.p12tl .p12p{position:absolute;inset:0}
.p12tl:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.5),transparent 60%)}
.p12tl b{position:absolute;left:10px;bottom:9px;z-index:2;color:#fff;font-size:13px}
.p12same{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}.p12same figure{margin:0;flex:1;min-width:240px;max-width:330px}
.p12same figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.p12big{position:relative;height:260px;border-radius:24px;overflow:hidden;font-family:Barlow,sans-serif;direction:ltr}
.p12big .p12p{position:absolute;inset:0}
.p12big:after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.5),transparent 50%)}
.p12bt{position:absolute;left:16px;bottom:14px;z-index:2;color:#fff;display:flex;flex-direction:column}.p12bt small{font-size:12px;font-weight:600}.p12bt b{font-size:24px;font-weight:600}
.p12ns{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}
@media (max-width:760px){.p12ns{grid-template-columns:1fr}}
.p12n{margin:0}.p12n img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:18px;display:block}
.p12n figcaption{font-size:13px;color:var(--mut);margin-top:6px;line-height:1.7}.p12n figcaption b{color:var(--ink);margin-left:6px}
.p12old{display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap}.p12old small{font-size:12.5px;color:var(--mut);margin-left:6px}
.p12old img{width:120px;aspect-ratio:3/2;object-fit:cover;border-radius:10px;opacity:.8}
.p12mine{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:start;margin-top:18px}
.p12mine figure{margin:0}.p12mine figcaption{text-align:center;font-size:12.5px;color:var(--mut);margin-top:6px}
.p12op{padding:16px 18px}.p12op h4{margin:0 0 8px;font-size:16px}.p12op ol{margin:0;padding-inline-start:18px;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:1.7}
.p12sws{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px}.p12sws small{width:100%;color:var(--sub);font-size:12.5px}
.p12sw{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 10px 4px 6px;border-radius:999px;background:var(--pg,#F4F4F7)}
.p12sw i{width:14px;height:14px;border-radius:50%;background:var(--f)}
@media (max-width:900px){.p12mine{grid-template-columns:1fr}.p12mine figure{justify-self:center}}
.p12no{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--act,#17171C);color:var(--acton,#fff);font-style:normal;font-size:11.5px;margin-inline-end:6px;vertical-align:1px}
'''
