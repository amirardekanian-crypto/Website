# Round 7 of the redesign board: the big moments (2026-12-07).
# Live today: ONE full-screen component (openMoment) for a cycle or the roadmap done, an achievement (emblem), a mark's new tier
# and a level; the month's goal and honours share it. Hero (cycle picture, rays or emblem), eyebrow, title, numbers; a sheet with
# the share card, Amir's words and signature, Share it, Tell the crew, Not now. One full-screen moment per open (D7).
import icons3 as I3

R = None

WORDS = 'Forge is done, and I’ve signed it off. Here’s your card if you want to share it.'


def note(words=WORDS):
    return (f'<div class="cnote m8note"><span class="av inv sm">AA</span><div>{words}<span class="m8sig">Amir</span></div></div>')


def buttons(go='Share your cycle', crew=False):
    c = '<div class="m8b2">Tell the crew</div>' if crew else ''
    return f'<div class="l6go m8go">{go}</div>{c}<div class="m8skip">Not now</div>'


def stats():
    items = [('16/16', 'sessions'), ('5', 'weeks'), ('3', 'bests'), ('+7.5', 'kg squat')]
    return '<div class="m8stats">' + ''.join(f'<span><b>{a}</b><small>{b}</small></span>' for a, b in items) + '</div>'


def x():
    return f'<span class="f4ib wh m8x">✕</span>'


# ---------------- a · aurora burst ----------------
def dir_a():
    hero = (f'<div class="m8burst"><i class="m8rays"></i><span class="m8em">{I3.oc("trophy", 92)}</span></div>')
    inner = (f'<div class="aur m8aur lean-pow"><span class="aurl"></span></div>{R.status()}{x()}{hero}'
             '<div class="m8t"><small>Cycle complete</small><h3>Forge</h3><div class="m8sub">16 of 16 sessions · 5 weeks · 3 personal bests</div></div>'
             + note() + buttons())
    return f'<div class="scr mini f4f m8f m8-a">{inner}</div>'


# ---------------- b · picture, then the card ----------------
def card_b(em='trophy', k='pow', kick='Cycle complete', title='Forge', sub='', body='', go='Share your cycle', crew=False, words=WORDS):
    s = f'<div class="m8sub">{sub}</div>' if sub else ''
    return (f'<div class="m8card"><span class="m8badge k-{k}">{I3.oc(em, 58)}</span>'
            f'<div class="m8t c"><small class="k-{k}">{kick}</small><h3>{title}</h3>{s}</div>{body}{note(words)}{buttons(go, crew)}</div>')


def dir_b():
    pic = f'<div class="m8pic">{R.pic("str", "", "", True, "sample-1-gym")}{x()}</div>'
    return f'<div class="scr mini f4f m8f m8-b">{pic}{card_b(body=stats())}</div>'


# ---------------- c · the card is the moment ----------------
def dir_c():
    conf = ''.join(f'<i class="m8cf k-{k}" style="left:{l}%;top:{t}%;rotate:{r}deg"></i>'
                   for k, l, t, r in [('str', 8, 14, 20), ('pow', 86, 10, -30), ('cond', 14, 62, 45), ('recov', 90, 56, 10),
                                      ('habit', 70, 30, 60), ('pow', 22, 36, -15), ('cond', 78, 80, 30), ('str', 6, 86, -40)])
    story = (f'<div class="m8story"><div class="m8sp">{R.pic("str", "", "", True, "sample-1-gym")}</div>'
             '<div class="m8sb"><small>Cycle complete</small><b>Forge</b><div class="m8sn"><span><b>16/16</b>sessions</span><span><b>3</b>bests</span>'
             '<span><b>+7.5</b>kg squat</span></div><div class="m8ss"><span class="av inv sm">AA</span>Signed off by Amir</div></div></div>')
    inner = (f'<div class="aur m8aur lean-cond"><span class="aurl"></span></div>{R.status()}{x()}{conf}'
             f'<div class="m8cl">Forge is done. I’ve signed it off.</div>{story}' + buttons())
    return f'<div class="scr mini f4f m8f m8-c">{inner}</div>'


