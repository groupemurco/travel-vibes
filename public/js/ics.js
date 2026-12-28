import { DESTINATION } from './destination.js';
import { ecart } from './heures.js';
// Fichier calendrier : les rappels sonnent dans l'app Calendrier de l'iPhone, même hors ligne.
const e = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plier(l) { const enc = new TextEncoder(); let out = '', n = 0; for (const c of l) { const t = enc.encode(c).length; if (n + t > 73) { out += '\r\n '; n = 1; } out += c; n += t; } return out; }
export function versIcs(sorties, maintenant = new Date()) {
  const z = maintenant.toISOString().replace(/[-:]|\.\d+/g, '');
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Riviera Maya//Mon guide//FR', 'CALSCALE:GREGORIAN'];
  for (const s of sorties) {
    const d0 = new Date(`${s.date}T${s.heure || '09:00'}:00${DESTINATION.decalage}`), d = new Date(+d0 - ecart(DESTINATION.fuseau, s.fuseau ?? DESTINATION.fuseau, d0) * 6e4), f = new Date(+d + (s.minutes || 120) * 6e4);
    const u = (x) => x.toISOString().replace(/[-:]|\.\d+/g, '');
    lignes.push('BEGIN:VEVENT', `UID:${s.id}@guide-riviera`, `DTSTAMP:${z}`, `DTSTART:${u(d)}`, `DTEND:${u(f)}`, `SUMMARY:${e(s.titre)}`, `DESCRIPTION:${e([s.note, s.apporter?.length ? `À apporter : ${s.apporter.map((x) => x.t ?? x).join(', ')}` : '', s.reservation ? `Réservation : ${s.reservation}` : ''].filter(Boolean).join('\n'))}`);
    if (s.lat) lignes.push(`GEO:${s.lat};${s.lon}`, `LOCATION:${e(s.lieu ?? s.titre)}`);
    for (const m of [s.rappel ?? 60, 720]) lignes.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(s.titre)}`, `TRIGGER:-PT${m}M`, 'END:VALARM');
    lignes.push('END:VEVENT');
  }
  return [...lignes, 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
}
