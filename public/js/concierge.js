// Le concierge compose une journée complète : sorties, route, repas, sieste, coût et retour. Calcul local, sans service payant.
// Il ne propose que des lieux du guide et avoue ce qu'il ne sait pas : prix inconnu, horaire non vérifié.
import { distanceKm, fuseau, trajet } from './geo.js';
import { ecart } from './heures.js';
import { candidats, jourSemaine } from './assistant.js';
import { detour } from './score.js';

const MIDI = [675, 870], SOIR = [1020, 1170], REPAS = 75, JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const cinq = (m) => Math.ceil(m / 5) * 5, h = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
export const heureDe = h;
export const cleDe = (x) => `${x.type}:${x.id}`;

// Lit un horaire écrit en français dans une fiche. null : inconnu. Tableau : [ouverture, dernière entrée, fermeture]. « ferme » : fermé ce jour-là.
export function fenetre(texte, jour) {
  if (!texte) return null;
  const t = texte.toLowerCase(), num = (x) => +x[1] * 60 + +(x[2] ?? 0);
  if (new RegExp(`fermé le ${JOURS[jour]}`).test(t) || (/fermé la fin de semaine/.test(t) && (jour === 0 || jour === 6))) return 'ferme';
  let nomme = false;
  for (const bout of t.replace(/pyramide.*$/, '').split(';')) {
    const cites = JOURS.map((j, i) => (new RegExp(`(?<!fermé le )\\b${j}\\b`).test(bout) ? i : -1)).filter((i) => i >= 0), m = bout.match(new RegExp(`(${JOURS.join('|')}) au (${JOURS.join('|')})`));
    if (m) { const [a, b] = [JOURS.indexOf(m[1]), JOURS.indexOf(m[2])]; for (let i = a; i !== b; i = (i + 1) % 7) cites.push(i); }
    if (cites.length) { nomme = true; if (!cites.includes(jour)) continue; }
    const x = bout.match(/(\d{1,2}) h(?: (\d{2}))? à (\d{1,2}) h(?: (\d{2}))?/); if (!x) return null;
    const de = num([0, x[1], x[2]]), a = num([0, x[3], x[4]]), d = t.match(/(?:dernière entrée à|ferme à) (\d{1,2}) h(?: (\d{2}))?/);
    return [de, d ? num(d) : a - 30, a];
  }
  return nomme ? 'ferme' : null;
}

const raisonResto = (r, toutPetit) => (r.avis?.plats ? `On y recommande : ${r.avis.plats.charAt(0).toLowerCase()}${r.avis.plats.slice(1).replace(/\.$/, '')}.` : toutPetit && r.enfant === 'oui' ? `${r.desc} Facile avec de jeunes enfants.` : r.desc);
const raisonSortie = (c, toutPetit) => (c.type === 'activite' ? (toutPetit ? c.x.enfant.raison : c.x.desc) : c.type === 'plage' ? `Notée ${c.x.note} sur 100 ce jour-là. ${c.x.note2 ?? ''}`.trim() : 'Repéré automatiquement, encore peu documenté : lis la fiche avant d’y aller.');

