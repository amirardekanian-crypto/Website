# Builds the "today" picture of the road: three pieces of the round 16 captures, joined with dotted gaps.
from PIL import Image, ImageDraw
B = 'C:/Users/Amir/AppData/Local/Temp/claude/s/740419424291/scratchpad/'
full = Image.open(B + 'r16/A2-03-progress-road-now-row-folds-open-full.png').convert('RGB')
a3 = Image.open(B + 'r16/A2-03-progress-road-now-row-folds-open.png').convert('RGB')
a4 = Image.open(B + 'r16/A2-04-progress-road-upnext-open.png').convert('RGB')
pieces = [full.crop((0, 790, 390, 912)), a3.crop((0, 44, 390, 525)), a4.crop((0, 632, 390, 772))]
bg = a3.getpixel((5, 600))
gap = 30
out = Image.new('RGB', (390, sum(p.height for p in pieces) + gap * 2), bg)
d = ImageDraw.Draw(out)
y = 0
for i, p in enumerate(pieces):
    out.paste(p, (0, y))
    y += p.height
    if i < 2:
        for x in range(150, 250, 14):
            d.ellipse((x, y + gap // 2 - 2, x + 4, y + gap // 2 + 2), fill=(170, 170, 160))
        y += gap
out.save(B + 'round2/out/img/r19-road-today.webp', 'WEBP', quality=82)
print(out.size)
