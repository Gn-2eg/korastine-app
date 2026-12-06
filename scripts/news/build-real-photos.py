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
# Reviewed additions; exact originals derived from Wikimedia's documented file path layout.
def commons_original(title):
    h=hashlib.md5(title.encode("utf-8")).hexdigest()
    return "https://upload.wikimedia.org/wikipedia/commons/"+h[0]+"/"+h[:2]+"/"+urllib.parse.quote(title,safe="(),._-")
EXTRA=[
("ww-1ea4f624d5a3555fd979a1c4","Hossam_Hassan.png","Al AHLY TV","by/3.0","حسام حسن عام 2018 — صورة أرشيفية",None),
("upamecano-transfer-reports-20261204","Dayot_Upamecano_France_v_Sweden_6.30.26-119.jpg","Bryan Berlin","by-sa/4.0","دايو أوباميكانو مع فرنسا في 30 يونيو 2026 — صورة أرشيفية",None),
("europe-saturday-fixtures-20261205","Chelsea_1_Liverpool_0_(41947684632).jpg","@cfcunofficial (Chelsea Debs) London","by-sa/2.0","مواجهة تشيلسي وليفربول في 6 مايو 2018 — صورة أرشيفية","fb71594bf88aead9ee0da5024ef4b8418bf9dceb"),
("zamalek-mca-coach-20261205","Zamalek_SC_fans_Tifo_against_CR_Belouizdad,_Cairo_Stadium,_Confederation_Cup_01.jpg","Hassan Hamdy wahidy","by-sa/4.0","جماهير الزمالك أمام شباب بلوزداد في أبريل 2026 — صورة أرشيفية",None)
]
EXTRA.extend([
("ww-52ee88c3dcae441e135404c5","Diaz_Milan_2022.jpg","Saggittarius A","by-sa/4.0","إبراهيم دياز مع ميلان في فبراير 2022 — صورة أرشيفية",None),
("ww-f23968a1ae144031dfa19aa1","Essam_El-Hadary_in_World_Cup_2018.jpg","Анна Нэсси","by-sa/3.0","عصام الحضري في كأس العالم 2018 — صورة أرشيفية",None),
("ww-35b47ba55dd07e7f2a41ddbe","Ittihad_stadium,_Saudi_Arabia,_Jeddah.jpg","Alen Marošević","by-sa/4.0","صورة أرشيفية من ملعب الاتحاد في جدة، فبراير 2018",None)
])
EXTRA.extend([
("ww-d5f987f000ebc3bbb3a2e689","Stade_El_Massira_1.jpg","KSKB1935","cc0","المغرب الفاسي أمام أولمبيك آسفي في يناير 2024 — صورة أرشيفية",None),
("ww-2b01d82ea08af36a6175cc8a","Mohamed_Belloumi_2026.jpg","Timmy96","cc0","بشير بلومي في الإحماء في أكتوبر 2026 — صورة أرشيفية",None),
("ww-34567a9564c4d6444765f444","Aerial_view_of_Aspire_Academy_and_Al_Aziziyah_Boutique_Hotel_in_Baaya.jpg","km2bp @ Mapillary.com","by-sa/4.0","أكاديمية أسباير في قطر عام 2020 — صورة أرشيفية للمشروع المرجعي","2fa19c8d69c5a962c9bea9f7689e4a97e20166fc"),
("ww-033e2837c644263067cd87ee","Inside_the_Amman_International_Stadium.jpg","GhaziTwaissi","cc0","ملعب عمان الدولي خلال مباراة الأردن والكويت في سبتمبر 2024 — صورة أرشيفية",None),
("ww-2e8e3e505f7a0f0330c09c31","Senegal_team_France_v_Senegal_16_June_2026-304.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0","منتخب السنغال الأول في يونيو 2026 — صورة أرشيفية وليست للناشئين",None),
("ww-b4ba8b06ab3b52d587132f23","Moroccan_national_team_vs_Paraguay.jpg","Abdelali Bentarki","by/4.0","منتخب المغرب الأول أمام باراغواي في مارس 2026 — صورة أرشيفية",None),
("ww-cf2427f23da56ac33f41d6ce","Aerial_view_of_Aspire_Academy_and_Al_Aziziyah_Boutique_Hotel_in_Baaya.jpg","km2bp @ Mapillary.com","by-sa/4.0","أكاديمية أسباير في قطر عام 2020 — صورة أرشيفية مرتبطة بكأس العالم للناشئين","2fa19c8d69c5a962c9bea9f7689e4a97e20166fc"),
("ww-b7400eef499242f1da6665fb","Moroccan_national_team_vs_Paraguay.jpg","Abdelali Bentarki","by/4.0","منتخب المغرب الأول في مارس 2026 — صورة أرشيفية وليست للناشئين",None),
("ww-496a741bd83d2832cf486f6a","NY_NJ_Stadium_Brazil_V_Morocco_13_June_2026-59.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0","ملعب مواجهة المغرب والبرازيل للمنتخبين الأولين في يونيو 2026 — صورة أرشيفية لا توثق مباراة الناشئين",None),
("ww-b90f4ccd0c66917aa0b276fe","Fans_at_2026_FIFA_World_Cup_by_YantsImages_04.jpg","YantsImages","by-sa/4.0","جماهير مواجهة المغرب والبرازيل للمنتخبين الأولين في يونيو 2026 — صورة أرشيفية",None),
("ww-6471eca7e5bef65c8e2d38cb","Aerial_view_of_Aspire_Academy_and_Al_Aziziyah_Boutique_Hotel_in_Baaya.jpg","km2bp @ Mapillary.com","by-sa/4.0","أكاديمية أسباير في قطر عام 2020 — صورة أرشيفية مرتبطة بالبطولة","2fa19c8d69c5a962c9bea9f7689e4a97e20166fc"),
("ww-04a3fb70612a3dcdb6f18569","Egypt_Starting_XI_Argentina_v_Egypt_7_July_2026.jpg","Nanx12","by-sa/4.0","منتخب مصر الأول أمام الأرجنتين في يوليو 2026 — صورة أرشيفية وليست للمباراة المذكورة",None),
("ww-0406e425cf68c90cae3638f8","NY_NJ_Stadium_Brazil_V_Morocco_13_June_2026-59.jpg","Bryan Berlin / WikiPortraits","by-sa/4.0","ملعب مواجهة المغرب والبرازيل في كأس العالم للكبار في يونيو 2026 — صورة أرشيفية",None)
])
SPECS.extend((aid,title,commons_original(title),author,license,caption,sha) for aid,title,author,license,caption,sha in EXTRA)
# Reviewed subjects only; match explicit names, never a guessed image search.
SUBJECTS={
 "بشير بلومي":"ww-2b01d82ea08af36a6175cc8a",
 "محمد بلومي":"ww-2b01d82ea08af36a6175cc8a",
 "إبراهيم دياز":"ww-52ee88c3dcae441e135404c5",
 "عصام الحضري":"ww-f23968a1ae144031dfa19aa1",
 "حسام حسن":"ww-1ea4f624d5a3555fd979a1c4",
 "دايو أوباميكانو":"upamecano-transfer-reports-20261204",
 "عمر مرموش":"ww-d382c01a5d3e39f6df430b56",
 "بلال الخنوس":"stuttgart-el-khannouss-role-20261205",
 "عبد الله السعيد":"zamalek-said-role-20261205",
 "أنيس حاج موسى":"ww-837c5826f0640309599e16a1",
 "تشابي ألونسو":"chelsea-liverpool-postmatch-20261205"
}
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
first=read(root/"feed/page-1.json")
pages=[(root/f"feed/page-{n}.json",read(root/f"feed/page-{n}.json")) for n in range(1,first["total_pages"]+1)]
count=0
spec_by_id={spec[0]:spec for spec in SPECS}
known_ids=set(spec_by_id)
for _,_,item in [(p,d,i) for p,d in pages for i in d["items"]]:
    if item["id"] in known_ids or "-photo-" in (item.get("image") or {}).get("thumb",""):continue
    # The sole unambiguous named subject must be present in the headline, or in a transfer's exact player field.
    name=(item.get("transfer") or {}).get("player",{}).get("name") if item.get("kind")=="transfer" else None
    import re
    matches=[sid for subject,sid in SUBJECTS.items() if (name==subject if name else re.search(r"(?<![\w])"+re.escape(subject)+r"(?![\w])",item.get("headline","")))]
    if len(set(matches))!=1:continue
    SPECS.append((item["id"],*spec_by_id[matches[0]][1:]))
    known_ids.add(item["id"])
