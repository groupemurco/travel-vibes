// Ce qu'on peut signaler. « Fermé » retire aussi le lieu des suggestions, tout de suite.
import { E } from './etat.js';
import { h, quand } from './ui.js';
export const SOUCIS = { prix: ['Le prix'], heures: ['Les heures'], ferme: ['Fermé pour de bon'], ou: ['La position'], photo: ['Une photo'], enfant: ['L’accueil des enfants'], autre: ['Autre chose'] };
export const signaleFerme = (cle) => !!E.signalements[cle]?.q.includes('ferme');
export function signale(o) {
  const s = E.signalements[o.cle]; if (!s) return '';
  return h`<div class="alerte signale"><p><b>${s.q.includes('ferme') ? 'Tu as signalé ce lieu comme fermé' : 'Tu as signalé une erreur'}</b> le ${quand(s.date)}${s.q.some((k) => k !== 'ferme') ? ` : ${s.q.filter((k) => k !== 'ferme').map((k) => SOUCIS[k]?.[0].toLowerCase()).join(', ')}` : ''}.${s.t ? ` « ${s.t} »` : ''}</p><div><button data-a="signaler" data-v="${o.cle}">Modifier</button><button data-a="envoyerSignalement" data-v="${o.cle}">Envoyer</button><button data-a="retirerSignalement" data-v="${o.cle}">Retirer</button></div></div>`;
}
