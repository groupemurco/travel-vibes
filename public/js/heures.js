// Lecture prudente des horaires OpenStreetMap. Tout format inconnu renvoie null (« non vérifié »).
const J = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const formats = {}; // Créer un format coûte cher : un seul par fuseau.
// L'heure de la même minute est demandée des centaines de fois par écran : on la garde.
const minutes = new Map();
export function local(date, tz) {
  const cle = `${tz}|${Math.floor(date / 6e4)}`, vu = minutes.get(cle); if (vu) return vu;
  const d = decalage(date, tz); if (d != null) { const x = new Date(Math.floor(date / 6e4) * 6e4 + d), r = { jour: x.getUTCDay(), min: x.getUTCHours() * 60 + x.getUTCMinutes(), iso: x.toISOString().slice(0, 10), heure: x.getUTCHours() }; if (minutes.size > 500) minutes.clear(); minutes.set(cle, r); return r; }
  const r = lue(date, tz); if (minutes.size > 500) minutes.clear(); minutes.set(cle, r); return r;
}
function lue(date, tz) {
  const p = Object.fromEntries((formats[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })).formatToParts(date).map((x) => [x.type, x.value]));
  const r = { jour: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: +p.hour * 60 + +p.minute, iso: `${p.year}-${p.month}-${p.day}`, heure: +p.hour };
  return r;
}
// Le décalage d'un fuseau est lu au début et à la fin de la journée. S'il n'a pas bougé, le reste de cette journée se calcule sans relire le calendrier.
const decalages = new Map();
function decalage(date, tz) {
  const j = Math.floor(date / 864e5), cle = `${tz}|${j}`; if (decalages.has(cle)) return decalages.get(cle);
  const lire = (t) => { const r = lue(new Date(t), tz); return Date.parse(`${r.iso}T00:00:00Z`) + r.min * 6e4 - t; }, a = lire(j * 864e5), b = lire((j + 1) * 864e5), d = a === b ? a : null;
  if (decalages.size > 200) decalages.clear(); decalages.set(cle, d); return d;
}
// Minutes à ajouter à l'heure de « a » pour obtenir celle de « b ». Le Yucatán a une heure de moins que Tulum.
export function ecart(a, b, date = new Date()) { if (a === b) return 0; const d = local(date, b).min - local(date, a).min; return d > 720 ? d - 1440 : d < -720 ? d + 1440 : d; }
function jours(txt) {
  const out = new Set();
  for (const m of txt.split(',')) {
    const s = m.trim(); if (!s || s === 'PH' || s === 'SH') continue;
    const [a, b] = s.split('-').map((x) => J.indexOf(x));
    if (a < 0 || b === -1) return null;
    if (b === undefined) out.add(a); else for (let i = a; ; i = (i + 1) % 7) { out.add(i); if (i === b) break; }
  }
  return out;
}
export function analyser(h) {
  if (!h) return null;
  if (h.trim() === '24/7') return Array.from({ length: 7 }, () => [[0, 1440]]);
  const sem = Array.from({ length: 7 }, () => null);
  for (const brut of h.split(';')) {
    const r = brut.trim(); if (!r) continue;
    const m = r.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)[\s,-]*)*)(.*)$/);
    const nomJours = m[1].trim().replace(/\s+/g, ''), reste = m[2].trim();
    const js = nomJours ? jours(nomJours.replace(/,$/, '')) : new Set([0, 1, 2, 3, 4, 5, 6]);
    if (!js) return null;
    if (/^(off|closed)$/i.test(reste)) { js.forEach((j) => { sem[j] = []; }); continue; }
    const plages = [];
    for (const t of reste.split(',')) {
      const x = t.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\+?$/); if (!x) return null;
      const d = +x[1] * 60 + +x[2]; let f = +x[3] * 60 + +x[4]; if (f <= d) f += 1440;
      plages.push([d, f]);
    }
    js.forEach((j) => { sem[j] = plages; });
  }
  return sem.map((x) => x ?? []);
}
export function ouvert(h, date, tz) {
  const s = analyser(h); if (!s) return null;
  const { jour, min } = local(date, tz);
  if (s[jour].some(([d, f]) => min >= d && min < f)) return true;
  return s[(jour + 6) % 7].some(([d, f]) => min + 1440 >= d && min + 1440 < f);
}
const N = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const hm = (m) => { const x = m % 1440; return `${Math.floor(x / 60)} h${x % 60 ? ` ${String(x % 60).padStart(2, '0')}` : ''}`; };
export function enFrancais(h) {
  const s = analyser(h); if (!s) return h ?? null;
  const t = s.map((p) => (p.length ? p.map(([d, f]) => (d === 0 && f === 1440 ? '24 heures' : `${hm(d)} à ${hm(f)}`)).join(', ') : 'fermé'));
  if (t.every((x) => x === t[0])) return `Tous les jours, ${t[0]}`;
  const ordre = [1, 2, 3, 4, 5, 6, 0], g = [];
  for (const j of ordre) { const d = g.at(-1); if (d && d.t === t[j]) d.b = j; else g.push({ a: j, b: j, t: t[j] }); }
  return g.map((x) => `${N[x.a]}${x.a === x.b ? '' : ` à ${N[x.b]}`} ${x.t}`).join(' ; ');
}
