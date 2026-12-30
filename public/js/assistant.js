// Assistant local : il cherche dans les données de l'application, sans service payant et même hors ligne.
// Il ne répond que ce que les données permettent, et dit quand une information manque.
import { DESTINATION } from './destination.js';
import { enRoute, trajet, REGIONS, regionDe, fmtMin, ile } from './geo.js';
import { detour } from './score.js';
import { ouvert } from './heures.js';
import { fuseau } from './geo.js';
import { chercherPlats } from './recherche.js';
import { CHERCHE, envie } from './envies.js';
import { service } from './genres.js';
import { gourmet } from './gourmand.js';

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7 };
const COMMERCES = [
  [/fruit|mangue|papaye|legume/, ['fruiterie', 'marche'], 'des fruits frais'], [/\bmarches?\b/, ['marche'], 'un marché'], [/bio/, ['bio'], 'du bio'],
  [/bouch|viande/, ['boucherie'], 'une boucherie'], [/poissonnerie|poisson frais/, ['poissonnerie'], 'une poissonnerie'],
  [/boulanger|\bpain\b|patisser/, ['boulangerie'], 'une boulangerie'], [/pharmac|medicament|tylenol|tempra/, ['pharmacie'], 'une pharmacie'],
  [/epicerie|supermarche|courses/, ['supermarche'], 'un supermarché'], [/couche|jouet|magasins? (pour )?enfant/, ['enfants', 'supermarche'], 'des articles pour enfants'],
  [/eau potable|garrafon|bonbonne/, ['eau', 'depanneur'], 'de l’eau potable'], [/buanderie|lessive|laver/, ['buanderie'], 'une buanderie'],
  [/essence|station-service/, ['essence'], 'une station d’essence'], [/banque|guichet/, ['banque'], 'un guichet'], [/glace|creme glacee/, ['glace'], 'une crème glacée'], [/terrain de jeu|jeux|modules/, ['jeux'], 'une aire de jeux'],
];
const CUISINES = [[/taco/, 'tacos', 'taco'], [/sushi|japonais/, 'sushi', 'sushi|japanese'], [/fruits de mer|poisson|ceviche/, 'fruits de mer', 'seafood|fish'], [/steak|viande|grillade/, 'steakhouse', 'steak|grill|argentin'],
  [/brunch|dejeuner/, 'déjeuner', 'breakfast'], [/michelin/, 'michelin', null], [/gastronom|chic|romantique/, 'gastronomique', null], [/mexicain/, 'mexicain', 'mexican'], [/vue (sur )?(la )?mer|vue/, 'vue', null], [/famil/, 'familial', null]];

export function comprendre(question) {
  const q = norm(question);
  const m = q.match(/(?:moins de|en|dans un rayon de|max(?:imum)?)\s+(\d+|[a-z]+)\s*(?:min|minutes)\b/);
  const n = q.match(/(\d+|un|une|deux|trois|quatre|cinq|six|sept)\s+jours?\b/);
  const region = REGIONS.find((r) => q.includes(norm(r.nom)))?.nom ?? (/\bplaya\b/.test(q) ? 'Playa del Carmen' : /\bisla\b/.test(q) ? 'Isla Mujeres' : null);
  return {
    q, region, minutes: m ? (+m[1] || NOMBRES[m[1]] || null) : null, pied: /a pied/.test(q),
    jour: /apres[- ]demain/.test(q) ? 2 : /\bdemain\b/.test(q) ? 1 : 0,
    nbJours: n ? Math.min(7, +n[1] || NOMBRES[n[1]]) : /fin de semaine|week-?end/.test(q) ? 2 : null,
  };
}
const MOTS_VIDES = new Set(['cenote', 'parc', 'plage', 'ruines', 'site', 'baie', 'playa', 'restaurant', 'cafe', 'jardin', 'traversier', 'vers', 'lagune', 'laguna', 'musee', 'village', 'tortues', 'isla', 'mujeres', 'holbox', 'cozumel', 'tulum', 'cancun', 'bacalar', 'valladolid', 'akumal', 'carmen', 'puerto', 'morelos', 'tour', 'bateau', 'tacos', 'taqueria', 'plages', 'couvent', 'reserve', 'singes', 'municipal', 'balneario', 'grand', 'avec', 'pour', 'les', 'des', 'une', 'aux', 'chez', 'enfant', 'enfants', 'journee', 'ans', 'sur', 'dans', 'del', 'los', 'las', 'fort', 'parque', 'casa', 'sanctuary', 'bancs', 'sable', 'cocina', 'mexico', 'autor', 'centre', 'mango']);
export function trouverNom(q, listes) {
  let mieux = null;
  for (const [type, liste] of listes) for (const x of liste) {
    const nom = norm(x.nom); const mots = nom.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !MOTS_VIDES.has(w));
    const s = (nom.trim().length < 5 ? new RegExp(`\\b${nom.trim().replace(/[^a-z0-9 ]/g, '')}\\b`).test(q) : q.includes(nom)) ? 100 + nom.length : mots.filter((w) => new RegExp(`\\b${w}\\b`).test(q)).reduce((t, w) => t + w.length, 0);
    if (s >= 4 && (!mieux || s > mieux.s)) mieux = { type, x, s };
  }
  return mieux;
}
const phraseTrajet = (t) => (t.traversier ? 'traversier nécessaire' : `environ ${fmtMin(t.auto)} en auto`);
const rang = { oui: 2, prudence: 1, non: 0 };

