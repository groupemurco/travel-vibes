// Les questions du quotidien : un verre au coucher du soleil, un beach club, du yoga demain matin, deux heures à occuper, une soirée à deux.
// Même règle que l'assistant : on répond avec les données du guide, et on dit ce qui manque.
import { enRoute, fmtMin, fuseau, trajet } from './geo.js';
import { ouvert } from './heures.js';
import { fenetre, heureDe } from './concierge.js';
import { detour } from './score.js';
import { clubsDuJour, coucherSoleil, dans, UNIVERS, valeurClub } from './genres.js';

const iso = (ctx, n) => new Date(+ctx.maintenant + n * 864e5 - 5 * 36e5).toISOString().slice(0, 10), dow = (ctx, n) => new Date(`${iso(ctx, n)}T12:00:00Z`).getUTCDay();
const maj = (x) => x[0].toUpperCase() + x.slice(1), un = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] ?? '');
const carte = (o) => ({ type: o.type, id: o.id });
const bas = (x) => x.charAt(0).toLowerCase() + x.slice(1);
// Lieux d'un genre autour d'un point : fiches vérifiées d'abord, puis la carte libre.
function autour(ctx, test, pos, { region, max = 45, n = 4, jour = 0, minute = null, sansFerme = true }) {
  const ouverture = (o) => (o.type === 'activite' ? (() => { const f = fenetre(o.x.horaires?.v, dow(ctx, jour)); return f === 'ferme' ? false : !f || minute == null ? null : minute >= f[0] && minute < f[2]; })() : jour === 0 && o.x.h ? ouvert(o.x.h, ctx.maintenant, fuseau(o)) : null);
  return ctx.tous.filter((o) => ['activite', 'lieu', 'decouverte'].includes(o.type) && test(o) && (!region || (o.region ?? region) === region)).map((o) => ({ o, t: trajet(pos, o), ou: ouverture(o) }))
    .filter((x) => !x.t.traversier && x.t.auto <= max && !(sansFerme && x.ou === false)).map((x) => ({ ...x, s: (x.o.type === 'activite' ? 40 + ({ oui: 15, selon: 5, non: -60 }[ctx.synthese?.(x.o)?.v] ?? 0) : 0) + (x.ou ? 10 : 0) - x.t.auto })).sort((a, b) => b.s - a.s).slice(0, n);
}
export const FILTRES = [ // [mots, univers, filtre, nom dans la phrase]
  [/yoga|pilates|medit/, 'forme', 'yoga', 'du yoga ou du pilates'], [/massage|\bspas?\b|hammam|temazcal|bain thermal|thermaux/, 'forme', 'massage', 'un massage ou un spa'], [/padel|tennis|pickleball/, 'forme', 'padel', 'du padel ou du tennis'], [/\bgyms?\b|musculation|crossfit|m entrainer|salle de sport/, 'forme', 'gym', 'un gym'],
  [/rooftop|sur (le|un) toit/, 'soir', 'rooftop', 'un bar sur un toit'], [/\bjus\b|smoothie|bol de fruits|acai/, 'soir', 'jus', 'un jus ou un smoothie'], [/(cafe|cafes) (de )?special|bon cafe|\bcafes?\b/, 'soir', 'cafe', 'un bon café'],
  [/(cours|lecon)s? de (danse|salsa|bachata)|salsa|danser|bachata/, 'soir', 'danse', 'danser'], [/musique live|musique|concert|spectacle/, 'soir', 'musique', 'de la musique'], [/bars? (sur|de) (la )?plage/, 'soir', 'sable', 'un bar sur la plage'], [/cocktail|\bbars?\b|\bverre\b|apero|happy hour|terrasse|mezcal|margarita/, 'soir', 'bar', 'prendre un verre'],
  [/cours de cuisine|cuisiner/, 'petits', 'cuisine', 'un cours de cuisine'], [/poterie|ceramique|peinture|argile/, 'petits', 'poterie', 'un atelier de poterie ou de peinture'], [/chocolat|cacao/, 'petits', 'chocolat', 'du chocolat'], [/\bvelos?\b|bicyclette/, 'petits', 'velo', 'une balade à vélo'],
  [/artisanat|artisan|souvenir|boutique/, 'petits', 'artisanat', 'de l’artisanat'], [/aires? de jeux|terrains? de jeux?|balancoire|modules/, 'petits', 'jeux', 'une aire de jeux'], [/\bparcs?\b(?! (aquatique|xcaret|national))|promenade|se promener/, 'petits', 'parc', 'une promenade'], [/glacier|glaces?\b|patisserie|creme glacee/, 'petits', 'douceur', 'une glace ou une pâtisserie'], [/ferme (pour|avec|aux|d)|\bfermes\b|animaux de la ferme/, 'petits', 'ferme', 'une ferme ou des animaux'],
];
const EN = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 };

