// Calcule la version de l'application et la liste des fichiers gardés hors ligne.
import fs from 'node:fs/promises'; import { createHash } from 'node:crypto'; import path from 'node:path';
import { DEFAUT, photoDuJour } from './ouverture.mjs';
const base = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../public')), h = createHash('sha256');
const l = (await fs.readdir(base, { recursive: true, withFileTypes: true })).filter((d) => d.isFile()).map((d) => path.relative(base, path.join(d.parentPath, d.name)).replaceAll('\\', '/')).filter((f) => !/^(data\/|apercus\/|photos\/|sw\.js$|vendor\/LICENSE|_)/.test(f)).sort();
// Tout ce que le premier écran utilise est annoncé d'un coup, au lieu d'être découvert un fichier après l'autre.
const vus = new Set(), suivre = async (f) => { if (vus.has(f)) return; vus.add(f); for (const [, d] of (await fs.readFile(path.join(base, 'js', f), 'utf8')).matchAll(/^import [^;]*?from '\.\/([\w-]+\.js)'/gm)) await suivre(d); };
await suivre('app.js');
// La photo du jour part avec la page. Elle change avec la météo : elle ne compte pas comme une nouvelle version.
const OUVERTURE = /(<link rel="preload" href="|<source srcset="|<img class="fond" src=")photos\/[^"]+\.(webp|avif)"/g, photo = process.argv[2] ? DEFAUT : await photoDuJour();
const premier = (await fs.readFile(path.join(base, 'js/donnees.js'), 'utf8')).match(/PREMIER = \[([^\]]+)\]/)[1].match(/[\w-]+/g), page = path.join(base, 'index.html');
const liens = [...[...vus].map((f) => `<link rel="modulepreload" href="js/${f}"${f === 'app.js' ? '' : ' fetchpriority="low"'}>`), ...premier.map((n) => `<link rel="preload" href="data/${n}.json" as="fetch" crossorigin fetchpriority="low">`)].join('\n');
// La feuille de style voyage dans la page : l'écran s'affiche sans attendre un autre fichier. On modifie toujours css/app.css.
const style = (await fs.readFile(path.join(base, 'css/app.css'), 'utf8')).replaceAll('url(../', 'url(').trim();
await fs.writeFile(page, (await fs.readFile(page, 'utf8')).replace(/<!-- premier -->[^]*<!-- \/premier -->/, `<!-- premier -->\n${liens}\n<!-- /premier -->`).replace(/<!-- style -->[^]*<!-- \/style -->/, () => `<!-- style --><style>${style}</style><!-- /style -->`).replace(OUVERTURE, (_, a, ext) => `${a}${photo.replace('.webp', `.${ext}`)}"`));
const m = await fs.readFile(new URL('./sw.modele.js', import.meta.url), 'utf8'); h.update(m);
for (const f of l) h.update(f).update(f === 'index.html' ? (await fs.readFile(path.join(base, f), 'utf8')).replace(OUVERTURE, '') : await fs.readFile(path.join(base, f)));
const v = h.digest('hex').slice(0, 10);
await fs.writeFile(path.join(base, 'sw.js'), m.replace('__VERSION__', v).replace('__FICHIERS__', JSON.stringify(['./', ...l.filter((f) => f !== 'index.html')])));
// La date ne change qu'avec le code : une simple mise à jour des données ne la touche pas.
const fv = path.join(base, 'data/version.json'), avant = await fs.readFile(fv, 'utf8').then(JSON.parse).catch(() => null);
if (avant?.v !== v) await fs.writeFile(fv, `${JSON.stringify({ v, date: new Date().toISOString() })}\n`);
console.log('version', v, l.length, 'fichiers');
