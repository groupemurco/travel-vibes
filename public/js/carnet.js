// Ton carnet : signaler une erreur, ajouter un endroit à toi. Chargé seulement quand on s'en sert.
import { isoJour } from './donnees.js';
import { E, CATS, region, reindexer, sauver, tous } from './etat.js';
import { h, $, feuille, tete, quand } from './ui.js';
import { regionDe } from './geo.js';
import { photosDeMoi, retirerPhoto } from './mesphotos.js';
import { photosDe, taille } from './decision.js';
import { ambianceDe, fichier } from './images.js';
import { SOUCIS } from './signaler.js';

/* ---------- Signaler ---------- */
export function formSignaler(o) {
  const s = E.signalements[o.cle] ?? { q: [], t: '' };
  feuille(h`<div class="fiche">${tete('Qu’est-ce qui ne va pas ?', o.nom)}<form class="pile" data-f="signaler" data-k="${o.cle}"><fieldset class="choix"><legend class="cache">Ce qui est faux</legend>${Object.entries(SOUCIS).map(([k, [t]]) => h`<label><input type="checkbox" name="q" value="${k}" ${s.q.includes(k) ? h`checked` : ''}><span>${t}</span></label>`)}</fieldset>
    <label class="champ">Ce que tu as vu sur place<textarea name="t" maxlength="500" placeholder="Exemple : l’entrée est maintenant à 250 pesos.">${s.t}</textarea></label><p id="faute" class="alerte" role="alert" hidden></p><button class="btn">Enregistrer le signalement</button><p class="mini">Il reste sur ce téléphone. Tu choisis ensuite si tu l’envoies.</p></form></div>`, 'Signaler');
}
export function garderSignalement(cle, q, t) {
  if (!q.length && !t.trim()) { const z = $('#faute'); z.hidden = false; z.textContent = 'Coche ce qui est faux, ou écris-le en quelques mots.'; return false; }
  const o = tous().get(cle); E.signalements[cle] = { q: q.filter((k) => SOUCIS[k]), t: t.trim().slice(0, 500), nom: o.nom, region: o.region ?? '', date: isoJour(0) }; return sauver('signalements') ? true : null;
}
export const texteSignalement = (cle) => { const s = E.signalements[cle]; return [`${s.nom}${s.region ? `, ${s.region}` : ''}`, s.q.length && `À corriger : ${s.q.map((k) => SOUCIS[k][0].toLowerCase()).join(', ')}`, s.t && `Constat : ${s.t}`, `Vu le ${quand(s.date)}`, `Fiche : ${cle}`].filter(Boolean).join('\n'); };
// Le dépôt se lit dans l'adresse du site : proprietaire.github.io/depot. Ailleurs, il n'y a pas de suivi public, seulement le partage.
export const depot = ({ hostname, pathname } = location) => { const m = hostname.match(/^([\w-]+)\.github\.io$/), n = pathname.split('/')[1]; return m && n ? `${m[1]}/${n}` : null; };
export const lienSignalement = (cle) => `https://github.com/${depot()}/issues/new?title=${encodeURIComponent(`Signalement : ${E.signalements[cle].nom}`)}&body=${encodeURIComponent(texteSignalement(cle))}`;
export const merci = (cle) => feuille(h`<div class="fiche">${tete('C’est noté', 'La fiche affiche maintenant ton signalement.')}${depot() ? h`<p>Pour que le guide soit corrigé, envoie-le. La demande s’ouvre sur GitHub, où elle est <b>publique</b> : n’y mets rien de personnel.</p><a class="btn" href="${lienSignalement(cle)}" target="_blank" rel="noopener noreferrer">Envoyer sur GitHub</a>` : ''}<button class="btn doux" data-a="partagerSignalement" data-v="${cle}">${depot() ? 'L’envoyer autrement' : 'Envoyer la correction'}</button><button class="btn doux" data-a="fermer">Le garder pour moi</button></div>`, 'Signalement');

