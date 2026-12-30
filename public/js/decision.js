// Ce qui aide à décider vite : galerie, verdict, budget selon le groupe, synthèse d'avis, bon à savoir, solutions de rechange.
// Règle d'affichage : « confirmé » vient de l'exploitant ou d'une autorité, « rapporté » de visiteurs ou de guides, « conseil » du guide lui-même.
import { D } from './donnees.js';
import { E, tous, distance, rangDe } from './etat.js';
import { capital, feuille, h, nb, quand, icone } from './ui.js';
import { aCombien, libelleAge, profil, toutPetit, total } from './profil.js';
import { ambianceDe, AMBIANCE, fichier, vignetteAmbiance } from './images.js';
import { fmtKm, fmtMin, hache } from './geo.js';
import { photosDeMoi } from './mesphotos.js';
import { economie } from './reseau.js';
import { mapsDe } from './google.js';
import { faitsEnfant } from './enfants.js';
import { ambianceClub, genre, miseClub, parPersonne, service, unite, valeurClub } from './genres.js';

export const synthese = (o) => { const s = D.syntheses?.[o.cle]; return s?.ref ? D.syntheses[s.ref] : s ?? null; };
const cleSynthese = (o) => D.syntheses?.[o.cle]?.ref ?? o.cle;
export function photosDe(o) {
  const g = D.galeries?.[o.cle] ?? D.galeries?.[cleSynthese(o)], p = o.x.photo ?? (o.type === 'plage' ? D.photosPlages?.[o.id] : null), moi = photosDeMoi(o.cle);
  const l = g?.length ? g : p ? [p] : []; return moi.length ? [...l, ...moi] : l;
}
// Le guide sert une copie légère de ses photos. L'original de Wikimedia, trois à cinq fois plus lourd, ne sert qu'en plein écran, hors données mobiles.
const connues = new Map();
const copie = (u) => { if (!D.copies?.size) return null; let k = connues.get(u); if (k === undefined) { k = hache(u); if (!D.copies.has(k)) k = null; connues.set(u, k); } return k; };
export function taille(u, w) { const k = copie(u), l = w > 960 && economie() ? 960 : w; return k && l <= 960 ? `photos/l/${k}${l <= 500 ? '-s' : ''}.webp` : u.replace(/\/\d+px-/, `/${l}px-`); }
export const enListe = (u) => taille(u, economie() ? 500 : 960);

/* ---------- Argent ---------- */
export const parMxn = (m) => (D.taux ? m / D.taux.mxnParCad : null);
const enMxn = (n, dev) => (dev === 'USD' ? (D.taux?.mxnParUsd ? n * D.taux.mxnParUsd : null) : n);
const arrondi = (n) => (n >= 1000 ? Math.round(n / 50) * 50 : n >= 200 ? Math.round(n / 10) * 10 : Math.round(n));
const plage2 = (a, b, f = nb) => (a === b ? f(a) : `${f(a)} à ${f(b)}`);
export function somme(a, b = a) { // En pesos, avec l'équivalent canadien.
  const x = arrondi(a), y = arrondi(b), c = [parMxn(a), parMxn(b)].map((n) => n && Math.round(n));
  return { mxn: `${plage2(x, y)} MXN`, cad: D.taux ? `${plage2(...c)} $ CA` : null };
}
const OFFICIEL = /officiel|INAH/i;
// Renvoie toujours une provenance. Sans prix trouvé, renvoie null : l'application écrit « Non vérifié ».
export function budget(o) {
  const s = synthese(o), p = o.x.prix, enfant = (e) => (e == null ? null : e);
  if (o.type === 'resto') {
    // Le repas tiré de la carte lue passe avant une fourchette déclarée par des clients.
    const c = o.x.table?.repas; if (c) return { type: 'repas', a: c.a, ...total({ a: c.a, e: null }), dev: 'MXN', extras: s?.x ?? [], source: { note: c.t, source: c.tiers ? `menu photographié par ${c.tiers}` : 'menu du restaurant', url: c.u, date: c.lu } };
    if (!s?.r) return null;
    const [a, b] = s.r.a.map((n) => enMxn(n, s.r.dev)); if (a == null) return null;
    return { type: 'repas', a: [a, b], ...total({ a: [a, b], e: null }), note: s.rn, dev: s.r.dev, extras: s.x };
  }
  const plage = o.type === 'plage' && p?.mxn != null, direct = p && p.adulte != null && (OFFICIEL.test(p.source) || !s?.t);
  let t = null;
  if (direct) t = { a: [p.adulte, p.adulte], e: enfant(p.enfant), dev: 'MXN', source: p };
  else if (s?.t) t = { ...s.t, note: s.tn };
  else if (plage) t = { a: [p.mxn, p.mxn], e: null, dev: 'MXN', source: p };
  else if (o.x.types?.includes('gratuit') || o.x.club?.mise?.[1] === 0) t = { a: [0, 0], e: 0, dev: 'MXN' };
  if (!t) return null;
  const [a, b] = t.a.map((n) => enMxn(n, t.dev)), e = t.e == null ? null : enMxn(t.e, t.dev); if (a == null) return null;
  const ob = (s?.x ?? []).filter((x) => x.ob), f = (par) => ['a', 'b'].map((k) => ob.filter((x) => (x.par === 'p') === par).reduce((n, x) => n + (enMxn(x[k], x.dev) ?? 0), 0));
  return { type: 'entree', pp: parPersonne(o.x), a: [a, b], e, ...total({ a: [a, b], e }, { groupe: f(false), tete: f(true) }), note: t.note, source: t.source, dev: t.dev, usd: t.dev === 'USD' ? t.a : null, extras: s?.x ?? [], obligatoires: ob };
}
const zero = (o) => (o.x.club ? 'Sans minimum' : 'Gratuit');
// Un beach club se choisit sur ce qu'un adulte engage, et sur ce qui lui revient en consommation.
function prixClub(k) {
  const m = miseClub(k, D.taux?.mxnParUsd); if (!m) return 'Minimum non vérifié'; if (!m.mise) return 'Sans minimum';
  const f = (x) => somme(x).cad ?? somme(x).mxn; return `${f(m.mise)} par adulte${m.perdu === 0 ? ', tout se consomme' : m.perdu ? `, dont ${f(m.perdu)} non rendus` : ''}`;
}
export function prixCourt(o) {
  if (o.x.club) return prixClub(o.x.club);
  const b = budget(o); if (!b) return null; if (!b.total[1]) return zero(o);
  const t = somme(...(b.pp ? b.a : b.total)); return `${b.type === 'repas' ? 'Repas' : unite(o.x)} : ${t.cad ?? t.mxn} ${b.pp ? 'par personne' : aCombien(b.compte)}`;
}

