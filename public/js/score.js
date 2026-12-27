// Note d'une plage sur 100. Une donnée absente est retirée du calcul et signalée, jamais remplacée.
export const POIDS = { vagues: 30, sargasses: 25, enfant: 20, meteo: 15, services: 10 };
export const NIVEAUX = ['Aucune', 'Faible', 'Modérée', 'Élevée'];
const H = 3600e3, borne = (x) => Math.max(0, Math.min(1, x));

export function sargassesPour(plage, jour, { satellite, releves = [], observations = [], maintenant }) {
  if (plage.eau !== 'mer') return { niveau: 0, valeur: 'Sans objet (eau douce)', source: 'Nature du lieu', date: null, confiance: 'élevée', part: 1 };
  const age = (d) => maintenant - Date.parse(d);
  const obs = observations.filter((o) => o.plage === plage.id && age(o.date) >= 0 && age(o.date) < 24 * H).sort((a, b) => b.date.localeCompare(a.date))[0];
  const base = (niveau, part, o) => (jour > 2 ? null : { niveau, part, ...o, confiance: jour > 0 ? 'faible' : o.confiance });
  if (obs) return base(obs.niveau, [1, 0.85, 0.5, 0.1][obs.niveau], { valeur: NIVEAUX[obs.niveau], source: 'Ton observation sur place', date: obs.date, confiance: 'élevée' });
  const rel = releves.filter((o) => o.plage === plage.id && age(o.date) >= 0 && age(o.date) < 72 * H).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (rel) return base(rel.niveau, [1, 0.85, 0.5, 0.1][rel.niveau], { valeur: NIVEAUX[rel.niveau], source: rel.source, url: rel.url, date: rel.date, confiance: 'moyenne' });
  const s = satellite?.plages?.[plage.id];
  if (s?.niveau == null || age(satellite.image) > 96 * H) return null;
  return base(s.niveau, [0.9, 0.75, 0.5, 0.3][s.niveau], { valeur: `${NIVEAUX[s.niveau]} au large`, estimation: true, source: 'Estimation satellite NOAA et Université de Floride du Sud. Elle ne voit pas le sable.', url: satellite.url, date: satellite.image, confiance: 'faible' });
}