const FERME = DESTINATION.ferme;
export const jourSemaine = (ctx, n) => new Date(+ctx.maintenant + n * 864e5 - 5 * 36e5).getUTCDay();

export function choisirActivites(ctx, { pos, jour = 0, region = null, minutes = 90, pluie, n = 3, sauf = new Set() }) {
  return ctx.activites.filter((a) => a.enfant.v !== 'non' && !service(a) && !FERME[a.id]?.includes(jourSemaine(ctx, jour)) && !sauf.has(a.id) && (!region || a.region === region))
    .map((a) => ({ a, t: trajet(pos, a) }))
    .filter(({ a, t }) => region || (!t.traversier && t.auto <= (pluie && a.pluie ? Math.max(minutes, 90) : minutes)))
    .map((x) => ({ ...x, s: rang[x.a.enfant.v] * 30 + (pluie ? (x.a.pluie ? 45 : x.a.types.includes('culture') ? 5 : -20) : 0) - (region ? 0 : x.t.auto * 0.35) - (x.a.duree?.includes('journée') && !/demi/.test(x.a.duree) && ctx.heure >= 12 && jour === 0 ? 40 : 0) - (ctx.faits?.has(x.a.id) ? 15 : 0) }))
    .sort((x, y) => y.s - x.s).slice(0, n);
}

// Durée sur place en minutes, borne basse de la fourchette publiée.
export function minutesDe(duree) {
  const d = String(duree ?? ''); if (/demi-journée/i.test(d)) return 240; if (/journée/i.test(d)) return 420;
  const m = d.match(/^(?:environ )?(\d+)\s*min/i); if (m) return +m[1];
  const x = d.match(/^(?:environ )?(\d+)(?:\s*h\s*(\d{2})?)?/i); return x ? +x[1] * 60 + +(x[2] ?? 0) : null;
}
// Les fiches sont évaluées pour 2 ou 3 ans. Pour un enfant plus vieux, seul un âge minimum publié peut exclure.
export function convient(a, age = 2.5) {
  const min = +(a.ageMin?.v.match(/^(\d+) ans/)?.[1] ?? 0); if (min && age < min) return 'non';
  return age < 5 ? a.enfant.v : a.enfant.v === 'non' ? 'prudence' : 'oui';
}
const BONUS = { incontournable: 15, tresor: 12, populaire: 5 };
// Plages, sorties évaluées et découvertes possibles ce jour-là, chacune avec sa note. Sert aux suggestions et au concierge.
export function candidats(ctx, { pos, jour = 0, age = 2.5 }) {
  const p = ctx.prevision(jour, pos), pluie = p?.pluie >= 60, orage = p?.code >= 95, l = [];
  const ajouter = (type, id, x, place, cout, s, abri) => { const t = trajet(pos, x); if (!t.traversier) l.push({ type, id, x, route: t, place, cout, abri, s: s - t.auto * 0.35 + (BONUS[ctx.rang?.(type, id)] ?? 0) + (pluie ? (abri ? 40 : -20) : 0) }); };
  for (const a of ctx.activites) {
    const v = convient(a, age); if (v === 'non' || service(a) || FERME[a.id]?.includes(jourSemaine(ctx, jour))) continue;
    ajouter('activite', a.id, a, minutesDe(a.duree) ?? 120, ctx.cout?.(a) ?? null, rang[v] * 30 - (ctx.faits?.has(a.id) ? 25 : 0), !!a.pluie);
  }
  if (!pluie && !orage) for (const c of ctx.classement(jour)) if (c.note >= 45 && c.baignade !== 'deconseillee') ajouter('plage', c.plage.id, { ...c.plage, note: c.note, note2: c.plage.note }, 120, c.plage.prix ? c.plage.prix.mxn * 2 : /publique|gratuit/i.test(c.plage.acces ?? '') ? 0 : null, c.note * 0.7, false);
  for (const o of ctx.decouvertes ?? []) if (o.x.e && ['voir', 'faire'].includes(o.g)) ajouter('decouverte', o.id, o, 90, null, age < 5 ? 25 : 40, /musée/i.test(o.x.cat ?? ''));
  return l;
}
// Garde ce qui tient dans le temps (route comprise) et le budget.
export function suggerer(ctx, { pos, jour = 0, temps = 240, budget = 0, age = 2.5, n = 4 }) {
  const max = { plage: 2, decouverte: 2, activite: 9 }, nb = {};
  return candidats(ctx, { pos, jour, age }).map(({ type, id, route, place, cout, abri, s }) => ({ type, id, total: place + 2 * route.auto, cout, abri, s: s - (budget && cout == null ? 20 : 0) }))
    .filter((x) => x.total <= temps && !(budget && x.cout > budget)).sort((a, b) => b.s - a.s).filter((x) => (nb[x.type] = (nb[x.type] ?? 0) + 1) <= max[x.type]).slice(0, n);
}

