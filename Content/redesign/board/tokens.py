"""Colour tokens for the three directions, with contrast derived (WCAG 2.x)."""

def _lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

def lum(h):
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)

def cr(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

# ---------- shared neutrals ----------
NEU = {
    'A': dict(light=dict(page='#F2F3F6', card='#FFFFFF', ink='#15171C', sub='#545A66', hair='#E3E6EB', flat='#ECEEF2'),
              dark=dict(page='#0E1014', card='#1A1D23', ink='#EEF0F3', sub='#A6ACB8', hair='#2A2E36', flat='#22262D')),
    'B': dict(light=dict(page='#F5F5F7', card='#FFFFFF', ink='#16171B', sub='#555A64', hair='#E4E5EA', flat='#EDEEF1'),
              dark=dict(page='#101115', card='#1B1D22', ink='#EFF0F2', sub='#A5AAB4', hair='#2B2E35', flat='#23262C')),
    'C': dict(light=dict(page='#FFFFFF', card='#FFFFFF', ink='#111216', sub='#545862', hair='#E7E8EC', flat='#F2F3F5'),
              dark=dict(page='#0B0C0F', card='#17191E', ink='#F1F2F4', sub='#A9AEB8', hair='#272A31', flat='#1F2227')),
}

# role: (name_en, name_fa, fill, ink_light, ink_dark)
A_ROLES = [
    ('strength', 'Strength', 'قدرت', '#2B55F0', '#2448D6', '#8EA6FF'),
    ('power', 'Power & speed', 'توان و سرعت', '#FFC21A', '#8A6200', '#FFD45C'),
    ('cond', 'Conditioning', 'استقامت', '#D92A63', '#C4204F', '#FF8AAE'),
    ('recov', 'Recovery & mobility', 'ریکاوری و تحرک', '#08795A', '#08775A', '#5FD3A6'),
    ('habit', 'Habits', 'عادت‌ها', '#6B3EF0', '#6236E6', '#B9A1FF'),
    ('amir', "Amir's voice (clay)", 'صدای تو (خاکی)', '#C2512C', '#B5461F', '#E9825F'),
]

B_ROLES = [
    ('home', 'Home', 'خانه', '#CC3D0A', '#C23D0B', '#FF9566'),
    ('prog', 'Progress', 'پیشرفت', '#2563EB', '#1F55CF', '#8DB0FF'),
    ('lib', 'Library', 'کتابخانه', '#7C3AED', '#6D2FD9', '#C1A3FF'),
    ('coach', 'Coach', 'مربی', '#0B8457', '#08734C', '#5ED4A2'),
    ('crew', 'Crew', 'کرو', '#D61F69', '#BE1A5C', '#FF8FBA'),
    ('amir', "Amir's voice (clay)", 'صدای تو (خاکی)', '#C2512C', '#B5461F', '#E9825F'),
]

C_ROLES = [
    ('court', 'Court blue: everything you tap', 'آبی زمین: هر چیزی که لمس می‌شه', '#1F4FE0', '#1F4FE0', '#89A8FF'),
    ('ball', 'Ball yellow: done, a win', 'زرد توپ: انجام شد، یه برد', '#D7F23C', '#5E6B00', '#E2F76A'),
    ('amir', "Amir's voice (clay)", 'صدای تو (خاکی)', '#C2512C', '#B5461F', '#E9825F'),
]

ROLES = {'A': A_ROLES, 'B': B_ROLES, 'C': C_ROLES}


def on_fill(fill, ink='#15171C'):
    """White text if it reaches 4.5:1 on the fill, else ink."""
    return '#FFFFFF' if cr('#FFFFFF', fill) >= 4.5 else ink


def report():
    out = {}
    for d, roles in ROLES.items():
        L, D = NEU[d]['light'], NEU[d]['dark']
        rows = []
        for key, en, fa, fill, il, idk in roles:
            rows.append(dict(
                key=key, en=en, fa=fa, fill=fill, ink_l=il, ink_d=idk,
                on=on_fill(fill),
                c_on=round(cr(on_fill(fill), fill), 1),
                c_l=round(min(cr(il, L['card']), cr(il, L['page'])), 1),
                c_d=round(min(cr(idk, D['card']), cr(idk, D['page'])), 1),
            ))
        out[d] = dict(rows=rows,
                      ink_l=round(min(cr(L['ink'], L['card']), cr(L['ink'], L['page'])), 1),
                      sub_l=round(min(cr(L['sub'], L['card']), cr(L['sub'], L['page'])), 1),
                      ink_d=round(min(cr(D['ink'], D['card']), cr(D['ink'], D['page'])), 1),
                      sub_d=round(min(cr(D['sub'], D['card']), cr(D['sub'], D['page'])), 1))
    return out


if __name__ == '__main__':
    import json
    r = report()
    for d, v in r.items():
        print(d, 'ink', v['ink_l'], v['ink_d'], 'sub', v['sub_l'], v['sub_d'])
        for x in v['rows']:
            flag = '' if (x['c_l'] >= 4.5 and x['c_d'] >= 4.5 and x['c_on'] >= 4.5) else '  <-- CHECK'
            print('  %-8s fill %s on %s %.1f | ink L %.1f D %.1f%s' % (x['key'], x['fill'], x['on'], x['c_on'], x['c_l'], x['c_d'], flag))
