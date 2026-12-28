"""Photos d'ambiance du guide : versions légères et crédits.
Usage : python -I scripts/ambiance.py <dossier des originaux> <retenues.json> [credits.json]
Lit scripts/ambiance-legendes.json (clé -> [[id, légende]]) et écrit public/photos/a/, public/js/ambiance.js et public/data/ambiance.json.
Un 1 après la légende : la photo montre un lieu précis, elle n'illustre donc jamais la fiche d'un autre endroit.
Burst n'exige aucun crédit : la banque est nommée et le lien mène à la page de la photo.
Une photo sans auteur ni licence connus n'est jamais publiée."""
import json, pathlib, sys
from PIL import Image, ImageOps
R = pathlib.Path(__file__).resolve().parent.parent; sortie = R / 'public' / 'photos' / 'a'; sortie.mkdir(parents=True, exist_ok=True)
lire = lambda p: json.loads(pathlib.Path(p).read_text('utf8'))
choix, info, cr = lire(R / 'scripts' / 'ambiance-legendes.json'), {r['id']: r for r in lire(sys.argv[2])}, (lire(sys.argv[3]) if len(sys.argv) > 3 else {})
cles, fiches, lieux, manque, total = {}, {}, set(), [], 0
def ecrire(im, l, d, poids):
    i = im.copy(); i.thumbnail((l, l), Image.LANCZOS); q = 70
    while True:
        i.save(d, 'WEBP', quality=q, method=6)
        if d.stat().st_size < poids or q <= 40: return d.stat().st_size
        q -= 6
for k, l in choix.items():
    for id_, leg, *precis in l:
        if precis: lieux.add(id_)
        r = info[id_]; c = cr.get(r.get('f'), {}); auteur, lic = r.get('auteur') or c.get('a'), r.get('licence') or c.get('l')
        if r['banque'] == 'Burst': lic = lic
        if not auteur or not lic: manque.append(id_); continue
        cles.setdefault(k, []).append(id_); fiches[id_] = [leg, auteur.replace(' from New York City', ''), lic, r['page']]
        g, p = sortie / f'{id_}.webp', sortie / f'{id_}-s.webp'
        if not g.exists() or not p.exists():
            im = ImageOps.exif_transpose(Image.open(pathlib.Path(sys.argv[1]) / f'{id_}.jpg')).convert('RGB')
            if im.width < im.height:
                h = int(im.width * 1.15); y = int((im.height - h) * .55) if im.height > h else 0; im = im.crop((0, y, im.width, y + min(h, im.height)))
            ecrire(im, 960, g, 95_000); ecrire(im, 440, p, 26_000)
        total += g.stat().st_size + p.stat().st_size
for f in sortie.glob('*.webp'):
    if f.stem.removesuffix('-s') not in fiches: f.unlink()
(R / 'public/js/ambiance.js').write_text('// Écrit par scripts/ambiance.py. Photos d’ambiance libres de droits, par thème. Crédits dans data/ambiance.json.\nexport default ' + json.dumps(cles, separators=(',', ':')) + ';\nexport const LIEUX = new Set(' + json.dumps(sorted(lieux & set(fiches)), separators=(',', ':')) + ');\n', 'utf8')
(R / 'public/data/ambiance.json').write_text(json.dumps(fiches, ensure_ascii=False, separators=(',', ':')), 'utf8')
print(len(fiches), 'photos', total // 1024, 'Ko', 'sans crédit :', manque)
