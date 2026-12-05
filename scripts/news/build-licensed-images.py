"""Create locally hosted archival photos only from explicitly reviewed Commons files."""
import json, re, html, urllib.request, urllib.parse, pathlib, io
from PIL import Image, ImageOps, ImageFilter
ROOT=pathlib.Path("news")
UA="KORASTINE editorial photo QA (https://korastine.de5.net/; Creative Commons attribution)"
SPECS=[
 ("stuttgart-el-khannouss-role-20261205","File:Bilal El Khannouss vs Niger (cropped).jpg","CC BY 4.0","بلال الخنوس مع منتخب المغرب — صورة أرشيفية"),
 ("upamecano-transfer-reports-20261204","File:Dayot Upamecano France v Sweden 6.30.26-119.jpg","CC BY-SA 4.0","دايو أوباميكانو مع منتخب فرنسا — صورة أرشيفية"),
]
def fetch(url,hosts,limit):
    parsed=urllib.parse.urlsplit("https:"+url if url.startswith("//") else url)
    assert parsed.scheme in ("http","https") and parsed.hostname in hosts and not parsed.username and not parsed.password and parsed.port in (None,443)
    url=urllib.parse.urlunsplit(parsed._replace(scheme="https"))
    req=urllib.request.Request(url,headers={"User-Agent":UA})
    with urllib.request.urlopen(req,timeout=25) as r:
        assert urllib.parse.urlsplit(r.geturl()).hostname in hosts
        b=r.read(limit+1)
        assert len(b)<=limit
        return b
def clean(value):
    return " ".join(html.unescape(re.sub(r"<[^>]*>","",value or "")).split())
def read(p): return json.loads(p.read_text(encoding="utf-8"))
def write(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def render(im,path,sz,limit):
    # Fit without cutting the main subject, using a softened photographic backdrop.
    bg=ImageOps.fit(im,sz).filter(ImageFilter.GaussianBlur(18))
    fg=ImageOps.contain(im,sz)
    bg.paste(fg,((sz[0]-fg.width)//2,(sz[1]-fg.height)//2))
    for q in [84,76,68,60,52,44,35]:
        out=io.BytesIO();bg.save(out,"WEBP",quality=q,method=6)
        b=out.getvalue()
        if len(b)<=limit:
            path.write_bytes(b)
            with Image.open(path) as check: assert check.size==sz and check.format=="WEBP"
            return
    raise ValueError("Cannot satisfy image size budget")
feed_path=ROOT/"feed/page-1.json"
feed=read(feed_path)
out=ROOT/"images";out.mkdir(parents=True,exist_ok=True)
approved={}
for aid,title,license_name,caption in SPECS:
    assert any(i["id"]==aid for i in feed["items"])
    params={"action":"query","titles":title,"prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":"1200","format":"json","formatversion":"2"}
    res=json.loads(fetch("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(params),{"commons.wikimedia.org"},2_000_000))
    pages=res["query"]["pages"];assert len(pages)==1 and pages[0]["title"]==title
    info=pages[0]["imageinfo"][0];m=info["extmetadata"]
    license_actual=clean(m["LicenseShortName"]["value"])
    assert license_actual==license_name
    license_url=clean(m["LicenseUrl"]["value"])
    parsed=urllib.parse.urlsplit(license_url if not license_url.startswith("//") else "https:"+license_url)
    expected="/licenses/by-sa/4.0" if license_name=="CC BY-SA 4.0" else "/licenses/by/4.0"
    path=re.sub(r"/deed(?:\.[a-zA-Z-]+)?/?$","",parsed.path).rstrip("/")
    print("LICENSE_METADATA",aid,parsed.hostname,path)
    assert parsed.scheme in ("http","https") and parsed.hostname=="creativecommons.org" and not parsed.username and not parsed.password and not parsed.query and path==expected
    license_url="https://creativecommons.org"+expected+"/"
    artist=clean(m["Artist"]["value"]);assert 1<=len(artist)<=75
    # Use the canonical public file route rather than trusting an unexpected thumbnail host.
    public_file="https://commons.wikimedia.org/wiki/Special:FilePath/"+urllib.parse.quote(title.removeprefix("File:").replace(" ","_"),safe="")+"?width=1200"
    raw=fetch(public_file,{"commons.wikimedia.org","upload.wikimedia.org"},8_000_000)
    with Image.open(io.BytesIO(raw)) as src:
        assert src.width>=200 and src.height>=200 and src.width*src.height<=30_000_000
        im=ImageOps.exif_transpose(src).convert("RGB")
        for width,height,limit in [(480,270,60_000),(960,540,160_000)]:render(im,out/f"{aid}-{width}.webp",(width,height),limit)
    credit=f"{artist} / Wikimedia Commons / {license_name}"
    assert len(credit)<=120
    image={"thumb":f"news/images/{aid}-480.webp","hero":f"news/images/{aid}-960.webp","width":480,"height":270,"caption":caption,"credit":credit}
    approved[aid]={"image":image,"original_file":info["descriptionurl"],"author":artist,"license":license_actual,"license_url":license_url,"modification":"Resized and fitted on blurred background; derivative under original license"}
    for i in feed["items"]:
        if i["id"]==aid:i["image"]=image
    article=ROOT/"articles"/f"{aid}.json";a=read(article);a["image"]=image;write(article,a)
    print("LICENSED_IMAGE_PASS",aid,artist,license_actual)
write(out/"approved.json",approved)
write(feed_path,feed)
print("NEWS_IMAGES_PASS",len(approved))