# ---------------- every moment in b, and three sizes ----------------
def mini(em, k, kick, title, extra='', go='Share it', words=''):
    w = f'<div class="m8mw">{words}</div>' if words else ''
    return (f'<div class="cd m8mini"><span class="m8badge sm k-{k}">{I3.oc(em, 44)}</span><small class="k-{k}">{kick}</small>'
            f'<b>{title}</b>{extra}{w}<span class="m8mgo">{go}</span></div>')


def all_moments():
    nxt = '<div class="m8bar k-pow"><i style="width:66%"></i></div><div class="m8mn">8 of 12 weeks to the next mark</div>'
    return ('<div class="m8minis">'
            + mini('star', 'recov', 'Achievement · rare', 'Iron Habit', '<div class="m8mn">Every session of a 4-week block</div>', words='This one is rare. Well done.')
            + mini('flame', 'pow', 'A new mark', '8 weeks held', nxt, 'Share the card', 'Every session, 8 weeks running. Keep it boring.')
            + mini('medal', 'str', 'New level', 'Level 10', '<div class="m8mn">Next medal at level 20</div>')
            + mini('sparkle', 'habit', 'December goal', 'Squat 70 kg for 6', '<div class="m8mn">Done on 7 Dec</div>', 'Share it', 'You said it in November. Done.')
            + '</div>')


def sizes():
    toast = (f'<div class="scr mini m8sz"><div class="aur top lean-pow"><span class="aurl"></span></div>'
             f'<div class="cd m8toast">{I3.oc("star", 30)}<span><b>Early Bird</b><small>Won · it’s on your board</small></span></div>'
             '<div class="m8ghost"></div><div class="m8ghost s"></div></div>')
    half = (f'<div class="scr mini m8sz m8half"><div class="m8ghost"></div><div class="m8dim"></div><div class="m8sheet">'
            f'<span class="m8badge sm k-recov">{I3.oc("star", 44)}</span><small class="k-recov">Achievement</small><b>Six in a Row</b>'
            '<div class="m8mn">Six sessions without a miss</div><div class="l6go m8go">Share it</div><div class="m8skip">Not now</div></div></div>')
    return (f'<div class="m8sizes"><figure>{toast}<figcaption>کوچیک: یه نوار بالای صفحه، ۳ ثانیه</figcaption></figure>'
            f'<figure>{half}<figcaption>متوسط: نیم‌صفحه</figcaption></figure>'
            f'<figure>{dir_b()}<figcaption>بزرگ: تمام‌صفحه</figcaption></figure></div>')