for aid,title,url,author,license,caption,expected in SPECS:
    hits=[(p,d,i) for p,d in pages for i in d["items"] if i["id"]==aid]
    if not hits:continue
    p,d,item=hits[0];thumb=out/f"{aid}-photo-480.webp";hero=out/f"{aid}-photo-960.webp"
    license_url="https://creativecommons.org/publicdomain/zero/1.0/" if license=="cc0" else "https://creativecommons.org/licenses/"+license+"/"
    try:
        if not (thumb.exists() and hero.exists() and aid in credits):
            raw=download(url,expected)
            with Image.open(io.BytesIO(raw)) as src:
                assert src.width>=200 and src.height>=(160 if title=="Hossam_Hassan.png" else 200) and src.width*src.height<=30000000
                im=ImageOps.exif_transpose(src).convert("RGB")
                a=render(im,(480,270),60000);b=render(im,(960,540),160000)
            thumb.write_bytes(a);hero.write_bytes(b)
            credits[aid]={"author":author,"license":license_url,"original":"https://commons.wikimedia.org/wiki/File:"+title,"modification":"Resized, letterboxed and converted to WebP","sha1":hashlib.sha1(raw).hexdigest()}
        for f,sz,limit in [(thumb,(480,270),60000),(hero,(960,540),160000)]:
            with Image.open(f) as im:assert im.size==sz and im.format=="WEBP" and f.stat().st_size<=limit
        credit=f"{author} · "+("CC0" if license=="cc0" else "CC "+license.upper())+f" · {license_url} · resized"
        assert len(credit)<=120
        image={"thumb":str(thumb),"hero":str(hero),"width":480,"height":270,"caption":caption,"credit":credit,"original":credits[aid]["original"],"license":license_url}
        article=root/"articles"/(aid+".json");a=read(article);assert a["id"]==aid
        if item.get("image")!=image or a.get("image")!=image:
            item["image"]=image;a["image"]=image;write(article,a);write(p,d)
        count+=1;print("ARCHIVAL_PHOTO_PASS",aid)
    except Exception as e:print("ARCHIVAL_PHOTO_SKIP",aid,type(e).__name__,str(e)[:120])
    time.sleep(1)
if credits:write(credits_path,credits)
print("REAL_PHOTOS_AVAILABLE",count)
