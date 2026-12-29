// Âge des données, en clair. Partagé par l'application et par la surveillance hébergée. Délais en heures avant qu'une donnée soit « en retard ».
const J = 30, S = 9 * 24; // Collecte quatre fois par jour, ou chaque lundi, avec une marge pour les retards de l'hébergeur.
export const DELAIS = { sargasses: J, avis: J, nouvelles: J, evenements: J, cyclones: J, taux: J, meteo: J, traductions: 54, lieux: S, villes: S, liens: S, michelin: S, decouvertes: S, fiches: S, syntheses: S, reperage: S };
export const NOMS = { sargasses: 'Satellite sargasses', nouvelles: 'Presse locale', evenements: 'Événements', cyclones: 'Cyclones', avis: 'Avis du Canada', taux: 'Taux de change', meteo: 'Météo de secours', traductions: 'Traductions', lieux: 'Commerces et lieux', fiches: 'Prix et horaires', syntheses: 'Sources des avis et des prix', reperage: 'Tables et sorties repérées', decouvertes: 'Découvertes', michelin: 'Étoiles Michelin', liens: 'Liens officiels', villes: 'Villes et villages', reservables: 'Activités à réserver' };
export function etatSource(n, s, t = Date.now()) {
  if (s?.inactif) return 'inactif'; if (!s?.reussite) return 'jamais';
  if (DELAIS[n] && t - Date.parse(s.reussite) > DELAIS[n] * 36e5) return 'retard';
  return s.ok ? 'bon' : 'echec';
}
// Bilan d'ensemble : « arret » veut dire que le service hébergé ne passe plus du tout, pas seulement qu'une source boude.
export function bilan(statut = {}, t = Date.now()) {
  const l = Object.keys(DELAIS).map((n) => ({ n, etat: etatSource(n, statut[n], t) })), essais = Object.values(statut).map((s) => Date.parse(s.essai)).filter(Number.isFinite), passage = essais.length ? Math.max(...essais) : null;
  const retard = l.filter((x) => ['retard', 'jamais'].includes(x.etat)).map((x) => x.n), echec = l.filter((x) => x.etat === 'echec').map((x) => x.n);
  return { passage: passage && new Date(passage).toISOString(), retard, echec, etat: !passage || t - passage > J * 36e5 ? 'arret' : retard.length ? 'retard' : echec.length ? 'echec' : 'bon' };
}
