// Événements : rendez-vous de la semaine et fêtes datées. Le guide écrit « à confirmer » tant qu'une page n'a pas publié la date.
import { D, isoJour } from './donnees.js';
import { E, distance, position, sauver } from './etat.js';
import { boutonsMaps, capital, ext, feuille, h, jourLong, puce, quand, tete, icone } from './ui.js';
import { vignetteTheme } from './images.js';
import { distanceKm, fmtKm, fmtMin, fuseau } from './geo.js';
import { profil, toutPetit } from './profil.js';

export const jourDe = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const plus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const heure = (x) => (x ? x.replace(/^0/, '').replace(':00', ' h').replace(':', ' h ') : null);
// Calcul pur : ce qui arrive à partir d'un jour. « etats » vient du contrôle quotidien des pages citées.
export function aVenir({ liste = [], hebdo = [] } = {}, etats = {}, iso, jours = 7, trouves = []) {
  const doute = (e) => etats[e.id]?.etat === 'doute', semaine = [], auto = trouves.map((e) => ({ ...e, auto: true, conf: true, vo: e.fr ? e.nom : null, nom: e.fr ?? e.nom }));
  for (const e of [...hebdo, ...auto.filter((x) => x.jours)]) for (let n = 0; n < jours; n++) if (e.jours.includes(jourDe(plus(iso, n)))) { semaine.push({ ...e, date: plus(iso, n), sur: !doute(e), hebdo: true }); break; }
  return {
    semaine: semaine.sort((a, b) => (a.date + (a.heure ?? '99')).localeCompare(b.date + (b.heure ?? '99'))),
    fetes: [...liste, ...auto.filter((x) => !x.jours)].map((e) => (e.dates?.length > 1 ? { ...e, du: e.dates.find((d) => d >= iso) ?? e.au, au: e.dates.find((d) => d >= iso) ?? e.au } : e)).filter((e) => e.au >= iso).map((e) => ({ ...e, date: e.du > iso ? e.du : iso, sur: e.conf && !doute(e) })).sort((a, b) => a.du.localeCompare(b.du)),
  };
}
// Bons plans : la prochaine fois où chacun vaut encore, à partir de maintenant. « min » : minutes depuis minuit.
export function plansAVenir({ plans = [] } = {}, etats = {}, iso, min = 0) {
  const m = (x) => +x.slice(0, 2) * 60 + +x.slice(3);
  return plans.filter((e) => !e.au || e.au >= iso).map((e) => {
    for (let n = 0; n < 8; n++) if (e.jours.includes(jourDe(plus(iso, n))) && !(n === 0 && e.fin && m(e.fin) <= min)) return { ...e, date: plus(iso, n), enCours: n === 0 && !!e.heure && m(e.heure) <= min, sur: e.conf && etats[e.id]?.etat !== 'doute', hebdo: true };
    return null;
  }).filter(Boolean).sort((a, b) => (a.date + (a.heure ?? '99')).localeCompare(b.date + (b.heure ?? '99')));
}
// L'événement tombe-t-il ce jour-là ?
export const tombe = (e, d) => (e.jours ? e.jours.includes(jourDe(d)) : e.dates?.length > 1 ? e.dates.includes(d) : e.du <= d && e.au >= d);
// Les périodes du calendrier. La fin de semaine commence le vendredi.
export const PERIODES = { auj: 'Aujourd’hui', demain: 'Demain', semaine: 'Cette semaine', fin: 'Cette fin de semaine', mois: 'Ce mois-ci', dates: 'Choisir des dates' };
export function bornes(p, iso, du, au) {
  const j = jourDe(iso); if (p === 'auj') return [iso, iso]; if (p === 'demain') return [plus(iso, 1), plus(iso, 1)]; if (p === 'fin') return [j === 0 || j === 6 ? iso : plus(iso, 5 - j), plus(iso, (7 - j) % 7)];
  if (p === 'mois') return [iso, new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7), 0, 12)).toISOString().slice(0, 10)];
  if (p === 'dates') { const a = du && du > iso ? du : iso, b = au && au >= a ? au : plus(a, 6); return [a, b > plus(a, 120) ? plus(a, 120) : b]; } return [iso, plus(iso, 6)];
}
// Jour par jour. Ce qui dure plusieurs jours, ou revient chaque semaine sur une longue période, n'est écrit qu'une fois.
export function calendrier(l, du, au) {
  const n = Math.round((Date.parse(au) - Date.parse(du)) / 864e5) + 1, jours = [], longs = [], semaine = [], tri = (a, b) => (a.auto ? 1 : 0) - (b.auto ? 1 : 0) || (a.heure ?? '99').localeCompare(b.heure ?? '99');
  const long = (e) => !e.jours && !(e.dates?.length > 1) && Date.parse(e.au) - Date.parse(e.du) >= 2 * 864e5, parSemaine = (e) => e.jours && n > 8;
  for (const e of l) { if (long(e)) { if (e.du <= au && e.au >= du) longs.push(e); } else if (parSemaine(e)) semaine.push(e); }
  for (let i = 0; i < n; i++) { const d = plus(du, i), x = l.filter((e) => !long(e) && !parSemaine(e) && tombe(e, d)).map((e) => ({ ...e, date: d })).sort(tri); if (x.length) jours.push([d, x]); }
  return { jours, longs: longs.sort((a, b) => a.au.localeCompare(b.au)), semaine: semaine.sort((a, b) => a.jours[0] - b.jours[0] || tri(a, b)) };
}
const agenda = () => aVenir(D.evenements ?? {}, D.agenda?.etats, isoJour(0), 7, D.agenda?.trouves);
const tousEvts = () => { const a = agenda(); return [...a.semaine, ...a.fetes]; };
const minutes = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: fuseau(position()) }).format(new Date()).split(':'); return +h * 60 + +m; };
export const plans = () => plansAVenir(D.evenements ?? {}, D.agenda?.etats, isoJour(0), minutes());
export const evenementDe = (id) => tousEvts().find((e) => e.id === id) ?? plans().find((e) => e.id === id);
const pres = (e, km) => e.lat == null || (distanceKm(position(), e) <= km && !distance(e).traversier);
// Pour l'accueil : ce soir et demain tout près, puis les fêtes des deux prochaines semaines.
export function bientot(n = 3) {
  const a = agenda(), fin = plus(isoJour(0), 14);
  return [...a.semaine.filter((e) => e.date <= plus(isoJour(0), 1) && pres(e, 40)), ...a.fetes.filter((e) => e.du <= (e.auto ? plus(isoJour(0), 2) : fin) && pres(e, e.auto ? 40 : 170))].filter((e) => e.famille !== false || (profil().pret && !toutPetit())).sort((x, y) => (x.auto ? 1 : 0) - (y.auto ? 1 : 0)).slice(0, n);
}
// Le résumé du jour : ce qui est apparu depuis ta dernière journée d'ouverture, ce qui se passe aujourd'hui et les bons plans valables, tout près.
export function trier({ evts, offres, avant, jour }) {
  const neufs = new Set(avant ? [...evts, ...offres].filter((e) => !avant.includes(e.id)).map((e) => e.id) : []), poids = (e) => (neufs.has(e.id) ? 2 : 0) + (e.date === jour ? 3 : 0) - (e.auto ? 1 : 0);
  return { neufs, evts: [...evts].sort((a, b) => poids(b) - poids(a)), offres: offres.filter((e) => e.date === jour || neufs.has(e.id)).sort((a, b) => poids(b) - poids(a)) };
}
export function resumeDuJour(n = 3) {
  const jour = isoJour(0), tout = bientot(99), offres = plans().filter((e) => pres(e, 40) && (e.famille !== false || (profil().pret && !toutPetit())));
  if (D.evenements && D.agenda) { // Ce que ce téléphone a déjà vu. La première journée, rien n'est « nouveau ».
    const ids = [...tousEvts(), ...plans()].map((e) => e.id), v = E.vus;
    if (v?.jour !== jour) { E.vus = { jour, avant: v?.connus ?? null, connus: ids }; sauver('vus'); } else if (ids.some((i) => !v.connus.includes(i))) { E.vus = { ...v, connus: [...new Set([...v.connus, ...ids])] }; sauver('vus'); }
  }
  const r = trier({ evts: tout, offres, avant: E.vus?.avant, jour }), auj = r.evts.filter((e) => e.date === jour).length, q = r.offres.filter((e) => e.date === jour).length, neufs = [...r.evts, ...r.offres].filter((e) => r.neufs.has(e.id)).length, s = (k) => (k > 1 ? 's' : '');
  const dit = [[auj && `${auj} événement${s(auj)}`, q && `${q} bon${s(q)} plan${s(q)}`].filter(Boolean).join(' et '), neufs && `${neufs} nouveauté${s(neufs)} depuis ta dernière visite`];
  return { evts: r.evts.slice(0, n), offres: r.offres.slice(0, 2), neufs: r.neufs, phrase: [dit[0] && `${dit[0]} aujourd’hui.`, dit[1] && `${dit[1]}.`].filter(Boolean).join(' ') };
}
export const vueResume = () => { const r = resumeDuJour(); return r.evts.length + r.offres.length ? h`<section class="bloc" id="bref"><h2>Bientôt près d’ici</h2>${r.phrase ? h`<p class="petit">${r.phrase}</p>` : ''}<ul class="liste">${r.evts.map((e) => ligneEvenement(e, r.neufs.has(e.id)))}${r.offres.map((e) => lignePlan(e, r.neufs.has(e.id)))}</ul><div class="deux"><button class="btn doux" data-a="raccourci" data-v="activites|u:agenda;evq:">Événements</button><button class="btn doux" data-a="raccourci" data-v="activites|u:agenda;evq:plans">Bons plans</button></div></section>` : ''; };
export const deRegion = (region, n = 4) => tousEvts().filter((e) => e.region === region && !(e.auto && e.famille === false)).sort((x, y) => (x.auto ? 1 : 0) - (y.auto ? 1 : 0)).slice(0, n);
// Pour l'assistant : un jour précis, ou tout ce qui vient.
export function chercherEvenements({ pos, region, jour = null, jours = 10, theme = null }) {
  const a = agenda(), d = jour == null ? null : isoJour(jour), ici = (e) => (region ? e.region === region : e.lat == null || distanceKm(pos, e) <= 60), okT = (e) => !theme || theme.test(`${e.theme ?? ''} ${e.nom}`);
  if (d) return [...a.semaine.filter((e) => e.jours.includes(jourDe(d))), ...a.fetes.filter((e) => tombe(e, d))].filter((e) => ici(e) && okT(e));
  return [...a.semaine, ...a.fetes.filter((e) => e.du <= plus(isoJour(0), jours))].filter((e) => ici(e) && okT(e));
}
const mois = (iso) => new Intl.DateTimeFormat('fr-CA', { month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const jourMois = (iso) => new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const liste2 = (l) => (l.length < 3 ? l.join(' et ') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`);
export function lesJours(j) { const s = [...j].map((x) => (x + 6) % 7).sort((a, b) => a - b), n = (x) => JOURS[(x + 1) % 7]; return s.length === 7 ? 'Tous les jours' : s.length > 2 && s.at(-1) - s[0] === s.length - 1 ? `Du ${n(s[0])} au ${n(s.at(-1))}` : `Tous les ${liste2(s.map((x) => `${n(x)}s`))}`; }
const horaire = (e) => (e.heure ? (e.fin ? `, de ${heure(e.heure)} à ${heure(e.fin)}` : `, ${heure(e.heure)}`) : '');
export const periode = (e) => (e.hebdo ? `${lesJours(e.jours)}${horaire(e)}` : e.du === e.au ? `${capital(jourLong(e.du))}${e.heure ? `, ${heure(e.heure)}` : ''}` : `Du ${jourMois(e.du)} au ${jourMois(e.au)}`);
const neuf = h`<span class="etat bon">Nouveau</span> `;
export const ligneEvenement = (e, n) => h`<li><button class="ligne evt" data-a="evenement" data-v="${e.id}"><span class="jour"><b>${+e.date.slice(8)}</b>${mois(e.date)}</span><span><h3>${e.nom}</h3><p class="petit">${periode(e)}</p><p class="petit">${e.region ? `${e.lieu}, ${e.region}` : e.lieu}${e.lat == null || (e.approx && distance(e).km < 10) ? '' : `. ${distance(e).traversier ? 'Traversier nécessaire' : fmtKm(distance(e).km)}`}</p>${n === true ? neuf : ''}${e.sur ? '' : h`<span class="etat moyen">Date à confirmer</span>`}${e.foule ? h`<span class="etat">Beaucoup de monde</span>` : e.prix && /ratuit/.test(e.prix) ? h`<span class="etat bon">Gratuit</span>` : ''}</span></button></li>`;
// Dans le calendrier, le jour est déjà écrit au-dessus : une photo et l'heure suffisent.
const court = (l) => (l.length > 34 && l.includes(',') ? l.split(',')[0] : l);
const ligneJour = (e) => h`<li><button class="ligne" data-a="evenement" data-v="${e.id}">${vignetteTheme(THEME[e.theme] ?? 'notes', e.id)}<span><h3>${e.nom}</h3><p class="petit">${e.heure ? h`<b>${heure(e.heure)}</b>, ` : ''}${court(e.lieu)}${e.region && !court(e.lieu).includes(e.region) ? `, ${e.region}` : ''}</p>${e.jours || e.du === e.au ? '' : h`<p class="petit">${e.du <= isoJour(0) ? `Jusqu’au ${jourMois(e.au)}` : periode(e)}</p>`}${e.sur ? '' : h`<span class="etat moyen">Date à confirmer</span>`}${e.foule ? h`<span class="etat">Beaucoup de monde</span>` : e.prix && /ratuit/.test(e.prix) ? h`<span class="etat bon">Gratuit</span>` : ''}</span></button></li>`;
const THEME = { musique: 'notes', danse: 'notes.1', soirée: 'cocktail', repas: 'dejeuner', marché: 'fruits', atelier: 'vase', 'bien-être': 'lotus', spectacle: 'notes', exposition: 'vase', fête: 'notes.1', 'plein air': 'velo', famille: 'balancoire' };
export const listeEvenements = (l) => h`<ul class="liste">${l.map(ligneEvenement)}</ul>`;
// Ce qui revient chaque semaine dans un lieu du guide, montré dans sa fiche.
export function rendezVousDe(cle) { const l = agenda().semaine.filter((e) => e.ref === cle), p = plans().filter((e) => e.ref === cle); return h`${l.length ? h`<section><h3>Chaque semaine ici</h3>${listeEvenements(l)}</section>` : ''}${p.length ? h`<section><h3>Bon plan</h3><ul class="liste">${p.map(lignePlan)}</ul></section>` : ''}`; }
// Un bon plan dit d'abord ce qu'on paie, puis quand. Un rabais que la page n'écrit pas reste « à demander ».
const lignePlan = (e, n) => h`<li><button class="ligne" data-a="evenement" data-v="${e.id}">${vignetteTheme(THEME[e.theme] ?? 'cocktail', e.id)}<span><h3>${e.nom}</h3><p class="mot">${e.prix ?? 'Rabais à demander sur place'}</p><p class="petit">${e.date === isoJour(0) ? 'Aujourd’hui' : capital(jourLong(e.date))}${horaire(e)}</p><p class="petit">${e.lieu}, ${e.region}</p>${n === true ? neuf : ''}${e.enCours ? h`<span class="etat bon">En ce moment</span>` : ''}${e.sur ? '' : h`<span class="etat moyen">À confirmer sur place</span>`}</span></button></li>`;
const SUJET = [['', 'Événements'], ['plans', 'Bons plans']];
const onglets = (plus = '', panneau = '') => h`<div class="puces" role="group" aria-label="Quoi">${SUJET.map(([k, n]) => puce('regler', `evq:${k}`, n, (E.f.evq ?? '') === k))}${plus}</div>${panneau}`;
function vuePlans() {
  const r = E.f.ra, tous = plans(), ici = tous.filter((e) => (r === '*' ? true : r ? e.region === r : pres(e, 60))), l = ici.length ? ici : tous, entre = !profil().pret || toutPetit(), adultes = entre && !E.f.eva ? l.filter((e) => e.famille === false).length : 0;
  return h`${ici.length ? '' : h`<p class="petit">Aucun bon plan vérifié ${r ? `à ${r}` : `près de ${position().nom}`}. Voici ceux du reste de la région.</p>`}<ul class="liste">${l.filter((e) => !(adultes && e.famille === false)).map(lignePlan)}</ul>
  ${adultes ? h`<p class="petit">${adultes} soirée${adultes > 1 ? 's' : ''} entre adultes masquée${adultes > 1 ? 's' : ''}. <button class="lien" data-a="regler" data-v="eva:1">Montrer</button></p>` : ''}
  <button class="btn doux large" data-a="raccourci" data-v="activites|u:gratuit">Voir aussi les activités gratuites</button>
  <p class="mini">Chaque offre vient d’une page ouverte et lue le ${quand(D.evenements.lu)}. Celles du web sont relues chaque jour. Un commerce peut arrêter une offre sans prévenir : demande avant de commander.</p>`;
}
export const themesAgenda = () => [...new Set(tousEvts().map((e) => e.theme).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
export const reglagesAgenda = () => h`<label class="champ">Genre<select data-c="f" data-k="evt"><option value="">Tout</option>${themesAgenda().map((t) => h`<option value="${t}" ${E.f.evt === t ? h`selected` : ''}>${capital(t)}</option>`)}</select></label>`;
export function vueAgenda(presse, ouvreur, panneau) {
  if (!D.evenements || (!D.agenda && !D.complet)) return h`<p class="petit" role="status">Chargement des événements…</p>`;
  if (E.f.evq === 'plans') return h`${onglets(ouvreur, panneau)}${vuePlans()}`;
  const a = agenda(), r = E.f.ra, p = PERIODES[E.f.ev] ? E.f.ev : 'semaine', auj = isoJour(0), [du, au] = bornes(p, auj, E.f.evdu, E.f.evau), adultes = E.f.eva ?? (profil().pret && !toutPetit());
  const ici = (e, km = 60) => (r === '*' ? true : r ? e.region === r || !e.region : pres(e, km)), genre = (e) => !E.f.evt || e.theme === E.f.evt, tout = [...a.semaine, ...a.fetes].filter((e) => genre(e) && ici(e, e.auto || e.hebdo ? 60 : 170));
  const l = tout.filter((e) => adultes || e.famille !== false || !e.auto), c = calendrier(l, du, au), caches = tout.length - l.length, plusTard = l.filter((e) => !e.jours && e.du > au && !e.auto).slice(0, 5), trouves = l.some((e) => e.auto);
  const minute = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: fuseau(position()) }).format(new Date()) * 60, fini = (d, e) => d === auj && e.heure && +e.heure.slice(0, 2) * 60 + 120 < minute; // Commencé depuis plus de deux heures.
  c.jours = c.jours.map(([d, x]) => [d, x.filter((e) => !fini(d, e))]).filter(([, x]) => x.length); const vide = !c.jours.length && !c.longs.length && !c.semaine.length;
  const lignes = (x) => h`<ul class="liste">${x.map(ligneJour)}</ul>`;
  return h`${onglets(ouvreur, panneau)}<div class="puces" role="group" aria-label="Période">${Object.entries(PERIODES).map(([k, n]) => puce('regler', `ev:${k}`, n, p === k))}</div>
  ${p === 'dates' ? h`<div class="deux"><label class="champ">Du<input type="date" data-c="f" data-k="evdu" min="${auj}" value="${du}"></label><label class="champ">Au<input type="date" data-c="f" data-k="evau" min="${du}" value="${au}"></label></div>` : ''}
  ${vide ? h`<p class="vide">Rien d’annoncé ${r === '*' ? 'dans la péninsule' : r ? `à ${r}` : `près de ${position().nom}`} pour ces dates. Essaie une période plus longue${r === '*' ? '' : ', ou toute la péninsule'}.</p>${r === '*' ? '' : h`<button class="btn doux large" data-a="f" data-v="ra:*">Voir toute la péninsule</button>`}` : ''}
  ${c.jours.map(([d, x]) => { const n = E.f[`j${d}`] ? 99 : 6; return h`<section class="jour-bloc"><h2>${d === auj ? 'Aujourd’hui' : d === plus(auj, 1) ? 'Demain' : capital(jourLong(d))}</h2>${lignes(x.slice(0, n))}${x.length > n ? h`<button class="btn doux large" data-a="regler" data-v="j${d}:1">${x.length - n} autres ce jour-là</button>` : ''}</section>`; })}
  ${c.longs.length ? h`<section class="suite-bloc"><h2>En cours sur plusieurs jours</h2>${lignes(c.longs.slice(0, 10))}</section>` : ''}
  ${c.semaine.length ? h`<section class="suite-bloc"><h2>Chaque semaine</h2>${listeEvenements(c.semaine.slice(0, E.f.plus ? 60 : 8))}${c.semaine.length > 8 && !E.f.plus ? h`<button class="btn doux large" data-a="regler" data-v="plus:1">En montrer plus</button>` : ''}</section>` : ''}
  ${caches ? h`<p class="petit">${caches} ${caches > 1 ? 'soirées entre adultes masquées' : 'soirée entre adultes masquée'}. <button class="lien" data-a="regler" data-v="eva:1">Montrer</button></p>` : ''}
  ${plusTard.length ? h`<section class="suite-bloc"><h2>À retenir ensuite</h2>${listeEvenements(plusTard)}</section>` : ''}
  ${trouves ? h`<p class="mini">Relevé le ${quand(D.agenda.maj)} chez ${Object.keys(D.agenda.sources ?? {}).join(', ')}. Une partie est trouvée automatiquement : la fiche le dit et donne la page à ouvrir.</p>` : ''}
  ${D.agenda?.presse?.length ? h`<section class="suite-bloc"><h2>Annoncé dans la presse</h2><p class="petit">Titres traduits automatiquement, relevés le ${quand(D.agenda.maj)}. Le guide ne les a pas vérifiés : ouvre l’article.</p><ul class="liste presse">${D.agenda.presse.slice(0, 6).map(presse)}</ul></section>` : ''}`;
}
// Un événement a rarement sa fiche dans Google Maps : c'est son lieu qu'on montre.
const maps = (e) => { const nom = `${e.lieu.split(',')[0]}, ${e.region}, México`, q = (x) => new URLSearchParams({ api: 1, ...x }); return { fiche: `https://www.google.com/maps/search/?${q({ query: nom })}`, gps: `https://www.google.com/maps/dir/?${q({ destination: e.approx ? nom : `${e.lat},${e.lon}` })}` }; };
export function ouvrirEvenement(id) {
  const e = evenementDe(id); if (!e) return; const c = D.agenda?.etats?.[id], t = e.lat != null && distance(e), l = (k, v) => v && h`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  feuille(() => h`<div class="fiche">${tete(e.nom, periode(e))}${e.d ? h`<p>${e.d}</p>` : ''}${e.vo ? h`<p class="petit">Titre original : ${e.vo}</p>` : ''}${e.auto ? h`<p class="alerte douce">Trouvé automatiquement dans un agenda public. Le guide ne l’a pas vérifié : ouvre la page avant d’y aller.</p>` : ''}${e.sur ? '' : h`<p class="alerte">${c?.etat === 'doute' ? 'La page citée a changé depuis la dernière lecture.' : e.plan ? 'L’offre n’est pas confirmée par une page officielle récente.' : 'La date officielle n’est pas encore publiée.'} Confirme avant de réserver ou de prendre la route.</p>`}
    <dl>${l(e.hebdo ? 'Prochaine fois' : 'Quand', e.hebdo ? capital(jourLong(e.date)) : periode(e))}${l('Où', e.region ? `${e.lieu}, ${e.region}` : e.lieu)}${l(e.plan ? 'Offre' : 'Prix', e.prix ?? h`<em class="nv">Non vérifié</em>`)}${t && !(e.approx && t.km < 10) && l('Trajet', t.traversier ? 'Traversier nécessaire' : `${fmtKm(t.km)}, environ ${fmtMin(t.auto)} en auto`)}${l('Avec un tout-petit', e.famille ? (e.auto ? 'Annoncé pour les enfants ou la famille' : 'Oui, en restant à l’écart de la foule') : e.famille === false ? 'Plutôt entre adultes' : h`<em class="nv">Non vérifié</em>`)}${l('Source', h`${ext(e.src[1], e.src[0], '')}<span class="mini">Lue le ${quand(e.auto ? D.agenda.maj : D.evenements.lu)}${c?.etat === 'vu' ? `, toujours en ligne le ${quand(c.date)}` : ''}.</span>`)}</dl>
    ${e.ref ? h`<button class="btn doux" data-a="fiche" data-v="${e.ref}">Voir la fiche du lieu</button>` : ''}
    <button class="btn doux" data-a="planifierEvt" data-v="${e.id}">${icone('plan')}Planifier</button>${e.lat == null ? '' : boutonsMaps(maps(e))}</div>`, e.nom, { cle: `evt:${id}` });
}