function repas(ctx, { pos, t, fin, retour, jour, jeune, budget, sauf, fixe, soir }) {
  const l = ctx.restos.filter((r) => !sauf.has(`resto:${r.id}`) && !(jeune < 5 && r.enfant === 'non')).map((r) => {
    const route = trajet(pos, r); if (route.traversier || route.auto > 30) return null;
    const de = cinq(t + route.auto), ok = ctx.ouvertA?.(r, jour, de) ?? null, cout = ctx.coutRepas?.(r) ?? null;
    if (ok === false || de + REPAS + (trajet(r, retour).auto ?? 1e3) > fin + 15 || (budget != null && cout > budget)) return null;
    // Les grandes tables servent surtout le soir : à midi, seulement si l'horaire le confirme.
    if (!soir && ok !== true && (r.prixNiveau >= 4 || r.styles.includes('gastronomique'))) return null;
    return { slot: '', genre: 'repas', type: 'resto', id: r.id, nom: r.nom, lat: r.lat, lon: r.lon, de, a: de + REPAS, route, cout, raison: raisonResto(r, jeune < 5), doute: ok == null ? 'Heures non vérifiées : appelle avant.' : null,
      s: detour(r).note * 0.5 + (ok ? 18 : 0) + (jeune < 5 && r.enfant === 'oui' ? 15 : 0) + (!soir && r.styles.some((s) => /tacos|familial|déjeuner|fruits de mer/.test(s)) ? 8 : 0) + (ctx.affin?.('resto', r.id) ?? 0) - route.auto * 1.2 - (budget != null && cout == null ? 12 : 0) };
  }).filter(Boolean).sort((a, b) => b.s - a.s);
  const choisi = l.find((x) => cleDe(x) === fixe) ?? l[0]; if (choisi) return choisi;
  // Aucune table du guide : la plus proche dont l'horaire publié est ouvert. Rien n'est affirmé sur sa qualité.
  const p = ctx.lieux.filter((x) => x.c === 'resto' && x.h && !sauf.has(`lieu:${x.i}`)).map((x) => ({ x, route: trajet(pos, { lat: x.y, lon: x.x }) })).filter(({ route }) => !route.traversier && route.auto <= 15).sort((a, b) => a.route.km - b.route.km).slice(0, 25)
    .find(({ x, route }) => ctx.ouvertA?.({ h: x.h, lat: x.y, lon: x.x }, jour, cinq(t + route.auto)) === true && cinq(t + route.auto) + REPAS + (trajet({ lat: x.y, lon: x.x }, retour).auto ?? 1e3) <= fin + 15);
  return p ? { genre: 'repas', type: 'lieu', id: String(p.x.i), nom: p.x.n, lat: p.x.y, lon: p.x.x, de: cinq(t + p.route.auto), a: cinq(t + p.route.auto) + REPAS, route: p.route, cout: null, raison: 'Le plus proche, ouvert à cette heure selon la carte. Aucun avis vérifié.', doute: null } : null;
}

