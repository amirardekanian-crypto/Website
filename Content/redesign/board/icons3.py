"""Round 3: icons, three directions, all drawn in code (nothing generated).

a  soft line      one 1.75 stroke, rounded, in the kind's text colour, no container
b  colour tile    a pastel rounded tile, the glyph's body filled with the kind colour, outline in its text colour
c  little object  a small glossy object with its own light and shadow, drawn with gradients
Small controls (tab bar, chevrons, play, check, timer...) are line in all three.
"""

# ---------- one geometry for a and b (24 grid); class b = the body that b fills, w = a white face ----------
LINE = {
    'kettlebell': '<path d="M9 9.6V8a3 3 0 0 1 6 0v1.6"/><circle class="b" cx="12" cy="14.5" r="5.8"/>',
    'bolt': '<path class="b" d="M13.5 2.5 5.5 13.5H11l-1.5 8 8.5-11.5h-5.5z"/>',
    'heart': '<path class="b" d="M12 20.3C6.2 16.6 3.5 13.3 3.5 9.7a4.3 4.3 0 0 1 8.5-1 4.3 4.3 0 0 1 8.5 1c0 3.6-2.7 6.9-8.5 10.6z"/>',
    'lotus': ('<path d="M12 17c-3.6 0-7.6-2.5-8.3-7 3.6 0 6.8 2 8.3 7zM12 17c3.6 0 7.6-2.5 8.3-7-3.6 0-6.8 2-8.3 7z"/>'
              '<path class="b" d="M12 5.2c2.6 2.6 2.6 7.9 0 11.8-2.6-3.9-2.6-9.2 0-11.8z"/><path d="M6.5 20.3h11"/>'),
    'sparkle': ('<path class="b" d="M11 3.5c.7 4.2 1.8 5.3 6 6-4.2.7-5.3 1.8-6 6-.7-4.2-1.8-5.3-6-6 4.2-.7 5.3-1.8 6-6z"/>'
                '<path d="M18 15c.3 1.6.7 2 2.3 2.3-1.6.3-2 .7-2.3 2.3-.3-1.6-.7-2-2.3-2.3 1.6-.3 2-.7 2.3-2.3z"/>'),
    'moon': '<path class="b" d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z"/>',
    'sneaker': ('<path class="b" d="M3.2 16.2V9.6l3.3 1.4 2.2-1.7 3.1 3.7c2.6 1.2 5.5 1.3 7.9 2.3a2 2 0 0 1 1.2 1.9H3.2z"/>'
                '<path d="M3.2 16.2h17.7v.8a2 2 0 0 1-2 2H5.2a2 2 0 0 1-2-2zM9.9 13.4l1.6-1.1M11.8 14.6l1.6-1.1"/>'),
    'egg': ('<path class="w" d="M3.6 12.6c-.3-3.9 2.3-7 5.8-7.4 2.4-.3 3.6.9 5.7.7 3-.2 5.3 2.2 5.3 5.2 0 2.5-1.5 3.8-1.7 5.9-.3 2.6-2.9 3.8-5.5 3.3-1.9-.4-3.1.4-5.1.2-2.7-.3-4.3-4-4.5-7.9z"/>'
            '<circle class="b" cx="10.8" cy="12.2" r="3.3"/>'),
    'drop': '<path class="b" d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    'roller': ('<path class="b" d="M18 7.5H7a4.5 4.5 0 0 0 0 9h11z"/>'
               '<path d="M10 7.6c1.1 1.2 1.1 7.6 0 8.8M14 7.6c1.1 1.2 1.1 7.6 0 8.8"/>'
               '<ellipse class="w" cx="18" cy="12" rx="2.6" ry="4.5"/><ellipse cx="18" cy="12" rx=".6" ry="1.2"/>'),
    'wind': '<path d="M3.5 9h10a2.5 2.5 0 1 0-2.5-2.5M3.5 15h13.5a2.5 2.5 0 1 1-2.5 2.5M3.5 12h6.5"/>',
    'capsule': ('<g transform="rotate(-40 12 12)"><path class="b" d="M4.5 12A3.6 3.6 0 0 1 8.1 8.4H12v7.2H8.1A3.6 3.6 0 0 1 4.5 12z"/>'
                '<path class="w" d="M12 8.4h3.9a3.6 3.6 0 0 1 0 7.2H12z"/></g>'),
    'calendar': ('<rect class="w" x="3.5" y="5" width="17" height="15.5" rx="3"/><path class="b" d="M3.5 8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2h-17z"/>'
                 '<path d="M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
    'flame': '<path class="b" d="M12 21a6.2 6.2 0 0 0 6.2-6.2c0-3.6-2.5-5.6-3.5-9.3-2.2 1.4-3.6 3.7-3.9 6.1-.7-.6-1.4-1.6-1.6-3C7.6 10 5.8 12.4 5.8 14.8A6.2 6.2 0 0 0 12 21z"/>',
    'trophy': ('<path class="b" d="M7 4h10v5a5 5 0 0 1-10 0z"/>'
               '<path d="M7 6H4.8a2.3 2.3 0 0 0 2.6 3.6M17 6h2.2a2.3 2.3 0 0 1-2.6 3.6M12 14v3.5M8 20.5h8M9.5 17.5h5"/>'),
    'star': '<path class="b" d="M12 3.5l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.6-5 2.6 1-5.6-4.1-3.9 5.6-.8z"/>',
    'scale': '<rect class="w" x="4" y="4" width="16" height="16" rx="4.5"/><path class="b" d="M8 10.5a4 4 0 0 1 8 0z"/><path d="M12 10.5l1.5-2.3"/>',
    'medal': '<path d="M7.5 3.5 10.5 9.2M16.5 3.5 13.5 9.2"/><circle class="b" cx="12" cy="14.6" r="5.5"/>',
}

