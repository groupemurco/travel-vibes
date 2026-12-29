// Ce qu'il faut savoir avant de sortir avec un petit de 2 ou 3 ans. Chaque ligne vient d'une fiche sourcée ou de la carte libre ; le reste est dit « non vérifié ».
import { D } from './donnees.js';
import { E, tous } from './etat.js';
import { h, puce } from './ui.js';
import { prixCourt, synthese } from './decision.js';
import { distanceKm, fmtKm } from './geo.js';

const POUSSETTE = { facile: 'Facile', partielle: 'En partie', difficile: 'Difficile, prends un porte-bébé' };
const non = (t) => /limit|peu nombreu|rustique|aucun|presque aucune/i.test(t ?? '');
// Besoins qui se combinent. Un lieu sans renseignement vérifié n'est jamais gardé par erreur.
export const BESOINS = {
  ombre: ['De l’ombre', (o, s) => /^(oui|bonne|très bonne)/i.test(s?.bon?.ombre?.t ?? '') || (o.type === 'activite' && !!o.x.pluie)],
  toilettes: ['Des toilettes', (o, s) => (o.type === 'plage' ? o.x.toilettes === true : !!s?.bon?.toilettes && !non(s.bon.toilettes.t))],
  poussette: ['Poussette facile', (o) => o.x.poussette === 'facile'],
  gratuit: ['Gratuit', (o) => o.prixN === 0 || (o.type === 'lieu' && (['jeux', 'parc'].includes(o.c) || o.x.f === 0))],
  court: ['2 heures ou moins', (o) => { const m = dureeMax(o.x.duree); return o.type === 'lieu' ? ['jeux', 'parc'].includes(o.c) : m != null && m <= 120; }],
};
export function dureeMax(d) {
  if (!d || /journée/i.test(d)) return d ? 480 : null; const m = d.match(/(\d+) min$/); if (m && !/\d+ h/.test(d)) return +m[1];
  const x = [...d.matchAll(/(\d+)(?: h(?: (\d{2}))?|(?= à))/g)].at(-1); return x ? +x[1] * 60 + +(x[2] ?? 0) : null;
}
export const besoins = () => (E.f.b ?? '').split(',').filter((k) => BESOINS[k]);
export const comble = (o) => { const l = besoins(); if (!l.length) return true; const s = synthese(o); return l.every((k) => BESOINS[k][1](o, s)); };
export const puceBesoins = () => h`<div><p class="petit" style="margin-bottom:.375rem">Avec ça sur place, vérifié</p><div class="puces-libres" role="group" aria-label="Besoins">${Object.entries(BESOINS).map(([k, [n]]) => puce('besoin', k, n, besoins().includes(k)))}</div></div>`;
// Une ligne sous la fiche : seulement ce qui est confirmé.
const MOTS = { ombre: 'ombre', toilettes: 'toilettes', poussette: 'poussette facile' };
export function atouts(o) { const s = synthese(o), l = Object.entries(MOTS).filter(([k]) => BESOINS[k][1](o, s)).map(([, t]) => t); return l.length ? h`<p class="petit">Sur place : ${l.join(', ')}.</p>` : ''; }

// Où souffler : le banc, la glace ou les toilettes les plus proches sur la carte libre, à 700 m au plus.
const PAUSES = [['parc', 'un parc'], ['jeux', 'une aire de jeux'], ['glace', 'une glace'], ['cafe', 'un café']];
function presDe(o, c, km = 0.7) { let m = null; for (const l of D.lieux ?? []) if (l.c === c && Math.abs(l.y - o.lat) < 0.008 && Math.abs(l.x - o.lon) < 0.008) { const d = distanceKm(o, { lat: l.y, lon: l.x }); if (d <= km && (!m || d < m.d)) m = { l, d }; } return m; }
const la = (m, n) => h`<button class="lien" data-a="fiche" data-v="lieu:${m.l.i}">${n}</button> à ${m.d < 0.05 ? 'deux pas' : fmtKm(m.d)}`;
export function faitsEnfant(o, { refs, preuve }) {
  const s = synthese(o), b = s?.bon ?? {}, x = o.x, pt = (k) => b[k] && h`${b[k].t}${refs(b[k], s)}${preuve(b[k])}`, src = (d) => d?.url && h`<span class="mini"><a href="${d.url}" target="_blank" rel="noopener noreferrer">${d.source}</a></span>`;
  const pauses = o.approx ? [] : PAUSES.map(([c, n]) => [presDe(o, c), n]).filter(([m]) => m && tous().has(`lieu:${m.l.i}`)).slice(0, 2), wc = !b.toilettes && !o.approx && presDe(o, 'toilettes');
  const l = [['Âge minimum', x.ageMin && h`${x.ageMin.v}${src(x.ageMin)}`], ['Durée', x.duree], ['Prix en famille', prixCourt(o)?.replace(/^[^:]+ : /, '')], ['Restrictions', pt('restrictions')], ['Ombre', pt('ombre') ?? (x.pluie ? 'Visite à l’intérieur' : null)],
    ['Toilettes', pt('toilettes') ?? (wc && tous().has(`lieu:${wc.l.i}`) ? h`Non vérifiées sur place. ${la(wc, 'Toilettes publiques')}` : null)], ['Poussette', pt('poussette') ?? POUSSETTE[x.poussette]],
    ['Faire une pause', pauses.length ? h`${pauses.map(([m, n], i) => h`${i ? ', ' : ''}${la(m, i ? n : n[0].toUpperCase() + n.slice(1))}`)}<span class="mini">Selon la carte libre</span>` : null]];
  const su = l.filter(([, v]) => v), nv = l.filter(([, v]) => !v).map(([k]) => k.toLowerCase());
  return h`<dl class="savoir">${su.map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>${nv.length ? h`<p class="mini">Non vérifié : ${nv.join(', ')}.</p>` : ''}`;
}
