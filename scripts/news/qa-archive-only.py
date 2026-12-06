import json,pathlib,re
from PIL import Image
import runpy
ai_valid=runpy.run_path(str(pathlib.Path(__file__).with_name('ai-illustrations.py')))['image_valid']
root=pathlib.Path("news")
read=lambda p:json.loads(p.read_text(encoding="utf-8"))
first=read(root/"feed/page-1.json");credits=read(root/"images/photo-credits.json")
ids=set();photos=0;missing=[]
for n in range(1,first["total_pages"]+1):
    for item in read(root/f"feed/page-{n}.json")["items"]:
        aid=item["id"];assert aid not in ids;ids.add(aid)
        a=read(root/"articles"/(aid+".json"));im=item.get("image")
        assert a.get("image")==im and a["headline"]==item["headline"]
        if im is None:missing.append(aid);continue
        c=credits[aid]
        if im.get("type")=="ai_illustration":
            assert ai_valid(root,a,im,c),aid
            photos+=1;continue
        assert im["original"]==c["original"] and im["license"]==c["license"] and c["author"] in im["credit"]
        assert "أرشيفية" in im["caption"] and "graphic" not in im["thumb"]
        for k,w,h,limit in [("thumb",480,270,60000),("hero",960,540,160000)]:
            p=pathlib.Path(im[k]);assert str(p)==f"news/images/{aid}-photo-{w}.webp"
            with Image.open(p) as img:assert img.format=="WEBP" and img.size==(w,h) and p.stat().st_size<=limit
        photos+=1
print("ARCHIVE_ONLY_COVERAGE",json.dumps({"items":len(ids),"photos":photos,"graphics":0,"missing":len(missing),"missingIds":missing}))
assert photos>0
