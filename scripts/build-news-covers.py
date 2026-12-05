#!/usr/bin/env python3
"""KORASTINE news cover resolver (publish-time, static output).

For every story in news/feed/page-*.json produce a cover under
assets/news-covers/ and record it in assets/news-covers/manifest.json:

  Tier 1  a real photo from Wikimedia Commons whose license is PROVEN to need
          no attribution (exact LicenseShortName match: "Public domain" or
          "CC0"). Unknown or attribution licenses are never accepted. The
          file title must name the story subject, so the photo actually
          depicts it.
  Tier 2  a deterministic per-story editorial graphic drawn locally with
          PIL: team colours (curated map, hash fallback), the competition
          name and the story headline in Arabic. Our own artwork, no caption.

The manifest is the cache: story ids already resolved are not re-resolved.
Runs in CI after each feed refresh and can be run locally. It never edits
news/ data files; the front end (news.js) overlays the manifest at render.
"""
import hashlib
import io
import json
import math
import os
import re
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "news-covers")
MANIFEST = os.path.join(OUT, "manifest.json")
UA = "KorastineNewsCovers/1.0 (publish-time resolver; contact: admin@korastine.de5.net)"
SAFE_LICENSES = {"public domain", "cc0"}
FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf"
FONT_LATIN_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"

# Curated club / country colours (facts, not artwork). Keyed by lowercase
# substring matched against the English and Arabic team names.
TEAM_COLORS = [
    ("real madrid", ("#FEBE10", "#FFFFFF")), ("برشلونة", ("#A50044", "#004D98")),
    ("barcelona", ("#A50044", "#004D98")), ("liverpool", ("#C8102E", "#FFFFFF")),
    ("ليفربول", ("#C8102E", "#FFFFFF")), ("chelsea", ("#034694", "#FFFFFF")),
    ("تشيلسي", ("#034694", "#FFFFFF")), ("bayern", ("#DC052D", "#FFFFFF")),
    ("بايرن", ("#DC052D", "#FFFFFF")), ("zamalek", ("#E30613", "#FFFFFF")),
    ("الزمالك", ("#E30613", "#FFFFFF")), ("alahly", ("#CE1126", "#FFFFFF")),
    ("الأهلي", ("#CE1126", "#FFFFFF")), ("al ahly", ("#CE1126", "#FFFFFF")),
    ("stuttgart", ("#E32219", "#FFFFFF")), ("شتوتغارت", ("#E32219", "#FFFFFF")),
    ("mc alger", ("#00A651", "#FFFFFF")), ("مولودية", ("#00A651", "#FFFFFF")),
    ("الهلال", ("#005DAA", "#FFFFFF")), ("الاتحاد", ("#F5C400", "#000000")),
    ("المغرب", ("#C1272D", "#006233")), ("morocco", ("#C1272D", "#006233")),
    ("البرازيل", ("#FFDF00", "#009C3B")), ("brazil", ("#FFDF00", "#009C3B")),
    ("السنغال", ("#00853F", "#FCD116")), ("مالي", ("#14B53A", "#CE1126")),
    ("فينورد", ("#E30613", "#000000")), ("feyenoord", ("#E30613", "#000000")),
    ("توتنهام", ("#132257", "#FFFFFF")), ("tottenham", ("#132257", "#FFFFFF")),
    ("مصر", ("#CE1126", "#FFFFFF")), ("الجزائر", ("#006233", "#D21034")),
]
BASE_BG = (13, 24, 41)      # matches the app's dark navy surface
GOLD = (243, 196, 85)       # app accent


