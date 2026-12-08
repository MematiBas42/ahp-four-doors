#!/usr/bin/env python3
"""Bundle a deck (index.html + engine/scenes + assets/) into ONE offline HTML file.

usage: python3 -I tools/bundle.py <deck_root> <out.html>

- <script src> and <link rel=stylesheet> are inlined (CDN scripts such as GSAP are downloaded at build time).
- Every file under assets/ that is referenced is embedded once as a data URI:
    * CSS url(...) references (also inside JS strings) -> var(--aN), defined once in :root
    * other literal 'assets/...' strings -> the data URI
    * template literals with ${...} that contain assets/ -> __A(`...`) runtime lookup
  fetch() is shimmed so fetch(__A(...)) works from file:// (data: URLs are fetchable).
- presenter.html (if present) is embedded; window.open('presenter.html', ...) opens it from memory,
  and BroadcastChannel is replaced by a window.postMessage bridge when running from file://.
"""
import base64, json, mimetypes, re, sys, urllib.request
from pathlib import Path

root = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2])
MIME = {'.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg',
        '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav'}

def data_uri(p: Path) -> str:
    mt = MIME.get(p.suffix.lower()) or mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
    return f'data:{mt};base64,' + base64.b64encode(p.read_bytes()).decode()

html = (root / 'index.html').read_text()
sources = []          # (kind, text)

def read_rel(rel):
    if rel.startswith(('http://', 'https://')):   # CDN scripts (GSAP) are fetched at build time and inlined
        with urllib.request.urlopen(rel, timeout=60) as r:
            return r.read().decode('utf-8')
    return (root / rel).read_text()

# collect all code to scan for asset references
def inline_css(m):
    return '<style>\n' + read_rel(m.group(1)).replace('../assets/', 'assets/') + '\n</style>'
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_css, html)
def inline_js(m):
    return '<script>\n' + read_rel(m.group(1)).replace('</script', '<\\/script') + '\n</script>'
html = re.sub(r'<script src="([^"]+)"[^>]*></script>', inline_js, html)

# dynamic template paths -> __A(`...`)
html = re.sub(r'`(assets/[^`]*\$\{[^`]*)`', r'__A(`\1`)', html)

# static asset references
used = sorted(set(re.findall(r'assets/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+', html)))
cssvars, k = {}, 0
for rel in used:
    p = root / rel
    if not p.is_file():
        continue
    k += 1
    cssvars[rel] = f'--a{k}'
uri = {rel: data_uri(root / rel) for rel in cssvars}
for rel, var in cssvars.items():
    # CSS variables are not allowed inside @font-face descriptors: fonts get the data URI directly
    rep = f'url("{uri[rel]}")' if Path(rel).suffix.lower() in ('.ttf', '.otf', '.woff', '.woff2') else f'var({var})'
    html = re.sub(r"url\(\s*['\"]?" + re.escape(rel) + r"['\"]?\s*\)", lambda m, rep=rep: rep, html)
for rel in cssvars:  # remaining literal mentions (img src attributes, svg href) -> data URI
    html = re.sub(r"(['\"])" + re.escape(rel) + r"\1", lambda m: m.group(1) + uri[rel] + m.group(1), html)

# runtime map for dynamic paths: every file under assets/ matched by any __A template prefix
dyn = {}
for tpl in re.findall(r'__A\(`(assets/[^`$]*)', html):
    base = root / tpl
    d = base if base.is_dir() else base.parent
    for f in d.rglob('*'):
        if f.is_file() and f.suffix.lower() in MIME and 'raw' not in f.relative_to(root).parts:  # raw/ = unprocessed sources
            dyn[str(f.relative_to(root))] = uri.get(str(f.relative_to(root))) or data_uri(f)

root_vars = ':root{' + ''.join(f'{v}:url("{uri[r]}");' for r, v in cssvars.items() if Path(r).suffix.lower() not in ('.ttf', '.otf', '.woff', '.woff2')) + '}'
presenter = (root / 'presenter.html').read_text() if (root / 'presenter.html').is_file() else ''
shim = """<script>
window.__ASSETS = %s;
window.__A = (p) => window.__ASSETS[p] || p;
(() => {
  const local = location.protocol === 'file:' || location.protocol === 'about:';
  if (local) {   // BroadcastChannel does not connect file:// windows: bridge over postMessage
    window.BroadcastChannel = class { constructor() { this.onmessage = null;
        addEventListener('message', (e) => { if (e.data && e.data.__bc && this.onmessage) this.onmessage({ data: e.data.__bc }); }); }
      postMessage(m) { const t = window.opener || window.__presenterWin; if (t && !t.closed) t.postMessage({ __bc: m }, '*'); } };
  }
  const PRES = %s;
  window.__openPresenter = (name, feat) => {
    const w = window.open('', name, feat); if (!w) return null; window.__presenterWin = w;
    // PRES is our own authored presenter.html read at build time (no user input): document.write into our own popup is safe
    w.document.open(); w.document.write(PRES.replace('<script>', '<script>' + 'window.BroadcastChannel=' + window.BroadcastChannel.toString() + ';')); w.document.close(); return w;
  };
})();
</script>
<style>%s</style>
""" % (json.dumps(dyn), json.dumps(presenter).replace('</', '<\\/'), root_vars)  # "</script>" inside a JS string would close the tag
html = re.sub(r"window\.open\('presenter\.html',", 'window.__openPresenter(', html)
html = html.replace('</head>', shim + '</head>', 1) if '</head>' in html else shim + html

left = sorted(set(re.findall(r'(?<![-\w])assets/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+', html)) - set(dyn))
out.write_text(html)
print(f'wrote {out} {out.stat().st_size/1e6:.1f} MB; static assets {len(cssvars)}, dynamic {len(dyn)}; unresolved {left}')
