// « Où déjeuner ce matin ? », « Quoi commander ici ? » : une réponse, une raison, et quoi mettre dans l'assiette.
// Même règle que l'assistant : seulement ce que le guide a lu, et ce qui manque est dit.
import { DESTINATION } from './destination.js';
import { enRoute, fmtMin, trajet } from './geo.js';
import { classer, LISTES, style } from './palmares.js';

const bas = (x) => (x ? x.charAt(0).toLowerCase() + x.slice(1) : x), fin = (x) => String(x ?? '').replace(/[.\s]+$/, '');
export const quartierDe = (q) => DESTINATION.quartiers.find(([, re]) => re.test(q));
// « Commande : un flat white. » Le premier plat nommé par les sources, ou la spécialité.
export const plat = (k) => k?.top?.[0]?.t ?? k?.sp?.t ?? null;
const COMMANDE = /quel(s|le|les)? (plats?|assiettes?|tacos?|desserts?|boissons?)|(quoi|que|qu est ce qu\w*|qu)\b.*\b(command\w+|prendre|boire|manger)\b|specialite/;
export function quoiCommander(o, k, s) {
  if (!k) return s?.th?.plats ? `Chez ${o.nom}, les sources nomment : ${bas(fin(s.th.plats.t))}.` : `Aucune source lue ne nomme un plat précis chez ${o.nom}. Regarde son menu dans la fiche, ou demande la spécialité du jour.`;
  const autres = (k.top ?? []).slice(1).map((x) => bas(x.t));
  return [`Chez ${o.nom}, commande d’abord : ${bas(fin(plat(k)))}.`, k.pq && k.pq.t, autres.length ? `Ensuite : ${autres.join(' ; ')}.` : '', k.boire ? `À boire : ${bas(fin(k.boire.t))}.` : '', k.dessert ? `Pour finir : ${bas(fin(k.dessert.t))}.` : '', k.moi ? `Mon conseil : ${bas(fin(k.moi.t))}.` : '', k.eviter ? `Ce qui plaît moins : ${bas(fin(k.eviter.t))}.` : ''].filter(Boolean).join(' ');
}
// L'assiette nommée répond à la question : une boisson pour un café, un bol pour un bol.
const sansAccent = (x) => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PRECIS = { bols: /acai|smoothie|\bbols? |bowl|jus/, cafe: /cafe|espresso|latte|flat white|cappuccino|cold brew|filtre|v60|matcha/, dejeuner: /chilaquiles|pancake|crepe|huevos|oeuf|pain dore|croissant|omelette|toast|brioche|burrito du/, tacos: /taco|pastor|cochinita|birria|lechon/ };
function platPour(k, theme, q) {
  const l = [...(k?.top ?? []), k?.sp, k?.boire, k?.prix, k?.dessert].filter(Boolean).map((x) => x.t), mot = q.match(/acai|matcha|croissant|chilaquiles|pancake|pizza|ceviche|burger|falafel/)?.[0];
  return (mot && l.find((t) => sansAccent(t).includes(mot))) || (theme === 'cafe' && k?.boire?.t) || (PRECIS[theme] && l.find((t) => PRECIS[theme].test(sansAccent(t)))) || plat(k);
}
// Du plus précis au plus large. [mots, classement, « pour… », bonus]
const parle = (re) => (o, k) => re.test([o.x.styles?.join(' '), ...(k?.top ?? []).map((x) => x.t), k?.sp?.t, k?.dessert?.t, k?.boire?.t].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
// Un genre sans étiquette dans les fiches se reconnaît aux plats que les sources recommandent.
const nomme = (re) => ({ t: '', max: 20, ok: (o, i) => o.type === 'resto' && (parle(re)(o, i.commander?.[o.cle]) || re.test(sansAccent(i.synthese?.(o)?.th?.plats?.t))) });
const THEMES = [
  [/burger/, nomme(/burger/), 'un burger', () => parle(/burger/)], [/mediterran|libanais|grec(que)?s?\b|falafel|houmous/, nomme(/mediterran|falafel|houmous|hummus/), 'manger méditerranéen', () => parle(/mediterran|falafel/)],
  [/acai|smoothie|\bbols?\b|\bbowls?\b|pitaya|\bpoke\b/, 'bols', 'un bol ou un smoothie', (q) => (/acai/.test(q) ? parle(/acai/) : parle(/acai|smoothie|\bbols? |bowl/))],
  [/croissant|viennoiserie|patisserie|boulangerie/, { t: '', max: 10, ok: (o) => o.type === 'resto' && o.x.styles.includes('boulangerie'), plus: (o, i) => ({ oui: 24, bon: 6 }[i.commander?.[o.cle]?.cafe?.v] ?? 0) }, 'un café et une viennoiserie', () => parle(/croissant/)],
  [/\bcafes?\b|espresso|cappuccino|flat white|cold brew|matcha|latte/, 'cafe', 'un bon café', (q) => (/matcha/.test(q) ? parle(/matcha/) : null)],
  [/dejeuner|brunch|chilaquiles|petit[- ]dej|pancakes?|crepes?|benedict/, 'dejeuner', 'déjeuner', (q) => { const m = q.match(/chilaquiles|pancake|crepe|benedict/)?.[0]; return parle(m === 'crepe' ? /crepe|pancake/ : m ? new RegExp(m) : PRECIS.dejeuner); }],
  [/fruits de mer|poisson|ceviche|crevette/, style('fruits de mer'), 'les fruits de mer'], [/sushi|japonais/, style('sushi'), 'les sushis'], [/pizza/, style('pizza'), 'une pizza'], [/italien|pates\b/, style('italien'), 'manger italien'], [/steak|viande|grillade/, style('steakhouse'), 'les grillades'],
  [/asiatique|thai|chinois|ramen/, style('asiatique'), 'manger asiatique'], [/glacier|glaces?\b|creme glacee|dessert/, style('glaces'), 'une glace ou un dessert'], [/vegetarien|vegan|vegetalien|sante\b|salade/, style('végétal'), 'manger végétal ou santé'], [/tacos?\b|taqueria/, 'tacos', 'des tacos'],
  [/romantique|en amoureux|a deux\b|en couple|gastronomique/, 'couple', 'un souper à deux'], [/enfant|fille|fils|bebe|famille|petits?\b|tout[- ]petit/, 'enfant', 'manger avec un enfant'],
  [/pas (trop )?cher|sans (trop )?(payer|depenser)|abordable|petit budget|economi|qualite[- ]prix/, 'valeur', 'bien manger sans payer cher'], [/local|authentique|peu connu|cache/, 'locales', 'une petite adresse locale'],
];
const MANGER = /manger|resto|restaurant|souper|\bdiner\b|\btable\b/, NEUF = /jamais (visite|essaye|teste|alle)|nouveau restaurant|nouvelle table|pas encore (visite|essaye|teste)|changer/;
export function gourmet(q, c, ctx, { pos, ou, quand, exact }) {
  if (!ctx.commander || !ctx.tous) return null;
  const trouver = (type, id) => ctx.tous.find((o) => o.type === type && String(o.id) === String(id));
  // Un plat dans un restaurant nommé, ou dans la fiche qu'on vient de fermer.
  if (COMMANDE.test(q) && !/plage|acheter/.test(q)) {
    const n = exact && ['resto', 'activite'].includes(exact.type) && exact.s >= 4 ? exact : /\b(ce|cet|ici|la[- ]bas|restaurant|resto|cafe|endroit)\b/.test(q) && !MANGER.test(q.replace(/restaurant|resto/g, '')) && ctx.dernier && ['resto', 'activite'].includes(ctx.dernier.type) ? ctx.dernier : null;
    if (n) { const o = trouver(n.type, n.x.id), k = o && ctx.commander[o.cle]; if (o && (o.type === 'resto' || k)) return { texte: quoiCommander(o, k, ctx.synthese?.(o)), cartes: [{ type: o.type, id: o.id }] }; }
    else if (/\b(ce|cet) (restaurant|resto|cafe|endroit)|\bici\b/.test(q)) return { texte: 'De quel restaurant parles-tu ? Écris son nom, ou ouvre sa fiche puis repose la question.', cartes: [] };
  }
  if (exact?.s >= 100 || /livraison|recette|cuisiner|cours de|atelier|acheter|epicerie|marche\b|beach ?club|soiree|sortir|faire\b/.test(q)) return null;
  const t = THEMES.find(([re]) => re.test(q)), neuf = NEUF.test(q); if (!t && !(neuf && MANGER.test(q)) && !(MANGER.test(q) && quartierDe(q))) return null;
  // « Enfant », « pas cher » et « local » ne parlent de repas que si on parle de manger.
  if (t && ['couple', 'enfant', 'valeur', 'locales'].includes(t[1]) && !MANGER.test(q)) return null;
  const L = t ? (typeof t[1] === 'string' ? LISTES[t[1]] : t[1]) : { max: 20, ok: (o) => o.type === 'resto' && o.x.styles.some((s) => !['café', 'glaces', 'boulangerie'].includes(s)) };
  const Q = quartierDe(q), depart = Q ? { nom: Q[0], lat: Q[2], lon: Q[3] } : pos, lieu = Q ? `près ${/^[AEIOU]/.test(Q[0]) ? 'd’' : 'de '}${Q[0]}` : ou, mieux = /meilleure?s?\b|exceptionnel|excellent/.test(q), max = c.minutes ?? (mieux && !Q ? 40 : 25), pied = c.pied;
  const matin = t?.[1] === 'dejeuner' || /matin/.test(q), soir = /soir|souper/.test(q) || t?.[1] === 'couple', now = ctx.minute ?? (ctx.heure ?? 12) * 60, min = matin ? (c.jour === 0 && now > 420 && now < 690 ? now + 15 : 540) : soir ? Math.max(1140, c.jour ? 0 : now + 15) : c.jour ? 780 : now + 15;
  const demain = matin && c.jour === 0 && now >= 840 ? 1 : c.jour, bonus = t?.[3]?.(q);
  const i = { commander: ctx.commander, synthese: ctx.synthese, cites: ctx.cites, note: ctx.note, repas: ctx.repas, rang: (o) => ctx.rang?.(o.type, o.id), ecarte: (o) => ctx.ecarte?.(o) || ((ctx.age ?? 99) < 5 && t?.[1] === 'enfant' && o.x.enfant === 'non') || (neuf && ctx.visites?.has(o.cle)) };
  let l = classer(L, ctx.tous, i, { max: 200 }).filter((x) => !c.region || x.o.region === c.region).map((x) => ({ ...x, t: trajet(depart, x.o), ou: ctx.ouvertA?.(x.o.x, demain, min) ?? null })); const libre = mieux && !/matin|soir|midi|maintenant|demain|tout de suite|ouvert/.test(q); /* « Le meilleur » sans heure : on répond même si c'est fermé à l'instant. */
  const precis = /acai|matcha|croissant|chilaquiles|pancake/.test(q) && l.filter((x) => bonus?.(x.o, ctx.commander[x.o.cle])); if (precis?.length) l = precis; // Un matcha demandé ne se remplace pas par un café.
  const ferme = l.find((x) => x.ou === false && (c.region || (!x.t.traversier && x.t.auto <= max))); // La bonne adresse, au mauvais moment : on la nomme quand même.
  l = l.filter((x) => (libre || x.ou !== false) && (c.region || (!x.t.traversier && (pied ? x.t.pied : x.t.auto) <= max)))
    .map((x) => ({ ...x, s: x.n + (x.ou ? 8 : 0) + (bonus?.(x.o, ctx.commander[x.o.cle]) ? 25 : 0) + (ctx.affin?.(x.o.type, x.o.id) ?? 0) * 0.6 - (c.region && !Q ? 0 : x.t.auto * (Q || !mieux ? 1.4 : 0.6)) - (ctx.visites?.has(x.o.cle) && !mieux ? 6 : 0) + (Q && x.o.x.quartiers?.includes(Q[0]) ? 14 : 0) - (soir && /mieux le midi|le matin\.?$|avant midi/.test(ctx.synthese?.(x.o)?.p ?? '') ? 30 : 0) })).sort((a, b) => b.s - a.s);
  const quoi = (/matcha/.test(q) && t?.[1] === 'cafe' ? 'un bon matcha' : t?.[2]) ?? (neuf ? 'une table que tu n’as pas encore visitée' : 'manger'), r15 = Q?.[4] ? `${Q[4]} ` : /\bpoke\b/.test(q) ? 'Aucune source lue ne recommande un poké bowl précis. Voici ce qui s’en approche. ' : '';
  if (!l.length) return { texte: `${r15}${ferme ? 'Rien d’ouvert' : 'Je n’ai pas d’adresse vérifiée'} pour ${quoi} ${lieu}${c.region ? '' : ` à ${max} minutes ou moins`}${min ? ' à cette heure-là' : ''}. ${ferme ? `${ferme.o.nom} en propose, mais c’est fermé à cette heure-là. ${ferme.o.x.horaires?.v ? `Horaire publié : ${bas(fin(ferme.o.x.horaires.v))}.` : 'Ses heures sont dans la fiche.'}` : 'Essaie avec plus de route, ou une autre heure.'}`, cartes: ferme ? [{ type: ferme.o.type, id: ferme.o.id }] : [] };
  const x = l[0], o = x.o, k = ctx.commander[o.cle], p = ctx.synthese?.(o)?.p, moment = demain === 1 ? ' demain matin' : matin && c.jour === 0 ? ' ce matin' : soir && c.jour === 0 ? ' ce soir' : c.jour ? ` ${quand}` : '', ordre = platPour(k, t?.[1], q) ?? ctx.synthese?.(o)?.th?.plats?.t;
  return { texte: `${r15}Pour ${quoi}${demain === 1 && c.jour === 1 && !matin ? ' demain' : moment} ${lieu}, je choisirais ${o.nom}, ${x.t.traversier ? `à ${o.region}` : `à ${fmtMin(Math.max(1, x.t.auto))} ${enRoute(o)}`}. ${p ?? ''} ${ordre ? `Commande : ${bas(fin(ordre))}.` : ''} ${k?.cafe && t?.[1] === 'cafe' ? k.cafe.t : ''} Pourquoi lui : ${x.r.join(', ')}. ${libre && o.x.horaires?.v ? `Horaire publié : ${bas(fin(o.x.horaires.v))}.` : x.ou ? 'Ouvert à cette heure-là, selon l’horaire publié.' : 'Horaire non confirmé : vérifie avant de partir.'}`.replace(/\s+/g, ' ').replace(/ \./g, '.'), cartes: l.slice(0, 4).map((y) => ({ type: y.o.type, id: y.o.id })) };
}