CTRL = {
    'home': '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    'progress': '<path d="M5 20v-6M10 20V9M15 20v-4M20 20V5"/>',
    'library': '<path d="M5 4.5h3.5v15H5zM10.5 4.5H14v15h-3.5zM16 6.2l3.3-.9 3.2 13.7-3.3.9z"/>',
    'messages': '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1.4-4.2A7.5 7.5 0 1 1 20 11.5z"/>',
    'play': '<path class="fill" d="M8 5.5v13l10.5-6.5z"/>',
    'check': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    'chevron': '<path d="M9.5 6l6 6-6 6"/>',
    'back': '<path d="M15 6l-6 6 6 6"/>',
    'info': '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle class="fill" cx="12" cy="7.8" r="1.1"/>',
    'timer': '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4M18.5 6.5l1.3-1.3"/>',
    'history': '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 5v4h4M12 8v4.5l3 2"/>',
    'camera': ('<path d="M4 8.5a2 2 0 0 1 2-2h1.8l1.5-2h5.4l1.5 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>'
               '<circle cx="12" cy="12.5" r="3.4"/>'),
    'plus': '<path d="M12 5v14M5 12h14"/>',
    'note': '<path d="M5 4.5h10l4 4v11H5z"/><path d="M15 4.5v4h4M8.5 13h7M8.5 16.5h4.5"/>',
}
CTRL_NAMES = [('home', 'خانه'), ('progress', 'پیشرفت'), ('library', 'کتابخونه'), ('messages', 'پیام‌ها'), ('play', 'شروع'),
              ('check', 'انجام شد'), ('chevron', 'باز کردن'), ('back', 'برگشت'), ('info', 'چرا'), ('timer', 'استراحت'),
              ('history', 'سابقه'), ('camera', 'عکس'), ('plus', 'اضافه'), ('note', 'یادداشت')]

