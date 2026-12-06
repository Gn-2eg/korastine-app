"""Data-only GitHub queue for Instinct. Never execute files from the submission ref."""
import hashlib,json,os,pathlib,re,runpy,subprocess,sys,time
ai=runpy.run_path(str(pathlib.Path(__file__).with_name("ai-illustrations.py")))
read,write=ai["read"],ai["write"]
MODEL="instinct"
WAIT=7200
ID=re.compile(r"[A-Za-z0-9_-]{4,64}")
HEX=re.compile(r"[a-f0-9]{64}")
REF=re.compile(r"[a-f0-9]{40}")
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(a):return sha(json.dumps({k:a.get(k) for k in ("id","headline","summary","body","source","teams","published_at","event_key","kind")},sort_keys=True,ensure_ascii=False,separators=(",",":")).encode())
def pages(root):
    first=read(root/"feed/page-1.json")
    for n in range(1,first["total_pages"]+1):
        p=root/f"feed/page-{n}.json"
        yield p,read(p)
def refresh(root,now=None):
    now=int(time.time()) if now is None else now
    p=root/"image-queue.json"
    old=read(p).get("requests",[]) if p.exists() else []
    prior={q["id"]:q for q in old}
    requests=[]
    for _,page in pages(root):
        for item in page["items"]:
            aid=item["id"]
            if not ID.fullmatch(aid):continue
            a=read(root/"articles"/(aid+".json"))
            if item.get("image") or a.get("image"):continue
            if a.get("headline")!=item.get("headline") or a.get("summary")!=item.get("summary") or len(a.get("body",[]))<2:continue
            key=digest(a)
            q=prior.get(aid,{})
            if q.get("fingerprint")!=key:
                q={"id":aid,"fingerprint":key,"created_at":now,"fallback_after":now+WAIT,"status":"pending"}
            q.update({"headline":a["headline"],"summary":a["summary"],"published_at":a["published_at"],"category":a.get("category"),"teams":a.get("teams",[]),"source":a.get("source"),"article_path":f"news/articles/{aid}.json"})
            if now>=q["fallback_after"]:q["status"]="fallback"
            requests.append(q)
    result={"schema":"korastine.image-queue.v1","requests":requests}
    if not p.exists() or read(p)!=result:write(p,result)
    return result
def eligible(root,aid):
    p=root/"image-queue.json"
    if not p.exists():return True
    q=next((q for q in read(p)["requests"] if q["id"]==aid),None)
    return q is None or q["status"]=="fallback"
def git_blob(ref,path,limit):
    if not REF.fullmatch(ref):raise ValueError("bad ref")
    spec=f"{ref}:{path}"
    try:
        n=int(subprocess.check_output(["git","cat-file","-s",spec],stderr=subprocess.DEVNULL,timeout=10))
        if n<=0 or n>limit:return None
        return subprocess.check_output(["git","show",spec],stderr=subprocess.DEVNULL,timeout=10)
    except (subprocess.SubprocessError,ValueError):return None
def ingest(root,blob,review,now=None,limit=2):
    qdata=refresh(root,now)
    qmap={q["id"]:q for q in qdata["requests"]}
    cp=root/"images/photo-credits.json";credits=read(cp)
    checked=added=0
    for p,page in pages(root):
        changed=False
        for item in page["items"]:
            q=qmap.get(item["id"])
            if not q or q["status"]=="fallback" or checked>=limit:continue
            aid=q["id"];ap=root/"articles"/(aid+".json");a=read(ap)
            if a.get("image") or item.get("image") or digest(a)!=q["fingerprint"]:continue
            try:
                b=blob(f"instinct/submissions/{aid}.json",16000)
                if not b:continue
                m=json.loads(b)
                if not isinstance(m,dict) or m.get("id")!=aid or m.get("fingerprint")!=q["fingerprint"]:continue
                if m.get("status")=="failed":
                    q["status"]="failed"
                    continue
                if m.get("status")!="ready" or m.get("type")!="ai_illustration" or m.get("provider")!="instinct":continue
                h=m.get("sha256")
                if not isinstance(h,str) or not HEX.fullmatch(h) or q.get("reviewed_sha256")==h:continue
                raw=blob(f"instinct/submissions/{aid}.webp",4000000)
                if not raw or sha(raw)!=h:continue
                checked+=1
                # Reject malformed image before review; render only to memory.
                outputs=[(root/"images"/f"{aid}-ai-{w}.webp",ai["render"](raw,(w,hg),lim)) for w,hg,lim in [(480,270,60000),(960,540,160000)]]
                if not review(a,raw):
                    q["status"]="rejected";q["reviewed_sha256"]=h
                    continue
                im={"type":"ai_illustration","thumb":str(outputs[0][0]),"hero":str(outputs[1][0]),"caption":ai["LABEL"],"credit":"KORASTINE AI"}
                for f,v in outputs:f.write_bytes(v)
                c={"type":"ai_illustration","author":"KORASTINE AI","model":MODEL,"review":"visual-model-pass","article_sha256":ai["fingerprint"](a),"thumb_sha256":ai["sha"](outputs[0][0]),"hero_sha256":ai["sha"](outputs[1][0]),"submission_sha256":h}
                if not ai["image_valid"](root,a,im,c):raise ValueError("invalid image")
                a["image"]=item["image"]=im;credits[aid]=c;write(ap,a);changed=True;added+=1
                q["status"]="complete"
            except (ValueError,TypeError,KeyError,OSError) as e:
                print("INSTINCT_SUBMISSION_SKIP",aid,type(e).__name__)
        if changed:write(p,page)
    if added:write(cp,credits)
    qdata["requests"]=[q for q in qdata["requests"] if q["status"]!="complete"]
    write(root/"image-queue.json",qdata)
    print("INSTINCT_QUEUE_RESULT",json.dumps({"checked":checked,"added":added}))
    return added
def main():
    root=pathlib.Path("news")
    if len(sys.argv)>1 and sys.argv[1]=="import":
        ref=os.environ.get("INSTINCT_SUBMISSION_REF","");key=os.environ.get("GEMINI_API_KEY")
        if not REF.fullmatch(ref) or not key:
            print("INSTINCT_IMPORT_SKIPPED")
            refresh(root);return
        ingest(root,lambda p,l:git_blob(ref,p,l),lambda a,b:ai["visual_review"](a,b,key))
    else:print("INSTINCT_QUEUE",len(refresh(root)["requests"]))
if __name__=="__main__":main()
