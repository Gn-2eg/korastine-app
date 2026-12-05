"""Create explicitly labelled editorial graphics from existing mirrored club badges."""
import json, pathlib, hashlib, io, math
from PIL import Image, ImageDraw
root=pathlib.Path("news"); out=root/"images"; out.mkdir(exist_ok=True)
index=json.loads(pathlib.Path("logos/mirror-index.json").read_text())["urls"]
z="https://thumb.wikimedia.org/wikipedia/en/thumb/e/ef/Zamalek_SC_logo.svg/120px-Zamalek_SC_logo.svg.png"
def badge(t):
    tid=t.get("id","")
    url=z if tid=="zamalek" else "https://a.espncdn.com/i/teamlogos/soccer/500/"+tid+".png"
    path=index.get(url)
    if not path or not path.startswith("logos/mirror/") or not pathlib.Path(path).is_file():return None
    with Image.open(path) as im:
        if im.width<24 or im.height<24:return None
        return im.convert("RGBA")
def make(images,sz):
    w,h=sz;im=Image.new("RGB",sz);d=ImageDraw.Draw(im)
    for y in range(h):
        t=y/h;d.line((0,y,w,y),fill=(int(8+7*t),int(25+35*t),int(43+13*t)))
    d=ImageDraw.Draw(im)
    line=(40,94,86);d.rounded_rectangle((int(w*.07),int(h*.08),int(w*.93),int(h*.92)),radius=int(h*.04),outline=line,width=max(1,w//320))
    d.line((w//2,int(h*.08),w//2,int(h*.92)),fill=line,width=max(1,w//320))
    r=int(h*.18);d.ellipse((w//2-r,h//2-r,w//2+r,h//2+r),outline=line,width=max(1,w//320))
    count=len(images);cell=w/(count+1);max_size=min(int(h*.47),int(cell*.76))
    for i,b in enumerate(images,1):
        x=int(cell*i);y=h//2;rr=int(max_size*.65)
        d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=(237,241,240),outline=(191,160,79),width=max(2,w//240))
        b=b.copy();b.thumbnail((max_size,max_size),Image.Resampling.LANCZOS);im.paste(b,(x-b.width//2,y-b.height//2),b)
    d.rectangle((int(w*.39),int(h*.86),int(w*.61),int(h*.875)),fill=(196,164,80))
    return im
def save(im,path,limit):
    for q in [88,80,72,64,56,48,36]:
        b=io.BytesIO();im.save(b,"WEBP",quality=q,method=6)
        if len(b.getvalue())<=limit:
            path.write_bytes(b.getvalue());return
    raise ValueError("image exceeds size budget")
def write(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
count=0
for feed in sorted((root/"feed").glob("page-*.json")):
    data=json.loads(feed.read_text());changed=False
    for item in data["items"]:
        if item.get("image"):continue
        images=[im for t in item.get("teams",[])[:4] if (im:=badge(t)) is not None]
        # No suitable badge: use neutral original pitch artwork, not an unrelated photo.
        aid=item["id"]
        assert all(c.isascii() and (c.isalnum() or c in "-_") for c in aid)
        art=root/"articles"/(aid+".json");a=json.loads(art.read_text());assert a["id"]==aid
        for w,h,limit in [(480,270,60000),(960,540,160000)]:
            p=out/f"{aid}-graphic-{w}.webp";save(make(images,(w,h)),p,limit)
            with Image.open(p) as v:assert v.format=="WEBP" and v.size==(w,h)
        image={"thumb":f"news/images/{aid}-graphic-480.webp","hero":f"news/images/{aid}-graphic-960.webp","width":480,"height":270,"caption":"تصميم توضيحي للخبر باستخدام شعارات الأندية، وليس صورة من الحدث.","credit":"KORASTINE — الشعارات ملك للأندية المعنية"}
        item["image"]=image;a["image"]=image;write(art,a);changed=True;count+=1
    if changed:write(feed,data)
print("EDITORIAL_GRAPHICS_CREATED",count)