export function itineraire(ctx, { region, jours, debut = 1 }) {
  const r = REGIONS.find((x) => x.nom === region), sauf = new Set(), plan = [];
  const restos = ctx.restos.filter((x) => x.region === region && x.enfant !== 'non').sort((a, b) => detour(b).note - detour(a).note);
  for (let i = 0; i < jours; i++) {
    const p = ctx.prevision(debut + i, r), pluie = p ? p.pluie >= 60 : false;
    const c = choisirActivites(ctx, { pos: r, jour: debut + i, region, pluie, n: 2, sauf });
    c.forEach(({ a }) => sauf.add(a.id));
    // Là où le guide a peu de sorties évaluées, une découverte documentée complète la journée.
    const j = c.map(({ a }) => a), ordre = { incontournable: 0, tresor: 1, populaire: 2 };
    for (const o of (ctx.decouvertes ?? []).filter((x) => x.x.e && x.region === region && ['voir', 'faire'].includes(x.g) && !sauf.has(x.id)).sort((a, b) => ordre[a.x.e] - ordre[b.x.e])) { if (j.length >= 2) break; j.push({ id: o.id, type: 'decouverte', region }); sauf.add(o.id); }
    if (!j.length) break;
    plan.push({ jour: debut + i, meteo: p, matin: j[0] ?? null, apresMidi: j[1] ?? null, repas: restos[i % Math.max(1, restos.length)] ?? null });
  }
  return plan;
}

