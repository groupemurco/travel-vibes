// Premier écran, recherche et réglage du voyage.
import { signaleFerme } from './signaler.js';
import { DESTINATION } from './destination.js';
import { D, previsionDe } from './donnees.js';
import { E, position, idRegion, tous, trouver, classement, contexte, distance, recents, visible } from './etat.js';
import { h, icone, puce, nb, jourLong, ciel, capital, tete } from './ui.js';
import { fmtMin, trajet, hache } from './geo.js';
import { detour } from './score.js';
import { suggerer } from './assistant.js';
import { local } from './heures.js';
import { nb2, parMxn, photosDe, taille } from './decision.js';
import { coucherSoleil } from './genres.js';
import { ambianceDe, carteRubrique, fichier } from './images.js';
import { chercher, chercherPlats, raccourciDe } from './recherche.js';
import { vueResume } from './agenda.js';
import { bellesMers, HUMEURS, humeur, platPrefere, pourRepas, programme, prochainRepas, tablesDesPlats } from './humeurs.js';
import { PLATS } from './tables.js';
import { chercherVilles } from './villes.js';
import { AGES, GOUTS, RYTHMES, plusJeune, profil, texteAge, toutPetit, groupe } from './profil.js';
import { age, ligne, liste, rail, tuile } from './listes.js';
import { fraicheur, sortie, procheDe } from './vues.js';

export function alertes() {
  const a = [], p = previsionDe(idRegion(), 0);
  if (D.cyclones?.actifs?.length) a.push(['forte', `Cyclone dans l’Atlantique : ${D.cyclones.actifs[0].titre}. Suis les consignes locales.`]);
  if (p?.code >= 95) a.push(['forte', 'Orages prévus aujourd’hui. Évite l’eau et les sites à découvert.']);
  else if (p?.pluie >= 70) a.push(['', `Risque de pluie de ${p.pluie} % aujourd’hui.`]);
  if (p?.rafales >= 55) a.push(['forte', `Rafales prévues jusqu’à ${nb(p.rafales)} km/h.`]);
  if (p?.uv >= 8) a.push(['', `Indice UV de ${nb(p.uv)} : ombre et vêtement anti-UV entre 10 h et 16 h.`]);
  if (!navigator.onLine) a.push(['', `Hors ligne. Dernière météo reçue ${age(D.meteo?.recu)}.`]);
  else if (D.erreurs.meteo) a.push(['', `La météo ne répond pas. Dernière donnée reçue ${age(D.meteo?.recu)}.`]);
  return a.map(([c, t]) => h`<p class="alerte ${c}">${t}</p>`);
}