/* ---------- Preuves ---------- */
const refs = (x, s) => x.s?.length ? h`<span class="refs">${x.s.map((i) => h`<a href="${s.src[i].u}" target="_blank" rel="noopener noreferrer" aria-label="Source ${i + 1} : ${s.src[i].n}">${i + 1}</a>`)}</span>` : '';
const preuve = (x) => (x.c ? h`<span class="pv c">Confirmé</span>` : x.s?.length ? h`<span class="pv r">${x.s.length > 1 ? `Rapporté par ${x.s.length} sources` : 'Rapporté par 1 source'}</span>` : h`<span class="pv g">Conseil du guide</span>`);

/* ---------- Galerie ---------- */
const coeur = (o) => h`<button class="coeur ${favori(o) ? 'on' : ''}" data-a="favori" data-v="${o.cle}" aria-pressed="${favori(o)}" aria-label="Garder ${o.nom} en favori">${icone('coeur')}</button>`;
const favori = (o) => E.favoris.has(o.cle);
export const titre = (o, sous) => h`<div class="titre"><h2>${o.nom}</h2><p>${sous}</p></div>`;
const credit = (p) => (p.moi ? h`Ta photo, ${quand(p.date)}` : h`${p.legende ? h`<b>${p.legende}.</b> ` : ''}${p.date ? `${p.date.slice(0, 4)}. ` : ''}Photo : ${p.auteur}, <a href="${p.page}" target="_blank" rel="noopener noreferrer">${p.licence}</a>`);
const mentionAmbiance = (o) => { const a = ambianceDe(o); return a.legende ? h`${a.legende}. Ce n’est pas ${o.nom} : aucune photo libre du lieu n’a été trouvée. Photo : ${a.auteur}, <a href="${a.page}" target="_blank" rel="noopener noreferrer">${a.licence}</a>` : `Ce n’est pas une photo de ${o.nom}.`; };
// Les crédits arrivent après le premier écran : une fiche déjà ouverte les reçoit alors.
export const creditArrive = () => { const f = document.querySelector('#feuille [data-ambiance]'), o = f && tous().get(f.dataset.ambiance); if (o) f.innerHTML = mentionAmbiance(o); };
export function galerie(o) {
  const l = photosDe(o), haut = h`<div class="outils">${coeur(o)}<button class="fermer" data-a="fermer" aria-label="Fermer">×</button></div>`;
  if (!l.length) { const a = ambianceDe(o); return h`<div class="galerie ambiance-g"><div class="bande"><figure><img src="${fichier(a.id, true)}" alt="Photo d’ambiance, pas une photo de ${o.nom}" fetchpriority="high"><figcaption data-ambiance="${o.cle}">${mentionAmbiance(o)}</figcaption></figure></div>${AMBIANCE}${haut}</div>`; }
  return h`<div class="galerie"><div class="bande" data-galerie tabindex="0" role="group" aria-label="${l.length > 1 ? `${l.length} photos de ${o.nom}, à faire glisser` : `Photo de ${o.nom}`}">${l.map((p, i) => h`<figure><button data-a="agrandir" data-v="${o.cle}" data-i="${i}" aria-label="Voir la photo en plein écran"><img ${i ? 'data-tard' : 'src'}="${taille(p.url, 960)}" alt="${p.legende ?? o.nom}" ${i ? '' : h`fetchpriority="high"`}></button><figcaption>${credit(p)}</figcaption></figure>`)}</div>${haut}${l.length > 1 ? h`<span class="compte" aria-hidden="true">1 sur ${l.length}</span>` : ''}</div>`;
}
// Plein écran : la photo entière, sa légende, et le bouton Retour ramène à la fiche.
export function agrandir(o, i) {
  const l = photosDe(o);
  feuille(() => h`<div class="visio"><div class="bande" data-galerie tabindex="0" role="group" aria-label="Photos de ${o.nom}, à faire glisser">${l.map((p, k) => h`<figure><img ${k === i ? 'src' : 'data-tard'}="${taille(p.url, 1280)}" alt="${p.legende ?? o.nom}"><figcaption>${credit(p)}${p.moi ? h`<button class="puce" data-a="retirerPhoto" data-v="${p.id}">Effacer cette photo</button>` : ''}</figcaption></figure>`)}</div><div class="outils"><button class="fermer" data-a="retour" aria-label="Revenir à la fiche">×</button></div><span class="compte" aria-hidden="true">${i + 1} sur ${l.length}</span></div>`, `Photos de ${o.nom}`, { cle: `photos:${o.cle}`, apres: (d) => { const z = d.querySelector('.bande'); z.scrollLeft = i * z.clientWidth; suivreGalerie(z); } });
}
export function suivreGalerie(z) {
  if (!z) return; const c = z.parentElement.querySelector('.compte'), un = z.querySelector('img[src]');
  // Une photo n'est téléchargée que juste avant d'être vue. Sur données mobiles, la deuxième attend même le premier geste.
  const voir = () => { const n = Math.round(z.scrollLeft / (z.clientWidth || 1)); for (const k of [n, n + 1, n - 1]) { const i = z.children[k]?.querySelector('img[data-tard]'); if (i) { i.src = i.dataset.tard; i.removeAttribute('data-tard'); } } if (c) c.textContent = `${n + 1} sur ${z.children.length}`; };
  z.addEventListener('scroll', voir, { passive: true }); z.addEventListener('pointerdown', voir, { passive: true, once: true });
  if (!economie() && un) { if (un.complete) voir(); else un.addEventListener('load', voir, { once: true }); }
}

