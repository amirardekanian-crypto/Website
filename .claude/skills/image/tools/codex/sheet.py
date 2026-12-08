import sys,json
from PIL import Image,ImageDraw
# usage: python sheet.py out.png file[:cut | :x,y,w] ...  (x,y,w = a 2:1 window in original pixels, w >= 900)   (cut defaults to cuts.json, else 0.5)
cuts=json.load(open('cuts.json'))
out=sys.argv[1];items=[]
for a in sys.argv[2:]:
    f,_,c=a.partition(':');c=([int(v) for v in c.split(',')] if ',' in c else float(c)) if c else cuts.get(f,0.5);items.append((f,c))
W=440;s=Image.new('RGB',(W*2+30,len(items)*(W*2//3+22)+10),'white');d=ImageDraw.Draw(s)
for i,(f,c) in enumerate(items):
    im=Image.open(f).convert('RGB');w,h=im.size;fh=int(W*h/w);y=10+i*(W*2//3+22)
    s.paste(im.resize((W,fh)),(10,y));ch=w//2;t=int((h-ch)*c) if not isinstance(c,list) else 0
    box=(0,t,w,t+ch) if not isinstance(c,list) else (c[0],c[1],c[0]+c[2],c[1]+c[2]//2)
    s.paste(im.crop(box).resize((W,W//2)),(W+20,y+(fh-W//2)//2));d.text((10,y+fh+3),f"{f}  cut {c}",fill='black')
s.save(out)
