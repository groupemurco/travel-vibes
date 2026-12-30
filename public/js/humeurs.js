// Le moteur des idées personnelles : l'humeur, l'heure, la météo, ta position et ce que tes gestes ont appris au guide.
// Tout se calcule sur le téléphone. Chaque idée porte une raison tirée d'un fait de la fiche ou d'un de tes gestes.
import { D, isoJour } from './donnees.js';
import { E, classement, contexte, disparu, distance, notePerso, ouvertMaintenant, qualite, rangDe, sauver, signaux, tous, trouver, visible } from './etat.js';
import { affinites, APPRIS, GOUTS, profil, toutPetit, traits } from './profil.js';
import { signaleFerme } from './signaler.js';
import { nb2, synthese } from './decision.js';
import { AMBIANCES, parPlat } from './tables.js';
import { dans, service } from './genres.js';
import { detour } from './score.js';
import { suggerer, candidats, norm } from './assistant.js';
import { dansLeTemps } from './envies.js';
import { enRoute, fmtMin, hache } from './geo.js';

const a = (o, ...k) => o.type === 'activite' && o.x.types.some((x) => k.includes(x)), r = (o) => o.type === 'resto', lieu = (o, ...k) => !!o.nom && o.type !== 'activite' && k.includes(o.c);
const phrase1 = (t) => { const p = String(t ?? '').split(/(?<=\.)\s/)[0].replace(/\.$/, ''); return p.length <= 90 ? p : null; };
const mer = (o, j) => classement(j).find((c) => c.plage.id === o.id);
// Chaque humeur : [photo, nom, raison]. La raison rend null si rien dans la fiche ne la justifie.
export const HUMEURS = {
  detente: ['plage.1', 'Détente', (o, j) => (o.type === 'plage' ? (() => { const c = mer(o, j); return c?.note >= 60 && c.baignade === 'favorable' ? (c.vague < 0.05 ? 'Une eau sans vagues' : 'Une mer calme') : null; })() : o.x.club?.amb?.includes('calme') ? 'Un beach club à l’ambiance relaxante' : a(o, 'promenade') ? 'Une promenade sans hâte' : a(o, 'cafe') ? 'Un café pour souffler' : r(o) && AMBIANCES.calme[1](o) ? 'Une table décrite comme calme' : r(o) && AMBIANCES.vert[1](o) ? 'Une table entourée de verdure' : lieu(o, 'parc') ? 'Un parc pour marcher un peu' : null)],
  aventure: ['cenote', 'Aventure', (o) => (a(o, 'cenote') ? 'Un cénote à explorer' : a(o, 'ruines') ? 'Une cité maya à parcourir' : a(o, 'nautique') ? 'Une sortie sur l’eau' : a(o, 'excursion') ? 'Une vraie excursion' : a(o, 'parc') ? 'Un grand parc à explorer' : o.type === 'decouverte' && ['voir', 'faire'].includes(o.g) && o.x.e ? 'Un coin à découvrir' : null)],
  gastronomie: ['mole', 'Gastronomie', (o) => (r(o) ? (detour(o.x).note >= 45 ? detour(o.x).preuves[0][1] : null) : a(o, 'cuisine', 'chocolat') ? 'Un atelier où l’on goûte' : lieu(o, 'marche') ? 'Un marché pour goûter' : null)],
  famille: ['balancoire', 'Famille', (o) => (o.type === 'activite' ? (!service(o.x) && o.x.enfant.v === 'oui' ? phrase1(o.x.enfant.raison) ?? 'Facile avec un tout-petit' : null) : o.type === 'plage' ? (o.x.enfant >= 8 ? `Notée ${o.x.enfant} sur 10 pour les petits` : null) : r(o) ? (o.x.enfant === 'oui' ? 'Une table simple avec de jeunes enfants' : null) : lieu(o, 'jeux', 'jeuxint') ? 'Une aire de jeux' : lieu(o, 'zoo', 'ferme') ? 'Des animaux à voir' : null)],
  romantique: ['soleil', 'Romantique', (o) => (r(o) ? (AMBIANCES.soiree[1](o) ? 'Une table pour une belle soirée' : o.x.vue ? 'Une table avec vue sur l’eau' : null) : a(o, 'coucher') ? 'Un bel endroit au coucher du soleil' : a(o, 'rooftop') ? 'Un verre sur un toit' : o.x.club?.amb?.includes('luxe') ? 'Un beach club soigné' : null), true],
  bienetre: ['lotus', 'Bien-être', (o) => (a(o, 'massage') ? 'Un massage ou un spa' : a(o, 'yoga') ? 'Une séance de yoga' : a(o, 'bienetre') ? 'Un moment pour le corps' : a(o, 'sport', 'gym', 'padel') ? 'De quoi bouger' : r(o) && o.x.styles.includes('végétal') ? 'Une cuisine végétale' : lieu(o, 'jus') ? 'Des jus et des smoothies' : null), true],
  local: ['fruits', 'Découverte locale', (o) => (r(o) && AMBIANCES.simple[1](o) ? 'Une table simple et locale' : rangDe(o)?.e === 'tresor' ? phrase1(atout(o)) ?? 'Un trésor caché' : lieu(o, 'marche', 'fruiterie', 'artisanat') ? 'Un commerce du quartier' : a(o, 'atelier') ? 'Un atelier à faire de ses mains' : a(o, 'culture') ? 'Pour comprendre la région' : null)],
};
export const humeur = () => (E.humeur?.jour === isoJour(0) && HUMEURS[E.humeur.v] ? E.humeur.v : null); // L'humeur vaut pour la journée. Demain, on repart à neuf.

