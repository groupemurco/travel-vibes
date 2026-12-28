// Événements : rendez-vous de la semaine et fêtes datées. Le guide écrit « à confirmer » tant qu'une page n'a pas publié la date.
import { D, isoJour } from './donnees.js';
import { E, distance, position } from './etat.js';
import { boutonsMaps, capital, ext, feuille, h, jourLong, quand, tete, icone } from './ui.js';
import { distanceKm, fmtKm, fmtMin } from './geo.js';

export const jourDe = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const plus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const heure = (x) => (x ? x.replace(/^0/, '').replace(':00', ' h').replace(':', ' h ') : null);
// Calcul pur : ce qui arrive à partir d'un jour. « etats » vient du contrôle quotidien des pages citées.
export function aVenir({ liste = [], hebdo = [] } = {}, etats = {}, iso, jours = 7) {
  const doute = (e) => etats[e.id]?.etat === 'doute', semaine = [];
  for (const e of hebdo) for (let n = 0; n < jours; n++) if (e.jours.includes(jourDe(plus(iso, n)))) { semaine.push({ ...e, date: plus(iso, n), sur: !doute(e), hebdo: true }); break; }
  return {
    semaine: semaine.sort((a, b) => (a.date + (a.heure ?? '99')).localeCompare(b.date + (b.heure ?? '99'))),
    fetes: liste.filter((e) => e.au >= iso).map((e) => ({ ...e, date: e.du > iso ? e.du : iso, sur: e.conf && !doute(e) })).sort((a, b) => a.du.localeCompare(b.du)),
  };
}
const agenda = () => aVenir(D.evenements ?? {}, D.agenda?.etats, isoJour(0));
const tousEvts = () => { const a = agenda(); return [...a.semaine, ...a.fetes]; };
export const evenementDe = (id) => tousEvts().find((e) => e.id === id);
const pres = (e, km) => e.lat == null || (distanceKm(position(), e) <= km && !distance(e).traversier);
// Pour l'accueil : ce soir et demain tout près, puis les fêtes des deux prochaines semaines.
export function bientot(n = 3) {
  const a = agenda(), fin = plus(isoJour(0), 14);
  return [...a.semaine.filter((e) => e.date <= plus(isoJour(0), 1) && pres(e, 40)), ...a.fetes.filter((e) => e.du <= fin && pres(e, 170))].slice(0, n);
}
export const deRegion = (region, n = 4) => tousEvts().filter((e) => e.region === region).slice(0, n);
// Pour l'assistant : un jour précis, ou tout ce qui vient.
export function chercherEvenements({ pos, region, jour = null, jours = 10, theme = null }) {
  const a = agenda(), d = jour == null ? null : isoJour(jour), ici = (e) => (region ? e.region === region : e.lat == null || distanceKm(pos, e) <= 60), okT = (e) => !theme || theme.test(`${e.theme ?? ''} ${e.nom}`);
  if (d) return [...a.semaine.filter((e) => e.jours.includes(jourDe(d))), ...a.fetes.filter((e) => e.du <= d && e.au >= d)].filter((e) => ici(e) && okT(e));
  return [...a.semaine, ...a.fetes.filter((e) => e.du <= plus(isoJour(0), jours))].filter((e) => ici(e) && okT(e));
}
const mois = (iso) => new Intl.DateTimeFormat('fr-CA', { month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const jourMois = (iso) => new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const periode = (e) => (e.hebdo ? `Tous les ${e.jours.map((j) => `${JOURS[j]}s`).join(' et ')}${e.heure ? `, ${heure(e.heure)}` : ''}` : e.du === e.au ? `${capital(jourLong(e.du))}${e.heure ? `, ${heure(e.heure)}` : ''}` : `Du ${jourMois(e.du)} au ${jourMois(e.au)}`);
export const ligneEvenement = (e) => h`<li><button class="ligne evt" data-a="evenement" data-v="${e.id}"><span class="jour"><b>${+e.date.slice(8)}</b>${mois(e.date)}</span><span><h3>${e.nom}</h3><p class="petit">${periode(e)}</p><p class="petit">${e.region ? `${e.lieu}, ${e.region}` : e.lieu}${e.lat == null ? '' : `. ${distance(e).traversier ? 'Traversier nécessaire' : fmtKm(distance(e).km)}`}</p>${e.sur ? '' : h`<span class="etat moyen">Date à confirmer</span>`}${e.foule ? h`<span class="etat">Beaucoup de monde</span>` : e.prix && /ratuit/.test(e.prix) ? h`<span class="etat bon">Gratuit</span>` : ''}</span></button></li>`;
export const listeEvenements = (l) => h`<ul class="liste">${l.map(ligneEvenement)}</ul>`;
// Ce qui revient chaque semaine dans un lieu du guide, montré dans sa fiche.
export function rendezVousDe(cle) { const l = agenda().semaine.filter((e) => e.ref === cle); return l.length ? h`<section><h3>Chaque semaine ici</h3>${listeEvenements(l)}</section>` : ''; }
export function vueAgenda(presse) {
  const a = agenda(), r = E.f.ra, ici = (e) => (r === '*' ? true : r ? e.region === r : pres(e, 60)), sem = a.semaine.filter(ici), fetes = a.fetes.filter((e) => !r || r === '*' || !e.region || e.region === r);
  if (!D.evenements) return h`<p class="petit" role="status">Chargement des événements…</p>`;
  const merida = !sem.length && !r ? a.semaine.filter((e) => e.region === 'Mérida') : [];
  return h`<section><h2>Chaque semaine</h2>${sem.length ? listeEvenements(sem) : h`<p class="petit">Aucun rendez-vous régulier vérifié près de ${position().nom}.${merida.length ? ' Mérida en propose un chaque soir.' : ''}</p>${merida.length ? h`<button class="btn doux large" data-a="f" data-v="ra:Mérida">Voir les soirées de Mérida</button>` : ''}`}</section>
  ${fetes.length ? h`<section class="suite-bloc"><h2>Fêtes et dates à retenir</h2>${listeEvenements(fetes)}</section>` : ''}
  ${D.agenda?.presse?.length ? h`<section class="suite-bloc"><h2>Annoncé dans la presse</h2><p class="petit">Titres traduits automatiquement, relevés le ${quand(D.agenda.maj)}. Le guide ne les a pas vérifiés : ouvre l’article.</p><ul class="liste presse">${D.agenda.presse.slice(0, 6).map(presse)}</ul></section>` : ''}`;
}
// Un événement a rarement sa fiche dans Google Maps : c'est son lieu qu'on montre.
const maps = (e) => { const nom = `${e.lieu.split(',')[0]}, ${e.region}, México`, q = (x) => new URLSearchParams({ api: 1, ...x }); return { fiche: `https://www.google.com/maps/search/?${q({ query: nom })}`, gps: `https://www.google.com/maps/dir/?${q({ destination: e.approx ? nom : `${e.lat},${e.lon}` })}` }; };
export function ouvrirEvenement(id) {
  const e = evenementDe(id); if (!e) return; const c = D.agenda?.etats?.[id], t = e.lat != null && distance(e), l = (k, v) => v && h`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  feuille(() => h`<div class="fiche">${tete(e.nom, periode(e))}<p>${e.d}</p>${e.sur ? '' : h`<p class="alerte">${c?.etat === 'doute' ? 'La page citée a changé depuis la dernière lecture.' : 'La date officielle n’est pas encore publiée.'} Confirme avant de réserver ou de prendre la route.</p>`}
    <dl>${l(e.hebdo ? 'Prochaine fois' : 'Quand', e.hebdo ? capital(jourLong(e.date)) : periode(e))}${l('Où', e.region ? `${e.lieu}, ${e.region}` : e.lieu)}${l('Prix', e.prix ?? h`<em class="nv">Non vérifié</em>`)}${t && l('Trajet', t.traversier ? 'Traversier nécessaire' : `${fmtKm(t.km)}, environ ${fmtMin(t.auto)} en auto`)}${l('Avec un tout-petit', e.famille ? 'Oui, en restant à l’écart de la foule' : 'Plutôt entre adultes')}${l('Source', h`${ext(e.src[1], e.src[0], '')}<span class="mini">Lue le ${quand(D.evenements.lu)}${c?.etat === 'vu' ? `, toujours en ligne le ${quand(c.date)}` : ''}.</span>`)}</dl>
    ${e.ref ? h`<button class="btn doux" data-a="fiche" data-v="${e.ref}">Voir la fiche du lieu</button>` : ''}
    <button class="btn doux" data-a="planifierEvt" data-v="${e.id}">${icone('plan')}Planifier</button>${e.lat == null ? '' : boutonsMaps(maps(e))}</div>`, e.nom, { cle: `evt:${id}` });
}
