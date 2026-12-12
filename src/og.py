# Builds og.png (1200x630). Fonts: @fontsource/shippori-mincho-b1 and @fontsource/noto-sans-jp unpacked into /tmp/ogfont/{sm,ns}.
# Usage: python3 -I src/og.py og.png (run from the repo root after editing the daruma path below if needed)
import re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
BASE='/tmp/ogfont/'
def load(css, pkgdir):
    s=open(css).read(); out=[]
    for m in re.finditer(r"url\(\./files/([^)]+?\.woff)\) format\('woff'\);\s*unicode-range:\s*([^;]+);", s):
        rs=[]
        for r in m.group(2).split(','):
            r=r.strip()[2:]
            a,b=(r.split('-')+[None])[:2]
            rs.append((int(a,16),int(b or a,16)))
        out.append((pkgdir+'files/'+m.group(1),rs))
    return out
FAM={'min':load(BASE+'sm/package/800.css',BASE+'sm/package/'),
     'sans5':load(BASE+'ns/package/500.css',BASE+'ns/package/'),
     'sans7':load(BASE+'ns/package/700.css',BASE+'ns/package/')}
cache={}
def font(fam,ch,size):
    c=ord(ch)
    for f,rs in FAM[fam]:
        if any(a<=c<=b for a,b in rs):
            k=(f,size)
            if k not in cache: cache[k]=ImageFont.truetype(f,size)
            return cache[k]
    raise SystemExit(f'no glyph {ch!r} in {fam}')
def width(fam,txt,size,track=0):
    return sum(font(fam,ch,size).getlength(ch)+track for ch in txt)-track
def text(d,xy,fam,txt,size,fill,track=0):
    x,y=xy
    for ch in txt:
        f=font(fam,ch,size); d.text((x,y),ch,font=f,fill=fill,anchor='ls'); x+=f.getlength(ch)+track
W,H=1200,630
NAVY=(20,35,58); DEEP=(16,26,38); CREAM=(236,227,207); GOLD=(233,185,73); RED=(200,40,30); MUTED=(169,182,200)
im=Image.new('RGB',(W,H),DEEP)
# seigaiha waves
wv=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(wv)
R=44
for row in range(-1,H//(R//2)+3):
    y=row*R//2; off=(row%2)*R
    for col in range(-1,W//(2*R)+3):
        x=col*2*R+off
        for k,r in enumerate((R,R-9,R-18,R-27)):
            d.ellipse((x-r,y-r,x+r,y+r),fill=DEEP+(255,) if k==0 else None,outline=(236,227,207,20),width=2)
im.paste(wv,(0,0),wv)
# fade waves under text area
fade=Image.new('L',(W,H),0); fd=ImageDraw.Draw(fade)
for i in range(W):
    a=int(max(0,min(1,(i-430)/260))*215)
    fd.line((i,0,i,H),fill=a)
im.paste(Image.new('RGB',(W,H),DEEP),(0,0),fade)
d=ImageDraw.Draw(im)
# gold sun behind daruma
glow=Image.new('RGBA',(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
cx,cy=275,318
gd.ellipse((cx-232,cy-232,cx+232,cy+232),fill=GOLD+(255,))
glow=glow.filter(ImageFilter.GaussianBlur(1))
im.paste(glow,(0,0),glow)
d.ellipse((cx-232,cy-232,cx+232,cy+232),outline=RED,width=6)
dar=Image.open('daruma.webp').convert('RGBA')
h=400; w=round(dar.width*h/dar.height); dar=dar.resize((w,h),Image.LANCZOS)
sh=Image.new('RGBA',dar.size,(0,0,0,0)); sh.putalpha(dar.split()[3].point(lambda a:a*0.45))
sh=Image.merge('RGBA',(Image.new('L',dar.size,0),)*3+(sh.split()[3],)).filter(ImageFilter.GaussianBlur(10))
im.paste(sh,(cx-w//2+10,cy-h//2+18),sh)
im.paste(dar,(cx-w//2,cy-h//2+4),dar)
X=590
text(d,(X,250),'min','Daruma',132,CREAM,track=1)
text(d,(X+4,330),'sans7','だるま落とし for WordPress',40,GOLD)
d.rectangle((X+4,362,X+4+120,368),fill=RED)
text(d,(X+4,425),'sans5','Pull WordPress files one by one.',30,CREAM)
text(d,(X+4,468),'sans5','Break the site, and you lose.',30,CREAM)
text(d,(X+4,517),'sans5','ファイルを1本ずつ抜く。崩れたら負け。',24,MUTED)
url='mt8.github.io/wp-daruma'
text(d,(W-40-width('sans5',url,22),H-38),'sans5',url,22,MUTED)
d.rectangle((0,H-12,W,H),fill=RED)
out=sys.argv[1]; im.save(out,optimize=True); print(out)
