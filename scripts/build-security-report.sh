#!/bin/sh
# Rebuild the Arabic PDF report from the markdown source.
# Requires: pandoc, google-chrome (or chromium), and an Arabic font.
#   sh scripts/build-security-report.sh [output.pdf]
set -e
SRC="docs/security/SECURITY-AUDIT-2026-12-05.md"
OUT="${1:-KORASTINE-security-report.pdf}"
TMP="$(mktemp -d)"

pandoc -f gfm+pipe_tables -t html5 "$SRC" -o "$TMP/body.html"

cat > "$TMP/style.css" <<'CSS'
@page { size: A5; margin: 11mm 10mm; }
html,body{direction:rtl}
body{font-family:"Noto Kufi Arabic","DejaVu Sans",sans-serif;font-size:9.4pt;line-height:1.72;color:#16181d}
h1{font-size:16pt;line-height:1.5;margin:0 0 8pt;color:#0b2b4a;border-bottom:2px solid #0b2b4a;padding-bottom:5pt}
h2{font-size:12pt;margin:14pt 0 5pt;color:#0b2b4a;break-after:avoid}
h3{font-size:10.2pt;margin:10pt 0 3pt;color:#14486f;break-after:avoid}
p,li{text-align:right}
table{border-collapse:collapse;width:100%;font-size:8pt;margin:5pt 0 8pt;break-inside:avoid}
th,td{border:1px solid #c9d3de;padding:3pt 4pt;text-align:right;vertical-align:top}
th{background:#eef3f8;font-weight:700}
code{font-family:"DejaVu Sans Mono",monospace;font-size:7.4pt;direction:ltr;unicode-bidi:embed;background:#f4f6f9;padding:0 2px;border-radius:2px}
pre{background:#f4f6f9;border:1px solid #dde4ec;border-radius:4px;padding:6pt;direction:ltr;text-align:left;break-inside:avoid;font-size:7.4pt;white-space:pre-wrap}
pre code{background:none;padding:0}
ul,ol{padding-right:14pt;padding-left:0}
blockquote{border-right:3px solid #9db4c9;margin:6pt 0;padding:2pt 8pt 2pt 0;color:#3a4653;background:#f7f9fb}
a{color:#14486f;text-decoration:none;word-break:break-all}
hr{border:none;border-top:1px solid #dde4ec;margin:10pt 0}
strong{color:#0b2b4a}
CSS

{
  printf "<!doctype html><html lang='ar' dir='rtl'><head><meta charset='utf-8'>"
  printf "<title>KORASTINE — تقرير المراجعة الأمنية</title>"
  printf "<style>"; cat "$TMP/style.css"; printf "</style></head><body>"
  cat "$TMP/body.html"
  printf "</body></html>"
} > "$TMP/report.html"

google-chrome --headless --disable-gpu --no-sandbox --no-pdf-header-footer \
  --print-to-pdf="$OUT" "file://$TMP/report.html" 2>/dev/null || \
  chromium --headless --disable-gpu --no-sandbox --no-pdf-header-footer \
    --print-to-pdf="$OUT" "file://$TMP/report.html"

echo "wrote $OUT"
