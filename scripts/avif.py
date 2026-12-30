"""Version AVIF des grandes photos d'accueil : moitié moins lourde, à l'œil identique. Le WebP reste pour les vieux téléphones.
Usage : python -I scripts/avif.py. À relancer après scripts/ambiance.py ou scripts/heros.py. Reprend où il s'est arrêté."""
import concurrent.futures as cf, pathlib
from PIL import Image
P = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'photos'
src = [f for f in [*P.glob('*.webp'), *(P / 'a').glob('*.webp')] if not f.stem.endswith('-s')]
def une(f):
    d = f.with_suffix('.avif')
    if not d.exists() or d.stat().st_mtime < f.stat().st_mtime: Image.open(f).convert('RGB').save(d, 'AVIF', quality=42, speed=4, max_threads=1)
    if d.stat().st_size > f.stat().st_size: d.write_bytes(b''); Image.open(f).convert('RGB').save(d, 'AVIF', quality=32, speed=4, max_threads=1)
    return f.stat().st_size, d.stat().st_size
if __name__ == '__main__':
    for d in [*P.glob('*.avif'), *(P / 'a').glob('*.avif')]:
        if not d.with_suffix('.webp').exists(): d.unlink()
    with cf.ThreadPoolExecutor(4) as ex: t = list(ex.map(une, src))
    print(f'{len(t)} photos, {sum(a for a, _ in t) // 1024} Ko en WebP, {sum(b for _, b in t) // 1024} Ko en AVIF')