# name, kind colour, English, Farsi
SETS = [
    ('نوع تمرین', [('kettlebell', 'str', 'Strength', 'قدرت'), ('bolt', 'pow', 'Power & speed', 'توان و سرعت'),
                   ('heart', 'cond', 'Conditioning', 'استقامت'), ('lotus', 'recov', 'Recovery', 'ریکاوری'),
                   ('sparkle', 'habit', 'Habits', 'عادت‌ها')]),
    ('عادت‌ها', [('moon', 'recov', 'Sleep', 'خواب'), ('sneaker', 'cond', 'Steps', 'قدم'), ('egg', 'pow', 'Protein', 'پروتئین'),
                 ('drop', 'habit', 'Water', 'آب'), ('roller', 'str', 'Mobility', 'تحرک'), ('wind', 'habit', 'Breathe', 'تنفس'),
                 ('capsule', 'cond', 'Supplements', 'مکمل')]),
    ('عددها و افتخارها', [('calendar', 'str', 'Sessions', 'جلسه‌ها'), ('flame', 'pow', 'Weeks in a row', 'هفته پشت سر هم'),
                          ('trophy', 'pow', 'Records', 'رکوردها'), ('star', 'habit', 'Habit days', 'روزهای عادت'),
                          ('scale', 'recov', 'Body weight', 'وزن'), ('medal', 'str', 'Achievements', 'افتخارها')]),
]

# ---------- c: little objects (48 grid). Gradients live once in DEFS. ----------
def _rg(i, a, b, c):
    return (f'<radialGradient id="{i}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient>')

def _lg(i, a, b, x2='0', y2='1'):
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'

DEFS = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
        + _rg('oStr', '#CDD0FF', '#7C83FF', '#4C4CD8') + _rg('oPow', '#FFE3BF', '#FFA552', '#EC7419')
        + _rg('oCond', '#FFD3E6', '#FF7EB3', '#E3428A') + _rg('oRecov', '#EADFFF', '#B08CFF', '#8052EC')
        + _rg('oHab', '#D6F0FF', '#5CC2FF', '#2890E3') + _rg('oGold', '#FFF2C4', '#FFC864', '#EB971C')
        + _rg('oWhite', '#FFFFFF', '#F3F4F8', '#D3D6E0')
        + _lg('oStrL', '#A4A9FF', '#5D5DF0') + _lg('oFlame', '#FFD58F', '#FF6FA8') + _lg('oPetal', '#E2D5FF', '#9B72F6')
        + '<mask id="oMoonCut" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"><rect width="48" height="48" fill="#fff"/><circle cx="31.5" cy="16.5" r="11.5" fill="#000"/></mask>'
        + '</defs></svg>')

