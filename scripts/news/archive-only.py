import json,pathlib,re
from PIL import Image
import runpy
ai_valid=runpy.run_path(str(pathlib.Path(__file__).with_name('ai-illustrations.py')))['image_valid']
root=pathlib.Path("news")
def read(p):return json.loads(p.read_text(encoding="utf-8"))
def write(p,v):
    text=json.dumps(v,ensure_ascii=False,indent=2)+"\n"
    if p.read_text(encoding="utf-8")!=text:p.write_text(text,encoding="utf-8")
credits=read(root/"images/photo-credits.json")
first=read(root/"feed/page-1.json")
seen=set();photos=0;missing=0
for n in range(1,first["total_pages"]+1):
    f=root/f"feed/page-{n}.json";d=read(f);changed=False
    for i in d["items"]:
        aid=i["id"];assert aid not in seen;seen.add(aid)
        a=root/"articles"/(aid+".json");article=read(a);assert article["id"]==aid
        im=i.get("image");c=credits.get(aid)
        ok=bool(im and c and c.get("author") and c.get("original","").startswith("https://commons.wikimedia.org/wiki/File:") and re.fullmatch(r"https://creativecommons.org/(?:licenses/(?:by|by-sa)/[0-9.]+/|publicdomain/zero/1.0/)",c.get("license","")) and im.get("credit") and "أرشيفية" in im.get("caption",""))
        if ok:
            try:
                for k,w,h,limit in [("thumb",480,270,60000),("hero",960,540,160000)]:
                    p=pathlib.Path(im[k]);assert str(p)==f"news/images/{aid}-photo-{w}.webp"
                    with Image.open(p) as img:assert img.format=="WEBP" and img.size==(w,h) and p.stat().st_size<=limit
            except Exception:ok=False
        if im and im.get('type')=='ai_illustration' and ai_valid(root,article,im,c):
            photos+=1
        elif ok:
            im={**im,"original":c["original"],"license":c["license"]};photos+=1
        else:
            im=None;missing+=1
        if i.get("image")!=im or article.get("image")!=im:
            i["image"]=im;article["image"]=im;write(a,article);changed=True
    if changed:write(f,d)
print("ARCHIVE_ONLY_PASS",json.dumps({"items":len(seen),"photos":photos,"graphics":0,"unresolved":missing}))
