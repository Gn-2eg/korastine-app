import io,json,pathlib,re
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright

# The production renderer is used verbatim; no live data/API calls.
root=pathlib.Path(".")
js=(root/"app.js").read_text()
start=js.index("/* banner layout: default C")
end=js.index("/* قايمة البطولات:",start)
renderer=js[start:end]
fit=js[js.index("function fitBN(){"):js.index("function fitBNhook(){")]
html="""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="/app.css"></head><body style="margin:0"><article id="featured" class="featured mbp mbp8"><div class="mb8"><div class="mb8-col"><span class="mb8-pill">ماتش اليوم</span><span class="mb8-lg">الدوري المصري الممتاز · ٥:٠٠ م</span><div class="mb8-score"><span class="mb8-tm"><span class="mb8-nm"></span></span><b class="mb8-n">– : –</b><span class="mb8-tm"><span class="mb8-nm"></span></span></div></div></div></article></body></html>"""
def logo(size,shape,color):
    im=Image.new("RGBA",size)
    ImageDraw.Draw(im).rectangle(shape,fill=color)
    b=io.BytesIO();im.save(b,"PNG");return b.getvalue()
logos={
    "wide.png":logo((220,120),(12,22,155,97),"#ab1630"),
    "tall.png":logo((120,240),(64,12,110,155),"#176ac0"),
    "padded.png":logo((300,300),(140,170,185,215),"#bdea38"),
    "square.png":logo((100,100),(3,3,96,96),"#fff"),
}
fixtures=[
    ("بيراميدز","بتروجت","wide.png","tall.png"),
    ("زد","بترول أسيوط","padded.png","square.png"),
    ("مانشستر يونايتد","برايتون آند هوف ألبيون","square.png","padded.png"),
    ("Manchester United","Brighton & Hove Albion","wide.png","tall.png"),
    ("الأهلي","الزمالك",None,"square.png"),
    ("الأهلي","الزمالك","wide.png",None),
]
count=0
with sync_playwright() as p:
    for name in ("chromium","webkit"):
        browser=getattr(p,name).launch()
        for width in (320,390,768,1280,1440):
            for names in fixtures:
                for live in (False,True):
                    page=browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
                    page.route("http://banner.test/**",lambda r:r.fulfill(status=200,content_type="text/html",body=html) if r.request.url.endswith("/fixture") else r.fulfill(status=200,content_type="text/css",body=(root/"app.css").read_text()) if r.request.url.endswith("/app.css") else r.fulfill(status=200,content_type="image/png",body=logos[r.request.url.rsplit("/",1)[-1]]) if r.request.url.rsplit("/",1)[-1] in logos else r.abort())
                    page.goto("http://banner.test/fixture")
                    page.add_script_tag(content=renderer+"\n"+fit)
                    page.evaluate("""async ([home,away,hl,al,live])=>{
                      const m=document.querySelector('.mb8'),c=m.querySelector('.mb8-col'),row=c.querySelector('.mb8-score');
                      row.children[0].querySelector('.mb8-nm').textContent=home;
                      row.children[2].querySelector('.mb8-nm').textContent=away;
                      if(live){row.querySelector('.mb8-n').textContent='2 : 1';let b=document.createElement('span');b.className='mb8-min';b.textContent="45+2′";row.querySelector('.mb8-n').appendChild(b)}
                      const load=async u=>{if(!u)return null;const i=new Image();i.src='/'+u;await i.decode();return i};
                      window.KSBV(m,c,await load(hl),await load(al),{},live,live);fitBN();
                    }""",[*names,live])
                    page.wait_for_function("document.querySelectorAll('.mb8-normalized').length==="+str(sum(x is not None for x in names[2:])))
                    g=page.evaluate("""()=>{
                      const banner=document.querySelector('.mb8-vc'),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,cx:r.x+r.width/2,cy:r.y+r.height/2}};
                      const groups=[...banner.querySelectorAll('.mb8-vg')];
                      const slots=groups.map(g=>rect(g.querySelector('.mb8-vcr'))),nms=groups.map(g=>rect(g.querySelector('.mb8-nm')));
                      const score=rect(banner.querySelector('.mb8-n')), row=rect(banner);
                      const gaps=slots.map((s,i)=>Math.max(nms[i].x-s.right,s.x-nms[i].right));
                      const bounds=[...banner.querySelectorAll('.mb8-normalized')].map(c=>{let a=c.getContext('2d').getImageData(0,0,192,192).data,l=192,r=-1,t=192,b=-1;for(let y=0;y<192;y++)for(let x=0;x<192;x++)if(a[(y*192+x)*4+3]>24){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {w:r-l+1,h:b-t+1,cx:(l+r+1)/2,cy:(t+b+1)/2}});
                      return {slots,nms,score,row,gaps,bounds,groups:groups.map(rect),overflow:groups.some(g=>{let n=g.querySelector('.mb8-nm');return n.scrollWidth>n.clientWidth+1})};
                    }""")
                    a,b=g["slots"]
                    assert abs(a["w"]-b["w"])<1 and abs(a["h"]-b["h"])<1,(name,width,names,g)
                    assert abs(a["cy"]-b["cy"])<1 and abs(a["cy"]-g["score"]["cy"])<1,(name,width,g)
                    assert abs((a["cx"]+b["cx"])/2-g["score"]["cx"])<1,(name,width,g)
                    assert abs(g["gaps"][0]-g["gaps"][1])<1 and min(g["gaps"])>=0,(name,width,g)
                    assert abs(g["groups"][0]["w"]-g["groups"][1]["w"])<1,(name,width,g)
                    assert not g["overflow"],(name,width,names,g)
                    for v in g["bounds"]:
                        assert abs(v["cx"]-96)<=2 and abs(v["cy"]-96)<=2 and 178<=max(v["w"],v["h"])<=186,(name,width,v)
                    count+=1
                    page.close()
        browser.close()
print("BANNER_CREST_ALIGNMENT_PASS",json.dumps({"cases":count,"browsers":["chromium","webkit"],"widths":[320,390,768,1280,1440],"fixtures":len(fixtures),"live_and_upcoming":True}))
