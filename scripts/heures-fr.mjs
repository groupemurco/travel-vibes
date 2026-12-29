// Lit un horaire écrit en français et le traduit au format OpenStreetMap, pour que « Ouvert maintenant » serve aussi aux fiches écrites à la main.
// Lecture stricte : un mot non compris, et la réponse est null. Le guide dit alors qu'il ne sait pas.
const J = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], C = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const j = `(?:${J.join('|')})`, H = '(?:minuit|\\d{1,2} h(?: \\d{2})?)', LISTE = `${j}(?:(?:, | et )${j})*`;
const heure = (t) => { if (t === 'minuit') return '24:00'; const [h, m = '00'] = t.split(' h').map((x) => x.trim()); return `${h.padStart(2, '0')}:${(m || '00').padStart(2, '0')}`; };
const deListe = (t) => t.split(/, | et /).map((x) => J.indexOf(x));
export function horaireFr(v) {
  if (!v) return null;
  const s = v.toLowerCase().replace(/[\u00a0\u202f]/g, ' ').replace(/’/g, '\'').replace(new RegExp(`[,.] dernière entrée (?:à|vers) ${H}`, 'g'), '').replace(/\.$/, '').trim(), sem = Array(7).fill(null);
  for (const brut of s.split(/ ; |\. /)) {
    let x = brut.trim(), ferme = [];
    x = x.replace(new RegExp(`,? ?fermé (?:le |les )?(${LISTE})$`), (_, l) => { ferme = deListe(l); return ''; }).trim();
    for (const i of ferme) sem[i] = [];
    if (!x) { if (ferme.length) continue; return null; }
    const m = x.match(new RegExp(`^(?:(tous les jours)(?: sauf (?:le )?(${j}))?|(${j}) (?:au|à) (${j})|(${LISTE}))?(?:,? )?(${H} à ${H}(?: et ${H} à ${H})*)$`));
    if (!m) return null;
    let l = [0, 1, 2, 3, 4, 5, 6];
    if (m[2]) { sem[J.indexOf(m[2])] = []; l = l.filter((i) => i !== J.indexOf(m[2])); }
    else if (m[3]) { l = []; for (let i = J.indexOf(m[3]); ; i = (i + 1) % 7) { l.push(i); if (i === J.indexOf(m[4])) break; } }
    else if (m[5]) l = deListe(m[5]);
    const h = m[6].split(' et ').map((p) => p.split(' à ').map(heure));
    if (h.some(([a, b]) => a === b)) return null;
    for (const i of l) if (!ferme.includes(i)) sem[i] = h.map((p) => p.join('-'));
  }
  return sem.some((x) => x?.length) ? sem.map((x, i) => `${C[i]} ${x?.length ? x.join(',') : 'off'}`).join('; ') : null;
}
