// Ce que le guide couvre, et ce qui lui manque. Chaque destination est croisée avec chaque genre de sortie.
// Usage : node scripts/couverture.mjs           écrit public/data/couverture.json et affiche les prochains trous à combler
//         node scripts/couverture.mjs Mérida    affiche le détail d'une destination
// Une case ne dit jamais « il n'y a rien » : elle dit « le guide n'a encore rien vérifié ».
import fs from 'node:fs/promises';
import { REGIONS, regionDe } from '../public/js/geo.js';
const un = (...l) => (x) => l.some((t) => x.types?.includes(t)), cat = (...l) => (x) => l.includes(x.c);
// [nom, poids pour une famille, cible de fiches vérifiées, fiche vérifiée ?, lieu de la carte ?, bord de mer seulement ?]
export const GENRES = {
  plage: ['Plages', 3, 2, (x) => x.genre === 'plage', cat('plage'), true], cenote: ['Cénotes et lagunes', 2, 1, un('cenote'), cat('cenote')], enfants: ['Jeux et activités pour enfants', 3, 2, (x) => x.enfant?.v === 'oui' && !un('beachclub', 'massage', 'gym')(x) && !!x.types, cat('jeux', 'jeuxint', 'parctheme')],
  animaux: ['Animaux et nature', 3, 1, un('animaux'), cat('zoo', 'ferme')], eau: ['Piscines et parcs d’eau', 2, 1, (x) => un('parcaqua')(x) || !!x.club?.piscine, cat('eauparc', 'piscine')], club: ['Beach clubs', 2, 1, un('beachclub'), cat('club'), true],
  culture: ['Ruines, musées et culture', 2, 2, un('ruines', 'culture'), cat('musee', 'attraction')], atelier: ['Ateliers et cours', 2, 1, un('atelier'), cat('atelier')], nautique: ['Bateau et sports d’eau', 1, 1, un('nautique'), cat('nautique'), true],
  bienetre: ['Yoga, spas et massages', 1, 1, un('bienetre', 'yoga', 'massage'), cat('yoga', 'spa')], sport: ['Sport, padel et golf', 1, 1, un('sport', 'gym', 'padel', 'velo'), cat('gym', 'padel', 'tennis', 'golf', 'sport', 'velo')],
  soiree: ['Soirées et musique', 1, 1, un('soiree', 'musique', 'danse', 'coucher'), cat('bar', 'spectacle', 'cinema', 'danse')], pluie: ['Jours de pluie', 3, 1, (x) => x.pluie === true || un('pluie')(x), cat('musee', 'jeuxint', 'cinema', 'biblio')],
  table: ['Restaurants', 3, 3, (x) => x.genre === 'resto', cat('resto')], marche: ['Marchés et produits frais', 2, 1, null, cat('marche', 'fruiterie', 'bio')], fete: ['Fêtes et événements', 2, 2, (x) => x.genre === 'fete', () => false],
};
const TERRES = new Set(['Bacalar', 'Chetumal', 'Felipe Carrillo Puerto', 'Valladolid', 'Mérida', 'Izamal', 'Uxmal', 'Calakmul']);
const SANS = { cenote: new Set(['Isla Mujeres', 'Holbox']) };
// Les endroits où l'on passe le plus de temps d'abord. Le reste vaut 1.
// L’ordre voulu : la base d’abord, puis les villes voisines, puis les escales. Les autres régions comptent pour 1.
const POIDS = { Tulum: 5, Akumal: 4, 'Playa del Carmen': 3.5, Holbox: 3, Bacalar: 2.6, Mahahual: 2.6, Cozumel: 2.2, 'Isla Mujeres': 2.2, Cancún: 1.8, 'Puerto Morelos': 1.8, Valladolid: 1.4, Mérida: 1.4 };
export function couvrir({ activites, restos, plages, lieux, evenements }) {
  const fiches = [...activites.map((x) => ({ ...x, genre: 'activite' })), ...restos.map((x) => ({ ...x, types: null, genre: 'resto' })), ...plages.map((x) => ({ ...x, types: null, genre: 'plage', region: x.region ?? regionDe(x) })), ...evenements.map((x) => ({ genre: 'fete', region: x.region }))];
  const parVille = new Map(REGIONS.map((r) => [r.nom, { f: [], l: [] }])); for (const x of fiches) parVille.get(x.region)?.f.push(x); for (const l of lieux) parVille.get(regionDe({ lat: l.y, lon: l.x }))?.l.push(l);
  const villes = [], manques = [];
  for (const [nom, { f, l }] of parVille) {
    const cases = {}; let points = 0, sur = 0;
    for (const [k, [titre, poids, cible, fiche, carte, mer]] of Object.entries(GENRES)) {
      if (mer && TERRES.has(nom)) continue;
      // Un marché n'a pas besoin de fiche rédigée : son point sur la carte suffit pour y aller.
      if (SANS[k]?.has(nom)) continue;
      const surCarte = l.filter(carte), c = surCarte.length, v = fiche ? f.filter(fiche).length : c, part = Math.min(1, v / cible) || (c ? 0.25 : 0); cases[k] = [v, c]; points += part * poids; sur += poids;
      if (v >= cible) continue;
      // Une piste : un lieu de la carte avec un site officiel. C'est par là que commence la prochaine recherche.
      const pistes = surCarte.filter((x) => x.w && !/sans nom/.test(x.n)).slice(0, 3).map((x) => [x.n, x.w]);
      manques.push({ ville: nom, genre: k, titre, v, c, rang: +((1 - part) * poids * (POIDS[nom] ?? 1)).toFixed(2), ...(pistes.length ? { pistes } : {}) });
    }
    villes.push({ nom, note: Math.round((points / sur) * 100), fiches: f.length, lieux: l.length, cases });
  }
  return { note: Math.round(villes.reduce((s, x) => s + x.note, 0) / villes.length), villes, manques: manques.sort((a, b) => b.rang - a.rang || b.c - a.c) };
}
export async function mesurer(dossier = new URL('../public/data/', import.meta.url), maintenant = new Date().toISOString()) {
  const J = async (n) => JSON.parse(await fs.readFile(new URL(`${n}.json`, dossier), 'utf8')), [c, p, l, e, a, z] = await Promise.all(['contenu', 'plages', 'lieux', 'evenements', 'agenda', 'completes'].map((n) => J(n).catch(() => null)));
  const r = couvrir({ activites: c.activites, restos: c.restos, plages: p.plages, lieux: l.lieux, evenements: [...(e?.evenements ?? e?.liste ?? []), ...(a?.trouves ?? [])] });
  // Les trous partent en liste courte : le téléphone n'a pas besoin du reste.
  await fs.writeFile(new URL('couverture.json', dossier), JSON.stringify({ maj: maintenant, note: r.note, genres: Object.fromEntries(Object.entries(GENRES).map(([k, g]) => [k, g[0]])), villes: r.villes, manques: r.manques.slice(0, 40), file: (z?.file ?? []).slice(0, 8).map(({ cle, nom, manque }) => ({ cle, nom, manque })), reste: z?.reste ?? null }));
  return r;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const r = await mesurer(), v = process.argv[2];
  if (v) { const x = r.villes.find((y) => y.nom === v); for (const [k, [f, c]] of Object.entries(x?.cases ?? {})) console.log(`${GENRES[k][0].padEnd(34)} ${f} fiches, ${c} lieux sur la carte`); for (const m of r.manques.filter((y) => y.ville === v)) console.log(`À faire : ${m.titre}${m.pistes ? `. Pistes : ${m.pistes.map((q) => q.join(' ')).join(', ')}` : ''}`); }
  else { console.log(`Couverture moyenne ${r.note} %`); console.log(r.villes.map((x) => `${x.nom} ${x.note} %`).join(', ')); for (const m of r.manques.slice(0, 25)) console.log(`${m.rang} ${m.ville}, ${m.titre} : ${m.v} fiche, ${m.c} sur la carte${m.pistes ? `, ${m.pistes.map((q) => q[0]).join(' / ')}` : ''}`); }
}