// La sécurité passe avant les goûts et l'humeur. Un spa ou un bar réservé aux adultes ne sort que si l'humeur le demande, et la raison le dit.
const jeune = () => toutPetit() || !profil().pret;
const adulte = (o) => o.type === 'activite' && o.x.enfant.v === 'non' && service(o.x);
export function sur(o, h) {
  if (!visible(o) || signaleFerme(o.cle) || disparu(o) || o.x.ferme) return false;
  if (o.type === 'activite' && o.x.enfant.v === 'non' && jeune()) return !!HUMEURS[h]?.[3] && adulte(o);
  return !(o.type === 'resto' && o.x.enfant === 'non' && toutPetit());
}
const nombre = (s) => parseInt(hache(s), 36) % 1000;
// Un fait qui donne envie. Le nombre de pages Wikipédia classe un lieu, il n'explique rien.
const atout = (o) => rangDe(o)?.r.find((x) => !/Wikip/.test(x)) ?? null;
const minuscule = (t) => t.charAt(0).toLowerCase() + t.slice(1);
// Ce qui attire vers un lieu, et la phrase qui l'explique.
function attrait(o, { h, aff, jour = 0, pluie = false }) {
  const t = traits(o).filter((k) => aff.s[k]).sort((x, y) => aff.s[y] - aff.s[x]), g = t[0], bon = g && aff.s[g] > 0, m = h ? HUMEURS[h][2](o, jour) : null, vu = E.visites[o.cle], garde = E.favoris.has(o.cle) && !vu, perso = garde ? 'tu l’as gardé en favori' : bon ? minuscule((aff.pourquoi[g] ?? `Parce que tu as choisi « ${GOUTS[g]} »`).replace(/^Parce que /, '')) : null;
  const dit = synthese(o)?.p, preuve = (dit && (pluie || !/pluie/i.test(dit)) ? dit : o.type === 'activite' && o.x.enfant.v === 'oui' ? phrase1(o.x.enfant.raison) : null) ?? atout(o) ?? dit ?? null, fin = m && adulte(o) ? ', entre adultes' : '';
  const raison = m ? `${m}${fin}${perso ? `, et ${perso}` : ''}` : perso ? (garde ? 'Tu l’as gardé en favori et tu n’y es pas encore allé' : `Parce que ${perso}`) : preuve;
  return { s: Math.max(-25, Math.min(30, t.reduce((n, k) => n + aff.s[k], 0) * 6)) + (m ? 45 : 0) + (garde ? 10 : 0) - (vu ? 40 : 0) + nombre(isoJour(0) + o.cle) / 125 - (E.montres?.hier?.includes(o.cle) ? 18 : 0), m: !!m, g: g ?? traits(o)[0] ?? o.c ?? o.type, raison: raison ? `${raison.replace(/\.$/, '')}.` : null, perso: !!perso };
}
// Le meilleur d'une liste. Si assez de lieux vont avec l'humeur, les autres s'effacent.
function choisir(l, opt, pris) {
  const x = l.filter((y) => sur(y.o, opt.h) && !pris.some((p) => p.o.cle === y.o.cle || p.o.nom === y.o.nom)).map((y) => { const t = attrait(y.o, opt); return { ...y, ...t, s: y.s + t.s - (pris.some((p) => p.g === t.g) ? 22 : 0) }; }).filter((y) => y.raison), m = x.filter((y) => y.m);
  return (m.length ? m : x).sort((p, q) => q.s - p.s)[0] ?? null;
}
// Ce que la fiche dit du bon moment : une sortie du soir ne se propose pas à 7 h, ni un plan de pluie par beau temps.
function moment(o, min, pluie) {
  const t = `${synthese(o)?.p ?? ''} ${o.x.horaires?.v ?? ''}`; if (a(o, 'coucher', 'soiree', 'rooftop') && min < 930) return -80;
  return (/\b(soir|soirée|souper)\b/i.test(t) && !/matin|midi|journée/i.test(t) && min < 960 ? -60 : 0) - (/\b(midi|matin|déjeuner)\b/i.test(t) && !/soir/i.test(t) && min >= 960 ? 45 : 0) - (/pluie/i.test(synthese(o)?.p ?? '') && !pluie ? 35 : 0);
}
const REPAS = [[570, 'Au déjeuner', 510, true], [825, 'Au dîner', 750], [1200, 'Au souper', 1110]];
// Le repas qui vient. « Où souper » à 18 h ne montre pas d'abord une taquería du matin.
const TITRES = { 510: 'Où déjeuner', 750: 'Où dîner', 1110: 'Où souper' };
export function prochainRepas(ctx) {
  const now = ctx.heure * 60 + (ctx.minute % 60), r = REPAS.find(([fin]) => now < fin), min = r?.[2] ?? 540;
  return { min: r ? Math.max(min, now + 20) : min, jour: r ? 0 : 1, matin: r ? !!r[3] : true, titre: r ? TITRES[min] : 'Où déjeuner demain', mot: r ? ['pour le ', { 510: 'déjeuner', 750: 'dîner', 1110: 'souper' }[min]].join('') : 'pour le déjeuner de demain' };
}
// Points à ajouter ou à retirer à une table selon ce repas : horaire publié, puis ce que la fiche dit du bon moment.
export function pourRepas(ctx, o, r) {
  const ou = ctx.ouvertA(o.x, r.jour, r.min), m = moment(o, r.min, true);
  return (ou === false ? -90 : ou ? 14 : 0) + m + (r.matin && !o.x.styles.includes('déjeuner') ? -45 : 0) - (!r.matin && r.min >= 960 && o.x.styles.includes('déjeuner') && o.x.styles.length < 3 && ou !== true ? 30 : 0);
}
// Trois idées, chacune à son moment : tout de suite, au prochain repas, puis plus tard dans la journée ou demain.
export function programme(ctx = contexte(), h = humeur()) {
  const now = ctx.heure * 60 + (ctx.minute % 60), aff = affinites(signaux()), pris = [], guide = ctx.tous.filter((o) => ['activite', 'resto', 'plage'].includes(o.type)), pres = (o, max) => { const t = distance(o); return !t.traversier && t.auto <= max; }, ajouter = (x, quand, bas) => { if (x) pris.push({ ...x, quand, bas: bas(x) }); };
  const mouille = (j) => ctx.prevision(j, ctx.pos)?.pluie >= 60;
  let dehors = null;
  if (now >= 360 && now < 1290) {
    const d = dansLeTemps({ ...ctx, suggerer: (o) => suggerer(ctx, o) }, { pos: ctx.pos, temps: 150, petit: jeune(), n: 60 }); dehors = d;
    const l = d.top.filter((x) => x.t.auto <= 30).map((x) => ({ o: x.o, s: x.s, duree: x.place + 2 * x.t.auto })), deja = new Set(l.map((x) => x.o.cle));
    // Les beach clubs, spas et tables ne font pas partie des sorties en famille : l'humeur les fait entrer, s'ils sont ouverts à cette heure.
    if (h) for (const o of guide) if (o.type !== 'plage' && !deja.has(o.cle) && pres(o, 30) && ouvertMaintenant(o) === true && HUMEURS[h][2](o, 0)) l.push({ o, s: 40 + (qualite(o) ?? 40) * 0.3 - distance(o).auto, duree: 90 + 2 * distance(o).auto });
    ajouter(choisir(l.map((x) => ({ ...x, s: x.s + moment(x.o, now, mouille(0)) })), { h, aff, pluie: mouille(0) }, pris), 'Maintenant', (x) => `${pres(x.o, 5) ? 'Tout près' : `À ${fmtMin(distance(x.o).auto)} ${enRoute(x.o)}`}. Prévois ${fmtMin(Math.max(15, Math.round(x.duree / 15) * 15))} en tout.`);
  }
  const [, nom, min, matin] = REPAS.find(([fin, , de]) => now < fin && (h !== 'romantique' || de === 1110)) ?? [0, 'Demain au déjeuner', 540, true], demain = now >= 1200, plats = new Map(tablesDesPlats(ctx, 40).map((x) => [x.o.cle, x]));
  const tables = guide.filter((o) => o.type === 'resto' && pres(o, 40) && (!matin || o.x.styles.includes('déjeuner')) && ctx.ouvertA(o.x, demain ? 1 : 0, Math.max(min, now + 20)) !== false).map((o) => ({ o, s: detour(o.x).note * 0.6 - distance(o).auto * 0.7 + (plats.has(o.cle) ? 32 : 0) + (ctx.ouvertA(o.x, demain ? 1 : 0, Math.max(min, now + 20)) ? 12 : 0) + moment(o, min, true) })), table = choisir(tables, { h, aff }, pris);
  if (table && plats.has(table.o.cle) && !table.m) table.raison = plats.get(table.o.cle).raison;
  ajouter(table, nom, (x) => `À ${fmtMin(Math.max(1, distance(x.o).auto))} ${enRoute(x.o)}. ${ctx.ouvertA(x.o.x, demain ? 1 : 0, Math.max(min, now + 20)) === true ? 'Ouvert à cette heure-là.' : 'Heures à vérifier.'}`);
  const j = now < 780 ? 0 : 1, sorties = candidats(ctx, { pos: ctx.pos, jour: j, age: ctx.age }).filter((x) => x.route.auto <= 75 && (j || now + x.route.auto + x.place <= 1110)).map((x) => ({ o: trouver(x.type, x.id), s: x.s, duree: x.place + 2 * x.route.auto })).map((x) => ({ ...x, s: x.s + (x.o ? moment(x.o, 960, mouille(j)) : 0) - (x.duree < 60 ? 25 : 0) })).filter((x) => x.o);
  if (h) for (const o of guide) if (o.type === 'activite' && service(o.x) && pres(o, 45) && HUMEURS[h][2](o, j)) sorties.push({ o, s: 45 - distance(o).auto * 0.5, duree: 120 + 2 * distance(o).auto });
  ajouter(choisir(sorties, { h, aff, jour: j, pluie: mouille(j) }, pris), j ? 'Demain' : 'Plus tard aujourd’hui', (x) => (x.o.type === 'plage' ? `${mer(x.o, j).note} sur 100 ${j ? 'demain' : 'aujourd’hui'}, à ${fmtMin(distance(x.o).auto)} ${enRoute(x.o)}.` : `À ${fmtMin(distance(x.o).auto)} ${enRoute(x.o)}. Prévois ${fmtMin(Math.round(x.duree / 15) * 15)} en tout.`));
  retenir(pris.map((x) => x.o.cle));
  return { l: pris, table: table?.o.cle, perso: !!h || pris.some((x) => x.perso) || profil().plats.length > 0, ciel: dehors, titre: ctx.heure < 4 || ctx.heure >= 21 ? 'Pour demain' : ctx.heure < 11 ? 'Ce matin' : ctx.heure < 17 ? 'Cet après-midi' : 'Ce soir' };
}
// Ce qui a été montré hier passe son tour aujourd'hui : chaque matin apporte autre chose.
function retenir(cles) {
  const j = isoJour(0), m = E.montres?.jour === j ? E.montres : { jour: j, hier: E.montres?.auj ?? [], auj: [] }, n = [...new Set([...m.auj, ...cles])].slice(-15);
  if (m !== E.montres || n.length !== m.auj.length) { E.montres = { ...m, auj: n }; sauver('montres'); }
}

