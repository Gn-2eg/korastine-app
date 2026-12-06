import json,pathlib,os
from playwright.sync_api import sync_playwright,expect
import time
root=pathlib.Path("news")
first=json.loads((root/"feed/page-1.json").read_text())
items=[]
for n in range(1,first["total_pages"]+1):items.extend(json.loads((root/f"feed/page-{n}.json").read_text())["items"])
base=os.getenv("NEWS_QA_BASE","http://127.0.0.1:8765")
tested=0;photos=0;errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(390,844),(768,1024),(1440,900)]:
        for theme in ["dark","light"]:
            ctx=browser.new_context(viewport={"width":width,"height":height},service_workers="block")
            ctx.add_init_script(f"localStorage.setItem('ks_theme','{theme}')")
            # Isolate unrelated third-party traffic; exercise real same-origin files and UI.
            ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base+"/") else r.abort())
            page=ctx.new_page()
            page.goto(base+"/#/news",wait_until="domcontentloaded",timeout=30000)
            page.locator(".nw-card").first.wait_for(state="visible",timeout=15000)
            for it in items:
                aid=it["id"]
                try:
                    page.goto(base+"/#/news/"+aid,wait_until="domcontentloaded",timeout=15000)
                    expect(page.locator(".nw-a-hl")).to_have_text(it["headline"],timeout=12000)
                    page.locator(".nw-a").wait_for(state="visible")
                    body=page.locator(".nw-a .nw-a-p")
                    assert body.count()>=2
                    assert sum(len(x) for x in body.all_text_contents())>=125
                    assert not page.locator(".nw-a-warn").count()
                    assert page.locator(".nw-a-sub").inner_text()==it["summary"]
                    actual=page.locator(".nw-a-img")
                    if it.get("image"):
                        assert actual.count()==1
                        for attempt in range(30):
                            if actual.evaluate("e=>e.complete && e.naturalWidth>0"):break
                            time.sleep(.2)
                        else:raise AssertionError("Photo not decoded")
                        assert actual.get_attribute("src")==it["image"]["hero"]
                        assert "graphic" not in actual.get_attribute("src")
                        credit=page.locator(".nw-photo-credit")
                        assert credit.count()==1
                        if it["image"].get("type")=="ai_illustration":
                            assert "مولدة بالذكاء الاصطناعي" in credit.inner_text()
                            assert not credit.locator("a").count()
                        else:
                            assert it["image"]["credit"].split(" · ")[0] in credit.inner_text()
                            assert credit.locator("a").count()==2
                        assert float(credit.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)"))<=11
                        photos+=1
                    else:assert actual.count()==0
                    assert page.locator(".nw-a").evaluate("e=>e.scrollWidth<=e.clientWidth+2")
                    assert page.evaluate("document.documentElement.getAttribute('data-theme')||'dark'")==theme
                    tested+=1
                except Exception as e:errors.append({"id":aid,"width":width,"theme":theme,"error":str(e)[:300]})
            ctx.close()
    browser.close()
print("NEWS_BROWSER_RESULT",json.dumps({"stories":len(items),"views":tested,"photoViews":photos,"errors":errors},ensure_ascii=False))
assert not errors and tested==len(items)*6
