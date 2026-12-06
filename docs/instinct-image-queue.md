# KORASTINE / Instinct image handoff (v1)
 
Read `main:news/image-queue.json` every five minutes. If absent, empty, or no pending entries, exit. Do not alter main, the queue, article files, workflows, or credits. Never use secrets or a database for this handoff.

Only process pending requests (a rejected request may be retried once with a different, improved image; do not retry failed requests automatically). Use the exact id and fingerprint. Search for a current real photograph first; send its direct original URL, author, date, evidence of license/permission and context in the audit report, not as a generated submission. A real image must pass editorial review before incorporation. Do not download or republish unlicensed agency images.

For generated illustrations commit only these two paths to **instinct/news-image-submissions**:
- instinct/submissions/ARTICLE_ID.webp (max 4 MB; landscape image; at least 400 x 300, preferably 1200 x 675; no fake logos/text, no misleading documentary event, no identifiable face under the current visual review contract).
- instinct/submissions/ARTICLE_ID.json:
```json
{"id":"ARTICLE_ID","fingerprint":"COPY_FROM_QUEUE","status":"ready","type":"ai_illustration","provider":"instinct","sha256":"SHA256_OF_EXACT_WEBP_BYTES"}
```
Push the two files in one commit. Do not overwrite a ready submission with the same fingerprint. A failure is a manifest containing id, fingerprint, status=failed; no fabricated photo. For a changed fingerprint only, a new submission may replace old files. The trusted publisher fetches blobs, never executes submission code, verifies the hash and article identity, reviews the image with Gemini and builds 480/960 WebP. AI labels are assigned by the publisher. The submission is not a publication. Real photos always win.

Pending, rejected and failed requests reserve the first two hours for Instinct; after the deadline the existing FLUX worker may attempt a fallback. Instinct must not generate expired requests. The publisher removes requests with accepted images and invalidates stale fingerprints. The 5-minute polling cadence is Instinct's own responsibility; publisher cadence is GitHub's existing 30-minute schedule, subject to delays. No new paid services are authorized. Confirm quota before unattended polling/generation.

Initial rollout only handles missing images. The separate read-only audit of older real images should report dated/mismatched/rights-uncertain pictures for review, not replace them blindly.
