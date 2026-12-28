// Presse locale sur les sargasses : flux public de Bing Actualités (adresse directe des articles), sinon Google Actualités.
// Les titres sont traduits en français par MyMemory. Un titre non traduit garde « fr: null » : le téléphone réessaie, et l'original reste affiché.
export const RECHERCHES = ['sargazo Quintana Roo', 'sargazo Tulum', 'sargazo playas Yucatán', 'sargazo Cancún'];
const JOURS = 10;
export function lireFlux(xml, decoder, maintenant = Date.now(), jours = JOURS) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, i]) => {
    const brut = (b) => decoder(i.match(new RegExp(`<${b}[^>]*>([\\s\\S]*?)</${b}>`))?.[1] ?? '').trim(), lien = brut('link'), direct = lien.match(/[?&]url=([^&]+)/)?.[1];
    let titre = brut('title'), media = brut('source') || null; const url = direct ? decodeURIComponent(direct) : lien, date = new Date(brut('pubDate') || 0);
    if (media && titre.endsWith(` - ${media}`)) titre = titre.slice(0, -media.length - 3);
    try { media ||= new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
    return { titre, media, url, date: +date ? date.toISOString() : null, direct: !!direct };
  }).filter((a) => a?.titre && a.url.startsWith('https://') && a.date && maintenant - Date.parse(a.date) < jours * 864e5 && Date.parse(a.date) < maintenant + 36e5);
}
const cle = (t) => t.normalize('NFD').replace(/[^a-z0-9 ]/gi, '').toLowerCase().split(' ').filter((m) => m.length > 3);
// Deux titres qui partagent la plupart de leurs mots racontent la même nouvelle : on garde de préférence l'adresse directe, sinon la plus récente.
export function choisir(articles, max = 8) {
  const out = [];
  for (const a of [...articles].sort((x, y) => y.date.localeCompare(x.date))) {
    const m = cle(a.titre); if (!/sargaz/i.test(a.titre)) continue;
    const i = out.findIndex((b) => { const n = new Set(cle(b.titre)); return m.filter((x) => n.has(x)).length >= Math.min(m.length, n.size) * 0.7; });
    if (i < 0) out.push(a); else if (a.direct && !out[i].direct) out[i] = a;
  }
  return out.slice(0, max);
}
// Traduit seulement les titres nouveaux ; les autres reprennent leur traduction déjà faite.
export async function traduireTitres(articles, anciens = [], traduire) {
  const deja = new Map(anciens.filter((a) => a.fr).map((a) => [a.titre, a.fr]));
  for (const a of articles) { a.fr = deja.get(a.titre) ?? null; if (!a.fr) try { const t = await traduire(a.titre); if (t && t.trim().toLowerCase() !== a.titre.toLowerCase()) a.fr = t.trim(); } catch { /* sera repris au prochain passage */ } }
  return articles;
}
