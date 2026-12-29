// Contrôle hebdomadaire des synthèses. Il relit chaque page citée et vérifie que les montants y figurent encore.
// Il ne réécrit jamais un avis ni un prix : il confirme, il met en doute, ou il dit qu'il n'a pas pu lire.
import { texte, montantPresent } from './enrichir.mjs';
const UA = 'guide-riviera-pwa/1.0';
// Montants cités par une synthèse : ceux de la note de prix, puis ceux des frais. Les années et les âges ne sont pas des prix.
export function montants(x) {
  const note = x.tn ?? x.rn, l = [], srcs = (p) => p?.s ?? [];
  const nus = (note?.t.replace(/[\u00a0\u202f]/g, ' ').replace(/(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|de|à|du) 20\d\d/g, ' ').match(/\d{1,3}(?: \d{3})+|\d{2,4}/g) ?? []).map((n) => +n.replace(/ /g, '')).filter((n) => n >= 20 && !(n >= 2009 && n <= 2030));
  for (const n of nus) l.push({ n, s: srcs(note) });
  if (!nus.length) for (const n of [...(x.t?.a ?? []), x.t?.e, ...(x.r?.a ?? [])].filter(Boolean)) l.push({ n, s: srcs(note) });
  for (const e of x.x ?? []) for (const n of [e.a, e.b]) if (n) l.push({ n, s: e.s });
  return [...new Map(l.map((m) => [`${m.n}|${m.s}`, m])).values()];
}
// Une page illisible ne prouve rien : on garde l'ancien état. Un montant n'est « absent » que si toutes ses pages ont été lues.
export function juger(x, pages, ancien, maintenant) {
  const ms = montants(x), lues = x.src.filter((s) => pages[s.u]?.t).length, mortes = x.src.filter((s) => pages[s.u]?.mort).map((s) => s.u);
  let vus = 0, absents = [];
  for (const m of ms) {
    const p = m.s.map((i) => pages[x.src[i].u]);
    if (p.some((q) => q?.t && montantPresent(q.t, m.n))) vus++; else if (p.length && p.every((q) => q?.t)) absents.push(m.n);
  }
  const etat = !ms.length ? 'sans' : absents.length ? 'doute' : vus ? 'vu' : ancien?.etat ?? 'illisible';
  return { etat, date: ['vu', 'doute'].includes(etat) && (absents.length || vus) ? maintenant : ancien?.date ?? null, lues, total: x.src.length, ...(ms.length && { vus, sur: ms.length }), ...(absents.length && { absents }), ...(mortes.length && { mortes }) };
}
// Une carte a beaucoup de prix : quelques-uns qui bougent mettent toute la carte en doute, dès que ses pages ont été lues.
export function jugerCarte(c, pages, ancien, maintenant) {
  const l = c.pages.map((u) => pages[u]).filter((p) => p?.t), prix = [...new Set(c.s.flatMap((s) => s.l.flatMap((x) => x.p)))], vus = prix.filter((n) => l.some((p) => montantPresent(p.t, n)));
  if (l.length < c.pages.length) return { etat: 'illisible', date: null, ...ancien, essai: maintenant };
  // Certaines pages chargent une partie du menu plus tard : on compare avec ce que le robot avait déjà vu, pas avec toute la carte.
  const repere = ancien?.liste ?? null, perdus = (repere ?? prix).filter((n) => !vus.includes(n)).length, ok = repere ? perdus <= Math.max(1, repere.length * 0.1) : vus.length >= prix.length * 0.6;
  return ok ? { etat: 'vu', date: maintenant, liste: vus, sur: prix.length } : { etat: 'doute', date: ancien?.etat === 'doute' ? ancien.date : maintenant, ...(repere && { liste: repere }), sur: prix.length };
}
// Un menu officiel sans prix : le robot retient les plats qu'il sait lire sur la page, retire ceux qui disparaissent et relève les prix si le restaurant se met à les afficher.
const lisse = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&#8217;|&rsquo;|[’‘`´]/g, "'").replace(/&nbsp;|&amp;/g, ' ').replace(/\s+/g, ' ').toLowerCase();
export function prixDuMenu(t, noms) {
  if (/\busd\b|us\$/.test(t)) return {};
  const ou = noms.map((n) => [n, t.indexOf(lisse(n))]).filter(([, i]) => i >= 0), r = {};
  for (const [n, i] of ou) { const d = i + lisse(n).length, fin = Math.min(d + 140, ...ou.map(([, j]) => j).filter((j) => j >= d)), m = t.slice(d, fin).match(/\$\s?(\d{1,2}[ ,]?\d{3}|\d{2,3})(?!\d)|(?<!\d)(\d{2,4})\s?(?:mxn|pesos)/), p = m && +(m[1] ?? m[2]).replace(/\D/g, ''); if (p >= 20 && p <= 3000) r[n] = p; }
  return Object.keys(r).length >= Math.max(2, ou.length / 2) ? r : {};
}
export function jugerMenu(plats, page, ancien, maintenant) {
  const noms = plats.map(([n]) => n), t = page?.t && lisse(page.t), la = t ? noms.filter((n) => t.includes(lisse(n))) : [], base = [...new Set([...(ancien?.base ?? []).filter((n) => noms.includes(n)), ...la])];
  if (!t || !base.length) return { etat: 'illisible', date: null, ...ancien, essai: maintenant };
  const partis = base.filter((n) => !la.includes(n)); if (partis.length > base.length / 2) return { etat: 'doute', date: ancien?.etat === 'doute' ? ancien.date : maintenant, base };
  const prix = prixDuMenu(t, la); return { etat: 'vu', date: maintenant, base, ...(partis.length && { partis }), ...(Object.keys(prix).length && { prix }) };
}
// Un menu en PDF ne se lit pas ici, mais on sait s'il a été remplacé.
export function jugerFichier(marque, ancien, maintenant) {
  if (!marque) return { etat: 'illisible', date: null, ...ancien, essai: maintenant };
  // La marque réunit la date et le poids du fichier. Certains sites redatent tout à chaque publication : un seul des deux identique suffit.
  if (ancien?.marque && !ancien.marque.split('|').some((m) => marque.split('|').includes(m))) return { etat: 'change', date: ancien.etat === 'change' ? ancien.date : maintenant, marque: ancien.marque };
  return { etat: 'inchange', date: maintenant, marque };
}
export const marqueDe = (u) => fetch(u, { method: 'HEAD', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? [r.headers.get('last-modified'), r.headers.get('content-length')].filter(Boolean).join('|') || null : null)).catch(() => null);
export const autorise = (robots, chemin) => {
  let moi = false, regles = [];
  for (const l of robots.split(/\r?\n/)) { const [k, ...r] = l.split('#')[0].split(':'), v = r.join(':').trim(); if (/^user-agent$/i.test(k.trim())) moi = v === '*' ? true : regles.length && !moi ? moi : false; else if (moi && /^disallow$/i.test(k.trim()) && v) regles.push(v); }
  return !regles.some((r) => chemin.startsWith(r.replace(/\*.*$/, '')) && (r.replace(/\*.*$/, '').length > 1 || r === '/'));
};
export async function lirePages(urls, ms = 15000) {
  const pages = {}, parHote = new Map();
  for (const u of new Set(urls)) { const h = new URL(u).host; (parHote.get(h) ?? parHote.set(h, []).get(h)).push(u); }
  const file = [...parHote.values()];
  // Un seul appel à la fois par site, avec une pause, et le fichier robots.txt respecté.
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let us; (us = file.pop());) {
      const o = new URL(us[0]).origin, opt = () => ({ headers: { 'User-Agent': UA, 'Accept-Language': 'en,es;q=0.8,fr;q=0.7' }, signal: AbortSignal.timeout(ms) });
      const robots = await fetch(`${o}/robots.txt`, opt()).then((r) => (r.ok ? r.text() : '')).catch(() => '');
      for (const u of us) {
        const c = new URL(u); if (!autorise(robots, c.pathname + c.search)) { pages[u] = { refuse: true }; continue; }
        try { const r = await fetch(u, opt()); if (r.status === 404 || r.status === 410) pages[u] = { mort: true }; else if (r.ok) { const t = texte(await r.text()); pages[u] = t.length > 800 ? { t } : { vide: true }; } else pages[u] = { refuse: true }; } catch { pages[u] = { panne: true }; }
        await new Promise((f) => setTimeout(f, 400));
      }
    }
  }));
  return pages;
}