/* ---------- Tables selon tes plats préférés ---------- */
export function tablesDesPlats(ctx = contexte(), n = 8) {
  const plats = profil().plats; if (!plats.length) return [];
  const l = ctx.tous.filter((o) => o.type === 'resto' && sur(o) && !distance(o).traversier && distance(o).auto <= 45), v = new Map();
  for (const p of plats) for (const [cle, x] of parPlat(l, p, D.cartes) ?? []) {
    const o = tous().get(cle), y = v.get(cle), s = x.n ? 3 : x.dit ? 2 : 1; if (y) { y.s += 14; if (s <= y.p) continue; }
    v.set(cle, { o, p: s, s: (y?.s ?? detour(o.x).note * 0.5 - distance(o).auto * 0.6) + s * 8, raison: x.n ? `« ${x.n} » est au menu${x.p?.length ? `, ${nb2(x.p)} MXN` : ''}.` : x.dit ? `« ${p} » fait partie des plats recommandés.` : `Une table qui correspond à « ${p} ».` });
  }
  return [...v.values()].sort((x, y) => y.s - x.s).slice(0, n);
}
export const platPrefere = (p) => profil().plats.some((x) => norm(x) === norm(p));

/* ---------- Une plage dans un bon jour ---------- */
// On ne prévient que pour une mer vraiment belle : note haute, baignade favorable, sargasses connues et faibles. Demain compte aussi.
export function bellesMers(ctx = contexte(), n = 1) {
  const js = [0, 1, 2].map((j) => new Map(classement(j).map((c) => [c.plage.id, c]))), l = [];
  for (const p of D.plages) {
    const o = trouver('plage', p.id), garde = E.favoris.has(o?.cle); if (!o || p.auto || !sur(o)) continue;
    const t = distance(o); if (!garde && (t.traversier || t.auto > 75)) continue;
    for (const j of ctx.heure < 16 ? [0, 1] : [1]) {
      const c = js[j].get(p.id), sar = c?.composantes.sargasses; if (c?.note == null || c.baignade !== 'favorable' || c.alertes.length || !(sar?.niveau <= 1)) continue;
      const v = js.filter((_, i) => i !== j).map((m) => m.get(p.id)?.note).filter((x) => x != null), gain = v.length ? c.note - v.reduce((x, y) => x + y, 0) / v.length : 0;
      if (!(c.note >= (garde ? 78 : 86) || (c.note >= 78 && gain >= 7))) continue;
      const k = c.composantes; l.push({ o, c, j, s: c.note + gain + (garde ? 12 : 0) - t.auto * 0.15 - j * 5, raison: `${k.vagues.valeur}, sargasses : ${sar.valeur.toLowerCase()}, pluie ${/\d+/.exec(k.meteo.valeur)[0]} %.${gain >= 7 ? ' Nettement mieux que les jours voisins.' : ''}${garde ? ' Elle est dans tes favoris.' : ''}` });
    }
  }
  const vus = new Set(); return l.sort((x, y) => y.s - x.s).filter((x) => !vus.has(x.o.cle) && vus.add(x.o.cle)).slice(0, n);
}