/* ---------- Un endroit à toi ---------- */
// Lit une position collée : coordonnées, ou long lien Google Maps. Le lien court (maps.app.goo.gl) ne la contient pas.
export function lirePosition(texte) {
  const t = String(texte ?? '').trim(), N = '(-?\\d{1,3}\\.\\d{2,})';
  const m = t.match(new RegExp(`!3d${N}!4d${N}`)) ?? t.match(new RegExp(`[?&](?:q|query|ll|destination|center)=${N}(?:,|%2C)\\s*${N}`, 'i')) ?? t.match(new RegExp(`@${N},${N}`)) ?? t.match(new RegExp(`^\\(?${N}\\s*[,;\\s]\\s*${N}\\)?$`));
  if (m) return regionDe({ lat: +m[1], lon: +m[2] }) ? { lat: +m[1], lon: +m[2] } : { erreur: 'Ce point est en dehors de la région du guide.' };
  return { erreur: /goo\.gl/i.test(t) ? 'Ce lien court ne contient pas la position. Dans Google Maps, garde le doigt sur le lieu, puis copie les deux nombres.' : 'Position illisible. Colle deux nombres, comme 20.2114, -87.4654.' };
}
const GENRE = [['Manger et boire', ['resto', 'cafe', 'jus', 'bar', 'glace', 'boulangerie', 'club']], ['Faire ses courses', ['fruiterie', 'marche', 'bio', 'supermarche', 'poissonnerie', 'boucherie', 'artisanat', 'pharmacie']], ['Sortir', ['plage', 'cenote', 'jeux', 'parc', 'atelier', 'yoga', 'spa', 'attraction', 'vue', 'spectacle']], ['Autre', ['autre']]];
export function formEndroit({ id = '', p, note } = {}) {
  const x = E.perso.find((y) => y.id === id) ?? { nom: '', c: '', t: '', lat: p?.lat, lon: p?.lon };
  feuille(h`<div class="fiche">${tete(id ? 'Modifier cet endroit' : 'Ajouter un endroit', id ? x.nom : 'Une trouvaille à toi, gardée sur ce téléphone.')}<form class="pile" data-f="endroit" data-k="${id}">
    <label class="champ">Nom<input name="nom" required maxlength="80" autocomplete="off" value="${x.nom}"></label>
    <label class="champ">Genre<select name="c" required><option value="">Choisir</option>${GENRE.map(([g, l]) => h`<optgroup label="${g}">${l.map((k) => h`<option value="${k}" ${x.c === k ? h`selected` : ''}>${CATS[k]}</option>`)}</optgroup>`)}</select></label>
    <div class="lieu-ou" role="group" aria-labelledby="ouT"><b id="ouT">Où est-ce ?</b><div class="puces-libres"><button type="button" class="puce" data-a="ouGps">Je suis sur place</button>${document.querySelector('#carte canvas') ? h`<button type="button" class="puce" data-a="ouCarte">Centre de la carte</button>` : ''}</div>
      <label class="champ">Ou colle une position<input name="ou" id="ou" autocomplete="off" inputmode="text" placeholder="20.2114, -87.4654" value="${x.lat == null ? '' : `${(+x.lat).toFixed(5)}, ${(+x.lon).toFixed(5)}`}"></label><p id="ouDit" class="mini" aria-live="polite">${note ?? 'Dans Google Maps, garde le doigt sur le lieu : les deux nombres apparaissent.'}</p></div>
    <label class="champ">Ta note, facultative<textarea name="t" maxlength="600">${x.t}</textarea></label>
    <p id="faute" class="alerte" role="alert" hidden></p><button class="btn">${id ? 'Enregistrer' : 'Ajouter à mon guide'}</button></form>${id ? h`<button class="btn doux" data-a="effacerEndroit" data-v="${id}">Effacer cet endroit</button>` : ''}</div>`, 'Mon endroit');
}
export const poserPosition = (p, dit) => { const i = $('#ou'); if (!i) return; i.value = `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`; $('#ouDit').textContent = dit; };
export function garderEndroit(id, d, uid) {
  const p = lirePosition(d.ou), z = $('#faute'); if (p.erreur) { z.hidden = false; z.textContent = p.erreur; $('#ou').focus(); return null; }
  const x = { id: id || uid, nom: d.nom.trim(), c: CATS[d.c] ? d.c : 'autre', lat: p.lat, lon: p.lon, t: d.t.trim(), date: E.perso.find((y) => y.id === id)?.date ?? isoJour(0) };
  E.perso = [...E.perso.filter((y) => y.id !== x.id), x]; reindexer(); return x;
}
export async function effacerEndroit(id) {
  const cle = `perso:${id}`; for (const p of [...photosDeMoi(cle)]) await retirerPhoto(p.id);
  E.perso = E.perso.filter((x) => x.id !== id); E.favoris.delete(cle); for (const k of ['visites', 'notes', 'signalements', 'masques', 'souvenirs']) delete E[k][cle];
  E.sorties = E.sorties.map((s) => (s.ref === cle ? (({ ref, ...r }) => r)(s) : s)); reindexer();
  return sauver('perso', 'favoris', 'visites', 'notes', 'signalements', 'masques', 'souvenirs', 'sorties');
}

/* ---------- Photos d'une région, pour s'en servir sans réseau ---------- */
export const fichesDe = (r) => [...tous().values()].filter((o) => o.region === r && ['plage', 'activite', 'resto'].includes(o.type));
export async function telechargerPhotos(progres) {
  const u = new Set(); for (const o of fichesDe(region())) { const l = photosDe(o).filter((p) => !p.moi); for (const p of l) u.add(taille(p.url, 960)); if (l[0]) u.add(taille(l[0].url, 330)); else { const a = ambianceDe(o); u.add(fichier(a.id, true)); u.add(fichier(a.id)); } }
  const file = [...u].filter((x) => x.startsWith('photos/')), n = file.length; let i = 0, ok = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (file.length) { const x = file.shift(); try { if ((await fetch(x)).ok) ok++; } catch { /* comptée comme manquante */ } progres(++i, n); } }));
  return { n, ok };
}
