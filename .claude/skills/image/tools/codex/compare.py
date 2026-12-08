import sys,json
from PIL import Image,ImageDraw
# usage: python compare.py out.png old.webp=new.png ...   new is cut at cuts.json
import os
R=os.environ.get("ART",os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","..","..","..","assets","art"))+"/"
cuts=json.load(open('cuts.json'));pairs=[a.split('=') for a in sys.argv[2:]]
W=440;H=W//2;s=Image.new('RGB',(W*2+30,len(pairs)*(H+22)+10),'white');d=ImageDraw.Draw(s)
def strip(f):
    im=Image.open(f).convert('RGB');w,h=im.size
    if abs(w/h-2)<.01: return im.resize((W,H))
    c=cuts.get(f,0.5)
    box=(c[0],c[1],c[0]+c[2],c[1]+c[2]//2) if isinstance(c,list) else (0,int((h-w//2)*c),w,int((h-w//2)*c)+w//2)
    return im.crop(box).resize((W,H))
for i,(o,n) in enumerate(pairs):
    y=10+i*(H+22);s.paste(strip(R+o),(10,y));s.paste(strip(n),(W+20,y));d.text((10,y+H+3),f"NOW {o}   |   NEW {n}",fill='black')
s.save(sys.argv[1])
