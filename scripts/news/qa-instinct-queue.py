import io,json,pathlib,runpy,tempfile
from PIL import Image
m=runpy.run_path(str(pathlib.Path(__file__).with_name("instinct-queue.py")))
read,write=m["read"],m["write"]
with tempfile.TemporaryDirectory() as d:
    root=pathlib.Path(d)/"news"
    for p in ("feed","articles","images"):(root/p).mkdir(parents=True)
    base={"headline":"خبر اختباري عن كرة القدم","summary":"اختبار النظام لا يمثل واقعة حقيقية","body":[{"text":"فقرة أولى"},{"text":"فقرة ثانية"}],"published_at":"2026-12-06T00:00:00Z","kind":"news"}
    a={**base,"id":"queue-test","image":None}
    b={**base,"id":"real-test","image":{"thumb":"real"}}
    for x in (a,b):write(root/"articles"/(x["id"]+".json"),x)
    write(root/"feed/page-1.json",{"total_pages":1,"items":[a,b]})
    write(root/"images/photo-credits.json",{})
    q=m["refresh"](root,1000)["requests"][0]
    assert q["status"]=="pending" and q["fallback_after"]==8200
    assert m["refresh"](root,1100)["requests"][0]==q
    assert not m["eligible"](root,a["id"])
    buf=io.BytesIO();Image.new("RGB",(800,600),(50,70,90)).save(buf,"WEBP");raw=buf.getvalue()
    meta={"id":a["id"],"fingerprint":q["fingerprint"],"status":"ready","type":"ai_illustration","provider":"instinct","sha256":m["sha"](raw)}
    def blob(p,n):return json.dumps(meta).encode() if p.endswith(".json") else raw
    meta["fingerprint"]="0"*64
    assert m["ingest"](root,blob,lambda *x:True,1100)==0
    meta["fingerprint"]=q["fingerprint"];meta["sha256"]="0"*64
    assert m["ingest"](root,blob,lambda *x:True,1100)==0
    meta["sha256"]=m["sha"](raw)
    assert m["ingest"](root,blob,lambda *x:False,1100)==0
    assert m["refresh"](root,1200)["requests"][0]["status"]=="rejected"
    assert m["ingest"](root,blob,lambda *x:True,1200)==0
    assert m["refresh"](root,8200)["requests"][0]["status"]=="fallback"
    assert m["eligible"](root,a["id"])
    # A changed article invalidates the prior submission and starts a fresh lease.
    a["headline"]+=" - نسخة جديدة"
    write(root/"articles/queue-test.json",a)
    write(root/"feed/page-1.json",{"total_pages":1,"items":[a,b]})
    q=m["refresh"](root,9000)["requests"][0]
    assert q["status"]=="pending" and q["fallback_after"]==16200
    meta["fingerprint"]=q["fingerprint"]
    assert m["ingest"](root,blob,lambda *x:True,9100)==1
    a=read(root/"articles/queue-test.json")
    c=read(root/"images/photo-credits.json")["queue-test"]
    assert c["model"]=="instinct" and m["ai"]["image_valid"](root,a,a["image"],c)
    assert read(root/"articles/real-test.json")==b
    assert m["refresh"](root,9200)["requests"]==[]
    # Published image cannot be replaced by a submission alone.
    hero=root/"images/queue-test-ai-960.webp"
    previous=m["ai"]["sha"](hero)
    buf=io.BytesIO();Image.new("RGB",(800,600),(180,100,40)).save(buf,"WEBP");raw=buf.getvalue()
    meta["sha256"]=m["sha"](raw);meta["replacement_order"]="owner-order-001"
    assert m["ingest"](root,blob,lambda *x:True,9300)==0
    assert m["ai"]["sha"](hero)==previous
    order={"id":a["id"],"fingerprint":m["digest"](a),"previous_hero_sha256":previous,"order_id":"owner-order-001"}
    write(root/"image-replacement-orders.json",{"schema":"korastine.image-replacements.v1","orders":[order]})
    q=m["refresh"](root,9400)["requests"][0]
    assert q["replacement_order"]=="owner-order-001" and q["fingerprint"]==meta["fingerprint"]
    meta["replacement_order"]="wrong-order"
    assert m["ingest"](root,blob,lambda *x:True,9500)==0
    assert m["ai"]["sha"](hero)==previous
    meta["replacement_order"]="owner-order-001"
    assert m["ingest"](root,blob,lambda *x:False,9600)==0
    assert m["ai"]["sha"](hero)==previous
    buf=io.BytesIO();Image.new("RGB",(800,600),(80,150,210)).save(buf,"WEBP");raw=buf.getvalue()
    meta["sha256"]=m["sha"](raw)
    assert m["ingest"](root,blob,lambda *x:True,9700)==1
    assert m["ai"]["sha"](hero)!=previous
    assert m["refresh"](root,9800)["requests"]==[]
    assert m["ingest"](root,blob,lambda *x:True,9800)==0
    assert read(root/"images/photo-credits.json")["queue-test"]["replacement_order"]=="owner-order-001"
    assert not m["valid_overlays"](a,{"overlays":[{"type":"team_crest","team_id":"unknown"}]})
    assert not m["valid_overlays"](a,{"overlays":[{}]*4})
    # Old real photo stays untouched.
    assert read(root/"articles/real-test.json")==b
print("INSTINCT_QUEUE_QA_PASS")
print("OWNER_REPLACEMENT_QA_PASS")