const TEMPS = [[150, '2 à 3 heures'], [270, 'une demi-journée'], [540, 'toute la journée']], BUDGETS = [[0, 'sans limite'], [300, '300 pesos'], [800, '800 pesos'], [2000, '2 000 pesos'], [5000, '5 000 pesos']];
export function idees(ctx) {
  const i = E.idee, jour = i.jour ?? (ctx.heure >= 17 ? 1 : 0), temps = i.temps || (jour === 0 && ctx.heure >= 14 ? 150 : 270), p = previsionDe(idRegion(), jour);
  const l = suggerer(ctx, { pos: ctx.pos, jour, temps, budget: i.budget, age: ctx.age, n: 6 });
  const sel = (k, nom, opts, v) => h`<label class="mot-choix"><span class="cache">${nom}</span><select data-c="idee" data-k="${k}">${opts.map(([x, t]) => h`<option value="${x}" ${x === v ? h`selected` : ''}>${t}</option>`)}</select>${icone('fleche')}</label>`;
  const prix = (x) => (x.cout === 0 ? 'entrée gratuite' : x.cout ? `au plus ${nb(x.cout)} MXN d’entrées` : 'prix à vérifier');
  return h`<section class="bloc" id="idees"><h2>Que faire ?</h2><p class="phrase-choix">${sel('jour', 'Quand', [[0, 'Aujourd’hui'], [1, 'Demain']], jour)}, on a ${sel('temps', 'Temps libre', TEMPS, temps)} et un budget ${sel('budget', 'Budget', BUDGETS, i.budget)}.</p>
    <p class="petit">${p ? `${ciel(p.code, p.pluie)}, jusqu’à ${nb(p.tmax)} °C, risque de pluie de ${p.pluie} %. ${p.pluie < 60 ? '' : l.some((x) => x.abri) ? 'Les sorties à l’abri passent en premier.' : 'Aucune sortie à l’abri documentée dans ces limites : profite d’une accalmie.'}` : 'Météo non disponible : les suggestions n’en tiennent pas compte.'}</p>
    ${l.length ? rail(l.map((x) => tuile(trouver(x.type, x.id), null, `${fmtMin(x.total)} en tout avec la route, ${prix(x)}.`))) : h`<p class="vide">Rien ne tient dans ces limites près de ${ctx.pos.nom}. Ajoute du temps ou du budget.</p>`}</section>`;
}
// Ce qu'on cherche vraiment en voyage, à un toucher. Le reste des rubriques est dans Explorer.
const ENVIES = [['balancoire', 'Avec les enfants', 'activites|u:enfants'], ['plage', 'Plages', 'plages|'], ['soleil.2', 'Beach clubs', 'activites|u:clubs'], ['mole', 'Restaurants', 'restos|style:;plat:'], ['cenote.2', 'Activités', 'activites|'], ['fanion.1', 'Événements', 'activites|u:agenda;evq:'], ['fruits', 'Fruits et marchés', 'commerces|com:fruiterie,marche'], ['soleil', 'Coucher du soleil', 'activites|u:soir;fu:coucher'], ['pluie.1', 'Jours de pluie', 'activites|u:pluie']];
export const PORTES = [['soleil.2', 'Beach clubs', 'activites|u:clubs'], ['mole', 'Restaurants', 'restos|style:;plat:'], ['lotus', 'Bien-être', 'activites|u:forme'], ['fruits', 'Vie locale', 'commerces|com:'], ['cenote.2', 'Activités', 'activites|'], ['soleil', 'Apéros et soirées', 'activites|u:soir']];
const RUB = [['balancoire', 'Avec les enfants', 'activites|u:enfants'], ['plage', 'Plages', 'plages|'], ['table', 'Top 20 de Tulum', 'palmares|top:tulum'], ['cafe', 'Meilleurs cafés', 'palmares|top:cafe'], ['dejeuner', 'Déjeuners', 'palmares|top:dejeuner'], ['taco', 'Tacos', 'restos|style:tacos'], ['ruines', 'Ruines', 'activites|type:ruines'], ['fanion', 'Événements', 'activites|u:agenda'], ['cenote.1', 'Cénotes', 'activites|type:cenote'], ['paleta', 'Petits plaisirs', 'activites|u:petits'], ['van', 'En chemin', '', 'cheminOu'], ['sushi', 'Sushi', 'restos|style:sushi'], ['tortue', 'Animaux', 'activites|type:animaux'], ['fresh-oranges-and-lemons', 'Marchés', 'commerces|com:fruiterie,marche'], ['table', 'Michelin', 'restos|style:michelin'], ['vase', 'Ateliers', 'activites|u:ateliers'], ['pluie', 'S’il pleut', 'activites|u:pluie'], ['mer', 'Fruits de mer', 'restos|style:fruits de mer']];
export const portes = () => h`<div class="cartes mosaique trois" role="group" aria-label="Rubriques">${ENVIES.map(([d, n, v]) => carteRubrique(d, n, 'raccourci', v))}</div>`;
export const rubriques = () => h`<div class="cartes" role="group" aria-label="Envies">${RUB.map(([d, n, v, a]) => carteRubrique(d, n, a ?? 'raccourci', v))}</div>`;
const invitation = () => (profil().pret ? '' : h`<section class="bloc"><div class="invite"><div><h2>Pour qui est ce voyage ?</h2><p>Quelques touches, et les prix, les conseils et les idées s’ajustent à vous. Ça reste sur ce téléphone.</p></div><button class="btn" data-a="profil">Personnaliser</button></div></section>`);
// Trois idées, chacune à son moment. L'humeur les change d'un toucher, et chaque idée dit pourquoi elle est là.
export function vueProgramme(ctx, suite = true, p = programme(ctx)) {
  const v = humeur(), c = p.ciel;
  return h`<section class="bloc" id="idees-toi"><h2>${p.titre}${p.titre === 'Pour demain' ? '' : p.perso ? ', pour toi' : ', près d’ici'}</h2><div class="puces humeurs" role="group" aria-label="Ton humeur">${Object.entries(HUMEURS).map(([k, [, n]]) => puce('humeur', k, n, k === v))}</div>
  ${c?.pluie && !v ? h`<p class="petit">La pluie est probable : ce qui est à l’abri passe d’abord.</p>` : ''}
  ${p.l.length ? rail(p.l.map((x) => tuile(x.o, x.raison, x.bas, x.quand))) : h`<p class="vide">Rien ne convient près d’ici à cette heure. Change d’humeur ou de point de départ.</p>`}
  <div class="${suite ? 'deux ' : ''}suite-bloc"><button class="btn ${suite ? '' : 'large'}" data-a="surprise">${icone('cadeau')}Surprends-moi</button>${suite ? h`<button class="btn doux" data-a="aller" data-v="pourtoi">Tout pour toi</button>` : ''}</div></section>`;
}
export const carteMer = (x) => h`<button class="belle-mer" data-a="fiche" data-v="${x.o.cle}" data-j="${x.j}"><span class="anneau" style="--n:${x.c.note}%" role="img" aria-label="${x.c.note} sur 100">${x.c.note}</span><span><b>${x.j ? 'Demain, belle mer à' : 'Belle mer à'} ${x.o.nom}</b><span>${x.raison}</span></span></button>`;
export function accueil() {
  // Une heure avant le coucher du soleil, la plage du jour n'est plus un plan : on montre celle de demain.
  const ctx = contexte(), pos = ctx.pos, now = local(new Date(), DESTINATION.fuseau), j = now.min >= coucherSoleil(pos, now.iso) - 60 ? 1 : 0;
  const b = classement(j).find((c) => { if (c.note == null || E.masques[`plage:${c.plage.id}`]) return false; const t = trajet(pos, c.plage); return !t.traversier && t.auto <= 60; }), k = b?.composantes;
  // Copie légère servie par le guide quand elle existe : elle arrive deux fois plus vite que l'original.
  const o = b && trouver('plage', b.plage.id), ph = b && photosDe(o)[0], locale = ph && D.heros?.find((x) => x === hache(ph.url));
  const fond = ph ? (locale ? `photos/${locale}.webp` : taille(ph.url, 960)) : fichier(b ? ambianceDe(o).id : 'clear-blue-water-under-full-palm-trees', true);
  const haut = h`<section class="une photo"><picture>${fond.startsWith('photos/') ? h`<source srcset="${fond.replace('.webp', '.avif')}" type="image/avif">` : ''}<img class="fond ${ph ? '' : 'amb'}" ${ph && !locale ? h`style="background:url('${taille(ph.url, 500)}') center/cover"` : ''} src="${fond}" alt="${ph?.legende ?? ''}" fetchpriority="high"></picture><p class="jour">${j ? 'Demain' : capital(jourLong(now.iso))}${ph ? '' : '. Photo d’ambiance'}</p>
    <div class="texte"><h1>${b ? b.plage.nom : (D.meteo ? 'Aucune plage notée tout près' : 'Plages à venir')}</h1>
    <p class="phrase">${b ? h`${b.note < 45 ? 'La moins mauvaise plage' : 'La meilleure plage'} ${j ? 'de demain' : 'du jour'}. ${k.vagues.valeur}, sargasses : ${k.sargasses ? k.sargasses.valeur.toLowerCase() : 'non vérifié'}.` : D.meteo ? 'Aucune plage notée à moins d’une heure de route d’ici.' : 'Les conditions en mer ne sont pas encore reçues. Le classement apparaîtra avec une connexion.'}</p>
    <div class="bas">${b ? h`<span class="anneau" style="--n:${b.note}%" role="img" aria-label="${b.note} sur 100">${b.note}</span><button class="btn clair" data-a="fiche" data-v="plage:${b.plage.id}" data-j="${j}">Voir la plage</button>` : h`<button class="btn clair" data-a="aller" data-v="plages">Voir les plages</button>`}</div></div></section>
  ${alertes().length ? h`<section class="bloc serre">${alertes()}</section>` : ''}
  <section class="bloc"><h2>Envie de quoi\u00a0?</h2>${portes()}</section>`;
  if (D.bref) return haut; // À la toute première ouverture, ce qui se voit d'abord. Le reste suit aussitôt.
  const heures = (D.heures?.h ?? []).filter((x) => x.t >= `${now.iso}T${String(now.heure).padStart(2, '0')}`).slice(0, 12), idee = programme(ctx), repas = prochainRepas(ctx);
  const rest = [...tous().values()].filter((o) => o.type === 'resto' && o.cle !== idee.table && !(toutPetit() && o.x.enfant === 'non') && !signaleFerme(o.cle) && visible(o) && !distance(o).traversier && distance(o).auto <= 30).map((o) => ({ o, s: detour(o.x).note + pourRepas(ctx, o, repas) - distance(o).auto * 0.4 })).sort((x, y) => y.s - x.s).slice(0, 6).map((x) => x.o), osm = rest.length < 3 ? procheDe(['resto'], 3 - rest.length) : [];
  const suite = E.sorties.filter((s) => s.date >= now.iso).sort((x, y) => (x.date + x.heure).localeCompare(y.date + y.heure)).slice(0, 2);
  // Une autre plage que celle du haut n'est annoncée que si elle est nettement mieux, ou si tu l'as gardée.
  const mer = bellesMers(ctx, 3).find((x) => b && x.o.id !== b.plage.id && (x.c.note >= b.note + 5 || E.favoris.has(x.o.cle))), gouts = tablesDesPlats(ctx, 5).filter((x) => x.o.cle !== idee.table).slice(0, 4), tables = [...gouts.map((x) => tuile(x.o, x.raison)), ...rest.filter((r) => !gouts.some((x) => x.o.cle === r.cle)).slice(0, 6 - gouts.length).concat(osm).map((r) => tuile(r))];
  return h`${haut}
  ${suite.length ? h`<section class="bloc"><h2>Tes prochaines sorties</h2>${suite.map(sortie)}</section>` : ''}
  ${vueProgramme(ctx, true, idee)}
  ${mer ? h`<section class="bloc serre">${carteMer(mer)}</section>` : ''}
  ${vueResume()}
  <section class="bloc"><h2>${repas.titre}</h2>${tables.length ? rail(tables) : h`<p class="vide">Aucun restaurant trouvé près d’ici.</p>`}${osm.length ? h`<p class="mini">Complété avec OpenStreetMap, sans avis vérifié.</p>` : ''}<button class="btn doux large" data-a="aller" data-v="restos">Tous les restaurants</button></section>
  ${heures.length ? h`<section class="bloc"><h2>Les prochaines heures</h2><div class="heures">${heures.map((x) => h`<div><span>${+x.t.slice(11, 13)} h</span><b>${nb(x.temp)}°</b><span>${x.pluie} %</span><span class="mini">pluie</span></div>`)}</div><p class="mini">Open-Meteo, reçu ${age(D.heures.recu)}.</p></section>` : ''}
  ${invitation()}
  <section class="bloc serre"><button class="btn doux large" data-a="aller" data-v="destination">Tout voir autour de ${pos.nom}</button>${fraicheur()}</section>`;
}

