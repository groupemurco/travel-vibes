// Estimation satellite des algues flottantes au large d'une plage, à partir de l'indice AFAI cumulé sur 7 jours.
// Seuils calés sur des dates connues de 2026 : 28 mai et 5 juillet (très chargé), 5 et 25 décembre (faible).
// Limites : fausses alertes possibles (20 janvier 2026), et le satellite voit la mer, pas le sable.
const KM_LAT = 110.57;
export const SEUIL_ALGUE = 0.001;
const versLeLarge = { est: (dy, dx) => dx > 0, ouest: (dy, dx) => dx < 0, nord: (dy) => dy > 0, sud: (dy) => dy < 0 };

export function indiceSargasses(grille, plage, { rayon = 35 } = {}) {
  const kx = 111.32 * Math.cos(plage.lat * Math.PI / 180);
  const cote = versLeLarge[plage.cote] ?? versLeLarge.est;
  let n = 0, algues = 0;
  for (const [la, lo, v] of grille) {
    const dy = (la - plage.lat) * KM_LAT, dx = (lo - plage.lon) * kx;
    if (!cote(dy, dx) || Math.hypot(dy, dx) > rayon) continue;
    n++; if (v > SEUIL_ALGUE) algues++;
  }
  if (n < 60) return { niveau: null, pixels: n };
  const part = algues / n;
  return { niveau: part < 0.03 ? 0 : part < 0.2 ? 1 : part < 0.5 ? 2 : 3, part: +(part * 100).toFixed(1), pixels: n };
}
