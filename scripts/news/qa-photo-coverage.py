import json,pathlib,re,os
from PIL import Image
root=pathlib.Path("news")
read=lambda p:json.loads(p.read_text(encoding="utf-8"))
first=read(root/"feed/page-1.json");items=[]
for n in range(1,first["total_pages"]+1):items.extend(read(root/f"feed/page-{n}.json")["items"])
credits=read(root/"images/photo-credits.json")
ids=set();photos=0;graphics=0
for i in items:
    aid=i["id"];assert aid not in ids;ids.add(aid)
    a=read(root/"articles"/f"{aid}.json")
    image=i.get("image");assert image and a.get("image")==image,aid
    for key,sz,limit in [("thumb",(480,270),60000),("hero",(960,540),160000)]:
        p=image[key];assert re.fullmatch(r"news/images/[A-Za-z0-9_-]+\.webp",p)
        f=pathlib.Path(p)
        with Image.open(f) as im:assert im.format=="WEBP" and im.size==sz and f.stat().st_size<=limit,p
    assert 0<len(image["caption"])<=200 and 0<len(image["credit"])<=120
    if "-photo-" in image["thumb"]:
        photos+=1;c=credits[aid];assert c["author"] and c["license"].startswith("https://creativecommons.org/") and c["original"].startswith("https://commons.wikimedia.org/wiki/File:") and c["modification"]
    else:graphics+=1
required={"ww-1ea4f624d5a3555fd979a1c4","upamecano-transfer-reports-20261204","europe-saturday-fixtures-20261205","zamalek-mca-coach-20261205"}
required.update(["ww-52ee88c3dcae441e135404c5","ww-f23968a1ae144031dfa19aa1","ww-35b47ba55dd07e7f2a41ddbe"])
if os.getenv("GITHUB_REF_NAME")=="qa/news-photo-completion-2026-12-06":
    for i in items:
        if i["id"] in required:assert "-photo-" in i["image"]["thumb"],i["id"]+" still graphic"
print("PHOTO_COVERAGE_PASS",json.dumps({"items":len(items),"real":photos,"graphics":graphics,"missing":0,"duplicates":0}))
