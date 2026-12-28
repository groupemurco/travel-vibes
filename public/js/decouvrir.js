// Nouveaux lieux autour de l'endroit choisi, cherchés chez Google seulement quand on touche une rubrique.
import { E, position } from './etat.js';
import { h, $, feuille, tete, puce } from './ui.js';
import { cadreGoogle, compteur, finPlafond, lireGoogle, plein, trouvailles } from './google.js';
import { carteRubrique } from './images.js';
// Le mot espagnol trouve mieux les petites adresses du coin.
const MANGER = [['taco', 'Tacos', 'tacos'], ['nopal', 'Cuisine locale', 'comida mexicana tradicional'], ['mer', 'Fruits de mer', 'mariscos'], ['sushi', 'Sushi', 'sushi'], ['table', 'Restaurants', 'restaurantes'], ['cafe', 'Déjeuner', 'desayunos'], ['feu', 'Grillades', 'parrilla'], ['paleta', 'Glaces', 'helados y paletas']];
const SORTIR = [['cenote', 'Cénotes', 'cenote'], ['palme', 'Plages', 'playa'], ['fleur', 'À voir', 'atracciones turísticas'], ['tortue', 'Pour enfants', 'actividades para niños'], ['fruits', 'Fruiteries', 'frutería'], ['eglise', 'Marchés', 'mercado de comida'], ['feuille', 'Parcs', 'parque']];
const RAYONS = [1, 3, 10, 25], NOTES = [['', 'Toutes les notes'], ['4', '4 et plus'], ['4.5', '4,5 et plus']];
const choix = () => ({ km: +(E.f.gkm || 3), note: E.f.gnote ?? '4', ouvert: !!E.f.gouvert, proche: !!E.f.gproche });
export function decouvrir(segments) {
  const c = choix(), pos = position(), t = trouvailles(), groupe = (n, l, t) => h`<h2>${n}</h2><div class="cartes" role="group" aria-label="${n}">${l.map(([d, nom, q]) => carteRubrique(d, nom, 'googleAutour', `${q}|${nom}|${q === 'playa' ? 'plage' : t}`))}</div>`;
  const gardes = t.length ? h`<section class="bloc"><h2>Tes trouvailles</h2><ul class="liste">${t.toReversed().map((x) => h`<li><button class="ligne sans" data-a="googleLieu" data-v="${x.id}"><span><h3>${x.nom}</h3><p class="petit">Photos, avis et itinéraire</p></span></button></li>`)}</ul></section>` : '';
  const entete = h`<div class="bloc">${segments('decouvrir')}<h1>Nouveaux lieux</h1><p class="petit">Autour de ${pos.nom}, avec les notes, les photos et les avis de Google. Le guide ne les a pas vérifiés.</p></div>`;
  if (!lireGoogle().cle) return h`${entete}<div class="bloc pile"><p>Il manque ta clé Google sur ce téléphone. Une fois ajoutée, tu cherches ici des tacos, une plage ou un cénote, tu lis les derniers avis et tu gardes le lieu, sans quitter Travel Vibes.</p><button class="btn" data-a="googleActiver">Ajouter ma clé</button></div>`;
  return h`${entete}${plein() ? h`<div class="bloc"><p class="alerte">Limite de sécurité atteinte ${finPlafond()}. La recherche reprendra seule, sans frais.</p></div>` : h`
  <div class="bloc pile"><div class="puces" role="group" aria-label="Rayon">${RAYONS.map((r) => puce('googleRayon', r, `${r} km`, c.km === r))}</div><label class="champ">Note Google<select data-c="f" data-k="gnote">${NOTES.map(([v, n]) => h`<option value="${v}" ${v === c.note ? h`selected` : ''}>${n}</option>`)}</select></label>
  <label class="coche"><input type="checkbox" data-c="f" data-k="gouvert" ${c.ouvert ? h`checked` : ''}><span>Ouvert maintenant</span></label><label class="coche"><input type="checkbox" data-c="f" data-k="gproche" ${c.proche ? h`checked` : ''}><span>Les plus proches d’abord</span></label></div>
  <div class="bloc">${groupe('Manger', MANGER, 'resto')}</div><div class="bloc">${groupe('Sortir et faire les courses', SORTIR, 'activite')}</div>
  <div class="bloc"><form class="pile" data-f="googleAutour"><label class="champ">Autre chose<input name="q" type="search" required maxlength="80" placeholder="ramen, garderie, pain au levain" autocomplete="off" enterkeyhint="search"></label><button class="btn">Chercher autour de moi</button></form></div>`}
  ${gardes}<section class="bloc"><h2>Consommation Google</h2>${compteur()}</section>`;
}
const poser = (d, titre, params) => { const z = $('[data-cadre]', d); z.replaceChildren(cadreGoogle(titre, params)); };
export function chercherAutour(q, nom = q, genre = 'autre') {
  const c = choix(), p = position(), sous = `À moins de ${c.km} km de ${p.nom}${c.note ? `, note de ${c.note.replace('.', ',')} et plus` : ''}${c.ouvert ? ', ouverts maintenant' : ''}`;
  feuille(() => h`<div class="fiche">${tete(nom, sous)}<div class="google" data-cadre></div></div>`, nom, { cle: `google:${q}`, apres: (d) => poser(d, `Résultats Google : ${nom}`, { m: 'liste', q, t: genre, lat: p.lat.toFixed(5), lon: p.lon.toFixed(5), km: c.km, ...(c.note && { note: c.note }), ...(c.ouvert && { ouvert: 1 }), ...(c.proche && { proche: 1 }) }) });
}
export function ouvrirTrouvaille(id) {
  const x = trouvailles().find((t) => t.id === id); if (!x) return;
  feuille(() => h`<div class="fiche">${tete(x.nom, 'Ta trouvaille, en direct de Google')}<div class="google" data-cadre></div></div>`, x.nom, { cle: `google:${id}`, apres: (d) => poser(d, `Fiche Google : ${x.nom}`, { m: 'lieu', id }) });
}
