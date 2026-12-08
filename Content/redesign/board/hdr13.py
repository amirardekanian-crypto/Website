# Round 13 of the redesign board: one colour per header (2026-12-08).
# Amir, on the Home header: "they are 3-4 colors, i want them in single color, maybe different screens should have different
# headers. but its like rainbow, it doesnt look professional." The four-blob glow (orange, pink, lilac, blue) goes everywhere on
# the board; each screen keeps ONE colour. Three ways to lay that one colour down; He picked b (2026-12-08): a straight fade, one colour, on every screen.

R = None

SCREENS = [('Home', 'Good evening', 'Alex', 'pow', 'خانه: نارنجی'),
           ('Progress', 'Cycle 3 · week 2 of 5', 'Progress', 'recov', 'پیشرفت: یاسی'),
           ('Library', '43 workouts · 27 reads', 'Library', 'habit', 'کتابخونه: آبی آسمونی'),
           ('Coach', 'Your coach', 'Amir', 'str', 'مربی: آبی بنفش'),
           ('Day', 'Day 2 · Power', 'Speed &amp; Bounce', 'pow', 'روز تمرین: رنگ نوع خودش')]


def head(mode, small, big, lean, h=210, extra=''):
    return (f'<div class="scr mini h13f hd-{mode}" style="height:{h}px"><div class="aur top lean-{lean}"><span class="aurl"></span></div>{R.status()}'
            f'<div class="hdr"><div><small>{small}</small><h2>{big}</h2></div><span class="av">AR</span></div>{extra}</div>')


def week():
    return '<div class="cd h13wk"><b>This week</b><span class="h13bar"><i class="k-str"></i><i class="k-pow"></i><i></i><i></i></span><small>2 of 4 sessions</small></div>'


def section():
    def opt(title, body_, pro, con, rec=False):
        badge = '<span class="badge">انتخاب تو</span>' if rec else ''
        return f'<div class="opt{" rec" if rec else ""}"><div class="ol"><b>{title}</b>{badge}</div>{body_}<p><b>+</b> {pro}</p><p><b>−</b> {con}</p></div>'
    strip = ''.join(f'<figure>{head("b", s, b, l, 128)}<figcaption>{c}</figcaption></figure>' for n, s, b, l, c in SCREENS)
    return ('<h2>۳. سر صفحه‌ها: انتخاب تو b</h2>'
            '<p class="ns">حرف تو: هاله‌ی بالای صفحه چهار رنگ داشت و شبیه رنگین‌کمون بود. حالا هر صفحه فقط یه رنگ داره، و صفحه‌ها رنگ‌های متفاوت. '
            'تو b رو انتخاب کردی: محو صاف. کل بورد با همینه؛ a و c پایین به‌عنوان قطعه می‌مونن.</p>'
            '<div class="three">'
            + opt('a · یه هاله‌ی نرم', head('a', 'Good evening', 'Alex', 'pow', extra=week()),
                  'نزدیک‌ترین به حس امروز، فقط یه رنگ: یه نور نرم از گوشه‌ی بالا.', 'هنوز کمی «ابر» داره؛ لبه‌اش مشخص نیست.')
            + opt('b · محو صاف', head('b', 'Good evening', 'Alex', 'pow', extra=week()),
                  'تمیزترین: رنگ از بالا شروع می‌شه و صاف توی زمینه‌ی صفحه محو می‌شه، بدون لکه. حرفه‌ای و آروم؛ نوشته روش همیشه خوانا.',
                  'از سه تا کم‌صداتره؛ رنگ فقط بالای صفحه است.', True)
            + opt('c · نوار رنگی', head('c', 'Good evening', 'Alex', 'pow', extra=week()),
                  'محکم‌ترین: یه نوار رنگی با لبه‌ی گرد، مثل سر صفحه‌ی سبز امروز ولی روشن.', 'سنگین‌تر؛ هر صفحه یه بلوک رنگی بالاش داره.')
            + '</div>'
            '<div class="panel f4after"><h3>هر صفحه رنگ خودش (با b)</h3>'
            '<p class="ns">رنگ‌ها همون پنج رنگ پالتن. روز تمرین رنگ نوع خودش رو می‌گیره (قدرت آبی بنفش، توان نارنجی، استقامت صورتی، ریکاوری یاسی)، '
            'لحظه‌ها رنگ خودشون. توی حالت تیره همون یه رنگ، کم‌رنگ‌تر.</p>'
            f'<div class="h13strip">{strip}</div></div>')


CSS = '''
/* one colour per header (round 13): replaces the four-blob glow everywhere on the board; b is the default */
.aur>.aurl{background:linear-gradient(180deg,color-mix(in srgb,var(--A) 64%,#fff) 0%,color-mix(in srgb,var(--A) 30%,#fff) 55%,rgba(255,255,255,0) 100%)}
.aur.top{background:transparent}
.cd.aur,.exh.aur,.aurstrip{background:#fff}
.dk .cd.aur,.dk .exh.aur{background:#1A1B22}
.dk .aur>.aurl{opacity:1;background:linear-gradient(180deg,color-mix(in srgb,var(--A) 42%,transparent) 0%,color-mix(in srgb,var(--A) 14%,transparent) 55%,transparent 100%)}
.hd-a .aur>.aurl{background:radial-gradient(90% 95% at 16% 0%,var(--A) 0%,color-mix(in srgb,var(--A) 40%,transparent) 42%,transparent 74%)}
.hd-c .aur.top{height:122px;-webkit-mask:none;mask:none;border-radius:0 0 26px 26px;overflow:hidden}
.hd-c .aur>.aurl{background:color-mix(in srgb,var(--A) 78%,#fff)}
.h13f{padding-bottom:0}
.h13wk{display:flex;flex-direction:column;gap:6px;padding:12px;margin-top:14px}.h13wk b{font-size:14px}.h13wk small{font-size:11.5px;color:var(--sub)}
.h13bar{display:flex;gap:4px}.h13bar i{flex:1;height:8px;border-radius:4px;background:#E7E7EE}.h13bar i.k-str,.h13bar i.k-pow{background:var(--f)}
.h13strip{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.h13strip figure{margin:0}
.h13strip figcaption{text-align:center;font-size:12.5px;color:var(--mut);margin-top:6px}
.h13strip .h13f{max-width:none}
@media (max-width:900px){.h13strip{grid-template-columns:repeat(2,1fr)}}
'''