/* ---------- Recherche ---------- */
export function resultats(q) {
  if (q.trim().length < 2) return h`${rubriques()}<h2>Ou pose une question</h2><div class="pile questions">${['Quelle est la meilleure plage aujourd’hui ?', 'Que faire les deux prochaines heures avec les enfants ?', 'Où aller déjeuner ce matin ?', 'Où prendre un excellent café et un croissant ?', 'Quel restaurant essayer ce soir que je n’ai jamais visité ?', 'Où manger quelque chose d’excellent sans payer trop cher ?', 'Où prendre un verre au coucher du soleil ?', 'Quel beach club a le meilleur rapport qualité-prix aujourd’hui ?', 'Où faire du yoga demain matin ?', 'Où aller pour une soirée en couple ?', 'Quelles activités coûtent moins de 500 pesos ?', 'Où manger des tacos à moins de 15 minutes ?', 'Organise ma journée de demain.', 'Organise-moi trois jours à Bacalar.'].map((x) => h`<button class="question" data-a="question" data-v="${x}">${x.replace(' ?', '\u00a0?')}</button>`)}</div>`;
  const l = chercher([...tous().values()], q, { km: (o) => distance(o).km }), v = chercherVilles(D.villes ?? [], q, position()).slice(0, 2), phrase = q.trim().split(/\s+/).length > 2, rac = raccourciDe(q), plats = chercherPlats(D.cartes, [...tous().values()].filter((o) => o.type === 'resto' && !distance(o).traversier), q, { km: (o) => distance(o).km });
  const demander = h`<button class="question forte" data-a="question" data-v="${q}">Demander au guide : « ${q} »</button>`;
  return h`${phrase ? demander : ''}${rac ? h`<button class="btn doux large" data-a="raccourci" data-v="${rac.v}">Tout voir : ${rac.nom}</button>` : ''}${v.length ? h`<ul class="liste">${v.map((x) => h`<li><button class="ligne sans" data-a="ville" data-v="${x.lat}|${x.lon}|${x.nom}"><span><h3>${x.nom}</h3><p class="petit">${x.genre}. Placer tout le guide ici</p></span></button></li>`)}</ul>` : ''}
    ${plats.length ? h`<section><h2>Au menu</h2><ul class="liste compacte">${plats.map(({ o, x, n }) => h`<li><button class="ligne sans" data-a="fiche" data-v="${o.cle}"><span><h3>${x.n}${x.p.length ? `, ${nb2(x.p)} MXN${D.taux ? ` (${nb(Math.round(parMxn(x.p[0])))} $ CA)` : ''}` : ''}</h3><p class="mot">${o.nom}${x.r ? ', plat recommandé' : ''}${n > 1 ? `, ${n} plats de ce genre` : ''}</p><p class="petit">${o.region}. ${temps(o)}</p></span></button></li>`)}</ul></section>` : ''}
    ${l.length ? h`<ul class="liste compacte">${l.map((o) => ligneCourte(o))}</ul>` : plats.length ? '' : h`<p class="vide">Aucun lieu ne porte ce nom dans le guide. Vérifie l’orthographe, ou pose la question en entier.</p>`}${phrase ? '' : demander}`;
}
import { vignette, etiquettes, temps } from './listes.js';
export const ligneCourte = (o) => h`<li><button class="ligne courte ${o.type === 'lieu' ? 'sans' : ''}" data-a="fiche" data-v="${o.cle}">${o.type !== 'lieu' && vignette(o)}<span><h3>${o.nom}</h3><p class="petit">${[o.cat, o.region].filter(Boolean).join(', ')}. ${temps(o)}</p>${etiquettes(o, 1)}</span></button></li>`;
export const recherche = () => h`<div class="bloc pile"><h1 class="cache">Chercher</h1><form class="demande" data-f="demander" role="search"><input type="search" name="q" data-c="chercher" value="${E.q ?? ''}" aria-label="Chercher un lieu ou poser une question" placeholder="Un lieu, un plat, une question…" autocomplete="off" autocorrect="off" enterkeyhint="search"><button class="btn">Demander</button></form><div id="resultats" class="pile" aria-live="polite">${resultats(E.q ?? '')}</div></div>`;