// debut et fin en minutes depuis minuit. « fixes » garde les étapes choisies, « sauf » écarte celles refusées.
export function composer(ctx, { jour = 0, debut = 540, fin = 1080, budget = 0, age = 2.5, sorties = 2, sieste = age < 4, fixes = {}, sauf = new Set() } = {}) {
  const maison = ctx.pos, tz = fuseau(maison), la = (o) => ecart(tz, fuseau(o), ctx.maintenant), etapes = [], pris = new Set(sauf), dow = jourSemaine(ctx, jour); let t = cinq(debut), pos = maison, cout = 0, inconnus = 0, mange = debut >= 780, soupe = false, dormi = !sieste || debut > 840, avantSieste = null, faites = 0, genre = null;
  const reste = () => (budget ? budget - cout : null), poser = (e, slot) => { etapes.push({ ...e, slot }); t = e.a; pos = { lat: e.lat, lon: e.lon }; if (e.type) pris.add(cleDe(e)); if (e.cout == null) inconnus++; else cout += e.cout; };
  const manger = (slot, soir) => { const r = repas(ctx, { pos, t: Math.max(t, (soir ? SOIR : MIDI)[0]), fin, retour: maison, jour, jeune: age, budget: reste(), sauf: pris, fixe: fixes[slot], soir }); if (r) poser(r, slot); return !!r; };
  const sortir = (slot) => {
    const l = candidats(ctx, { pos, jour, age }).map((c) => {
      // Toute la journée est à l'heure du point de départ ; l'horaire du lieu y est ramené.
      const cle = cleDe(c), d = la(c.x), f0 = c.type === 'activite' ? fenetre(c.x.horaires?.v, dow) : null, f = Array.isArray(f0) ? f0.map((m) => m - d) : f0; if (pris.has(cle) || f === 'ferme' || !Number.isFinite(c.route.auto)) return null;
      // Une traversée n'est pas une sortie, et le même endroit ne revient pas sous un autre nom.
      if (c.place < 40 || etapes.some((e) => e.genre === 'sortie' && distanceKm(e, c.x) < 0.7)) return null;
      let de = cinq(t + c.route.auto); if (f && de < f[0]) de = f[0]; if (de - t > c.route.auto + 45) return null;
      const place = f && de + c.place > f[2] ? f[2] - de : c.place, a = de + place, retour = trajet(c.x, maison); if (retour.traversier || a + retour.auto > fin || (f && de > f[1]) || place < Math.min(45, c.place)) return null;
      if (reste() != null && c.cout > reste()) return null;
      // En milieu de journée, le soleil tape : la plage passe mieux le matin ou après 15 h.
      const soleil = (c.type === 'plage' && de > 690 && de < 900) || (de < 840 && /fin d’après-midi/.test(`${c.x.enfant?.raison} ${c.x.desc}`)) ? 12 : 0;
      return { genre: 'sortie', type: c.type, id: c.id, nom: c.x.nom, lat: c.x.lat, lon: c.x.lon, de, a, route: c.route, cout: c.cout, long: c.place >= 360, raison: raisonSortie(c, age < 5), doute: c.type === 'activite' && !Array.isArray(f) ? 'Heures non vérifiées : confirme avant de partir.' : c.type === 'decouverte' ? 'Heures et âge non vérifiés.' : null, s: c.s + (ctx.affin?.(c.type, c.id) ?? 0) - soleil - (genre && genre === c.type ? 18 : 0) - (reste() != null && c.cout == null ? 20 : 0) - (ctx.prevues?.has(cle) ? 40 : 0) - retour.auto * 0.15
        // Sans budget choisi, une sortie chère doit vraiment se distinguer.
        - Math.min(30, (c.cout ?? 0) / 130) };
    }).filter(Boolean).sort((a, b) => b.s - a.s), choisi = l.find((x) => cleDe(x) === fixes[slot]) ?? l[0];
    // Une journée de parc suffit : rien ne vient après.
    if (!choisi) return false; faites++; genre = choisi.type; if (choisi.long) { mange = dormi = true; faites = 9; } poser(choisi, slot); return true;
  };
  // Deux visites courtes le matin laissent de la place à une troisième, sauf en rythme doux.
  const quota = () => { const m = etapes.filter((e) => e.genre === 'sortie' && e.a <= MIDI[0] + 60); return sorties + (sorties === 2 && m.length === 2 && m.reduce((s, e) => s + e.a - e.de, 0) <= 180 ? 1 : 0); };
  for (let tour = 0; tour < 9; tour++) {
    if (!mange && t >= MIDI[0] - 45 && t <= MIDI[1]) { mange = true; if (manger('midi', false)) continue; }
    if (!dormi && t >= 720 && t <= 930) {
      dormi = true; const r = trajet(pos, maison), chez = !r.traversier && r.auto <= 30, de = cinq(t + (chez ? r.auto : 0));
      if (faites < quota() && de + 90 + 60 <= fin) { avantSieste = { t, pos }; etapes.push({ slot: 'sieste', genre: 'sieste', nom: chez ? 'Sieste au point de départ' : 'Sieste en route ou à l’ombre', de, a: de + (chez ? 90 : 60), route: chez ? r : null, cout: 0, raison: chez ? 'Le trajet est court : autant dormir au calme.' : 'Le retour est trop long : prévois la poussette, l’auto ou un coin d’ombre.' }); t = de + (chez ? 90 : 60); if (chez) pos = maison; }
      continue;
    }
    if (faites < quota() && !(t >= SOIR[0]) && sortir(`s${faites + 1}`)) continue;
    if (!soupe && fin >= SOIR[0] + 60 && t >= SOIR[0] - 120 && t <= SOIR[1]) { soupe = true; if (manger('soir', true)) continue; }
    break;
  }
  if (etapes.at(-1)?.genre === 'sieste') { etapes.pop(); ({ t, pos } = avantSieste); } // Une sieste sans rien après, c'est simplement le retour.
  for (const e of etapes) if (e.lat) e.decalage = la(e);
  const r = trajet(pos, maison), vide = !etapes.some((e) => e.type);
  return { jour, fuseau: tz, debut: cinq(debut), etapes: vide ? [] : etapes, retour: vide ? null : { de: t, a: cinq(t + (r.auto ?? 0)), route: r }, route: etapes.reduce((s, e) => s + (e.route?.auto ?? 0), r.auto ?? 0), cout, inconnus, surPlace: etapes.some((e) => e.long), budget };
}