def section(today):
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    strip = ('<div class="f4strip"><span class="f4sl">امروز</span>' + ''.join(
        f'<figure class="f4today"><img src="img/{f}" alt="" loading="lazy"><figcaption>{c}</figcaption></figure>' for f, c in today) + '</div>')
    return ('<h2>۳. لحظه‌های بزرگ: انتخاب تو b، با سه اندازه</h2>'
            '<p class="ns">امروز یه صفحه‌ی تمام‌صفحه برای همه‌شونه: چرخه یا کل مسیر تموم شد، دستاورد، نشان تازه، سطح تازه، و هدف ماه. '
            'بالا عکس چرخه یا نشان، پایین کارت اشتراک، حرف تو با امضات، «به اشتراک بذار»، «به گروه بگو» و «الان نه». '
            'هر بار باز شدن اپ فقط یکی. سه راه با «Forge تموم شد» کشیده شدن.</p>'
            + strip + '<div class="three">'
            + opt('a · هاله‌ی پررنگ', dir_a(), 'سبک و شاد: کل صفحه هاله‌ی رنگ همون لحظه، شیء بزرگ وسطش با پرتو. هیچ عکسی لازم نداره.',
                  'برای همه‌ی لحظه‌ها یه شکله؛ تموم شدن چرخه با یه دستاورد کوچیک فرقی نمی‌کنه.')
            + opt('b · عکس، بعد کارت', dir_b(),
                  'همون شکل صفحه‌ی «تموم شد» که انتخاب کردی: عکس چرخه بالا، کارت سفید روش با نشان روی لبه‌اش، چهار عدد، حرف تو مشکی، دکمه‌ی مشکی. '
                  'کارت اشتراک پشت «به اشتراک بذار» ـه، پس دکمه همیشه دیده می‌شه.',
                  'لحظه‌ای که عکس نداره (سطح، هدف ماه) فقط با هاله‌ی بالا میاد.', True)
            + opt('c · خود کارت، لحظه است', dir_c(), 'همونی که می‌بینی همونیه که به اشتراک می‌ره؛ یه قدم کمتر.',
                  'حرف تو و امضات کوچیک می‌شن؛ کارت باید همه‌چیز رو تنهایی بگه، و برای اینستاگرام ساخته شده نه برای خودشون.')
            + '</div>'
            '<div class="panel f4after"><h3>همه‌ی لحظه‌ها در b</h3>'
            '<p class="ns">همون کارت، با شیء و رنگ خودش. نشان تازه نوار تا نشان بعدی رو داره. عدد روی شیء همون عددیه که نوشته می‌گه (امروز جام «۲» می‌گه، یعنی ۲ ماه، و نوشته «۸ هفته»).</p>'
            f'{all_moments()}</div>'
            '<div class="panel f4after"><h3>سه اندازه: انتخاب تو</h3>'
            '<p class="ns">امروز هر دستاوردی که «تمام‌صفحه» باشه همون صفحه‌ی بزرگ رو باز می‌کنه. پیشنهاد: کوچیک‌ها یه نوار بالای صفحه که خودش می‌ره (و توی ویترین می‌مونه)، '
            'متوسط‌ها نیم‌صفحه، و فقط تموم شدن چرخه، کل مسیر و دستاوردهای نادر تمام‌صفحه. قانون «هر بار فقط یه لحظه‌ی بزرگ» می‌مونه.</p>'
            f'{sizes()}</div>')


