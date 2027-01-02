"""Generează dist/ cu adrese fără .html pentru GitHub Pages."""
import os, re, shutil, pathlib
CF = bool(os.environ.get("CF_PAGES"))  # setat automat de Cloudflare Pages
ROOT = pathlib.Path(__file__).parent; OUT = ROOT / "dist"
ROUTES = {"portofoliu": "portofoliu", "index": "feed", "admin": "admin", "studio": "studio", "chat": "chat", "grupuri": "grupuri", "calendar": "calendar", "settings": "setari", "inbox": "inbox", "profile": "profile", "saved": "saved", "files": "files", "post": "post", "download": "instalare", "termeni": "termeni", "apel": "apel", "raportare": "raportare", "forms": "forms", "indisponibil": "indisponibil"}
LINK = re.compile(r"(?<![\w.-])(?:\./)?(%s)\.html" % "|".join(ROUTES))
clean = lambda text: LINK.sub(lambda m: ROUTES[m[1]] + "/" if ROUTES[m[1]] else "./", text)
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT, OUT, ignore=shutil.ignore_patterns("dist", ".git", ".github", "build.py", "test_*.py", "__pycache__"))
for f in list(OUT.rglob("*.js")) + list(OUT.glob("*.json")) + [OUT / "indisponibil.html"]:
    f.write_text(clean(f.read_text("utf-8")), "utf-8")
for name, route in ROUTES.items():
    html = clean((ROOT / f"{name}.html").read_text("utf-8"))
    if route:
        html = html.replace("<head>", '<head>\n<base href="../">', 1)
        (OUT / route).mkdir(exist_ok=True)
    (OUT / route / "index.html").write_text(html, "utf-8")
    if CF and route:
        (OUT / f"{name}.html").unlink(missing_ok=True)
    if not CF:  # pe Cloudflare, x.html lângă x/index.html ar crea o buclă de redirecționare  # linkurile vechi și rădăcina trimit la ruta nouă
        (OUT / f"{name}.html").write_text(f'<!doctype html><html lang="ro"><meta charset="utf-8"><title>VicPort</title><link rel="canonical" href="https://victorrosca89.github.io/vicport/{route}/"><script>location.replace("{route}/"+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url={route}/"></noscript><a href="{route}/">Deschide VicPort</a></html>', "utf-8")
(OUT / ".nojekyll").touch()
# rădăcina site-ului deschide noul portofoliu (feedul clasic rămâne la feed/)
(OUT / "index.html").write_text('<!doctype html><html lang="ro"><meta charset="utf-8"><title>VicPort</title><link rel="canonical" href="https://victorrosca89.github.io/vicport/portofoliu/"><script>location.replace("portofoliu/"+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url=portofoliu/"></noscript><a href="portofoliu/">Deschide VicPort</a></html>', "utf-8")
# pagina Despre a fost unită cu Portofoliu: adresele vechi trimit acolo
(OUT / "about").mkdir(exist_ok=True)
for old, target in (("despre.html", "portofoliu/"), ("about/index.html", "../portofoliu/")):
    (OUT / old).write_text(f'<!doctype html><meta charset="utf-8"><title>VicPort</title><meta http-equiv="refresh" content="0;url={target}">', "utf-8")

# pe alt domeniu: SITE_URL=https://nume.pages.dev înlocuiește adresa GitHub Pages
SITE = os.environ.get("SITE_URL", "").rstrip("/")
if SITE:
    for f in OUT.rglob("*"):
        if f.suffix in (".html", ".js", ".json", ".xml", ".txt"):
            t = f.read_bytes()
            f.write_bytes(t.replace(b"https://victorrosca89.github.io/vicport", SITE.encode()))