export function noter(plage, jour, ctx) {
  const { prevision: v, recu } = ctx;
  const lagune = plage.eau !== 'mer';
  const perime = recu && ctx.maintenant - Date.parse(recu) > 24 * H;
  const conf = perime ? 'faible' : jour > 3 ? 'faible' : 'moyenne';
  const c = {};
  const vague = lagune ? 0 : v?.vague == null ? null : v.vague * (1 - 0.8 * (plage.abri ?? 0));
  c.vagues = vague == null ? null : { part: borne(1 - (vague - 0.3) / 1.2), valeur: lagune ? 'Pas de vagues (lagune)' : `Vagues d’environ ${vague.toFixed(1).replace('.', ',')} m`, detail: lagune ? null : `${v.vague.toFixed(1).replace('.', ',')} m au large, ${plage.abri == null ? 'abri de la plage non évalué' : 'corrigé selon l’abri de la plage'}`, source: lagune ? 'Nature du lieu' : 'Open-Meteo Marine', url: 'https://open-meteo.com/', date: lagune ? null : recu, confiance: lagune ? 'élevée' : conf };
  c.sargasses = sargassesPour(plage, jour, ctx);
  c.enfant = plage.enfant == null ? null : { part: plage.enfant / 10, valeur: `${plage.enfant} sur 10`, source: 'Évaluation de l’application (profondeur, abri, accès)', date: null, confiance: 'moyenne' };
  const met = v && v.pluie != null && v.rafales != null;
  c.meteo = met ? { part: borne(1 - v.pluie / 100 * 0.6 - borne((v.rafales - 25) / 40) * 0.4), valeur: `Pluie ${v.pluie} %, rafales ${Math.round(v.rafales)} km/h`, source: 'Open-Meteo', url: 'https://open-meteo.com/', date: recu, confiance: conf } : null;
  const srv = [plage.toilettes, plage.restaurants, plage.chaises, plage.sauveteurs?.v ?? null].filter((x) => x !== null);
  c.services = srv.length ? { part: srv.filter(Boolean).length / Math.max(2, srv.length), valeur: `${srv.filter(Boolean).length} service${srv.filter(Boolean).length > 1 ? 's' : ''} confirmé${srv.filter(Boolean).length > 1 ? 's' : ''}`, source: 'Fiche de la plage', date: null, confiance: 'moyenne' } : null;

  let pts = 0, max = 0;
  for (const k in POIDS) if (c[k]) { c[k].points = Math.round(c[k].part * POIDS[k] * 10) / 10; c[k].max = POIDS[k]; pts += c[k].part * POIDS[k]; max += POIDS[k]; }
  const alertes = [];
  let plafond = 100;
  if (v?.code >= 95) { plafond = Math.min(plafond, 35); alertes.push('Orages prévus : rester hors de l’eau.'); }
  if (vague > 1.2) { plafond = Math.min(plafond, 45); alertes.push('Vagues trop fortes pour une jeune enfant.'); }
  if (v?.rafales > 55) { plafond = Math.min(plafond, 45); alertes.push('Rafales fortes.'); }
  if (c.sargasses?.niveau === 3 && !c.sargasses.estimation) { plafond = Math.min(plafond, 40); alertes.push('Beaucoup de sargasses signalées.'); }
  const impropre = plage.eauQualite?.v === false && ctx.maintenant - Date.parse(plage.eauQualite.date) < 120 * 24 * H;
  if (impropre) { plafond = Math.min(plafond, 15); alertes.push('Eau déclarée non apte à la baignade par les autorités sanitaires.'); }
  const assez = c.vagues && c.meteo && max >= 60;
  const baignade = impropre ? 'deconseillee' : vague == null || !met ? null : v.code >= 95 || vague > 1 ? 'deconseillee' : vague > 0.5 || v.rafales > 45 ? 'prudence' : 'favorable';
  return { note: assez ? Math.round(Math.min(plafond, pts / max * 100)) : null, couverture: max, composantes: c, alertes, baignade, vague };
}
export const classer = (plages, jour, ctxDe) => plages.map((p) => ({ plage: p, ...noter(p, jour, ctxDe(p)) })).sort((a, b) => (b.note ?? -1) - (a.note ?? -1));

// « Vaut le détour » : somme de preuves indépendantes, sans utiliser les étoiles Google.
export function detour(r) {
  const p = [];
  const m = { etoile: [55, 'Étoile Michelin 2026'], bib: [50, 'Bib Gourmand 2026 (qualité-prix)'], selection: [38, 'Sélection du Guide Michelin 2026'] }[r.michelin];
  if (m) p.push(m);
  r.guides.forEach((g, i) => p.push([[16, 12, 9, 7][i] ?? 4, `Recommandé par ${g.nom}`]));
  // Verdict de nos synthèses : il ne compte que si au moins deux sources indépendantes se recoupent.
  if (r.avis?.v === 'oui' && r.avis.n >= 2) p.push([r.avis.n >= 3 ? 14 : 9, `Recommandé par les visiteurs, ${r.avis.n} sources recoupées`]);
  if (r.table?.repas) p.push([4, 'Menu et prix lus']);
  if (r.enfant === 'oui') p.push([15, 'Simple avec de jeunes enfants']);
  if (r.prixNiveau && r.prixNiveau <= 2) p.push([8, 'Prix doux ou modérés']);
  if (r.vue) p.push([5, 'Vue sur l’eau']);
  if (r.horaires) p.push([5, 'Horaires trouvés']);
  return { note: Math.min(100, p.reduce((s, [n]) => s + n, 0)), preuves: p };
}
