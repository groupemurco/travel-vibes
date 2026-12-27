"""Copies légères des photos de plages pour l'écran d'accueil. L'auteur et la licence restent affichés dans la fiche.
Usage : python -I scripts/heros.py <dossier des originaux nommés par empreinte>. Largeur 800 px, WebP."""
import pathlib, sys
from PIL import Image, ImageOps
sortie = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'photos'; sortie.mkdir(exist_ok=True); total = 0
for f in sorted(pathlib.Path(sys.argv[1]).glob('*.jpg')):
    i = ImageOps.exif_transpose(Image.open(f)).convert('RGB'); i.thumbnail((800, 1000), Image.LANCZOS); d = sortie / f'{f.stem}.webp'
    q = 62
    while True:
        i.save(d, 'WEBP', quality=q, method=6)
        if d.stat().st_size < 70_000 or q <= 40: break
        q -= 6
    total += d.stat().st_size; print(d.name, i.size, d.stat().st_size // 1024, 'Ko')
print(total // 1024, 'Ko au total')
