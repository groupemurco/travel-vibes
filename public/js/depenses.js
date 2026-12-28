// Dépenses réelles du voyage. Le taux du jour est gardé avec chaque dépense : un total passé ne bouge plus.
export const POSTES = { repas: 'Repas', sorties: 'Sorties', epicerie: 'Épicerie', transport: 'Transport', logement: 'Logement', autre: 'Autre' };
export function depense({ id, date, montant, devise, poste, note }, taux) {
  const m = Math.round(+String(montant).replace(/\s/g, '').replace(',', '.') * 100) / 100;
  if (!(m > 0) || m > 1e7 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { id, date, montant: m, devise: devise === 'CAD' ? 'CAD' : 'MXN', taux: taux > 0 ? taux : null, poste: POSTES[poste] ? poste : 'autre', note: String(note ?? '').trim().slice(0, 80) };
}
export const enMxn = (d, secours) => (d.devise === 'MXN' ? d.montant : (d.taux ?? secours) ? d.montant * (d.taux ?? secours) : null);
export const enCad = (d, secours) => (d.devise === 'CAD' ? d.montant : (d.taux ?? secours) ? d.montant / (d.taux ?? secours) : null);
export function bilanDepenses(l, secours) {
  const postes = {}, jours = new Set(l.map((d) => d.date)); let mxn = 0, cad = 0, sans = 0;
  for (const d of l) { const m = enMxn(d, secours), c = enCad(d, secours); if (m == null || c == null) { sans++; continue; } mxn += m; cad += c; postes[d.poste] = (postes[d.poste] ?? 0) + m; }
  return { mxn, cad, sans, jours: jours.size, postes: Object.entries(postes).sort((a, b) => b[1] - a[1]) };
}
// Une sauvegarde relue peut être abîmée ou modifiée.
export const relireDepenses = (l) => (Array.isArray(l) ? l : []).map((d) => (d && typeof d.id === 'string' && typeof d.date === 'string' ? depense(d, +d.taux) : null)).filter(Boolean);