HL = 'fill="#fff" opacity=".6"'
SHADOW = '<ellipse class="osh" cx="24" cy="43.5" rx="12" ry="2.2"/>'
OBJ = {
    'kettlebell': ('<path d="M17 22v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#5555E6" stroke-width="4.4" stroke-linecap="round"/>'
                   '<rect x="16.5" y="37" width="15" height="4.5" rx="2.2" fill="#4646C9"/>'
                   '<circle cx="24" cy="28.5" r="12" fill="url(#oStr)"/>'
                   f'<ellipse cx="19" cy="23.5" rx="4.2" ry="2.5" transform="rotate(-32 19 23.5)" {HL}/>'),
    'bolt': ('<path d="M27.5 4 11.5 27H22l-3 17L36 19.5H25.5z" fill="url(#oPow)" stroke="#EC7419" stroke-width="1.2" stroke-linejoin="round"/>'
             '<path d="M26 8.5 15 25" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>'),
    'heart': ('<path d="M24 41C12.4 33.6 7 27 7 19.6a8.6 8.6 0 0 1 17-2 8.6 8.6 0 0 1 17 2C41 27 35.6 33.6 24 41z" fill="url(#oCond)"/>'
              f'<ellipse cx="15.5" cy="18" rx="4" ry="2.4" transform="rotate(-38 15.5 18)" {HL}/>'),
    'lotus': ('<ellipse cx="24" cy="38.5" rx="13" ry="2.6" fill="#E9DFFF"/>'
              '<path d="M24 35C16.6 35 8.6 30 7.3 21c7.3 0 13.6 4 16.7 14z" fill="url(#oPetal)"/>'
              '<path d="M24 35c7.4 0 15.4-5 16.7-14-7.3 0-13.6 4-16.7 14z" fill="url(#oPetal)"/>'
              '<path d="M24 10.5c5.3 5.3 5.3 15.8 0 24-5.3-8.2-5.3-18.7 0-24z" fill="url(#oRecov)"/>'
              '<path d="M22.3 16c-1.3 3.5-1.2 7.6.3 11.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".7"/>'),
    'sparkle': ('<path d="M21 7c1.5 8.6 3.8 10.9 12.5 12.5C24.8 21 22.5 23.4 21 32c-1.5-8.6-3.8-11-12.5-12.5C17.2 17.9 19.5 15.6 21 7z" fill="url(#oHab)"/>'
                '<path d="M36 29c.6 3.4 1.6 4.4 5 5-3.4.6-4.4 1.6-5 5-.6-3.4-1.6-4.4-5-5 3.4-.6 4.4-1.6 5-5z" fill="url(#oPow)"/>'
                '<path d="M19.6 13.5c-.4 2.2-1.1 3.5-2.4 4.5" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".8"/>'),
    'moon': ('<circle cx="22" cy="25" r="14.5" fill="url(#oRecov)" mask="url(#oMoonCut)"/>'
             '<path d="M37 30.5c.4 2.2 1 2.8 3.2 3.2-2.2.4-2.8 1-3.2 3.2-.4-2.2-1-2.8-3.2-3.2 2.2-.4 2.8-1 3.2-3.2zM35 6.5c.3 1.6.7 2 2.3 2.3-1.6.3-2 .7-2.3 2.3-.3-1.6-.7-2-2.3-2.3 1.6-.3 2-.7 2.3-2.3z" fill="url(#oGold)"/>'
             f'<ellipse cx="13.5" cy="22" rx="2.2" ry="4.5" transform="rotate(18 13.5 22)" {HL}/>'),
    'sneaker': ('<path d="M6 32V19.5l6.5 2.6 4.4-3.2 6.1 7.2c5.2 2.4 11 2.6 15.8 4.6a4 4 0 0 1 2.4 3.6V33H6z" fill="url(#oCond)"/>'
                '<path d="M5.5 32.5h37v2.2a3.8 3.8 0 0 1-3.8 3.8H9.3a3.8 3.8 0 0 1-3.8-3.8z" fill="url(#oWhite)" stroke="#DCDFE8" stroke-width=".8"/>'
                '<path d="M19.5 26.2l3.4-2.3M23.3 28.6l3.4-2.3M27.4 30.4l3-2" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>'
                '<path d="M9 22.5v6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>'),
    'egg': ('<path d="M6.5 25.5C5.9 17.7 11 11.5 18 10.7c4.8-.6 7.2 1.8 11.4 1.4 6-.4 10.6 4.4 10.6 10.4 0 5-3 7.6-3.4 11.8-.6 5.2-5.8 7.6-11 6.6-3.8-.8-6.2.8-10.2.4-5.4-.6-8.6-8-8.9-15.8z" fill="url(#oWhite)" stroke="#E2E4EC" stroke-width=".8"/>'
            '<circle cx="21.5" cy="24.5" r="7.2" fill="url(#oPow)"/>'
            f'<ellipse cx="18.9" cy="21.7" rx="2.4" ry="1.5" transform="rotate(-30 18.9 21.7)" {HL}/>'),
    'drop': ('<path d="M24 5.5s12.5 13.4 12.5 22.6a12.5 12.5 0 0 1-25 0C11.5 18.9 24 5.5 24 5.5z" fill="url(#oHab)"/>'
             f'<ellipse cx="18.5" cy="29" rx="2.6" ry="5.2" transform="rotate(18 18.5 29)" {HL}/>'),
    'roller': ('<path d="M37 16.5H13.5a8 8 0 0 0 0 16H37z" fill="url(#oStrL)"/>'
               '<path d="M19 16.6c2 2.2 2 13.6 0 15.8M27 16.6c2 2.2 2 13.6 0 15.8" stroke="#C9CCFF" stroke-width="1.6" fill="none" opacity=".9"/>'
               '<ellipse cx="37" cy="24.5" rx="4.4" ry="8" fill="#ECEDFF" stroke="#7C83FF" stroke-width="1.3"/>'
               '<ellipse cx="37" cy="24.5" rx="1.6" ry="3" fill="#A4A9FF"/>'
               '<path d="M11 20.5c-1 1.6-1.2 3.3-.6 5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".7"/>'),
    'wind': ('<path d="M7 18.5h21a5 5 0 1 0-5-5" fill="none" stroke="url(#oHab)" stroke-width="4.2" stroke-linecap="round"/>'
             '<path d="M7 31h26a5 5 0 1 1-5 5" fill="none" stroke="#2890E3" stroke-width="4.2" stroke-linecap="round"/>'
             '<path d="M7 24.8h13" fill="none" stroke="#A9DEFF" stroke-width="4.2" stroke-linecap="round"/>'),
    'capsule': ('<g transform="rotate(-38 24 24)"><path d="M8 24a8 8 0 0 1 8-8h8v16h-8a8 8 0 0 1-8-8z" fill="url(#oCond)"/>'
                '<path d="M24 16h8a8 8 0 0 1 0 16h-8z" fill="url(#oWhite)" stroke="#DCDFE8" stroke-width=".8"/>'
                '<path d="M12 20.5h9" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></g>'),
    'calendar': ('<rect x="8" y="11" width="32" height="29" rx="6.5" fill="url(#oWhite)" stroke="#DCDFE8" stroke-width=".8"/>'
                 '<path d="M8 17.5a6.5 6.5 0 0 1 6.5-6.5h19a6.5 6.5 0 0 1 6.5 6.5V20H8z" fill="url(#oStrL)"/>'
                 '<rect x="15" y="7" width="3.4" height="8.5" rx="1.7" fill="#4646C9"/><rect x="29.6" y="7" width="3.4" height="8.5" rx="1.7" fill="#4646C9"/>'
                 '<path d="M17.5 29.5l4.3 4.3 8.7-8.7" fill="none" stroke="#5B5BFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
    'flame': ('<path d="M24 42.5c-8 0-13-5.6-13-12.6 0-6 4-9.6 6-14 1 3 2.5 4.6 4 5.1 0-7 4-12.1 9-15.1-1 6 3 9 5.5 13a14 14 0 0 1 1.5 11C37 36.9 32 42.5 24 42.5z" fill="url(#oFlame)"/>'
              '<path d="M24 41.5c-4 0-6.6-2.8-6.6-6.4 0-3.8 3-5.8 4.6-9.1 1.4 2.5 2.4 3 3.5 3.3.5-2.5 1.6-3.8 3-5 1 3.5 2.5 5.6 2.5 9.1 0 4.7-3 8.1-7 8.1z" fill="#FFE6AE"/>'),
    'trophy': ('<path d="M14.5 13H10a4.6 4.6 0 0 0 5 7.4M33.5 13H38a4.6 4.6 0 0 1-5 7.4" fill="none" stroke="#EB971C" stroke-width="2.8" stroke-linecap="round"/>'
               '<path d="M14 8.5h20v9.5a10 10 0 0 1-20 0z" fill="url(#oGold)"/>'
               '<rect x="21.5" y="27.5" width="5" height="6" fill="#EB971C"/>'
               '<rect x="15" y="33" width="18" height="6.5" rx="2.4" fill="url(#oStrL)"/>'
               f'<ellipse cx="19" cy="14" rx="2" ry="4" {HL}/>'),
    'star': ('<path d="M24 7.5l5 10.2 11.2 1.6-8.1 7.9 1.9 11.2-10-5.3-10 5.3 1.9-11.2-8.1-7.9 11.2-1.6z" fill="url(#oHab)" stroke="#5CC2FF" stroke-width="2.4" stroke-linejoin="round"/>'
             f'<ellipse cx="19.5" cy="19.5" rx="2.6" ry="1.6" transform="rotate(-30 19.5 19.5)" {HL}/>'),
    'scale': ('<rect x="8" y="9.5" width="32" height="30.5" rx="9" fill="url(#oWhite)" stroke="#DCDFE8" stroke-width=".8"/>'
              '<path d="M15.5 22a8.5 8.5 0 0 1 17 0z" fill="url(#oRecov)"/>'
              '<path d="M24 22l3.2-5.2" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'
              '<circle cx="24" cy="22" r="1.6" fill="#fff"/>'),
    'medal': ('<path d="M13.5 5h7.5l4.3 13h-7.5z" fill="#FF7EB3"/><path d="M34.5 5H27l-4.3 13h7.5z" fill="#7C83FF"/>'
              '<circle cx="24" cy="29.5" r="11" fill="url(#oGold)"/>'
              '<path d="M24 23.5l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#fff" opacity=".85"/>'),
}


def la(name, k, size=24, cls=''):
    """Direction a: soft line in the kind's text colour."""
    return f'<svg class="ia k-{k} {cls}" viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true">{LINE[name]}</svg>'


def lb(name, k, size=36):
    """Direction b: pastel tile, glyph body filled with the kind colour."""
    g = round(size * .58)
    return (f'<span class="ibt k-{k}" style="width:{size}px;height:{size}px">'
            f'<svg class="ia ib" viewBox="0 0 24 24" width="{g}" height="{g}" aria-hidden="true">{LINE[name]}</svg></span>')


def oc(name, size=40):
    """Direction c: the little object."""
    return f'<svg class="io" viewBox="0 0 48 48" width="{size}" height="{size}" aria-hidden="true">{SHADOW}{OBJ[name]}</svg>'


def ct(name, size=20, cls=''):
    """A small control: line, current colour, all directions."""
    return f'<svg class="ia {cls}" viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true">{CTRL[name]}</svg>'


def big(v, name, k, size):
    return {'a': lambda: la(name, k, round(size * .7)), 'b': lambda: lb(name, k, size), 'c': lambda: oc(name, size)}[v]()


def tabbar_i(dark=False):
    items = [('home', 'Home', True), ('progress', '', False), ('library', '', False), ('messages', '', False)]
    return ('<div class="tb">' + ''.join(
        f'<span class="tbi{" on" if on else ""}">{ct(n, 19)}{f"<b>{lab}</b>" if on else ""}</span>' for n, lab, on in items) + '</div>')


def frame(v, dark=False):
    """One phone piece showing the direction where icons matter: numbers, habits, chips, tab bar."""
    nums = [('calendar', 'str', '23', 'Sessions'), ('flame', 'pow', '4', 'Weeks in a row'),
            ('trophy', 'pow', '6', 'Records'), ('star', 'habit', '41', 'Habit days')]
    habs = [('moon', 'recov', 1, 'Sleep', '7 h ✓'), ('sneaker', 'cond', .65, 'Steps', '5,240'),
            ('egg', 'pow', 1, 'Protein', 'done ✓'), ('drop', 'habit', 1, 'Water', '2.5 L ✓')]
    C = 2 * 3.14159 * 21
    tiles = ''.join(f'<span class="qn k-{k}">{big(v, n, k, 34)}<b>{num}</b><small>{lab}</small></span>' for n, k, num, lab in nums)
    rings = ''.join(
        f'<span class="hr k-{k}"><span class="hrw"><svg viewBox="0 0 50 50"><circle class="mt" cx="25" cy="25" r="21"/>'
        f'<circle class="mf" cx="25" cy="25" r="21" stroke-dasharray="{C * f:.1f} {C:.1f}"/></svg>'
        f'<span class="hri">{big(v, n, k, 30)}</span></span><b>{lab}</b><small>{val}</small></span>'
        for n, k, f, lab, val in habs)
    chips = ''.join(f'<span class="chip k-{k}">{la(n, k, 13, "on-chip")}{lab}</span>'
                    for n, k, lab in [('kettlebell', 'str', 'Strength'), ('bolt', 'pow', 'Power'), ('heart', 'cond', 'Conditioning')])
    dk = ' dk' if dark else ''
    return (f'<div class="scr mini icf v{v}{dk}"><div class="sl">Your numbers</div><div class="qns">{tiles}</div>'
            f'<div class="cd hcard"><div class="row1"><b>Today\'s habits</b><span class="sub">3 of 4</span>{ct("chevron", 16, "chv")}</div>'
            f'<div class="hrs">{rings}</div></div><div class="chips3">{chips}</div>{tabbar_i(dark)}</div>')


def sheet(v):
    out = ''
    for title, items in SETS:
        cells = ''.join(f'<span class="ic1 k-{k}">{big(v, n, k, 40)}<small>{fa_}</small></span>' for n, k, en, fa_ in items)
        out += f'<div class="ish"><h4>{title}</h4><div class="icg">{cells}</div></div>'
    return out


def dark_strip(v):
    items = [('kettlebell', 'str'), ('bolt', 'pow'), ('heart', 'cond'), ('lotus', 'recov'), ('moon', 'recov'), ('drop', 'habit')]
    return '<div class="dks dk">' + ''.join(f'<span class="k-{k}">{big(v, n, k, 34)}</span>' for n, k in items) + '</div>'


def ctrl_row():
    return '<div class="ctl">' + ''.join(f'<span>{ct(n, 22)}<small>{f}</small></span>' for n, f in CTRL_NAMES) + '</div>'


CSS = '''
.ia{fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}
.ia .b,.ia .w{fill:none}.ia .fill{fill:currentColor;stroke:currentColor}
.ia[class*="k-"]{color:var(--t)}
.ibt{display:inline-grid;place-items:center;border-radius:30%;background:var(--p);color:var(--t);flex:none}
.ib .b{fill:var(--f)}.ib .w{fill:#fff}
.dk .ibt{background:color-mix(in srgb,var(--f) 22%,#1A1B22)}.dk .ib .w{fill:#2A2C35}
.io{display:block;flex:none;overflow:visible}.io .osh{fill:#17171C;opacity:.09}.dk .io .osh{opacity:.35;fill:#000}
.icf{background:var(--pg);padding:12px 11px 12px}
.icf .sl{margin-top:2px}
.qns{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.qn{background:var(--cd);border-radius:16px;padding:9px 7px 8px;display:flex;flex-direction:column;align-items:flex-start;gap:3px;box-shadow:var(--sh)}
.qn b{font-size:21px;font-weight:300;line-height:1;margin-top:4px}
.qn small{font-size:9.5px;color:var(--sub);line-height:1.2}
.icf.va .qn .ia{margin:3px 0 2px}
.hcard{padding:11px 10px 10px;margin-top:10px}
.hcard .row1{display:flex;align-items:center;gap:6px;margin:0 2px 9px}.hcard .row1 b{font-size:14px}.hcard .row1 .sub{font-size:12px;color:var(--sub);flex:1}
.hcard .chv{color:var(--sub)}
.hrs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.hr{display:flex;flex-direction:column;align-items:center;text-align:center;background:var(--pg);border-radius:14px;padding:8px 2px 7px}
.hrw{position:relative;width:50px;height:50px;display:block}
.hrw>svg{width:50px;height:50px;transform:rotate(-90deg);display:block}
.hr .mt{fill:none;stroke:var(--trk);stroke-width:3.4}
.hr .mf{fill:none;stroke:var(--f);stroke-width:3.4;stroke-linecap:round}
.hri{position:absolute;inset:0;display:grid;place-items:center}
.icf.vb .hri .ibt{background:transparent}
.hr b{font-size:11.5px;font-weight:600;margin-top:4px}.hr small{font-size:9.5px;color:var(--sub)}
.chips3{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.chip .on-chip{stroke-width:2}
.ish{margin-top:12px}.ish h4{font-size:12.5px;color:var(--sub);font-weight:600;margin:0 0 6px}
.icg{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px 4px}
.ic1{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.ic1 .ia{width:30px;height:30px;margin:5px}
.ic1 small{font-size:11px;color:var(--sub);line-height:1.25}
.dks{display:flex;justify-content:space-around;align-items:center;background:#0F1015;border-radius:16px;padding:12px 6px;margin-top:12px;
 --pg:#0F1015;--cd:#1A1B22;--ink:#F1F2F5;--sub:#A9ADB8}
.dks .ia{width:26px;height:26px}
.ctl{display:grid;grid-template-columns:repeat(7,1fr);gap:12px 6px;margin-top:6px}
.ctl span{display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink)}
.ctl small{font-size:11px;color:var(--sub)}
'''