/* ---------- Surprends-moi ---------- */
// Un endroit jamais visité, plutôt d'un genre que tu n'as pas encore essayé. Le hasard départage les bons, il ne repêche pas les mauvais.
export function surprise(ctx = contexte(), h = humeur(), hasard = Math.random) {
  const aff = affinites(signaux()), connus = new Set([...E.favoris, ...Object.keys(E.visites)].flatMap((c) => { const o = tous().get(c); return o ? traits(o) : []; })), vecu = E.favoris.size + Object.keys(E.visites).length;
  const pluie = ctx.prevision(0, ctx.pos)?.pluie >= 60, l = ctx.tous.filter((o) => (['activite', 'resto', 'plage'].includes(o.type) || (o.type === 'decouverte' && o.x.e)) && sur(o, h) && !(o.type === 'activite' && service(o.x) && !(h && HUMEURS[h][2](o, 0))) && !E.visites[o.cle] && !E.favoris.has(o.cle) && !distance(o).traversier && distance(o).auto <= 75);
  const noter = (o) => {
    const t = attrait(o, { h, aff, pluie }), neuf = vecu >= 2 ? traits(o).find((k) => !connus.has(k)) : null, tresor = rangDe(o)?.e === 'tresor', q = qualite(o) ?? (o.type === 'decouverte' ? 60 : 40), plus = (atout(o) ?? synthese(o)?.p ?? (o.type === 'activite' && o.x.enfant.v === 'oui' ? phrase1(o.x.enfant.raison) : null))?.replace(/\.$/, '');
    if (o.type === 'plage' && !(q >= 65)) return null; if (o.type === 'resto' && q < 30) return null; if (h && !t.m) return null;
    const raison = t.m ? t.raison : neuf ? `Nouveau pour toi : ${APPRIS[neuf].toLowerCase()}${plus ? `. ${plus}` : ''}.` : tresor && atout(o) ? `Un trésor caché. ${atout(o)}.` : t.raison; if (!raison) return null;
    return { o, raison, s: t.s * 0.5 + (neuf ? 22 : 0) + (tresor ? 20 : 0) + q * 0.3 - distance(o).auto * 0.25 - (ouvertMaintenant(o) === false ? 25 : 0) - (pluie && !(o.type === 'resto' || o.x.pluie) ? 30 : 0) - (E.surpris.includes(o.cle) ? 200 : 0) + hasard() * 34 };
  };
  const tard = (o) => ouvertMaintenant(o) === false || ((ctx.heure >= 16 || ctx.heure < 5) && (o.type === 'plage' || o.type === 'activite') && !a(o, 'soiree', 'coucher', 'rooftop', 'promenade') && ouvertMaintenant(o) !== true);
  const x = l.map(noter).filter(Boolean).sort((p, q) => q.s - p.s)[0] ?? null;
  if (x) { E.surpris = [...E.surpris.filter((c) => c !== x.o.cle), x.o.cle].slice(-25); sauver('surpris'); x.tard = tard(x.o); }
  return x;
}