// Ce qui tient vraiment dans un trou de l'horaire : la route aller et retour, le temps sur place, l'heure de fermeture, la pluie et la noirceur.
const PLACES = [['jeux', 40, 58], ['jeuxint', 60, 44], ['zoo', 75, 46], ['ferme', 60, 40], ['musee', 50, 30], ['glace', 25, 36], ['parc', 40, 34], ['boulangerie', 20, 22], ['cafe', 40, 26], ['biblio', 40, 16], ['atelier', 60, 24], ['cinema', 120, 12]];
const ABRI = ['jeuxint', 'musee', 'glace', 'boulangerie', 'cafe', 'biblio', 'atelier', 'cinema'], DEHORS = ['jeux', 'parc', 'zoo', 'ferme'], JOUR = ['musee', 'biblio', 'atelier', 'zoo', 'ferme'];
export function dansLeTemps(ctx, { pos, temps, petit, n = 4 }) {
  const now = ctx.minute ?? ctx.heure * 60, meteo = ctx.prevision(0, pos), nuit = now + 45 > coucherSoleil(pos, iso(ctx, 0)), pluie = meteo?.pluie >= 60 || meteo?.code >= 61, chaud = now >= 660 && now <= 930, l = [];
  for (const s of ctx.suggerer({ pos, jour: 0, temps, age: petit ? Math.min(ctx.age ?? 2.5, 5) : ctx.age, n: 12 })) {
    const o = ctx.tous.find((x) => x.type === s.type && String(x.id) === String(s.id)); if (!o) continue;
    const f = o.type === 'activite' ? fenetre(o.x.horaires?.v, dow(ctx, 0)) : null, t = trajet(pos, o); if (f === 'ferme' || (f && (now + t.auto < f[0] || now + t.auto + 15 > f[1])) || (nuit && !s.abri && !f)) continue;
    l.push({ o, s: s.s + (Array.isArray(f) ? 15 : 0), t, place: s.total - 2 * t.auto });
  }
  const par = {}, rayon = Math.min(20, temps / 3);
  for (const o of ctx.tous) {
    const p = o.type === 'lieu' && PLACES.find(([c]) => c === o.c); if (!p || Math.abs(o.lat - pos.lat) > 0.25 || Math.abs(o.lon - pos.lon) > 0.25 || /sans nom/i.test(o.nom ?? '') || (DEHORS.includes(o.c) && (pluie || nuit)) || (o.c === 'cinema' && !nuit && !pluie) || (petit && o.c === 'cinema')) continue;
    const t = trajet(pos, o); if (t.traversier || t.auto > rayon || 2 * t.auto + p[1] > temps) continue;
    const ou = o.x.h ? ouvert(o.x.h, ctx.maintenant, fuseau(o)) : null; if (ou === false || (ou == null && JOUR.includes(o.c) && (now < 570 || now + p[1] > 1050))) continue; // Sans horaire publié, un musée le soir est une porte close.
    const abri = ABRI.includes(o.c); (par[o.c] ??= []).push({ o, t, place: p[1], ou, s: p[2] + (petit ? 0 : ['jeux', 'jeuxint', 'glace'].includes(o.c) ? -40 : 12) + (ou ? 10 : 0) + ((chaud || pluie) && abri ? 18 : 0) - (chaud && DEHORS.includes(o.c) ? 26 : 0) - t.auto * 1.2 });
  }
  for (const x of Object.values(par)) x.sort((a, b) => b.s - a.s).slice(0, 2).forEach((y, i) => l.push({ ...y, s: y.s - i * 12 }));
  const vus = new Set(), noms = new Set(); // Un même endroit revient parfois sous deux fiches.
  return { top: l.sort((a, b) => b.s - a.s).filter((x) => !vus.has(x.o.cle) && vus.add(x.o.cle) && !noms.has(x.o.nom) && noms.add(x.o.nom)).slice(0, n), nuit, pluie, chaud };
}