/* ---------- Pour qui est ce voyage ? ---------- */
export function formProfil() {
  const p = profil(), pas = (k, n, min, max, nom) => h`<div class="compteur"><span>${nom}</span><button type="button" data-a="pas" data-v="${k}|-1" aria-label="Un de moins" ${n <= min ? h`disabled` : ''}>−</button><b>${n}</b><button type="button" data-a="pas" data-v="${k}|1" aria-label="Un de plus" ${n >= max ? h`disabled` : ''}>+</button></div>`;
  return h`<div class="fiche">${tete('Pour qui est ce voyage ?', 'Ces réponses restent dans ce téléphone. Rien n’est envoyé ni publié.')}
    <div>${pas('adultes', p.adultes, 1, 8, 'Adultes')}${pas('enfants', p.enfants.length, 0, 6, 'Enfants')}</div>
    ${p.enfants.length ? h`<div class="deux">${p.enfants.map((a, i) => h`<label class="champ">Âge${p.enfants.length > 1 ? ` de l’enfant ${i + 1}` : ' de l’enfant'}<select data-c="age" data-i="${i}">${AGES.map((x) => h`<option value="${x}" ${x === a ? h`selected` : ''}>${texteAge(x)}</option>`)}</select></label>`)}</div>` : ''}
    <div><h3>Ce que vous aimez</h3><div class="puces-libres">${Object.entries(GOUTS).map(([v, t]) => puce('gout', v, t, p.gouts.includes(v)))}</div></div>
    <div><h3>Vos plats préférés</h3><div class="puces-libres">${[...PLATS, ...p.plats.filter((x) => !PLATS.includes(x))].map((x) => puce('plat', x, x, platPrefere(x)))}</div></div>
    <label class="champ">Rythme<select data-c="rythme">${Object.entries(RYTHMES).map(([v, t]) => h`<option value="${v}" ${v === p.rythme ? h`selected` : ''}>${t}</option>`)}</select></label>
    <button class="btn" data-a="profilPret">Enregistrer</button></div>`;
}
export const resumeProfil = () => h`<section class="bloc pile" id="voyage"><h2>Votre voyage</h2><p>${profil().pret ? `${capital(groupe())}.${plusJeune() != null ? ` Conseils ajustés pour ${texteAge(plusJeune())}.` : ''}${profil().gouts.length ? ` Goûts : ${profil().gouts.map((g) => GOUTS[g].toLowerCase()).join(', ')}.` : ''}${profil().plats.length ? ` Plats : ${profil().plats.join(', ').toLowerCase()}.` : ''}` : 'Pas encore réglé. Les prix sont calculés pour deux adultes.'}</p><p class="petit">Gardé seulement dans ce téléphone.</p><button class="btn doux" data-a="profil">${profil().pret ? 'Modifier' : 'Personnaliser'}</button></section>`;
export { ligne };
