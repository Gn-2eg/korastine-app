# عقد بيانات الأخبار والانتقالات — KORASTINE news feed contract v1

الواجهة (التاب الجديد «الأخبار») مبنيّة ومستنّية الفيد. الملف ده هو العقد اللي لازم ينتجه فريق البيانات.
The UI is built and waits for this feed. This document is the contract the data side must produce.
Owner of the data: sourcing, verification, images and Arabic editorial copy. Owner of the UI: this repo.

- Contract id: `korastine.news.v1`
- UI files: `news.js`, `news.css`, `#view-news` in `index.html`
- Base path (same origin as the site): `news/`

---

## 1. الملفات (file layout)

Static files, same origin, no query strings, UTF-8, no BOM.

| Path | Purpose | Required |
| --- | --- | --- |
| `news/feed/page-1.json` | newest page of the feed | yes |
| `news/feed/page-2.json`, `page-3.json`, … | older pages, ascending page numbers | when more than one page |
| `news/articles/<id>.json` | full article for one feed item | yes, for every item you want opened |
| `news/images/<file>.webp` | images referenced by the feed and articles | when an item has an image |

- Every page file must exist up to `total_pages`. A missing page = a broken feed.
- `id` is the file name stem of the article: `news/articles/<id>.json`.
- Nothing else is read. The UI never calls another origin, and it never renders remote images (see §6).

---

## 2. صفحة الفيد (feed page object)

```json
{
  "schema": "korastine.news.v1",
  "generated_at": "2026-12-05T06:20:00Z",
  "page": 1,
  "page_size": 20,
  "total_pages": 3,
  "items": [ /* NewsItem[], newest first */ ]
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `schema` | string | recommended | `"korastine.news.v1"` |
| `generated_at` | ISO 8601 UTC | yes | when the pipeline built this page; the UI shows it as «آخر تحديث» |
| `page` | integer ≥ 1 | yes | 1-based |
| `page_size` | integer | yes | items per page; 20 is the agreed default |
| `total_pages` | integer ≥ 1 | yes | last page number; the UI stops the «حمّل المزيد» button here |
| `items` | NewsItem[] | yes | may be `[]`; newest first |

Ordering: items inside a page are newest-first by `published_at`, and page 1 is newer than page 2.
The UI also re-sorts defensively, so a small order slip is not fatal, but keep it right for the pipeline's own sanity.

Pagination is static: the UI loads page 1 on open and page *n+1* when the user taps «حمّل المزيد».
Search and filters run on the pages already loaded (the UI says so when more pages are unloaded), so keep `total_pages` small — 3 to 5 pages of fresh news is better than 20 pages of archive.

---

## 3. عنصر خبر (NewsItem)

```json
{
  "id": "man-city-rodri-injury-20261205",
  "kind": "news",
  "headline": "رودري يغيب عن مانشستر سيتي عدة أسابيع بسبب إصابة في الركبة",
  "summary": "النادي أكد الإصابة بعد الفحص، والجهاز الطبي بيحدد مدة الغياب.",
  "published_at": "2026-12-05T05:41:00Z",
  "updated_at": "2026-12-05T06:02:00Z",
  "is_breaking": true,
  "breaking_until": "2026-12-05T08:41:00Z",
  "competition": { "id": "eng.1", "name": "الدوري الإنجليزي الممتاز" },
  "teams": [
    { "id": "382", "name": "مانشستر سيتي", "name_en": "Manchester City" }
  ],
  "image": {
    "thumb": "news/images/man-city-rodri-480.webp",
    "hero": "news/images/man-city-rodri-960.webp",
    "width": 480,
    "height": 270,
    "caption": "رودري في تدريبات الفريق",
    "credit": "صورة: رويترز"
  },
  "source": { "name": "BBC Sport", "url": "https://www.bbc.com/sport/football/..." }
}
```

### 3.1 الحقول المشتركة (all items)

| Field | Type | Required | Rules the UI enforces |
| --- | --- | --- | --- |
| `id` | string | **yes** | `^[A-Za-z0-9_-]{4,64}$`, stable, unique across all pages. Same value as the article file name. Item is dropped if missing or malformed. |
| `kind` | `"news"` \| `"transfer"` | yes | anything else is treated as `"news"` |
| `headline` | string | **yes** | 8–200 chars after trimming; the UI drops shorter/empty items |
| `summary` | string | no | ≤ 300 chars, plain text (the UI truncates) |
| `published_at` | ISO 8601 UTC (`Z`) | **yes** | the real publish time of the source item. A future timestamp more than 1h ahead is dropped as bad data. |
| `updated_at` | ISO 8601 UTC | no | shown on the article page |
| `is_breaking` | boolean | no | default `false` |
| `breaking_until` | ISO 8601 UTC | no | default `published_at + 3h`. After it, the item stops showing «عاجل». Also: nothing older than 24h is ever shown as breaking. |
| `competition` | `{id,name}` \| `null` | recommended | `id` must be one of the app's competition ids (§4). `name` is the Arabic display name. |
| `teams` | `{id,name,name_en}[]` | recommended | max 4; `name` must be the **same Arabic name used in match lists** so favourite-team matching works (§5) |
| `image` | object \| `null` | recommended | §6 |
| `source` | `{name,url}` | **yes in practice** | `name` ≤ 80 chars; `url` must be `https://`. Every item needs a named source. The UI never displays the source name (George asked for it to be hidden); the article page links out to `url`. |
| `transfer` | object \| `null` | required when `kind="transfer"` | §3.2 |