export const CHERCHE = /activite|\bfaire\b|\bfait\b|sortie|sortir|occuper|\bidees?\b|jouer|amuser|ou aller/;
export function envie(q, c, ctx, { pos, ou, quand }) {
  if (!ctx.tous) return null;
  const jour = c.jour, region = c.region, max = c.minutes ?? 45, manger = /manger|resto|souper|tacos?\b/.test(q), moment = /matin/.test(q) ? 540 : /apres[- ]midi/.test(q) ? 900 : /soir/.test(q) ? 1170 : jour === 0 ? null : null, usd = ctx.taux?.mxnParUsd;
  const petit = /fille|fils|enfant|bebe|petite?s?\b|famille/.test(q) || (ctx.age ?? 99) < 5;
  const now = ctx.minute ?? (ctx.heure ?? 12) * 60, soleil = coucherSoleil(pos, iso(ctx, jour)), couche = jour === 0 && now > soleil - 10; // Trop tard pour celui d'aujourd'hui.
  const min = (e) => +e.heure.slice(0, 2) * 60 + +e.heure.slice(3);

  // Comparer deux lieux nommés.
  if (/\bcompare|comparaison|plutot .* ou /.test(q)) {
    const noms = q.replace(/.*?(compare[rz]?|comparaison (de|entre)|plutot)\s*/, '').split(/\s+(?:et|ou|avec|a|vs)\s+|,/).map((x) => x.trim()).filter((x) => x.length > 2), l = noms.map((n) => ctx.trouverNom(n)).filter(Boolean), cles = [...new Set(l)];
    if (cles.length > 1) return { texte: `Je mets ${cles.length > 2 ? 'ces trois lieux' : 'ces deux lieux'} côte à côte.`, comparer: cles.slice(0, 3), cartes: [] };
    return { texte: 'Écris les deux noms, par exemple : « Compare La Zebra et Ziggy ». Tu peux aussi ouvrir une fiche et toucher « Comparer ».', cartes: cles.map((k) => { const [t, ...i] = k.split(':'); return { type: t, id: i.join(':') }; }) };
  }
  // Des arrêts sur la route.
  if (/en chemin|en route (vers|pour)|sur la route|sur le chemin|arrets? (vers|entre|en)/.test(q) && region) return { texte: `Je cherche ce qui vaut un arrêt entre ici et ${region}, avec le détour en minutes.`, chemin: region, cartes: [] };
  // Fêtes, rendez-vous de la semaine.
  // Le soir, la plupart des sites sont fermés : on propose ce qui vit après le coucher du soleil.
  const soiree = (abri = false) => {
    const l = abri ? [] : autour(ctx, (o) => !(o.type === 'activite' && o.x.types.includes('cafe')) && (dans('soir')(o) || dans('petits', 'douceur')(o)), pos, { region, max: Math.min(max, 30), jour, minute: 1170, n: 12 }).filter((x) => !petit || (x.o.type === 'activite' ? x.o.x.enfant.v !== 'non' : !['bar', 'nuit'].includes(x.o.c))).slice(0, 3);
    const tables = ctx.restos.filter((r) => (region ? r.region === region : true) && !(petit && r.enfant === 'non') && ctx.ouvertA?.(r, jour, 1140) !== false).map((r) => ({ r, t: trajet(pos, r), n: detour(r).note + (ctx.ouvertA?.(r, jour, 1140) ? 25 : 0) + (petit && r.enfant === 'oui' ? 20 : 0) })).filter((x) => !x.t.traversier && x.t.auto <= 30).sort((a, b) => b.n - a.n).slice(0, 2);
    return l.length + tables.length ? { texte: `${abri ? 'À l’abri à cette heure-ci, il reste surtout les restaurants.' : `Le soleil se couche vers ${heureDe(soleil)} ${quand}. Après, les cénotes et les ruines sont fermés.`} ${tables.length ? `Je commencerais par souper chez ${tables[0].r.nom}, à ${fmtMin(tables[0].t.auto)} ${enRoute(tables[0].r)}` : 'Voici ce qui reste vivant le soir'}${tables.length && l.length ? `, puis ${l[0].o.nom}` : ''}. ${abri ? '' : `Aucun événement vérifié ${ou} ${jour ? quand : 'ce soir'}.`}`, cartes: [...tables.map((x) => ({ type: 'resto', id: x.r.id })), ...l.map((x) => carte(x.o))] } : null;
  };
  const ceSoir = /(faire|sortir) (ce|demain) soir/.test(q);
  if (!/beach ?club/.test(q) && (ceSoir || /evenement|festival|carnaval|\bfetes?\b(?! foraine)|\bferia\b|que se passe|quoi de prevu|sortir ce soir|soirees? (gratuite|de la semaine)/.test(q)) && ctx.evenements) {
    const precis = /ce soir|demain|aujourd/.test(q), l = ctx.evenements({ pos, region, jour: precis ? jour : null, jours: /carnaval|festival|feria/.test(q) ? 90 : 21, theme: /carnaval/.test(q) ? /carnaval/i : null })
      // Ce qui est fini ne sert plus. « Ce soir » commence à 16 h, et ce qui a une heure passe devant.
      .filter((e) => !precis || !e.heure || (!(jour === 0 && min(e) + 120 < now) && !(/soir/.test(q) && min(e) < 960))).sort((a, b) => (precis && /soir/.test(q) ? !a.heure - !b.heure : 0));
    if (ceSoir && !l.length) return soiree();
    const fete = /carnaval|festival|feria|fete/.test(q), partout = fete && !l.length ? ['Mérida', 'Valladolid', 'Cozumel', 'Holbox', 'Playa del Carmen', 'Cancún'].flatMap((r) => ctx.evenements({ pos, region: r, jours: 120, theme: /carnaval/.test(q) ? /carnaval/i : null })).filter((e) => !e.hebdo) : [];
    if (partout.length) return { texte: `Rien d’annoncé ${ou}, mais voici les prochaines dates dans la région. ${partout.some((e) => !e.sur) ? 'Une date « à confirmer » n’est pas encore officielle.' : ''}`, evenements: partout.sort((a, b) => a.du.localeCompare(b.du)).slice(0, 5).map((e) => e.id), cartes: [] };
    const loin = l.length ? [] : ctx.evenements({ pos, region: 'Mérida', jour: precis ? jour : null, jours: 21 });
    return { texte: l.length ? `Voici ce qui est annoncé ${ou}${precis ? ` ${quand}` : ' prochainement'}. ${l.some((e) => !e.sur) ? 'Une date « à confirmer » n’est pas encore officielle.' : ''}` : `Je n’ai aucun événement vérifié ${ou}${precis ? ` ${quand}` : ''}.${loin.length ? ' À Mérida, par contre :' : ''}`, evenements: (l.length ? l : loin).slice(0, 5).map((e) => e.id), cartes: [] };
  }
  // Un verre au coucher du soleil.
  if (/couch(er|ant)s? (de |du )?soleil|sunset|crepuscule/.test(q)) {
    const j = couche ? 1 : jour, s = couche ? coucherSoleil(pos, iso(ctx, 1)) : soleil, nuages = ctx.prevision(j, pos), l = autour(ctx, dans('soir', 'coucher'), pos, { region, max: Math.max(max, 60), jour: j, minute: s - 30, n: 12 }).filter((x) => j || now < s - 60 || now + x.t.auto <= s - 5).sort((a, b) => (!j && now >= s - 60 ? a.t.auto - b.t.auto : 0)).slice(0, 4), ciel = nuages && (nuages.code >= 45 ? ' Le ciel sera chargé : peu de couleurs à attendre.' : nuages.code >= 3 ? ' Ciel couvert annoncé.' : '');
    return { texte: `${couche ? 'C’est passé pour aujourd’hui. Demain' : maj(quand)}, le soleil se couche vers ${heureDe(s)}. ${j === 0 && now > s - 60 ? 'Pars maintenant.' : `Arrive vers ${heureDe(Math.round((s - 45) / 5) * 5)} pour avoir une bonne place.`}${ciel ?? ''} ${l.length ? `Mon premier choix ${ou} : ${l[0].o.nom}, à ${fmtMin(l[0].t.auto)} ${enRoute(l[0].o)}. ${ctx.synthese?.(l[0].o)?.p ?? l[0].o.x.desc ?? ''}` : `Je n’ai pas de bar vérifié pour ça ${ou}. Sur la côte caraïbe, la mer regarde vers l’est : cherche plutôt un toit ou une lagune.`}${l.length && l[0].o.x.enfant?.v === 'non' && petit ? ' Plutôt entre adultes.' : ''}`, cartes: l.map((x) => carte(x.o)) };
  }
  // Beach clubs.
  if (/beach ?clubs?|clubs? de plage|lits? de plage|chaises? de plage/.test(q)) {
    const f = [[/famil|enfant|fille|petit/, 'famille'], [/calme|relax|tranquil/, 'calme'], [/fete|festif|dj/, 'fete'], [/luxe|chic/, 'luxe'], [/piscine/, 'piscine'], [/gratuit|sans minimum/, 'libre']].find(([re]) => re.test(q))?.[1];
    const ici = ctx.activites.filter((a) => dans('clubs', f)({ type: 'activite', x: a }) && (region ? a.region === region : !trajet(pos, a).traversier && trajet(pos, a).auto <= Math.max(max, 60)) && !(petit && a.enfant.v === 'non'));
    let l = clubsDuJour(ici, { classement: ctx.classement(jour), usd, petit, km: (a) => trajet(pos, a).km }); if (/moins cher|pas cher|economi/.test(q)) l = l.filter((x) => valeurClub(x.a, { usd, petit })).sort((a, b) => (ctx.engage(a.a) ?? 1e9) - (ctx.engage(b.a) ?? 1e9));
    if (!l.length) return { texte: `Je n’ai pas de beach club vérifié ${ou} qui corresponde. Essaie sans ce critère, ou ouvre « Beach clubs » dans Explorer.`, cartes: [] };
    const b = l[0];
    return { texte: `${maj(quand)}, je choisirais ${b.a.nom}${b.valeur != null ? ` (rapport qualité-prix de ${b.valeur} sur 100, calculé par le guide)` : ''}${b.pour.length ? ` : ${un(b.pour)}` : ''}. ${b.mer ? `La plage voisine est notée ${b.mer.note} sur 100 ${quand}.` : 'L’état de la plage voisine n’est pas disponible.'} ${ctx.prixDe?.(b.a) && !b.pour.includes('aucun minimum') ? `${ctx.prixDe(b.a)}. ` : ''}Les minimums changent souvent : confirme avant de t’installer.`, cartes: l.slice(0, 4).map((x) => ({ type: 'activite', id: x.a.id })), comparer: l.length > 1 ? l.slice(0, 3).map((x) => `activite:${x.a.id}`) : null };
  }
  // Une soirée à deux.
  if (/en couple|romantique|amoureux|en tete a tete|\ba deux\b|sans (les )?enfants?/.test(q) && !/journee/.test(q)) {
    const sur = (k) => (o) => o.type === 'activite' && dans('soir', k)(o), verre = autour(ctx, sur('coucher'), pos, { region, max: Math.max(max, 45), n: 1, jour })[0] ?? autour(ctx, sur('bar'), pos, { region, max, n: 1, jour })[0];
    const tables = ctx.restos.filter((r) => (region ? r.region === region : true) && ctx.ouvertA?.(r, jour, 1170) !== false).map((r) => ({ r, t: trajet(pos, r), n: detour(r).note + (r.styles.includes('gastronomique') ? 25 : 0) + (r.vue ? 15 : 0) + (r.michelin ? 10 : 0) + (r.enfant === 'non' ? 8 : 0) })).filter((x) => !x.t.traversier && x.t.auto <= Math.max(max, 45) && x.n > 30).sort((a, b) => b.n - a.n).slice(0, 2);
    const suite = autour(ctx, dans('soir', 'musique'), pos, { region, max, n: 3, jour, minute: 1260 }).filter((x) => x.o.type === 'activite' && x.o.id !== verre?.o.id)[0], etapes = [verre && (couche ? `un verre chez ${verre.o.nom}` : `un verre chez ${verre.o.nom} vers ${heureDe(Math.max(Math.round((soleil - 45) / 5) * 5, jour ? 0 : Math.ceil((now + verre.t.auto) / 5) * 5))}, avant le coucher du soleil`), tables[0] && `le souper chez ${tables[0].r.nom}`, suite && `la musique chez ${suite.o.nom}`].filter(Boolean);
    if (!etapes.length) return { texte: `Je n’ai rien de vérifié ${ou} pour une soirée à deux. Essaie avec plus de route.`, cartes: [] };
    return { texte: `Pour une soirée à deux ${ou} : ${etapes.join(', puis ')}. ${tables[0] ? 'Réserve la table.' : ''}${(ctx.age ?? 99) < 12 ? ' Pense à faire garder les enfants.' : ''}${verre?.o.x.horaires || suite?.o.x.horaires ? '' : ' Confirme les heures.'}`, cartes: [verre && carte(verre.o), ...tables.map((x) => ({ type: 'resto', id: x.r.id })), suite && carte(suite.o)].filter(Boolean) };
  }
  // « Une activité avec un enfant de 2 ans », « il pleut, on fait quoi ? » : le plus simple, tout près, à partir de maintenant.
  const pleut = /pluie|pleut|pleuvoir|pluvieu/.test(q), jeune = /enfant|fille|fils|bebe|petite?s?\b|famille|\b\d+ (ans|mois)/.test(q);
  if ((pleut || jeune) && jour === 0 && !region && !manger && !ctx.nomExact && CHERCHE.test(q) && !/cenote|ruine|animaux|gratuit|matin|apres[- ]midi|pesos|dollar|\$|\d+ ?h\b|heures?\b|journee|convient|\bcet?te\b/.test(q)) {
    const c2 = pleut ? { ...ctx, prevision: (j, p) => ({ ...ctx.prevision(j, p), pluie: 90 }) } : ctx, sec = (o) => (o.type === 'activite' ? o.x.pluie || o.x.types.includes('atelier') : ABRI.includes(o.c)), prix = (o) => (o.type === 'activite' ? Math.min(35, (ctx.cout?.(o.x) ?? 0) / 90) : 0);
    const { top, nuit } = dansLeTemps(c2, { pos, temps: 180, petit, n: 30 }), l = top.filter((x) => (!pleut || sec(x.o)) && !(petit && ['cafe', 'boulangerie'].includes(x.o.c)) && ctx.synthese?.(x.o)?.v !== 'non').map((x) => ({ ...x, s: x.s - x.t.auto - prix(x.o) })).sort((a, b) => b.s - a.s).slice(0, 4);
    if (!l.length && nuit) { const s = soiree(pleut); if (s) return s; }
    if (l.length) return { texte: `${pleut ? 'À l’abri, le plus simple' : nuit ? 'À cette heure-ci, le plus simple' : 'Le plus simple'} ${ou} : ${l[0].o.nom}, à ${fmtMin(Math.max(1, l[0].t.auto))} ${enRoute(l[0].o)}. ${l[0].o.type === 'activite' ? (petit ? l[0].o.x.enfant.raison : l[0].o.x.desc) : 'Trouvé sur la carte libre, sans avis vérifié.'}`, cartes: l.map((x) => carte(x.o)) };
  }
  // Les prochaines heures.
  const h = q.match(/(\d|un|une|deux|trois|quatre)?\s*prochaines? heures?/) ?? (/tout de suite|\bmaintenant\b|la,? la/.test(q) && /faire|occuper|aller/.test(q) ? [null, 'deux'] : null);
  if (h && !manger) {
    const temps = (+h[1] || EN[h[1]] || (h[0]?.includes('heures') ? 2 : 1)) * 60, { top, nuit, pluie, chaud } = dansLeTemps(ctx, { pos, temps, petit });
    if (nuit && top.length < 2) { const s = soiree(); if (s) return s; }
    if (!top.length) return { texte: `Rien de vérifié ne tient en ${fmtMin(temps)} ${ou}${nuit ? ' à cette heure-ci' : ''}. Essaie avec plus de temps, ou demande un café ou une glace.`, cartes: [] };
    return { texte: `Pour les ${temps / 60 > 1 ? `${temps / 60} prochaines heures` : 'soixante prochaines minutes'}, route comprise : ${top[0].o.nom}, à ${fmtMin(top[0].t.auto)} ${enRoute(top[0].o)}.${top[0].o.type === 'activite' ? ` ${petit ? top[0].o.x.enfant.raison : top[0].o.x.desc}` : ''}${pluie ? ' La pluie est probable : garde un plan à l’abri.' : chaud && petit ? ' Il est midi passé ou presque : cherche l’ombre et apporte de l’eau.' : nuit ? ' Il fera noir bientôt : j’ai écarté ce qui se visite de jour.' : ''}`, cartes: top.map((x) => carte(x.o)) };
  }
  // Un genre précis : yoga, bar, café, atelier…
  if ((manger && !/chocolat/.test(q)) || ctx.nomExact) return null;
  const f = FILTRES.find(([re]) => re.test(q)); if (!f || /combien|convient|adapte/.test(q)) return null;
  const [, u, k, nom] = f, l = autour(ctx, dans(u, k), pos, { region, max, jour, minute: moment, n: 5 }), v = l.filter((x) => x.o.type === 'activite'), evts = ['danse', 'musique'].includes(k) ? ctx.evenements?.({ pos, region, jour: /demain|soir|aujourd/.test(q) ? jour : null, jours: 7, theme: k === 'danse' ? /danse/ : /musique|danse|spectacle/ }) ?? [] : [];
  if (!l.length && !evts.length) return { texte: `Je n’ai rien trouvé pour ${nom} ${ou} à ${max} minutes ou moins. Essaie avec plus de route, ou regarde dans Explorer, « ${UNIVERS[u][1]} ».`, cartes: [] };
  const b = v[0] ?? l[0], hr = b?.o.x.horaires?.v, momentTxt = moment === 540 ? ` ${quand === 'aujourd’hui' ? 'ce' : quand} matin` : jour ? ` ${quand}` : '';
  return { texte: `${b && (v.length || !evts.length) ? `Pour ${nom}${momentTxt}, ${v.length ? 'mon premier choix' : 'le plus proche sur la carte'} ${ou} : ${b.o.nom}, à ${fmtMin(b.t.auto)} ${enRoute(b.o)}. ${v.length ? `${hr ? `Horaire publié : ${bas(hr)}.` : 'Horaire non publié : écris-leur avant de partir.'}${ctx.prixDe?.(b.o.x) ? ` ${ctx.prixDe(b.o.x)}.` : ''}` : 'Aucun avis vérifié : confirme avant d’y aller.'}${l.length > v.length && v.length ? ' Les autres viennent de la carte libre, sans avis vérifié.' : ''}` : `Voici ce qui est prévu pour ${nom} ${ou}.`}`, cartes: l.map((x) => carte(x.o)), evenements: evts.slice(0, 3).map((e) => e.id) };
}
