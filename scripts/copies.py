"""Copies légères des vraies photos, servies par le guide : trois à cinq fois moins de données mobiles que l'original de Wikimedia.
Usage : python -I scripts/copies.py [secondes]. Reprend où il s'est arrêté. Lancer `node scripts/contenu.mjs` ensuite.
Deux tailles par photo : 960 px pour la fiche, 480 px pour les listes. L'auteur, la licence et le lien restent sous la photo."""
import concurrent.futures as cf, io, json, pathlib, re, sys, time, urllib.error, urllib.request
from PIL import Image, ImageOps
R = pathlib.Path(__file__).resolve().parent.parent; S = R / 'public' / 'photos' / 'l'; S.mkdir(parents=True, exist_ok=True)
fin = time.time() + int(sys.argv[1] if len(sys.argv) > 1 else 50)
def hache(s):  # La même empreinte que hache() dans public/js/geo.js.
    h = 5381
    for c in map(ord, s): h = ((h * 33) ^ c) & 0xFFFFFFFF
    n, o = h, ''
    while n: n, r = divmod(n, 36); o = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + o
    return o or '0'
D = R / 'public' / 'data'; lire = lambda n: json.loads((D / n).read_text('utf8')); c = lire('contenu.json')
urls = [p['url'] for l in lire('galeries.json').values() for p in l] + [x['photo']['url'] for k in ('activites', 'restos') for x in c[k] if x.get('photo')] + [p['url'] for p in c['photosPlages'].values() if p]
voulues = {hache(u): u for u in urls}
def ecrire(im, l, d, poids):
    i = im.copy(); i.thumbnail((l, l * 1.2), Image.LANCZOS); q = 72
    while True:
        i.save(d, 'WEBP', quality=q, method=6)
        if d.stat().st_size < poids or q <= 42: return
        q -= 6
def une(k):
    if time.time() > fin: return 0
    g, p = S / f'{k}.webp', S / f'{k}-s.webp'
    u = re.sub(r'/\d+px-', '/960px-', voulues[k])
    for essai in range(3):
        try: b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'guide-riviera-pwa/1.0'}), timeout=20).read(); break
        except urllib.error.HTTPError as e:
            if e.code != 429: print(e.code, u); return 0
            time.sleep(5 * (essai + 1))
        except Exception: time.sleep(2)
    else: return 0
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB'); ecrire(im, 960, g, 85_000); ecrire(im, 480, p, 26_000); time.sleep(.3); return 1
reste = [k for k in voulues if not (S / f'{k}-s.webp').exists()]
with cf.ThreadPoolExecutor(2) as ex: n = sum(ex.map(une, reste))
for f in S.glob('*.webp'):
    if f.stem.removesuffix('-s') not in voulues: f.unlink()
print(f'{n} copiées, {len(reste) - n} à faire, {len(voulues)} en tout, {sum(f.stat().st_size for f in S.glob("*.webp")) // 1024} Ko')