/* ---------- Mes meilleures découvertes ---------- */
export function meilleures() {
  const l = Object.keys(E.notes).map((c) => ({ o: tous().get(c), note: notePerso(c), date: E.visites[c] ?? E.notes[c].date ?? '', mot: E.notes[c].t })).filter((x) => x.o && x.note).sort((x, y) => y.note - x.note || y.date.localeCompare(x.date)), notes = new Set(l.map((x) => x.o.cle));
  return { classees: l.filter((x) => x.note >= 3), moins: l.filter((x) => x.note < 3), sans: Object.keys(E.visites).filter((c) => !notes.has(c)).map((c) => tous().get(c)).filter(Boolean) };
}
// Ce que le guide a compris, du plus fort au plus faible, avec les gestes qui l'ont appris.
export function appris() {
  const { s, preuves } = affinites(signaux()), l = Object.keys(preuves).map((t) => ({ t, s: s[t], p: preuves[t].sort((x, y) => Math.abs(y.n) - Math.abs(x.n)).filter((x, i, m) => m.findIndex((y) => y.cle === x.cle) === i) }));
  return { aime: l.filter((x) => x.s >= 1).sort((x, y) => y.s - x.s), moins: l.filter((x) => x.s <= -0.75).sort((x, y) => x.s - y.s) };
}