// Reconnaît un village ou un quartier de la carte nommé après « à », « vers », « près de »…
export function endroitDans(q, villes = []) {
  const m = q.match(/(?:^|\s)(?:a|au|vers|autour de|autour du|pres de|pour|dans|de)\s+([a-z][a-z\s-]{2,40})/g) ?? [];
  for (const x of m) { const mots = x.trim().replace(/^(autour de|autour du|pres de|a|au|vers|pour|dans|de)\s+/, '').split(/\s+/); for (let i = Math.min(4, mots.length); i; i--) { const s = mots.slice(0, i).join(' '); if (s.length < 4 || PAS_UN_LIEU.has(s)) continue; const v = villes.filter((y) => norm(y.n) === s).sort((a, b) => a.r - b.r)[0]; if (v) return { nom: v.n, lat: v.y, lon: v.x }; } }
  return null;
}
const PAS_UN_LIEU = new Set(['pied', 'manger', 'moins', 'faire', 'plage', 'plages', 'notre', 'fille', 'acheter', 'vendre', 'boire', 'centro', 'centre', 'visiter', 'demain', 'midi', 'maison', 'quoi']);
// Ce qu'on commande au premier choix, seulement si une source le nomme.
function commander(ctx, c) { const r = c && ctx.restos.find((x) => x.id === c.id); return r?.avis?.plats ? ` Chez ${r.nom}, on recommande : ${r.avis.plats.charAt(0).toLowerCase()}${r.avis.plats.slice(1).replace(/\.$/, '')}.` : ''; }
export function repondre(question, ctx) {
  const c = comprendre(question), { q } = c;
  const ailleurs = c.region ? null : endroitDans(q, ctx.villes); if (ailleurs) ctx = { ...ctx, pos: ailleurs };
  const centre = c.region ? REGIONS.find((r) => r.nom === c.region) : null;
  const pos = centre && c.region !== regionDe(ctx.pos) ? centre : ctx.pos;
  const ou = ailleurs ? `près de ${ailleurs.nom}` : centre ? `à ${c.region}` : ctx.gps ? 'près de toi' : 'près de ton point de départ';
  const quand = ['aujourd’hui', 'demain', 'après-demain'][c.jour];

  if (/urgence|hopital|medecin|pediatre|fievre|blesse|ambulance|clinique/.test(q)) {
    return { texte: 'Pour une urgence, appelle le 911. Voici aussi les soins les plus proches trouvés sur la carte. Appelle avant de te déplacer : je ne peux pas confirmer qu’un pédiatre est sur place.', urgence: true, cartes: proches(ctx, ['hopital', 'clinique'], pos, 4, {}) };
  }
  if (!c.nbJours && !c.region && !ailleurs && /organise|planifi|prepare|programme/.test(q) && /journee|aujourd|demain|apres[- ]midi/.test(q)) return { texte: `Voici ta journée ${c.jour ? `(${quand})` : ''} : sorties, repas et route, avec les heures. Touche « Autre idée » pour changer une étape.`.replace('  ', ' '), journee: { jour: c.jour, ...(/apres[- ]midi/.test(q) && { debut: 840 }) }, cartes: [] };
  // Une seule journée ailleurs : le même programme heure par heure, au départ de là-bas.
  if (c.region && !c.nbJours && /journee/.test(q) && !/demi[- ]journee/.test(q) && !/combien|meteo/.test(q)) return { texte: `Voici une journée à ${c.region} : sorties, repas et trajets, avec les heures sur place.${DESTINATION.quais[c.region] && ile(ctx.pos) !== c.region ? ` Avant, compte la route jusqu’à ${DESTINATION.quais[c.region][0]} et le traversier.` : ''}${c.region === 'Holbox' ? ' L’auto reste au quai.' : ''}`, journee: { lieu: c.region, jour: c.jour || (c.region === regionDe(ctx.pos) ? 0 : 1) }, cartes: [] };
  if ((c.nbJours && /organise|planifi|itineraire|prevoi|prepare|que faire|programme/.test(q)) || (c.nbJours && c.region)) {
    const region = c.region ?? regionDe(ctx.pos) ?? DESTINATION.depart.nom, plan = itineraire(ctx, { region, jours: c.nbJours });
    const manque = plan.length < c.nbJours ? ` Je n’ai assez d’activités adaptées que pour ${plan.length} jour${plan.length > 1 ? 's' : ''}.` : '';
    const note = region === 'Bacalar' ? ' Le mercredi, les bateaux touristiques ne naviguent pas : l’itinéraire en tient compte.' : region === 'Holbox' ? ' L’auto reste à Chiquilá, prévois le traversier.' : '';
    return { texte: `Voici ${plan.length} jour${plan.length > 1 ? 's' : ''} à ${region}, avec une sortie le matin, la sieste, puis une sortie plus courte.${note}${manque}`, plan, region, cartes: [] };
  }
  const exact = trouverNom(q, [['activite', ctx.activites], ['plage', ctx.plages], ['resto', ctx.restos]]);
  const g = gourmet(q, c, ctx, { pos, ou, quand, exact }); if (g) return g;
  const e = envie(q, c, { ...ctx, nomExact: exact?.s >= 100, suggerer: (o) => suggerer(ctx, o), trouverNom: (n) => { const x = trouverNom(n, [['activite', ctx.activites], ['plage', ctx.plages], ['resto', ctx.restos]]); return x && `${x.type}:${x.x.id}`; } }, { pos, ou, quand }); if (e) return e;
  const voulu = /tresors?|cache|insolite|hors des sentiers|peu connu|secret(s)?\b(?!.*rio)/.test(q) ? 'tresor' : /incontournable|immanquable|a ne pas manquer/.test(q) ? 'incontournable' : /populaire|connus?\b/.test(q) ? 'populaire' : null;
  if (voulu && ctx.tous && !/rio secreto/.test(q)) {
    const max = c.region ? 60 : 100, nomR = { tresor: ['trésors cachés', 'Chacun est décrit par une source comme calme, local ou authentique.'], incontournable: ['incontournables', 'Leur importance est mesurée : UNESCO, étoile Michelin ou présence dans de nombreuses encyclopédies.'], populaire: ['lieux populaires', 'Attends-toi à y voir du monde.'] }[voulu];
    const type = /manger|resto|restaurant/.test(q) ? (o) => o.type === 'resto' || o.g === 'manger' : /plage/.test(q) ? (o) => o.type === 'plage' : () => true;
    const l = ctx.tous.filter((o) => o.type !== 'lieu' && type(o) && ctx.rangDe(o)?.e === voulu).map((o) => ({ o, t: trajet(pos, o) })).filter((x) => x.t.km <= max).sort((a, b) => a.t.km - b.t.km).slice(0, 5);
    return { texte: l.length ? `Voici les ${nomR[0]} les plus proches ${ou}. ${nomR[1]}` : `Je n’ai pas de lieu de ce genre documenté ${ou} à moins de ${max} km.`, cartes: l.map(({ o }) => ({ type: o.type, id: o.id })) };
  }
  const bud = +(q.match(/(\d[\d ]*)\s*(?:pesos|mxn)/)?.[1].replace(/ /g, '') ?? 0) || (ctx.taux ? Math.round(+(q.match(/(\d[\d ]*)\s*(?:\$|dollars?)/)?.[1].replace(/ /g, '') ?? 0) * ctx.taux.mxnParCad) : 0), hrs = q.match(/(\d+|une|deux|trois|quatre|cinq|six)\s*h(?:eures?)?\b/);
  if ((bud || hrs || /demi[- ]journee|toute la journee/.test(q)) && /faire|sortie|activite|idee|suggere|propose|occuper|visiter/.test(q)) {
    const temps = hrs ? (+hrs[1] || NOMBRES[hrs[1]]) * 60 : /demi[- ]journee/.test(q) ? 240 : 480, l = suggerer(ctx, { pos, jour: c.jour, temps, budget: bud, age: ctx.age ?? 2.5 });
    return { texte: l.length ? `Voici ce qui tient ${hrs || /journee/.test(q) ? `en ${fmtMin(temps)}, route comprise, ` : ''}${ou}${bud ? `, pour ${bud.toLocaleString('fr-CA')} pesos ou moins au total` : ''}. ${l.some((x) => x.cout == null) ? 'Certains prix restent à vérifier dans la fiche.' : ''}` : `Rien ne tient dans ces limites ${ou}. Essaie avec plus de temps ou de budget.`, cartes: l.map(({ type, id }) => ({ type, id })) };
  }
  if (/combien|convert|taux|dollar/.test(q) && /peso|dollar|\$|taux/.test(q)) {
    const t = ctx.taux; if (!t) return { texte: 'Le taux de change n’est pas disponible pour le moment.', cartes: [] };
    const n = +(q.match(/\d[\d ]*(?:[.,]\d+)?/)?.[0] ?? '').replace(/ /g, '').replace(',', '.') || null;
    const versCad = /pesos?.*(dollar|cad|canadien)|\d[\d ]*\s*pesos/.test(q);
    const f = (x) => x.toLocaleString('fr-CA', { maximumFractionDigits: 2 });
    return { texte: n ? (versCad ? `${f(n)} pesos valent environ ${f(n / t.mxnParCad)} $ CA.` : `${f(n)} $ CA valent environ ${f(n * t.mxnParCad)} pesos.`) + ` Taux du ${t.date}.` : `1 $ CA vaut environ ${f(t.mxnParCad)} pesos, taux du ${t.date}.`, cartes: [] };
  }
  const demandeAvis = /convient|adapte|2 ans|deux ans|tout-petit|tout petit|age minimum|poussette|securitaire|bon pour/.test(q) && !(CHERCHE.test(q) && !(exact?.s >= 100) && !/convient|\bcet?te\b|ce lieu|cet endroit/.test(q));
  const nom = exact;
  if (demandeAvis || (nom && nom.s >= 5 && !/meilleur|proche|pres de/.test(q) && !(CHERCHE.test(q) && nom.s < 100))) {
    const cible = nom ?? (ctx.dernier ? { type: ctx.dernier.type, x: ctx.dernier.x } : null);
    if (!cible) return { texte: 'De quelle sortie parles-tu ? Écris son nom, ou ouvre sa fiche puis repose la question.', cartes: [] };
    const { type, x } = cible;
    if (type === 'activite') {
      const v = { oui: 'Oui, c’est facile avec un tout-petit de 2 ou 3 ans.', prudence: 'Possible avec un tout-petit, avec prudence.', non: 'Non, je ne le recommande pas avec un tout-petit.' }[x.enfant.v];
      return { texte: `${x.nom} : ${v} ${x.enfant.raison} ${/âge minimum/i.test(x.enfant.raison) ? '' : x.ageMin ? `Âge minimum publié : ${x.ageMin.v.toLowerCase()}.` : 'Âge minimum non vérifié : demande avant de réserver.'}`, cartes: [{ type, id: x.id }] };
    }
    if (type === 'plage') return { texte: `${x.nom} : ${x.note} ${x.enfant == null ? 'Sa facilité avec un tout-petit n’est pas évaluée.' : `J’évalue sa facilité avec un tout-petit à ${x.enfant} sur 10.`}`, cartes: [{ type, id: x.id, jour: c.jour }] };
    return { texte: `${x.nom} : ${x.desc} ${x.enfant === 'oui' ? 'Facile avec de jeunes enfants.' : x.enfant === 'non' ? 'Plutôt pour une soirée entre adultes.' : 'Accueil des jeunes enfants non vérifié.'} Chaises hautes : non vérifié, à demander.`, cartes: [{ type, id: x.id }] };
  }
  if (/plage|baign|\bmer\b|sargasse/.test(q) && !/restaurant|manger/.test(q)) {
    const max = c.minutes ?? (c.region ? 45 : 75);
    const l = ctx.classement(c.jour).filter((x) => x.note != null).map((x) => ({ ...x, t: trajet(pos, x.plage) })).filter((x) => (c.region ? x.plage.region === c.region : !x.t.traversier && x.t.auto <= max));
    if (!l.length) return { texte: ctx.classement(c.jour).some((x) => x.note != null) ? `Je n’ai pas de plage notée ${ou} à moins de ${max} minutes. Élargis le temps de route ou regarde l’onglet Plages.` : 'Les conditions en mer ne sont pas disponibles pour le moment, alors je ne classe pas les plages. Réessaie avec une connexion.', cartes: [] };
    const b = l[0], k = b.composantes;
    return { texte: `${quand[0].toUpperCase()}${quand.slice(1)}, ${(ctx.prevision(c.jour, b.plage)?.code ?? 0) >= 95 ? 'je déconseille la baignade : des orages sont prévus. La mieux notée reste' : b.note < 45 ? 'aucune plage n’a de bonnes conditions. La mieux notée est' : 'je choisirais'} ${b.plage.nom} (${b.note} sur 100), ${phraseTrajet(b.t)}. ${k.vagues.valeur}. Sargasses : ${k.sargasses ? k.sargasses.valeur.toLowerCase() : 'non vérifié'}${k.sargasses?.estimation ? ', selon le satellite' : ''}. ${b.plage.note} ${ctx.prevision(c.jour, b.plage)?.pluie >= 60 ? `Attention, le risque de pluie est de ${ctx.prevision(c.jour, b.plage).pluie} %. ` : ''}Vérifie le drapeau en arrivant.`, cartes: l.slice(0, 3).map((x) => ({ type: 'plage', id: x.plage.id, jour: c.jour })) };
  }
  const com = COMMERCES.find(([re]) => re.test(q));
  if (com && !/fruits de mer|restaurant|manger/.test(q)) {
    let cartes = proches(ctx, com[1], pos, 4, c), aussi = '';
    if (cartes.length < 3 && com[1].includes('fruiterie')) { const s = proches(ctx, ['supermarche'], pos, 4 - cartes.length, c); if (s.length) { cartes = [...cartes, ...s]; aussi = ' J’ajoute des supermarchés, qui ont aussi un rayon de fruits.'; } }
    return { texte: cartes.length ? `Pour ${com[2]} ${ou}, voici les plus proches. ${cartes.some((x) => x.ouvert) ? 'Ceux indiqués ouverts le sont selon leurs horaires publiés.' : 'Leurs horaires ne sont pas confirmés.'}${aussi}` : `Je n’ai rien trouvé pour ${com[2]} ${ou}${c.minutes ? ` à moins de ${c.minutes} minutes` : ''}.`, cartes };
  }
  // Un plat précis : on répond avec les menus lus, le prix et le nom exact à commander.
  if (ctx.cartes && /mang|trouver|gouter|envie|plat|menu/.test(q) && !CUISINES.some(([re]) => re.test(q))) {
    const ici = ctx.restos.filter((r) => (c.region ? r.region === c.region : !trajet(pos, r).traversier && trajet(pos, r).auto <= (c.minutes ?? 75)));
    const l = chercherPlats(ctx.cartes, ici, c.region ? q.replace(norm(c.region), ' ') : q, { km: (r) => trajet(pos, r).km, max: 3 });
    if (l.length) return { texte: `D’après les menus que j’ai lus ${ou} : ${l.map(({ o, x }) => `${x.n} chez ${o.nom}, ${x.p.length ? `${x.p[0]}${x.p[1] && x.p[1] !== x.p[0] ? ` à ${x.p[1]}` : ''} MXN` : 'prix non publié'}${x.r ? ' (plat recommandé)' : ''}`).join(' ; ')}. Les prix peuvent avoir changé depuis.`, cartes: l.map(({ o }) => ({ type: 'resto', id: o.id })) };
  }
  if (/manger|resto|restaurant|souper|diner|dejeuner|brunch|taco|sushi|steak|michelin|ceviche|fruits de mer/.test(q)) {
    const cui = CUISINES.find(([re]) => re.test(q)), max = c.minutes ?? 30;
    const okT = (t) => (c.region ? true : !t.traversier && (c.pied ? t.pied : t.auto) <= max);
    const l = ctx.restos.filter((r) => (!c.region || r.region === c.region) && (!cui || (cui[1] === 'michelin' ? r.michelin : cui[1] === 'vue' ? r.vue : r.styles.includes(cui[1]))))
      .map((r) => ({ r, t: trajet(pos, r), d: detour(r).note })).filter((x) => okT(x.t)).sort((a, b) => b.d - a.d).slice(0, 3).map((x) => ({ type: 'resto', id: x.r.id }));
    let complement = [];
    if (l.length < 3 && cui?.[2]) {
      const re = new RegExp(cui[2]);
      complement = ctx.lieux.filter((x) => x.c === 'resto' && (re.test(x.k ?? '') || re.test(norm(x.n)))).map((x) => ({ x, t: trajet(pos, { lat: x.y, lon: x.x }) })).filter((y) => !y.t.traversier && (c.pied ? y.t.pied : y.t.auto) <= max).sort((a, b) => a.t.km - b.t.km).slice(0, 3 - l.length).map((y) => ({ type: 'lieu', id: y.x.i }));
    }
    const sujet = cui ? { tacos: 'les tacos', sushi: 'les sushis', michelin: 'le Guide Michelin', vue: 'une vue sur l’eau', steakhouse: 'les grillades', 'déjeuner': 'le déjeuner' }[cui[1]] ?? `« ${cui[1]} »` : 'manger';
    if (!l.length && !complement.length) return { texte: `Je n’ai rien trouvé pour ${sujet} ${ou} à moins de ${max} minutes. Essaie avec plus de temps.`, cartes: [] };
    return { texte: `Pour ${sujet} ${ou}${c.region ? '' : `, à ${max} minutes ou moins ${c.pied ? 'à pied' : 'en auto'}`} : ${l.length ? 'voici mes choix, classés selon Michelin, des guides indépendants et des avis recoupés, pas selon les étoiles Google.' : ''}${commander(ctx, l[0])}${complement.length ? `${l.length ? ' Je complète avec' : 'voici'} les plus proches sur la carte, sans avis vérifié.` : ''}`, cartes: [...l, ...complement] };
  }
  if (/meteo|pluie|pleut|temps fait|soleil/.test(q) && !/faire|activite|sortie/.test(q)) {
    const p = ctx.prevision(c.jour, pos);
    return { texte: p ? `${quand[0].toUpperCase()}${quand.slice(1)} ${ou} : jusqu’à ${Math.round(p.tmax)} °C, risque de pluie de ${p.pluie} %, rafales de ${Math.round(p.rafales)} km/h${p.uv ? `, indice UV de ${Math.round(p.uv)}` : ''}.` : 'La météo n’est pas disponible pour le moment.', cartes: [] };
  }
  if (/faire|activite|sortie|visiter|excursion|cenote|ruine|animaux|apres[- ]midi|matin|soir|occuper/.test(q)) {
    const p = ctx.prevision(c.jour, pos), pluie = p?.pluie >= 60 || /pluie|pleut/.test(q);
    const type = [[/cenote/, 'cenote'], [/ruine|maya/, 'ruines'], [/animaux|singe/, 'animaux'], [/gratuit/, 'gratuit']].find(([re]) => re.test(q))?.[1];
    const sous = type ? { ...ctx, activites: ctx.activites.filter((a) => a.types.includes(type)) } : ctx;
    const l = choisirActivites(sous, { pos, jour: c.jour, region: c.region, minutes: c.minutes ?? (/apres[- ]midi|soir/.test(q) ? 50 : 80), pluie });
    if (!l.length) {
      const s = suggerer(ctx, { pos, jour: c.jour, temps: 480, age: ctx.age ?? 2.5 });
      return s.length ? { texte: `Je n’ai pas de sortie vérifiée ${ou} dans ce délai. Voici ce qui est documenté dans les environs. Vérifie sur place si l’endroit convient aux enfants.`, cartes: s.map(({ type, id }) => ({ type, id })) } : { texte: `Je n’ai rien d’adapté ${ou} dans ce délai. Essaie avec plus de temps de route.`, cartes: [] };
    }
    const mt = p ? `${quand[0].toUpperCase()}${quand.slice(1)}, le risque de pluie est de ${p.pluie} %. ` : 'La météo n’est pas disponible, je me base sur la distance et l’âge. ';
    return { texte: `${mt}${pluie ? (l[0].a.pluie ? 'Je privilégie les sorties à l’abri. ' : 'Je n’ai rien à l’abri dans ce délai : profite d’une accalmie. ') : ''}Mon premier choix : ${l[0].a.nom}, ${phraseTrajet(l[0].t)}. ${l[0].a.enfant.raison}`, cartes: l.map(({ a }) => ({ type: 'activite', id: a.id })) };
  }
  const mots = q.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const trouve = mots.length ? ctx.lieux.filter((x) => mots.some((w) => norm(x.n).includes(w))).map((x) => ({ x, t: trajet(pos, { lat: x.y, lon: x.x }) })).sort((a, b) => a.t.km - b.t.km).slice(0, 4) : [];
  if (trouve.length) return { texte: 'Je ne suis pas certain d’avoir compris, mais voici des lieux dont le nom correspond.', cartes: trouve.map(({ x }) => ({ type: 'lieu', id: x.i })) };
  return { texte: 'Je peux t’aider pour les plages, les sorties, les repas, les beach clubs, un verre, le yoga, les événements, les commerces, la météo, les pesos et les itinéraires. Essaie : « Où manger des tacos à moins de 15 minutes ? »', cartes: [] };
}
function proches(ctx, cats, pos, n, { minutes, pied }) {
  const i = ile(pos);
  return ctx.lieux.filter((x) => cats.includes(x.c) && ile({ lat: x.y, lon: x.x }) === i).map((x) => ({ x, t: trajet(pos, { lat: x.y, lon: x.x }) }))
    .filter(({ t }) => (pied ? t.pied : t.auto) <= (minutes ?? 60)).sort((a, b) => a.t.km - b.t.km).slice(0, n * 3)
    .map(({ x, t }) => ({ type: 'lieu', id: x.i, km: t.km, ouvert: ouvert(x.h, ctx.maintenant, fuseau({ lat: x.y, lon: x.x })) }))
    .sort((a, b) => rangLieu(a) - rangLieu(b)).slice(0, n);
}
// Un lieu ouvert gagne sur un horaire inconnu s'il n'est pas beaucoup plus loin ; un lieu fermé recule.
const rangLieu = (c) => c.km + (c.ouvert === true ? 0 : c.ouvert === false ? 15 : 2.5);