/* ---------- Verdict et repères ---------- */
const VERDICT = { oui: 'Oui, ça vaut le déplacement', selon: 'Oui, à certaines conditions', non: 'Non, garde ton temps' };
export const VCOURT = { oui: 'Vaut le déplacement', selon: 'À certaines conditions', non: 'À éviter' };
export function verdict(o) {
  const s = synthese(o); if (!s) return h`<div class="verdict vide"><p>Pas encore de verdict. Le guide n’a pas trouvé assez de sources sur l’expérience des visiteurs.</p></div>`;
  return h`<div class="verdict ${s.v}"><strong>${VERDICT[s.v]}</strong><p>${s.p}</p></div>`;
}
const AGE = { oui: 'Facile', prudence: 'Avec prudence', non: 'Déconseillé' };
export function reperes(o) {
  const s = synthese(o), b = budget(o), t = distance(o), c = b && somme(...(b.pp ? b.a : b.total)), l = [], x = o.x, petit = toutPetit() || !profil().pret;
  l.push([`${b?.type === 'repas' || o.type === 'resto' ? 'Repas' : unite(x)} ${b?.pp ? 'par personne' : aCombien(b?.compte ?? profil().adultes)}`, b ? (b.total[1] ? c.cad ?? c.mxn : zero(o)) : null, b?.total[1] ? h`${c.mxn}${b.type !== 'repas' && !b.pp && b.inconnus ? '. Billet enfant à confirmer' : ''}` : b ? null : null]);
  if (petit || (profil().enfants.length && o.type !== 'activite')) l.push([petit ? libelleAge() : 'Avec des enfants', o.type === 'activite' ? AGE[x.enfant.v] : o.type === 'resto' ? { oui: 'Facile', non: 'Plutôt entre adultes' }[x.enfant] : x.enfant != null ? `${x.enfant} sur 10` : null]);
  else l.push(o.type === 'activite' && profil().enfants.length ? ['Âge minimum', x.ageMin?.v] : o.type === 'activite' ? ['Durée', x.duree] : o.type === 'resto' ? ['Réservation', s?.bon.reservation?.t] : ['Ombre', s?.bon.ombre?.t]);
  l.push(['En auto', t.traversier ? 'Traversier' : fmtMin(t.auto), t.traversier ? 'puis à pied ou en voiturette' : fmtKm(t.km)]);
  l.push(['Meilleure heure', s?.bon.heure ? s.bon.heure.t : null]);
  return h`<dl class="reperes">${l.map(([k, v, d]) => h`<div><dt>${k}</dt><dd class="${String(v ?? '').length > 22 ? 'long' : ''}">${v ?? h`<em class="nv">Non vérifié</em>`}${d ? h`<span>${d}</span>` : ''}</dd></div>`)}</dl>`;
}

