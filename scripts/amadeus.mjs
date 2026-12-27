// Activités réservables d'Amadeus Travel Builder (produits recommandés). Facultatif : rien n'est appelé sans clé.
// La clé vient de l'environnement (secret GitHub) et ne doit jamais entrer dans public/.
import { REGIONS, distanceKm, regionDe } from '../public/js/geo.js';

export const DEVISE = 'CAD', RAYON = 25, PAR_REGION = 20;
export function requete(r) {
  return { maxRecommendations: PAR_REGION, recommendationFilters: { geoLocation: { latitude: r.lat, longitude: r.lon }, radius: RAYON, travelerType: 'family', tripContext: 'leisure', risk: 'safe', interests: ['kid-friendly', 'family with toddler', 'nature and animals', 'calm water and beaches'], currency: DEVISE } };
}
const web = (u) => { try { return new URL(u).protocol === 'https:' ? u : null; } catch { return null; } };
const nombre = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
// Ne garde que l'utile. Le numéro « id » change à chaque appel : seul productId identifie une activité.
export function compacter(p, r) {
  const lat = nombre(p?.geoLocation?.latitude), lon = nombre(p?.geoLocation?.longitude);
  if (!Number.isInteger(p?.productId) || !p.title || lat == null || lon == null || distanceKm({ lat, lon }, r) > RAYON * 2) return null;
  const note = nombre(p.rating), n = nombre(p.numberOfRatings), prix = nombre(p.minPrice);
  const o = { id: p.productId, nom: String(p.title).trim().slice(0, 160), lat, lon, region: regionDe({ lat, lon }) ?? r.nom };
  if (prix > 0 && String(p.priceCurrency).toUpperCase() === DEVISE) { o.prix = prix; if (p.pricingUnit === 'PER_PERSON') o.parPersonne = true; }
  if (p.duration) o.duree = String(p.duration).slice(0, 60);
  if (note != null && n > 0) { o.note = Math.round(note * 10) / 10; o.avis = n; }
  if (typeof p.isCancellable === 'boolean') o.annulable = p.isCancellable;
  if (p.bookingEngineName) o.vendeur = String(p.bookingEngineName).slice(0, 60);
  const lien = web(p.bookingUrl) ?? web(p.travelerUrl); if (lien) o.lien = lien;
  return o;
}
// Une région en panne garde ses anciennes activités, avec leur ancienne date.
export async function collecter({ cle, base = 'https://api.amadeus.com', ancien, maintenant, envoyer = fetch, regions = REGIONS }) {
  if (!cle) throw Object.assign(new Error('Aucune clé Amadeus'), { inactif: true });
  const liste = new Map(), echecs = [];
  for (const r of regions) {
    try {
      const rep = await envoyer(`${base.replace(/\/$/, '')}/recommendation/v1/products`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-API-Key': cle, 'Accept-Language': 'fr' }, body: JSON.stringify(requete(r)), signal: AbortSignal.timeout(30000) });
      if (!rep.ok) {
        const j = await rep.json().catch(() => ({})), code = String(j.errors?.[0]?.code ?? j.code ?? '');
        if (rep.status === 401 || code === '38187') throw Object.assign(new Error('Clé Amadeus refusée'), { fatal: true });
        if (rep.status === 429) throw Object.assign(new Error('Limite d’appels Amadeus atteinte'), { fatal: true });
        throw new Error(`HTTP ${rep.status} ${code}`.trim());
      }
      const j = await rep.json(); if (!Array.isArray(j)) throw new Error('réponse inattendue');
      for (const p of j) { const o = compacter(p, r); if (o && !liste.has(o.id)) liste.set(o.id, { ...o, vu: maintenant }); }
    } catch (e) {
      if (e.fatal) throw e;
      echecs.push(r.nom);
    }
  }
  if (echecs.length === regions.length) throw new Error('Amadeus ne répond pas');
  for (const o of ancien ?? []) if (echecs.includes(o.region) && !liste.has(o.id)) liste.set(o.id, o);
  return { liste: [...liste.values()], echecs };
}