Anything that fails validation is **dropped and logged to the console**, never guessed or repaired.
The UI does not invent a headline, a source, a team or a time.

### 3.2 الانتقالات (transfer object)

```json
"transfer": {
  "status": "official",
  "player": { "id": "p-12345", "name": "رودري" },
  "from_team": { "id": "382", "name": "مانشستر سيتي" },
  "to_team": { "id": "359", "name": "ريال مدريد" },
  "fee_text": "€70m",
  "type": "permanent"
}
```

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `status` | `"official"` \| `"rumour"` | **yes** | no other value is accepted; a transfer item without it is dropped |
| `player` | `{id?,name}` | **yes** | `name` ≤ 120 chars |
| `from_team` | `{id?,name}` \| `null` | yes (may be null for free agents) | |
| `to_team` | `{id?,name}` \| `null` | yes (may be null when the destination is unknown) | |
| `fee_text` | string | no | ≤ 60 chars, as reported (`€70m`, `صفقة تبادل`, `مجانًا`). Never compute or convert it. |
| `type` | `"permanent"` \| `"loan"` \| `"free"` \| `"undisclosed"` | no | shown as a small Arabic label: دائم / إعارة / مجاني / غير معلن. Any other value, or a missing one, shows «غير معلن»; the raw value is never printed |

**قاعدة الرسمي والشائعة (hard rule).** `official` only when a club, the league, or the player himself announced it, and the announcement is the source you cite. Anything reported by media or an agent without a club/league/player announcement is `rumour`. The UI renders the two differently (green «رسمي» badge vs dashed gold «شائعة» badge, plus a legend line), and it never upgrades a rumour on its own. If the sourcing can't tell, use `rumour`; never `official`.

---

## 4. ids البطولات (competition ids)

Reuse the ids the app already uses for matches, so news and matches point at the same thing:

`uefa.champions`, `uefa.europa`, `uefa.europa.conf`, `eng.1`, `esp.1`, `ita.1`, `ger.1`, `fra.1`, `tur.1`, `egy`, `egycup`, `egylc`, `egysuper`, `ksa.1`, `ksa.kings.cup`, `caf.champions`, `caf.confed`, `afc.champions`, `usa.1`, `fifa.worldq.caf`, `fifa.worldq.uefa`, `fifa.worldq.afc`, `fifa.worldq.conmebol`

The list lives in `live.js` (`window.KS_LIVE.COMPS`). For a competition outside that list, use a stable lowercase slug and the Arabic name; the UI filters by `id` and displays `name`.

## 5. ids الفرق وأسماء المفضلة (team ids and favourites)

- `teams[].id`: the same provider team id the scoreboards use when it is known (ESPN team id as a string, e.g. `"382"`). Otherwise a stable slug. Same team must always carry the same id.
- `teams[].name`: **the Arabic name exactly as it appears in match lists** (`مانشستر سيتي`, `الأهلي`, `ريال مدريد`). Favourite-team news matching is done on this name after normalisation (diacritics, أ/ا, ى/ي, ة/ه, punctuation, case), so a different spelling silently breaks «أخبار فرقك المفضلة».
- `teams[].name_en`: English name, used for search and for a second chance at favourite matching.

---

## 6. الصور (images)

The site has a strict Content-Security-Policy and hotlinks nothing. Images must be **downloaded and re-hosted** by the pipeline.

| Property | Value |
| --- | --- |
| Path | `news/images/<slug>.webp`, same origin, relative (no leading `/`, no `http`, no `..`) |
| Format | WebP (JPEG only if a source has nothing else) |
| `thumb` | 16:9, 480×270, ≤ 60 KB — feed cards and the breaking rail |
| `hero` | 16:9, 960×540, ≤ 160 KB — article page |
| `caption` | ≤ 200 chars, plain text |
| `credit` | ≤ 120 chars, the photo credit exactly as the source states it (`صورة: رويترز`) |

- An item without an image is fine: the UI shows a neutral ball placeholder, no broken image.
- Never point `image.*` at a remote URL: the UI rejects any path that is not under `news/images/` and falls back to the placeholder.
- Keep the rights clean: if a picture can't be re-hosted with credit, ship the item without an image.