/* ---------- Synthèse des avis ---------- */
const TH = { valeur: 'Rapport qualité-prix', piege: 'Piège à touristes\u00a0?', plats: 'Quoi commander', attente: 'Attente', proprete: 'Propreté', service: 'Service', enfants: 'Avec un jeune enfant' };
export function avis(o) {
  const s = synthese(o); if (!s) return '';
  const li = (l) => h`<ul>${l.map((x) => h`<li>${x.t}${refs(x, s)}</li>`)}</ul>`, cle = Object.keys(TH).filter((k) => k !== 'plats' && k !== 'enfants'), manque = cle.filter((k) => !s.th[k]);
  return h`<section class="avis"><h3>Ce qu’en disent les visiteurs</h3><p class="petit">Synthèse de ${s.src.length} source${s.src.length > 1 ? 's' : ''} hors Google, lue${s.src.length > 1 ? 's' : ''} le ${quand(s.lu)}. Touche un numéro pour vérifier.</p>${s.plus.length ? h`<div class="pour"><h4>Ce qui plaît</h4>${li(s.plus)}</div>` : ''}${s.moins.length ? h`<div class="contre"><h4>Ce qui revient en critique</h4>${li(s.moins)}</div>` : ''}
    ${cle.some((k) => s.th[k]) ? h`<dl class="savoir">${cle.filter((k) => s.th[k]).map((k) => h`<div><dt>${TH[k]}</dt><dd>${s.th[k].t}${refs(s.th[k], s)}</dd></div>`)}</dl>` : ''}
    ${manque.length ? h`<p class="mini">Rien de fiable trouvé sur : ${manque.map((k) => TH[k].toLowerCase().replace('\u00a0?', '')).join(', ')}.</p>` : ''}</section>`;
}

