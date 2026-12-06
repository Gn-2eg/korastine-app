import io,json,pathlib,runpy,tempfile
from PIL import Image
m=runpy.run_path(str(pathlib.Path(__file__).with_name("ai-illustrations.py")))
with tempfile.TemporaryDirectory() as d:
    root=pathlib.Path(d)/"news"
    for p in ("feed","articles","images"): (root/p).mkdir(parents=True)
    base={"headline":"مباراة اختبارية للأهلي والزمالك","summary":"مواجهة اختبارية لا تمثل خبرا حقيقيا","body":[{"text":"اختبار أول"},{"text":"اختبار ثان"}],"teams":[{"name_en":"Al Ahly"},{"name_en":"Zamalek"}]}
    real={**base,"id":"real-test","image":{"thumb":"existing-photo"}}
    missing={**base,"id":"missing-test","image":None}
    rejected={**base,"id":"reject-test","image":None}
    for a in (real,missing,rejected):m["write"](root/"articles"/(a["id"]+".json"),a)
    m["write"](root/"images/photo-credits.json",{})
    m["write"](root/"feed/page-1.json",{"total_pages":1,"items":[real,missing,rejected]})
    buf=io.BytesIO();Image.new("RGB",(800,600),(11,80,24)).save(buf,"PNG");raw=buf.getvalue()
    calls=[]
    result=m["fill"](root,lambda a:(calls.append(a["id"]) or raw),lambda a,b:a["id"]=="missing-test")
    assert result=={"checked":2,"added":1}
    assert calls==["missing-test","reject-test"]
    a=m["read"](root/"articles/missing-test.json")
    c=m["read"](root/"images/photo-credits.json")[a["id"]]
    assert a["image"]["type"]=="ai_illustration"
    assert a["image"]["caption"]==m["LABEL"]
    assert m["image_valid"](root,a,a["image"],c)
    assert not m["image_valid"](root,{**a,"headline":"different"},a["image"],c)
    assert not m["image_valid"](root,a,{**a["image"],"caption":"real photo"},c)
    assert m["read"](root/"articles/real-test.json")==real
    assert m["read"](root/"articles/reject-test.json")==rejected
    assert m["fill"](root,lambda a:raw,lambda a,b:False)["checked"]==1
    pathlib.Path(a["image"]["hero"]).write_bytes(b"tampered")
    assert not m["image_valid"](root,a,a["image"],c)
print("AI_ILLUSTRATIONS_QA_PASS")