CSS = '''
.m8f{height:640px}
.m8aur{position:absolute;inset:0;height:auto !important}
.m8-a .m8aur{--A:#FFB37A}
.m8x{position:absolute;top:44px;right:14px;z-index:6;font-size:13px}
.m8burst{position:relative;height:210px;display:grid;place-items:center;margin-top:8px}
.m8rays{position:absolute;width:230px;height:230px;border-radius:50%;background:repeating-conic-gradient(rgba(255,255,255,.75) 0 7deg,transparent 7deg 22deg);
  -webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)}
.m8em{position:relative;width:134px;height:134px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 14px 40px rgba(180,70,12,.22)}
.m8t{text-align:center;margin:4px 6px 12px}.m8t small{font-size:12px;font-weight:600;color:var(--t,#B4460C)}
.m8t h3{font-size:34px;font-weight:500;line-height:1.05;margin:2px 0 4px}.m8sub{font-size:12.5px;color:var(--sub)}
.m8note{margin:0 0 10px}.m8note div{font-size:12.5px;line-height:1.45}
.m8sig{display:block;font:italic 600 17px/1.2 Georgia,serif;margin-top:4px;opacity:.9}
.m8go{margin:0 0 6px}.m8b2{text-align:center;font-weight:600;font-size:14px;padding:10px;border-radius:99px;background:var(--cd);box-shadow:var(--sh);margin-bottom:6px}
.m8skip{text-align:center;font-size:13px;font-weight:600;color:var(--sub);padding:6px}
.m8pic{position:relative;height:230px;margin:-12px -12px 0}.m8pic .pic{position:absolute;inset:0}.m8pic .m8x{top:12px}
.m8card{position:relative;background:var(--cd);border-radius:26px 26px 0 0;margin:-30px -12px 0;padding:44px 14px 10px;min-height:440px}
.m8badge{position:absolute;top:-38px;left:50%;margin-left:-38px;width:76px;height:76px;border-radius:50%;background:#fff;display:grid;place-items:center;
  box-shadow:0 0 0 4px var(--p),0 10px 26px rgba(0,0,0,.12)}
.m8badge.sm{position:static;margin:0 0 6px;width:56px;height:56px;box-shadow:0 0 0 3px var(--p)}
.m8t.c small{color:var(--t)}
.m8stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 12px}
.m8stats span{display:flex;flex-direction:column;align-items:center;background:var(--pg);border-radius:14px;padding:8px 2px}
.m8stats b{font-size:17px;font-weight:600}.m8stats small{font-size:10.5px;color:var(--sub)}
.scr>.m8x{position:absolute}
.scr>.m8cf{position:absolute}
.m8pic .pic.real .plab{top:auto;bottom:40px;right:auto;left:10px}
.m8cf{position:absolute;width:9px;height:14px;border-radius:3px;background:var(--f);z-index:2}
.m8cl{text-align:center;font-size:14px;font-weight:600;margin:16px 10px 12px}
.m8story{position:relative;width:200px;margin:0 auto 14px;background:var(--cd);border-radius:22px;overflow:hidden;box-shadow:0 18px 40px rgba(60,40,120,.22);rotate:-3deg}
.m8sp{position:relative;height:150px}.m8sp .pic{position:absolute;inset:0}
.m8sb{padding:10px 12px 12px}.m8sb>small{font-size:10.5px;font-weight:600;color:#D92476}.m8sb>b{display:block;font-size:24px;font-weight:500;line-height:1.1}
.m8sn{display:flex;gap:8px;margin:6px 0 8px}.m8sn span{display:flex;flex-direction:column;font-size:9.5px;color:var(--sub)}.m8sn b{font-size:14px;color:var(--ink)}
.m8ss{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--sub)}
.m8minis{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.m8mini{background:#F6F6F9;box-shadow:none;display:flex;flex-direction:column;align-items:center;text-align:center;padding:16px 14px 14px;font-family:Barlow,sans-serif;direction:ltr}
.m8mini small{font-size:11.5px;font-weight:600;color:var(--t)}.m8mini b{font-size:19px;font-weight:600;margin:2px 0 4px}
.m8mn{font-size:12px;color:var(--mut);line-height:1.4}.m8mw{font-size:12px;background:#17171C;color:#fff;border-radius:12px;padding:7px 10px;margin:8px 0 2px}
.m8mgo{margin-top:10px;background:#17171C;color:#fff;border-radius:99px;padding:7px 18px;font-size:13px;font-weight:600}
.m8bar{width:100%;height:8px;border-radius:99px;background:var(--p);margin:6px 0 4px;overflow:hidden}.m8bar i{display:block;height:100%;background:var(--f);border-radius:99px}
.m8sizes{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start}.m8sizes figure{margin:0;flex:1;min-width:240px}
.m8sizes figcaption{text-align:center;font-size:13px;color:var(--mut);margin-top:6px}
.m8sz{height:640px;font-family:Barlow,sans-serif;direction:ltr}
.m8toast{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-top:30px}
.m8toast span{display:flex;flex-direction:column}.m8toast b{font-size:14px}.m8toast small{font-size:11.5px;color:var(--sub)}
.m8ghost{height:150px;border-radius:20px;background:var(--cd);box-shadow:var(--sh);margin-top:14px;opacity:.6}.m8ghost.s{height:90px}
.m8half .m8dim{position:absolute;inset:0;background:rgba(15,16,21,.35);z-index:2}
.m8sheet{position:absolute !important;left:0;right:0;bottom:0;z-index:3 !important;background:var(--cd);border-radius:26px 26px 0 0;padding:18px 16px 12px;
  display:flex;flex-direction:column;align-items:center;text-align:center}
.m8sheet small{font-size:11.5px;font-weight:600;color:var(--t)}.m8sheet b{font-size:20px;font-weight:600;margin:2px 0 4px}.m8sheet .m8mn{margin-bottom:12px}
.m8sheet .l6go{width:100%}
'''