def http_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def http_bytes(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def feed_items():
    items = {}
    for n in range(1, 8):
        p = os.path.join(ROOT, "news", "feed", "page-%d.json" % n)
        if not os.path.exists(p):
            break
        d = json.load(open(p, encoding="utf-8"))
        for it in d.get("items", []):
            items[it["id"]] = it
        if n >= d.get("total_pages", 1):
            break
    return items


def subjects(it):
    out = []
    for t in it.get("teams") or []:
        if t.get("name_en"):
            out.append(t["name_en"])
        if t.get("name"):
            out.append(t["name"])
    return out


def commons_pd_photo(subject):
    """Return (file_title, license, url) for a proven PD/CC0 photo of the
    subject, or None. Photos only (jpeg/png), subject named in the title."""
    q = urllib.parse.urlencode({
        "action": "query", "generator": "search", "gsrsearch": subject,
        "gsrnamespace": "6", "gsrlimit": "12", "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1200",
        "format": "json", "formatversion": "2"})
    try:
        d = http_json("https://commons.wikimedia.org/w/api.php?" + q)
    except Exception as e:
        print("  commons query failed for %r: %s" % (subject, e))
        return None
    key = re.sub(r"[^a-z0-9]+", " ", subject.lower()).strip()
    non_photo = re.compile(r"logo|organigram|chart|diagram|map|kit|uniform|coat of arms|symbol|flag|emblem|poster|ticket|stamp|cathedral|church|skyline|city", re.I)
    football = re.compile(r"football|f[úu]tbol|fußball|soccer|\bfc\b|\bcf\b|club|stadium|player", re.I)
    for page in (d.get("query") or {}).get("pages", []):
        title = page.get("title", "")
        hay = re.sub(r"[^a-z0-9]+", " ", title.lower())
        if key and key not in hay:
            continue
        if non_photo.search(title):
            continue
        ii = (page.get("imageinfo") or [{}])[0]
        # photos on Commons are JPEG; PNG/SVG hits are almost always graphics
        if ii.get("mime") != "image/jpeg":
            continue
        if (ii.get("width") or 0) < 600:
            continue
        em = ii.get("extmetadata") or {}
        desc = (em.get("ImageDescription") or {}).get("value", "")
        # the file must be about football, not merely share a city or name
        if not (football.search(title) or football.search(re.sub(r"<[^>]+>", " ", desc))):
            continue
        lic = (em.get("LicenseShortName") or {}).get("value", "").strip().lower()
        if lic not in SAFE_LICENSES:
            continue
        url = ii.get("thumburl") or ii.get("url")
        if url:
            return title, lic, url
    return None


def letterbox(im, w, h):
    im = im.convert("RGB")
    src_ratio = im.width / im.height
    dst_ratio = w / h
    if src_ratio > dst_ratio:
        nw, nh = w, int(w / src_ratio)
    else:
        nw, nh = int(h * src_ratio), h
    im = im.resize((max(nw, 1), max(nh, 1)), Image.LANCZOS)
    canvas = Image.new("RGB", (w, h), BASE_BG)
    canvas.paste(im, ((w - nw) // 2, (h - nh) // 2))
    return canvas


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def luminance(rgb):
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255


def lighten(rgb, target=0.34):
    """Lift a too-dark colour toward white until it reads on the navy base."""
    r, g, b = rgb
    while luminance((r, g, b)) < target and (r, g, b) != (255, 255, 255):
        r = min(255, int(r + (255 - r) * 0.22))
        g = min(255, int(g + (255 - g) * 0.22))
        b = min(255, int(b + (255 - b) * 0.22))
    return r, g, b


def colors_for(it):
    text = " ".join(subjects(it) + [it.get("headline", "")]).lower()
    found = []
    for key, pair in TEAM_COLORS:
        if key in text and pair[0] not in found:
            found.append(pair[0])  # one primary colour per matched team
        if len(found) >= 2:
            break
    if not found:
        hue = int(hashlib.sha1(it["id"].encode()).hexdigest()[:4], 16) % 360
        found = [hsl_rgb(hue, 0.55, 0.42), hsl_rgb((hue + 40) % 360, 0.5, 0.30)]
    if len(found) == 1:
        found.append(hsl_rgb(int(hashlib.sha1(it["id"].encode()).hexdigest()[:4], 16) % 360, 0.45, 0.30))
    return lighten(hex_rgb(found[0])), lighten(hex_rgb(found[1]))


def hsl_rgb(h, s, l):
    c = (1 - abs(2 * l - 1)) * s
    x = c * (1 - abs((h / 60) % 2 - 1))
    m = l - c / 2
    for i, (r, g, b) in enumerate([(c, x, 0), (x, c, 0), (0, c, x), (0, x, c), (x, 0, c), (c, 0, x)]):
        if h < (i + 1) * 60:
            return "#%02x%02x%02x" % (round((r + m) * 255), round((g + m) * 255), round((b + m) * 255))
    return "#000000"


def wrap_ar(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=font, direction="rtl", language="ar") <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:4]


def draw_graphic(it, w=960, h=540):
    c1, c2 = colors_for(it)
    im = Image.new("RGB", (w, h), BASE_BG)
    dr = ImageDraw.Draw(im, "RGBA")
    dr.polygon([(0, 0), (int(w * 0.62), 0), (int(w * 0.34), h), (0, h)], fill=c1 + (88,))
    dr.polygon([(w, 0), (w, h), (int(w * 0.66), h), (int(w * 0.9), 0)], fill=c2 + (80,))
    # faint pitch lines for texture
    dr.ellipse([w // 2 - 130, h // 2 - 130, w // 2 + 130, h // 2 + 130], outline=(255, 255, 255, 26), width=3)
    dr.line([(w // 2, 0), (w // 2, h)], fill=(255, 255, 255, 18), width=3)
    dr.rectangle([0, 0, w - 1, h - 1], outline=(255, 255, 255, 16), width=2)
    # Everything lives in the central square: card thumbs are square and
    # object-fit: cover crops the 16:9 graphic to its middle.
    comp = ((it.get("competition") or {}).get("name") or "").strip()
    fb = ImageFont.truetype(FONT_BOLD, 26)
    fh = ImageFont.truetype(FONT_BOLD, 42)
    cx = w // 2
    y = 46
    if comp:
        tw = dr.textlength(comp, font=fb, direction="rtl", language="ar")
        dr.rounded_rectangle([cx - tw / 2 - 20, y, cx + tw / 2 + 20, y + 46], radius=23,
                             outline=GOLD + (220,), width=2)
        dr.text((cx, y + 7), comp, font=fb, fill=GOLD,
                direction="rtl", language="ar", anchor="ma")
        y += 76
    lines = wrap_ar(dr, it.get("headline", ""), fh, int(w * 0.52))
    total = len(lines) * 60
    ty = max(y + 12, (h - total) // 2 - 10)
    for ln in lines:
        dr.text((cx, ty), ln, font=fh, fill=(245, 247, 250),
                direction="rtl", language="ar", anchor="ma")
        ty += 60
    fb2 = ImageFont.truetype(FONT_BOLD, 24)
    fl2 = ImageFont.truetype(FONT_LATIN_BOLD, 22)
    brand_ar = "كورهسطين"
    tw2 = dr.textlength(brand_ar, font=fb2, direction="rtl", language="ar")
    tw3 = dr.textlength("KORASTINE", font=fl2)
    bx = cx - (tw2 + 12 + tw3) / 2
    dr.text((bx, h - 52), brand_ar, font=fb2, fill=GOLD + (230,),
            direction="rtl", language="ar")
    dr.text((bx + tw2 + 12, h - 50), "KORASTINE", font=fl2, fill=GOLD + (230,))
    return im


def save_pair(im, stem):
    p480 = os.path.join(OUT, stem + "-480.webp")
    p960 = os.path.join(OUT, stem + "-960.webp")
    letterbox(im, 480, 270).save(p480, "WEBP", quality=82, method=6)
    letterbox(im, 960, 540).save(p960, "WEBP", quality=82, method=6)
    return ("assets/news-covers/%s-480.webp" % stem,
            "assets/news-covers/%s-960.webp" % stem)


def main():
    for f in (FONT_BOLD, FONT_REG, FONT_LATIN_BOLD):
        if not os.path.exists(f):
            print("missing font: %s (install fonts-noto-core)" % f)
            sys.exit(1)
    os.makedirs(OUT, exist_ok=True)
    old = {}
    if os.path.exists(MANIFEST):
        old = (json.load(open(MANIFEST, encoding="utf-8")).get("items") or {})
    items = feed_items()
    out = {}
    stats = {"tier1": 0, "tier2": 0, "cached": 0}
    for sid, it in sorted(items.items()):
        if sid in old and all(os.path.exists(os.path.join(ROOT, old[sid][k])) for k in ("thumb", "hero")):
            out[sid] = old[sid]
            stats["cached"] += 1
            stats["tier" + str(old[sid]["tier"])] += 0 if False else 0
            continue
        entry = None
        for subj in subjects(it):
            if not re.search(r"[A-Za-z]", subj):
                continue  # Commons search needs a Latin subject
            hit = commons_pd_photo(subj)
            time.sleep(0.4)  # be a polite API client
            if hit:
                title, lic, url = hit
                try:
                    im = Image.open(io.BytesIO(http_bytes(url)))
                except Exception as e:
                    print("  download failed %s: %s" % (title, e))
                    continue
                thumb, hero = save_pair(im, sid + "-photo")
                entry = {"tier": 1, "thumb": thumb, "hero": hero,
                         "license": lic, "commons_file": title}
                print("tier1 %-26s %s (%s)" % (sid[:24], title[:60], lic))
                break
        if not entry:
            im = draw_graphic(it)
            thumb, hero = save_pair(im, sid + "-graphic")
            entry = {"tier": 2, "thumb": thumb, "hero": hero}
            print("tier2 %-26s %s" % (sid[:24], (it.get("headline") or "")[:50]))
        stats["tier%d" % entry["tier"]] += 1
        out[sid] = entry
    # prune files for stories that left the feed
    keep = set()
    for e in out.values():
        for k in ("thumb", "hero"):
            keep.add(os.path.basename(e[k]))
    for f in os.listdir(OUT):
        if f != "manifest.json" and f not in keep:
            os.remove(os.path.join(OUT, f))
    manifest = {"schema": "korastine.news-covers.v1",
                "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "items": out}
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1, sort_keys=True)
    print("NEWS_COVERS_PASS %s" % json.dumps(
        {"stories": len(out), **stats}, ensure_ascii=False))


if __name__ == "__main__":
    main()
