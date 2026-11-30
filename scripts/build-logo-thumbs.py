from pathlib import Path
from PIL import Image, ImageChops
import hashlib, json, re, io

index=json.loads(Path("logos/mirror-index.json").read_text())
dest=Path("logos/thumb-v1")
dest.mkdir(parents=True,exist_ok=True)
originals=sorted({Path(p) for p in index["files"] if re.fullmatch(r"logos/mirror/[a-f0-9]{24}\.(png|webp|jpg)",p)})
assert originals
source_bytes=0
thumb_bytes=0
for src in originals:
    raw=src.read_bytes()
    assert hashlib.sha256(raw).hexdigest()[:24]==src.stem,src
    source_bytes+=len(raw)
    with Image.open(io.BytesIO(raw)) as im:
        im.load()
        image=im.convert("RGBA")
        image.thumbnail((224,224),Image.Resampling.LANCZOS)
        out=io.BytesIO()
        image.save(out,format="WEBP",quality=83,method=6,alpha_quality=100,exact=True)
        result=out.getvalue()
    with Image.open(io.BytesIO(result)) as check:
        check.load()
        assert check.size==image.size and max(check.size)<=224,src
        assert ImageChops.difference(check.convert("RGBA").getchannel("A"),image.getchannel("A")).getbbox() is None,src
    target=dest/(src.stem+".webp")
    if target.exists():
        assert target.read_bytes()==result, "immutable thumbnail changed: "+str(target)
    else:
        target.write_bytes(result)
    thumb_bytes+=len(result)
    assert src.read_bytes()==raw
assert thumb_bytes<source_bytes
print("THUMBNAIL BUILD VERIFIED",json.dumps({"count":len(originals),"originalBytes":source_bytes,"thumbBytes":thumb_bytes,"maxEdge":224,"originalsPreserved":True}))