/* ---------- À table ---------- */
export const nb2 = (p) => plage2(p[0], p.at(-1)), plat = (x) => h`<li><span><b lang="es">${x.n}</b><span>${x.f}</span></span><span class="prix">${nb2(x.p)}${D.taux ? h`<span>${nb2(x.p.map((n) => Math.round(parMxn(n))))} $ CA</span>` : ''}</span></li>`;
const CONTROLE = { vu: (c) => `Prix toujours affichés le ${quand(c.date)}.`, doute: (c) => `Des prix ont changé sur la page depuis le ${quand(c.date)} : confirme sur place.`, change: (c) => `Le fichier du menu a été remplacé depuis le ${quand(c.date)} : les prix ont pu changer.` };
// La carte lue plat par plat : d'abord ce que les clients recommandent, le reste à déplier.
export function carte(o) {
  const c = D.cartes?.[o.id]; if (!c) return o.x.table?.repas && !D.complet ? h`<p class="petit">Les prix des plats arrivent.</p>` : '';
  const tout = c.s.flatMap((s) => s.l), top = tout.filter((x) => x.r), petits = toutPetit() || !profil().pret ? tout.filter((x) => x.e).slice(0, 4) : [], k = D.sources?.cartes?.[o.id], e = CONTROLE[k?.etat]?.(k);
  const etendue = (l) => { const n = l.flatMap((x) => x.p); return nb2([Math.min(...n), Math.max(...n)]); };
  return h`<div class="carte-resto"><h4>${top.length ? 'À commander, avec le prix' : 'Le menu, avec les prix'}</h4>${top.length ? h`<ul>${top.slice(0, 5).map(plat)}</ul>` : ''}
    ${petits.length ? h`<h4>Simple pour un petit</h4><ul>${petits.map(plat)}</ul>` : ''}
    ${c.s.map((s) => h`<details><summary><span>${s.t}<span class="mini">${s.l.length} plats, ${etendue(s.l)} MXN</span></span></summary><div><ul>${s.l.map(plat)}</ul></div></details>`)}
    <p class="mini">Prix en pesos. ${c.tiers ? h`Relevés par ${page(c.pages[0], c.tiers)} sur le menu, pas publiés par le restaurant` : 'Lus sur le menu du restaurant'}${c.date ? `, daté ${c.date.length > 7 ? 'du' : 'de'} ${c.date.length > 7 ? quand(c.date) : new Date(`${c.date}-15`).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' })}` : ''}, le ${quand(c.lu)}. ${c.n ?? ''} ${e ?? ''}</p></div>`;
}
const page = (u, n) => h`<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`;
// Des plats du menu officiel, sans prix. Le contrôle du lundi retire ceux qui n'y sont plus et ajoute le prix quand le restaurant le publie.
function extraits(o) {
  const t = o.x.table, k = D.sources?.menus?.[o.id], l = (t?.plats ?? []).filter(([n]) => !k?.partis?.includes(n)), prix = k?.etat === 'vu' ? k.prix ?? {} : {}; if (!l.length) return '';
  return h`<div class="carte-resto"><h4>Au menu</h4><ul>${l.map(([n, f]) => (prix[n] ? plat({ n, f, p: [prix[n]] }) : h`<li><span><b lang="es">${n}</b><span>${f}</span></span></li>`))}</ul><p class="mini">Extraits du menu officiel${Object.keys(prix).length ? `. Prix relevés automatiquement sur sa page le ${quand(k.date)}` : h`, qui n’affiche pas ses prix. ${page(mapsDe(o), 'Voir les prix sur Google Maps')}`}. ${k?.etat === 'vu' && !k.prix ? `Plats toujours au menu le ${quand(k.date)}.` : ''}${k?.etat === 'doute' ? `Le menu a beaucoup changé depuis le ${quand(k.date)} : fie-toi à la page du restaurant.` : ''}${k?.etat === 'change' ? `Le fichier du menu a été remplacé depuis le ${quand(k.date)}.` : ''}</p></div>`;
}
const cites = (o) => D.reperes?.cites?.[o.id] ?? [];
// La question qui compte à table : quoi commander. Le choix et sa raison d'abord, le reste à déplier.
const CAFE = { oui: 'Le café est vraiment bon', bon: 'Bon café, sans plus', decor: 'On y vient surtout pour le décor' };
export function aCommander(o) {
  const k = D.commander?.[o.cle], s = synthese(o); if (o.type !== 'resto' && !k) return '';
  if (!k) return !D.complet && !D.commander ? h`<div class="plats"><h3>Quoi commander</h3><p class="petit">Les plats arrivent.</p></div>` : s?.th.plats ? h`<div class="plats"><h3>Quoi commander</h3><p>${s.th.plats.t}${refs(s.th.plats, s)}</p></div>` : h`<div class="plats"><h3>Quoi commander</h3><p class="petit">Aucun plat ne revient assez souvent dans les sources lues pour être recommandé. ${page(mapsDe(o), 'Voir les plats sur Google Maps')}</p></div>`;
  const [un, ...autres] = k.top ?? [k.sp ?? k.boire].filter(Boolean), l = [['Spécialité', k.top ? k.sp : null], ['Vaut son prix', k.prix], ['À boire', k.boire], ['Dessert', k.dessert]].filter(([, x]) => x), manque = [['à boire', k.boire], ['dessert', k.dessert], ['vaut son prix', k.prix]].filter(([, x]) => !x).map(([n]) => n);
  return h`<div class="plats"><h3>Quoi commander</h3><p class="premier">${un.t}${refs(un, k)}</p>${k.pq ? h`<p>${k.pq.t}</p>` : ''}${autres.length ? h`<p class="petit">Aussi recommandés</p><ul>${autres.map((x) => h`<li>${x.t}${refs(x, k)}</li>`)}</ul>` : ''}
    ${k.moi ? h`<p class="conseil"><b>Mon conseil.</b> ${k.moi.t}</p>` : ''}${k.eviter ? h`<p class="moins"><b>Plaît moins.</b> ${k.eviter.t}${refs(k.eviter, k)}</p>` : ''}
    ${l.length || k.cafe ? h`<details><summary>${[k.cafe && 'Café', ...l.map(([n]) => n)].filter(Boolean).map((x, i) => (i ? x.toLowerCase() : x)).join(', ')}</summary><div><dl class="savoir">${k.cafe ? h`<div><dt>${CAFE[k.cafe.v]}</dt><dd>${k.cafe.t}${refs(k.cafe, k)}</dd></div>` : ''}${l.map(([n, x]) => h`<div><dt>${n}</dt><dd>${x.t}${refs(x, k)}</dd></div>`)}</dl>${manque.length ? h`<p class="mini">Rien de fiable trouvé sur : ${manque.join(', ')}.</p>` : ''}</div></details>` : ''}
    <p class="mini">Choisi d’après ${k.src.length > 1 ? `${k.src.length} sources lues` : 'une source lue'} le ${quand(k.lu)}. Le guide n’a goûté aucun plat.</p></div>`;
}
export function aTable(o) {
  const t = o.x.table ?? {}, menus = t.menus ?? [];
  return h`<section id="s-table"><h3>À table</h3><p class="cuisine">${capital(o.x.styles.join(', '))}</p>
    ${cites(o).length ? h`<p class="petit">Nommé par ${cites(o).length > 1 ? `${cites(o).length} guides` : 'un guide'} : ${cites(o).map(([n, u], i) => h`${i ? ', ' : ''}${page(u, n)}`)}. Contrôlé chaque lundi.</p>` : ''}
    ${carte(o)}${extraits(o)}${menus.length ? h`<div class="rangee">${menus.map((m, i) => h`<a class="btn ${i ? 'doux' : ''}" href="${m.u}" target="_blank" rel="noopener noreferrer">${m.n}</a>`)}</div><p class="mini">${t.tiers ? `Menu relevé par ${t.tiers}, pas par le restaurant.` : 'Menu publié par le restaurant.'} Lien vérifié le ${quand(t.lu)}.${t.note ? ` ${t.note}` : ''}</p>`
    : h`<p class="petit">${t.note ? `${t.note} ` : ''}Aucun menu officiel en ligne trouvé. ${page(mapsDe(o), 'Voir le menu et les plats sur Google Maps')}</p>`}</section>`;
}
export function ambiance(o) {
  const a = o.x.table?.ambiance;
  return h`<div class="ambiance"><h4>Ambiance</h4>${a ? h`<p>${a.t}</p><p class="mini">Selon ${page(a.u, a.n)}.</p>` : h`<p class="nv">Non vérifiée. ${page(mapsDe(o), 'Voir les photos récentes sur Google Maps')}</p>`}</div>`;
}
const CHAISE = { true: 'Chaise haute sur place.', false: 'Pas de chaise haute.' };
export function toutPetitBloc(o, chaise) {
  const s = synthese(o), e = o.x.enfant, l = [];
  if (o.type === 'activite') l.push(h`${e.raison}`);
  if (o.type === 'resto' && e) l.push({ oui: 'Table à l’aise avec de jeunes enfants.', non: 'Longue soirée ou public adulte : mieux vaut faire garder les enfants.' }[e]);
  if (s?.th.enfants) l.push(h`${s.th.enfants.t}${refs(s.th.enfants, s)}`);
  if (o.type === 'resto') l.push(CHAISE[chaise] ?? 'Chaise haute non vérifiée : demande en réservant.');
  return h`<div class="petitvoyageur"><h4>${libelleAge()}</h4>${l.filter(Boolean).map((x) => h`<p>${x}</p>`)}${o.type === 'activite' ? h`<p class="mini">Évalué pour 2 ou 3 ans.</p>${faitsEnfant(o, { refs, preuve })}` : ''}</div>`;
}

/* ---------- Budget ---------- */
export function tableBudget(o, controle) {
  const s = synthese(o), b = budget(o); if (!b) return h`<section id="s-prix"><h3>Budget</h3><p class="nv">Non vérifié. Aucun prix assez fiable n’a été trouvé, donc aucun n’est affiché. ${page(mapsDe(o), 'Voir les prix sur Google Maps')}</p>${s?.rn ? h`<p class="mini">${s.rn.t}${refs(s.rn, s)}</p>` : ''}</section>`;
  const li = (t, v, n) => h`<tr><th scope="row">${t}${n ? h`<span class="mini">${n}</span>` : ''}</th><td>${v}</td></tr>`;
  const m = (a, c) => { if (!c) return zero(o); const x = somme(a, c); return h`${x.mxn}<span class="mini">${x.cad}</span>`; };
  const ex = (x) => { const q = [x.a, x.b].map((n) => enMxn(n, x.dev)); return q[0] == null ? `${plage2(x.a, x.b)} $ US` : m(...q); };
  const total = somme(...b.total);
  return h`<section class="budget" id="s-prix"><h3>Budget</h3><table>${b.type === 'repas' ? li('Repas moyen, par adulte', m(...b.a)) : h`${li('Par adulte', m(...b.a), b.usd ? `${plage2(...b.usd)} $ US` : '')}${b.pp || o.x.enfant?.v === 'non' ? '' : li('Tout-petit, moins de 4 ans', b.e == null ? h`<span class="nv">À confirmer</span>` : b.e ? m(b.e, b.e) : 'Gratuit')}`}
    ${b.extras.map((x) => li(x.n, ex(x), `${x.par === 'p' ? 'Par personne' : 'Pour le groupe'}, ${x.ob ? 'compris dans le total' : 'facultatif'}`))}
    ${b.pp ? '' : h`<tr class="total"><th scope="row">${capital(aCombien(b.compte))}</th><td>${b.total[1] ? h`${total.mxn}<span>${total.cad}</span>` : zero(o)}</td></tr>`}</table>
    <p class="mini">${b.type === 'repas' ? `Sans pourboire.${b.inconnus ? ' Les enfants ne sont pas comptés : ajoute une petite assiette chacun.' : ''} ` : b.inconnus && !b.pp ? 'Le billet enfant n’est pas compté, car son tarif n’a pas été trouvé. ' : ''}${b.note ? h`${b.note.t}${refs(b.note, s)} ` : ''}${b.source?.note ? `${b.source.note} ` : ''}${b.source?.source ? h`Source : ${b.source.url ? h`<a href="${b.source.url}" target="_blank" rel="noopener noreferrer">${b.source.source}</a>` : b.source.source}, ${quand(b.source.date)}.` : ''}${D.taux ? ` Conversion du ${quand(D.taux.date)}.` : ''}</p>${controle?.(b) ?? ''}</section>`;
}

/* ---------- Beach club ---------- */
const INCLUS = { serviette: 'serviettes', stationnement: 'stationnement', douche: 'douches' };
// Ce qu'on veut savoir avant de s'asseoir : combien on engage, ce qui revient, pour qui, et ce qui est compris.
export function clubBref(o) {
  const k = o.x.club; if (!k) return '';
  const petit = toutPetit() || !profil().pret, m = miseClub(k, D.taux?.mxnParUsd), v = valeurClub(o.x, { usd: D.taux?.mxnParUsd, petit }), f = (n) => { const x = somme(n); return h`${x.mxn} par adulte${x.cad ? h`<span class="mini">${x.cad}</span>` : ''}`; }, l = (t, x) => (x ? h`<div><dt>${t}</dt><dd>${x}</dd></div>` : '');
  return h`<section class="club"><h3>S’installer pour la journée</h3>${v ? h`<div class="cote"><strong class="anneau" style="--n:${v.note}%">${v.note}</strong><p>Rapport qualité-prix sur 100${v.pour.length ? h`<span class="petit">${capital(v.pour.join(', '))}.</span>` : ''}</p></div>` : ''}
    <dl class="savoir">${l('Ce que tu engages', m ? (m.haut ? (m.haut > m.mise ? h`${somme(m.mise, m.haut).mxn} par adulte<span class="mini">${somme(m.mise, m.haut).cad}</span>` : f(m.mise)) : 'Aucun minimum') : h`<em class="nv">Non vérifié</em>`)}
    ${m?.mise ? l('Ce qui revient', m.rendu == null ? h`<em class="nv">Non vérifié : demande si le prix se consomme</em>` : m.perdu === 0 ? 'Tout, en nourriture et boissons' : m.rendu === 0 ? 'Rien : c’est une location' : h`${somme(m.rendu).mxn} en nourriture et boissons`) : ''}
    ${k.libre && m?.mise ? l('Sans lit', 'On peut s’asseoir à une table sans ce minimum, au moins certains jours') : ''}
    ${l('Ambiance', capital(ambianceClub(k) ?? ''))}${l('Piscine', k.piscine ? 'Oui' : 'Aucune mentionnée par les sources lues')}${l('Avec des enfants', { jeux: 'Bienvenus, avec une aire de jeux', oui: 'Bienvenus', non: 'Réservé aux adultes' }[k.enfants])}${l('Compris', k.inclus?.length ? capital(k.inclus.map((x) => INCLUS[x]).join(', ')) : null)}</dl>
    ${v ? h`<p class="mini">Note calculée par le guide : prix engagé, part rendue, piscine, services compris et accueil des enfants. Elle ne vient d’aucun site d’avis.</p>` : ''}</section>`;
}

/* ---------- Bon à savoir ---------- */
const BON = { heure: 'Quand arriver', reservation: 'Réservation', comptant: 'Comptant', ombre: 'Ombre', moustiques: 'Moustiques', poussette: 'Poussette', toilettes: 'Toilettes, table à langer', restrictions: 'Règles et limites d’âge', frais: 'Frais à prévoir', apporter: 'À apporter' };
export function bonASavoir(o) {
  const s = synthese(o), x = o.x, v = { ...s?.bon }, dire = (k, t, c) => { if (!v[k] && t) v[k] = { t, ...(c && { c: 1 }) }; };
  if (o.type === 'activite') { dire('reservation', x.reservation); dire('apporter', x.equipement?.join(', ')); dire('poussette', { facile: 'Facile', partielle: 'En partie', difficile: 'Difficile, prévois un porte-bébé' }[x.poussette]); if (x.ageMin?.v && !v.restrictions) v.restrictions = { t: x.ageMin.v, c: OFFICIEL.test(x.ageMin.source ?? '') ? 1 : undefined, url: x.ageMin.url }; }
  if (o.type === 'plage') dire('toilettes', x.toilettes === true ? 'Oui. Table à langer non vérifiée' : x.toilettes === false ? 'Aucune' : null);
  const deja = o.type === 'activite' && (toutPetit() || !profil().pret) ? ['ombre', 'toilettes', 'poussette', 'restrictions'] : o.type === 'resto' ? ['ombre', 'apporter'] : [], cles = Object.keys(BON).filter((k) => !deja.includes(k)), la = cles.filter((k) => v[k]), manque = cles.filter((k) => !v[k]);
  if (!la.length) return '';
  return h`<div class="pile"><h4>Bon à savoir</h4><dl class="savoir">${la.map((k) => h`<div><dt>${BON[k]}</dt><dd>${v[k].t}${s ? refs(v[k], s) : ''}${preuve(v[k])}</dd></div>`)}</dl>${manque.length ? h`<p class="mini">Non vérifié : ${manque.map((k) => BON[k].toLowerCase()).join(', ')}.</p>` : ''}</div>`;
}

/* ---------- Solutions de rechange, tout près ---------- */
const PT = { oui: 3, selon: 1.5, non: -9 };
export function autour(o) {
  const km = (b) => { const p = Math.PI / 180, x = (b.lon - o.lon) * Math.cos(((b.lat + o.lat) / 2) * p), y = b.lat - o.lat; return Math.hypot(x, y) * 111.2; }, iles = /Cozumel|Isla Mujeres|Holbox/;
  const l = [...tous().values()].filter((b) => b.type === o.type && b.cle !== o.cle && (o.type !== 'activite' || (service(o.x) || service(b.x) ? genre(b.x) === genre(o.x) : true)) && !(toutPetit() && b.x.enfant?.v === 'non') && !(b.type === 'plage' && b.x.auto) && !b.x.approx && (iles.test(b.region) || iles.test(o.region) ? b.region === o.region : true))
    .map((b) => ({ b, d: km(b), s: synthese(b) })).filter((x) => x.d < 25 && x.s?.v !== 'non').map((x) => ({ ...x, n: (PT[x.s?.v] ?? 0) + (photosDe(x.b).length ? 1 : 0) + (rangDe(x.b) ? 1 : 0) - x.d / 6 })).sort((a, b) => b.n - a.n).slice(0, 4);
  if (!l.length) return '';
  return h`<section><h3>Tout près, à considérer aussi</h3><div class="autour">${l.map(({ b, d, s }) => { const p = photosDe(b)[0]; return h`<button data-a="fiche" data-v="${b.cle}">${p ? h`<img src="${taille(p.url, 330)}" alt="" loading="lazy" data-cle="${b.cle}">` : vignetteAmbiance(b)}<b>${b.nom}</b><span class="mini">${fmtKm(d)}${s ? `. ${s.p}` : ''}</span></button>`; })}</div></section>`;
}

/* ---------- Sources ---------- */
export function provenance(o) {
  const s = synthese(o); if (!s) return '';
  const c = D.sources?.lieux?.[cleSynthese(o)], vieux = (Date.now() - Date.parse(s.lu)) / 864e5 > 120;
  return h`<details class="sources"><summary>Sources et fiabilité</summary><div>
    <p class="petit">Synthèse rédigée à partir de ${s.src.length} source${s.src.length > 1 ? 's' : ''}, lue${s.src.length > 1 ? 's' : ''} le ${quand(s.lu)}. Les avis Google n’en font pas partie : leurs règles interdisent de les copier ou de les résumer.</p>
    ${vieux ? h`<p class="alerte">Cette synthèse a plus de quatre mois. Relis une source avant un long trajet.</p>` : ''}
    <ol>${s.src.map((x) => h`<li><a href="${x.u}" target="_blank" rel="noopener noreferrer">${x.n}</a>${c?.mortes?.includes(x.u) ? h` <span class="mini">Page disparue</span>` : ''}</li>`)}</ol>
    ${c?.date ? h`<p class="petit">${c.etat === 'doute' ? `Contrôle automatique du ${quand(c.date)} : ${c.absents.map((n) => nb(n)).join(', ')} n’apparaît plus dans les pages citées. Confirme le prix.` : `Contrôle automatique du ${quand(c.date)} : les prix cités sont toujours affichés par ces pages.`}</p>` : ''}
    <p class="petit"><span class="pv c">Confirmé</span> vient de l’exploitant ou d’une autorité. <span class="pv r">Rapporté</span> vient de visiteurs, de guides ou de blogues. <span class="pv g">Conseil du guide</span> est du bon sens, pas un fait vérifié.</p></div></details>`;
}
export const doutePrix = (o) => { const c = D.sources?.lieux?.[cleSynthese(o)]; return c?.etat === 'doute' ? h`<p class="alerte">Une source n’affiche plus un des prix cités depuis le ${quand(c.date)}. Confirme avant d’y aller.</p>` : ''; };
