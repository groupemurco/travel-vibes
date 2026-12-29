// Le mot du matin, par région : meilleure plage, événements et bons plans du jour. Fichier public, le même pour tous.
// Le téléphone n'y lit que sa région. Rien n'est envoyé, aucun serveur d'avis n'est nécessaire.
import fs from 'node:fs/promises';
const lire = (u) => fs.readFile(new URL(`../public/${u}`, import.meta.url), 'utf8').then(JSON.parse), avant = globalThis.fetch;
globalThis.fetch = async (u) => ({ ok: true, json: () => lire(u) });
await import('../public/js/vues.js'); // En premier : les écrans s'importent l'un l'autre.
const { chargerBase, chargerReste, D, isoJour } = await import('../public/js/donnees.js'), { classement, reindexer } = await import('../public/js/etat.js'), { aVenir, plansAVenir } = await import('../public/js/agenda.js'), { REGIONS, distanceKm, trajet } = await import('../public/js/geo.js');
await chargerBase(); await chargerReste(); globalThis.fetch = avant; reindexer();
const s = (n) => (n > 1 ? 's' : ''), jours = {};
export function mot({ plage, evts, plans }) {
  if (!plage && !evts && !plans) return null;
  const k = plage?.composantes, suite = [evts && `${evts} événement${s(evts)}`, plans && `${plans} bon${s(plans)} plan${s(plans)}`].filter(Boolean).join(' et ');
  return { titre: plage ? `${plage.note >= 86 && plage.baignade === 'favorable' ? 'Belle mer à' : 'Plage du jour :'} ${plage.plage.nom}, ${plage.note} sur 100` : 'Ta journée dans la région', texte: [plage && `${k.vagues.valeur}, sargasses : ${k.sargasses ? k.sargasses.valeur.toLowerCase() : 'non vérifié'}.`, suite && `${suite} aujourd’hui près de toi.`].filter(Boolean).join(' '), ...(plage && { cle: `plage:${plage.plage.id}` }) };
}
for (const j of [0, 1]) {
  const iso = isoJour(j), a = aVenir(D.evenements ?? {}, D.agenda?.etats, iso, 1, D.agenda?.trouves), auj = [...a.semaine, ...a.fetes].filter((e) => e.date === iso && e.famille !== false && e.lat != null), pl = plansAVenir(D.evenements ?? {}, D.agenda?.etats, iso, 0).filter((e) => e.date === iso && e.famille !== false && e.lat != null);
  jours[iso] = Object.fromEntries(REGIONS.map((r) => {
    const plage = classement(j).find((c) => { if (c.note == null || c.note < 60 || c.baignade === 'deconseillee') return false; const t = trajet(r, c.plage); return !t.traversier && t.auto <= 60; }), pres = (e) => distanceKm(r, e) <= 40;
    return [r.nom, mot({ plage, evts: auj.filter(pres).length, plans: pl.filter(pres).length })];
  }).filter(([, x]) => x));
}
await fs.writeFile(new URL('../public/data/matin.json', import.meta.url), `${JSON.stringify({ maj: new Date().toISOString(), jours })}\n`);
console.log('matin', Object.entries(jours).map(([d, x]) => `${d} : ${Object.keys(x).length} régions`).join(', '), JSON.stringify(Object.values(jours)[0].Tulum));
