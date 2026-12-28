import { DESTINATION } from './destination.js';
// Partage sans compte ni serveur : le plan voyage dans le lien lui-même, après le dièse, donc il n'est envoyé à aucun site.
// Seuls des lieux publics, des dates et des heures y entrent. Jamais une note, un budget, un âge ou la maison.
const CLE = /^(plage|activite|resto|decouverte|lieu):[\w.%-]{1,60}$/, JOUR = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, HEURE = /^([01]\d|2[0-3]):[0-5]\d$/, MAX = 60;
const vers = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const depuis = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
const nettoyer = (x) => ({ s: (Array.isArray(x?.s) ? x.s : []).filter((l) => Array.isArray(l) && JOUR.test(l[0]) && HEURE.test(l[1]) && CLE.test(l[2])).slice(0, MAX).map(([d, h, c, z]) => (z === 1 ? [d, h, c, 1] : [d, h, c])), f: [...new Set((Array.isArray(x?.f) ? x.f : []).filter((c) => typeof c === 'string' && CLE.test(c)))].slice(0, MAX) });
// Un « 1 » final dit que l'heure est celle de l'autre fuseau.
export const coder = ({ sorties = [], favoris = [] }) => vers(JSON.stringify(nettoyer({ s: sorties.map((s) => [s.date, s.heure, s.ref, s.fuseau === DESTINATION.limite.ouest ? 1 : 0]), f: favoris })));
// Un lien vient de n'importe qui : tout ce qui n'a pas exactement la forme attendue est jeté.
export function lire(texte) { try { if (texte.length > 9000) return null; const x = nettoyer(JSON.parse(depuis(texte))); return x.s.length || x.f.length ? x : null; } catch { return null; } }
export const lienPartage = (x, base) => `${base}#partage=${coder(x)}`;
