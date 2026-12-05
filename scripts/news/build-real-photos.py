"""Verified archival photographs. Never download unapproved agency photos."""
import pathlib,json,urllib.request,urllib.parse,io,hashlib,time
from PIL import Image,ImageOps,ImageFilter
root=pathlib.Path("news");out=root/"images";out.mkdir(exist_ok=True)
# Each exact file was reviewed on Commons for the subject and the license.
SPECS=[
 ("chelsea-liverpool-postmatch-20261205","Xabi_Alonso_Real_Sociedad_B.jpg","https://upload.wikimedia.org/wikipedia/commons/d/df/Xabi_Alonso_Real_Sociedad_B.jpg","Giovanni Batista Rodriguez","by-sa/2.0","تشابي ألونسو في تدريبات سابقة عام 2021 — صورة أرشيفية",None),
 ("ww-d382c01a5d3e39f6df430b56","Omar_Marmoush_in_2023.jpg","https://upload.wikimedia.org/wikipedia/commons/4/41/Omar_Marmoush_in_2023.jpg","Biso","by/4.0","عمر مرموش عام 2023 — صورة أرشيفية","4d22f910b36475b346080e41cfb53ce9af61bb33"),
 ("zamalek-said-role-20261205","Abdallah_Said.jpg","https://upload.wikimedia.org/wikipedia/commons/d/da/Abdallah_Said.jpg","Кирилл Венедиктов","by-sa/3.0","عبد الله السعيد مع منتخب مصر عام 2018 — صورة أرشيفية","532bfeee40de29760f8957a0b7b8c21d08f50f96"),
 ("stuttgart-el-khannouss-role-20261205","Bilal_El_Khannouss_against_Paraguay.jpg","https://upload.wikimedia.org/wikipedia/commons/8/82/Bilal_El_Khannouss_against_Paraguay.jpg","Abdelali Bentarki","by/4.0","بلال الخنوس مع منتخب المغرب في مارس 2026 — صورة أرشيفية","7c65d387472e613977e1124447317b80f3bd34ca")
,
 ("ww-e193101b18d7cfd4c5d5f104","Endrick-Palmeiras-Liverpool-abr24-2.jpg","https://upload.wikimedia.org/wikipedia/commons/0/0d/Endrick-Palmeiras-Liverpool-abr24-2.jpg","NullReason / Sepguilherme","by-sa/4.0","إندريك مع بالميراس في أبريل 2024 — صورة أرشيفية",None),
 ("ww-837c5826f0640309599e16a1","MCI_VS_FER_2024_(Anis_Hadj_Moussa).jpg","https://upload.wikimedia.org/wikipedia/commons/5/57/MCI_VS_FER_2024_%28Anis_Hadj_Moussa%29.jpg","Hainotdeptrai","cc0","أنيس حاج موسى في مباراة سابقة عام 2024 — صورة أرشيفية",None)
]
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
opener=urllib.request.build_opener(NoRedirect())
def read(p):return json.loads(p.read_text(encoding="utf-8"))
def write(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def download(url,expected):
    u=urllib.parse.urlsplit(url);assert u.scheme=="https" and u.hostname=="upload.wikimedia.org" and not u.query
    req=urllib.request.Request(url,headers={"User-Agent":"KORASTINE editorial images/1.0 (https://korastine.de5.net/)"})
    with opener.open(req,timeout=25) as r:
        assert r.geturl()==url and r.headers.get_content_type() in ("image/jpeg","image/png")
        raw=r.read(16000001);assert len(raw)<=16000000
    if expected:assert hashlib.sha1(raw).hexdigest()==expected,"Source bytes changed"
    return raw
def render(im,sz,limit):
    bg=Image.new("RGB",sz,(12,26,43));fg=ImageOps.contain(im,sz)
    bg.paste(fg,((sz[0]-fg.width)//2,(sz[1]-fg.height)//2))
    for q in [85,76,67,58,49,40,31]:
        buf=io.BytesIO();bg.save(buf,"WEBP",quality=q,method=6)
        if len(buf.getvalue())<=limit:return buf.getvalue()
    raise ValueError("Photo size limit")
credits_path=out/"photo-credits.json"
credits=read(credits_path) if credits_path.exists() else {}
pages=[(p,read(p)) for p in sorted((root/"feed").glob("page-*.json"))]
count=0
for aid,title,url,author,license,caption,expected in SPECS:
    hits=[(p,d,i) for p,d in pages for i in d["items"] if i["id"]==aid]
    if not hits:continue
    p,d,item=hits[0];thumb=out/f"{aid}-photo-480.webp";hero=out/f"{aid}-photo-960.webp"
    license_url="https://creativecommons.org/publicdomain/zero/1.0/" if license=="cc0" else "https://creativecommons.org/licenses/"+license+"/"
    try:
        if not (thumb.exists() and hero.exists() and aid in credits):
            raw=download(url,expected)
            with Image.open(io.BytesIO(raw)) as src:
                assert src.width>=200 and src.height>=200 and src.width*src.height<=30000000
                im=ImageOps.exif_transpose(src).convert("RGB")
                a=render(im,(480,270),60000);b=render(im,(960,540),160000)
            thumb.write_bytes(a);hero.write_bytes(b)
            credits[aid]={"author":author,"license":license_url,"original":"https://commons.wikimedia.org/wiki/File:"+title,"modification":"Resized, letterboxed and converted to WebP","sha1":hashlib.sha1(raw).hexdigest()}
        for f,sz,limit in [(thumb,(480,270),60000),(hero,(960,540),160000)]:
            with Image.open(f) as im:assert im.size==sz and im.format=="WEBP" and f.stat().st_size<=limit
        credit=f"{author} · "+("CC0" if license=="cc0" else "CC "+license.upper())+f" · {license_url} · resized"
        assert len(credit)<=120
        image={"thumb":str(thumb),"hero":str(hero),"width":480,"height":270,"caption":caption,"credit":credit}
        article=root/"articles"/(aid+".json");a=read(article);assert a["id"]==aid
        if item.get("image")!=image:item["image"]=image;a["image"]=image;write(article,a);write(p,d)
        count+=1;print("ARCHIVAL_PHOTO_PASS",aid)
    except Exception as e:print("ARCHIVAL_PHOTO_SKIP",aid,type(e).__name__,str(e)[:120])
    time.sleep(1)
if credits:write(credits_path,credits)
print("REAL_PHOTOS_AVAILABLE",count)
