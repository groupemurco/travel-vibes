// Photos choisies à l'œil pour chaque lieu : [catégorie Commons, titre du fichier, légende]. Lancer ce fichier après chaque changement.
// Il complète la photo déjà choisie d'une fiche (photos.json) et écrit scripts/galeries.json, avec auteur, licence et lien.
import fs from 'node:fs/promises';
const lire = async (n) => JSON.parse(await fs.readFile(new URL(n, import.meta.url), 'utf8'));
const choix = await lire('./galeries-choix.json'), C = await lire('./photos-commons.json'), contenu = await lire('../public/data/contenu.json'), sortie = {}, absents = [];
const R = await lire('./photos-recherche.json').catch(() => ({})); // Trouvées par nom, hors des catégories.
const parTitre = new Map([...Object.values(R), ...Object.values(C)].flat().map((p) => [p.t, p]));
const deja = (k) => { const [t, id] = k.split(':'); return (t === 'plage' ? contenu.photosPlages[id] : contenu[t === 'resto' ? 'restos' : 'activites'].find((x) => x.id === id)?.photo) ?? null; };
for (const [k, l] of Object.entries(choix)) {
  const out = []; const { premiere, photos } = Array.isArray(l) ? { photos: l } : l, a = deja(k);
  if (a && premiere !== false) out.push({ url: a.url, page: a.page, auteur: a.auteur, licence: a.licence, legende: premiere ?? a.legende ?? null, ...(a.date && { date: a.date }) });
  for (const [t, legende] of photos) { const p = parTitre.get(t); if (!p) { absents.push(`${k} ${t}`); continue; } if (out.some((q) => q.page === p.page)) continue; out.push({ url: p.url, page: p.page, auteur: p.auteur, licence: p.licence, legende, ...(/^(19|20)\d\d/.test(p.date ?? '') && { date: p.date }) }); }
  if (out.length) sortie[k] = out;
}
// Un auteur Flickr donné par son adresse s'affiche par son nom de compte. Le lien vers la page de la photo reste.
for (const p of Object.values(sortie).flat()) p.auteur = p.auteur.replace(/^https?:\/\/(?:www\.)?flickr\.com\/(?:photos|people)\/([^/]+)\/?$/, '$1, sur Flickr');
await fs.writeFile(new URL('./galeries.json', import.meta.url), JSON.stringify(sortie, null, 1));
console.log(Object.keys(sortie).length, 'galeries', Object.values(sortie).flat().length, 'photos', absents.length ? `ABSENTS : ${absents.join(' ; ')}` : '');