---

## 7. صفحة الخبر (article object)

`news/articles/<id>.json`

```json
{
  "schema": "korastine.news.v1",
  "id": "man-city-rodri-injury-20261205",
  "headline": "رودري يغيب عن مانشستر سيتي عدة أسابيع بسبب إصابة في الركبة",
  "subhead": "النادي أكد الإصابة بعد الفحص الطبي",
  "published_at": "2026-12-05T05:41:00Z",
  "updated_at": "2026-12-05T06:02:00Z",
  "is_breaking": true,
  "competition": { "id": "eng.1", "name": "الدوري الإنجليزي الممتاز" },
  "teams": [{ "id": "382", "name": "مانشستر سيتي", "name_en": "Manchester City" }],
  "image": {
    "hero": "news/images/man-city-rodri-960.webp",
    "thumb": "news/images/man-city-rodri-480.webp",
    "caption": "رودري في تدريبات الفريق",
    "credit": "صورة: رويترز"
  },
  "source": { "name": "BBC Sport", "url": "https://www.bbc.com/sport/football/..." },
  "body": [
    { "type": "paragraph", "text": "..." },
    { "type": "heading", "text": "..." },
    { "type": "quote", "text": "...", "attribution": "..." },
    { "type": "list", "items": ["...", "..."] }
  ]
}
```

- `id`, `headline`, `published_at` follow the same rules as the feed item. If a field is missing in the article file, the UI falls back to the feed item's value for `headline`, `published_at`, `competition`, `teams`, `image`, `source` and `transfer`.
- `body` is an array of blocks, in order. Supported `type` values: `paragraph` (≤ 4000 chars), `heading` (≤ 200), `quote` (`text` + optional `attribution`), `list` (`items[]`, ≤ 30 strings). Unknown types are skipped. Plain text only — no HTML, no markdown; the UI inserts text, not markup.
- **Copyright:** `body` is a short summary written in the site's own Arabic, not a copy of the source article. The source link is always shown, labelled «اقرأ التفاصيل على المصدر»; the source name itself is not displayed. Keep it to 2–5 paragraphs.
- If the article file is missing (404) the UI shows the feed item's summary plus the source link and says the full text isn't available. It does not fail silently and does not fabricate a body.

---

## 8. سلوك الواجهة اللي لازم تعرفه (what the UI does with the data)

| Situation | UI behaviour |
| --- | --- |
| `news/feed/page-1.json` missing / network error | empty state: «مفيش مصدر أخبار متوصل بالموقع لحد دلوقتي» + retry. No fake content. |
| feed exists, `items: []` | «مفيش أخبار منشورة دلوقتي» |
| item fails validation | dropped + `console.warn` with the count |
| `is_breaking` past `breaking_until` or older than 24h | treated as normal news |
| filters / search return nothing | «مفيش نتايج مطابقة للفلتر ده» + clear-filters button |
| «المفضلة» with no favourite teams | «مفيش فرق في المفضلة لسه» + how to add them |
| more pages than loaded | «حمّل المزيد» button; search says it is searching loaded items only |
| article file missing | feed summary + source link + honest notice |
| offline / SW cache | the service worker serves the last cached feed copy; `generated_at` is shown as «آخر تحديث» so a stale copy is visibly stale |

---

## 9. حدود (limits the pipeline must respect)

- Max 20 items per page; `total_pages` ≤ 5 recommended (100 items).
- Max 4 teams per item, headline ≤ 200, summary ≤ 300, body ≤ 120 blocks.
- Every file ≤ 200 KB of JSON. Images per the §6 sizes.
- No HTML, no `<`, no markdown in any text field. Plain Arabic text.
- No duplicate `id` across pages. If a story is updated, keep the same `id` and bump `updated_at`.
- Times: always UTC with `Z`. Never local time, never a date without a time.

---

## 10. checklist قبل النشر (pipeline checklist)

- [ ] `news/feed/page-1.json` موجود و`total_pages` مطابق لعدد الملفات
- [ ] كل `id` فريد وليه `news/articles/<id>.json`
- [ ] كل `published_at` بتوقيت UTC و`Z`، ومش في المستقبل
- [ ] كل خبر ليه `source.name` و`source.url` (https)
- [ ] الانتقالات: `status` محدد من إعلان رسمي أو تقرير، ومفيش «official» من غير مصدر رسمي
- [ ] أسماء الفرق مطابقة لأسماء الماتشات بالعربي
- [ ] الصور محلية تحت `news/images/` بالمقاسات المطلوبة، ومعاها credit
- [ ] مفيش HTML ولا نص مكرر حرفيًا من المصدر في `body`
- [ ] `generated_at` محدّث مع كل بناء
