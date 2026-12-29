// Agendas publics lus chaque jour : Yucatán Today, Tulum Now, Vamos Eventos et le calendrier officiel du Quintana Roo (SITUR-Q). Gratuits, sans clé, robots.txt respecté.
// Ce qui sort d'ici est « trouvé automatiquement » : le guide montre la date, le lieu et la page, et n'affirme rien d'autre. Un champ absent reste vide.
import { autorise } from './verifier-sources.mjs';
import { hache, REGIONS } from '../public/js/geo.js';

const UA = 'guide-riviera-pwa/1.0', YT = 'https://yucatantoday.com', TN = 'https://tulumnow.com', VE = 'https://www.vamoseventos.com', SQ = 'https://siturq.gob.mx';
const MOIS = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12, january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
const p2 = (n) => String(n).padStart(2, '0'), sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const propre = (t = '') => t.replace(/<[^>]*>/g, ' ').replace(/&#0?38;|&amp;/g, '&').replace(/&#8220;|&#8221;|&quot;/g, '"').replace(/&#8217;|&#0?39;|&rsquo;/g, '’').replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, '-').replace(/&nbsp;|&#160;/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(+x)).replace(/&([aeiou])acute;/gi, '$1\u0301').replace(/&ntilde;/g, 'ñ').normalize('NFC').replace(/\s+/g, ' ').trim();
// Déjà relu à la main dans evenements.mjs, ou hors sujet pour un guide de voyage.
const CONNUS = /^(vaqueria yucateca|martes de trova|remembranzas musicales|dialogos del conquistador|serenata y baile yucateco|pok ta pok|noche mexicana|biciruta|merida en domingo|merida fest \d+|expo feria valladolid \d+|salsa & bachata night at palma central|kids night at palma central)$/i;
const HORS = /conversaciones con amigos|idiomas|book club|alcoh[oó]lic|bernardette|\bdrag\b|a la mauser|reuni[oó]n de|webinar|aquaworld/i;
const ADULTE = /\bdj\b|party|hip ?hop|disco|zamna|ladies night|karaoke|electro|ceremonia|day party|happy hour|beach days|gitan|pendulum|bagatelle|opening season|macondo|stand ?up|cabaret|cantina|mezcal/i, ENFANT = /kids|ni[nñ]os|infantil|story ?time|cuentos|pinta caritas|villa navide|disney|familiar/i;
const DISCO = /zamna|gitano|bagatelle|festivalpassport|confessions|rooftop/i;
export const THEMES = { repas: /brunch|dinner|d[eé]gustation|cata de|gastron/i,  musique: /m[uú]sica|music|jazz|concert|sonora|banda|candlelight|cumbi|trova|serenata|noche cubana/i, danse: /danza|dance|salsa|bachata|baile|vaquer/i, marché: /mercado|market|bazar|riqueza local/i, atelier: /taller|workshop|clase|lecciones|sesiones|cata de/i, 'bien-être': /yoga|sound healing|temazcal|breath|cold plunge|taiji|cerem/i, spectacle: /mapping|teatro|theat|cine|movie|festival de la risa|senderos de luz|show/i, exposition: /exhibici|arte|expo|museo|bienal|visitas guiadas/i, famille: /infantil|kids|cuentos/i, fête: /feria|festival|fiesta|carnaval|navide/i, soirée: /\bdj|party|hip ?hop|disco|karaoke|ladies night|happy hour|electro|beach days/i, 'plein air': /deporte|bici|carrera|tour|volleyball|work ?out|skate|recorrido/i };
const theme = (...t) => { for (const x of t) for (const [k, re] of Object.entries(THEMES)) if (x && re.test(x)) return k; return null; };
const VILLES = [...REGIONS.map((r) => [r, new RegExp(`\\b${sansAccent(r.nom)}\\b`, 'i')]), ...[['Tizimín', 21.1425, -88.1511], ['Motul', 21.095, -89.284], ['Ticul', 20.395, -89.534], ['Espita', 21.012, -88.305], ['Maní', 20.387, -89.392], ['Tekax', 20.204, -89.287]].map(([nom, lat, lon]) => [{ nom, lat, lon }, new RegExp(`\\b${sansAccent(nom)}\\b`, 'i')])];
// La ville n'est retenue que si la page la nomme. Le titre et le lieu passent avant la description.
// Quelques salles connues se passent de ville dans l'agenda : elles sont à Mérida, sauf Chichén Itzá, que le guide range près de Valladolid.
const SALLES = [[/la plancha|distrito mejorada|parque de la mejorada|mundo maya|casa montejo|palacio canton|teatro armando manzanero|olimpo|palacio de la musica|centro cultural dante|teatro peon contreras/i, 'Mérida'], [/chichen itza/i, 'Valladolid']];
export function villeDe(...textes) {
  for (const x of textes) {
    if (!x) continue; const t = sansAccent(x).replace(/carr(etera|\.)? *merida *- *progreso/gi, ''), code = /\b\d{5} ([A-Z][a-z]+(?: [A-Z][a-z]+)*)/.exec(t)?.[1], l = VILLES.filter(([, re]) => re.test(code && VILLES.some(([, r]) => r.test(code)) ? code : t)); if (l.length === 1) return l[0][0];
    const s = SALLES.find(([re]) => re.test(t)); if (s && !l.length) return REGIONS.find((r) => r.nom === s[1]);
  }
  return null;
}
// Titres relus à la main, quand la traduction automatique se trompe.
export const FR = { 'Magna Vaquería de la Feria de Tizimín 2027': 'Grande vaquería de la foire de Tizimín', 'Magna Vaquería de la Feria de Valladolid 2027': 'Grande vaquería de la foire de Valladolid', 'Biciruta nocturna': 'Biciruta de nuit, à vélo sans autos', 'Biciruta en Parque La Plancha': 'Biciruta au parc La Plancha', 'Biciruta en Distrito Mejorada': 'Biciruta dans le quartier Mejorada', 'Riqueza Local': 'Riqueza Local, marché de producteurs', 'Work Out Club': 'Entraînement en groupe', 'Yoga & Sound Schedule': 'Yoga et bains sonores', 'House Happy Hours': 'Apéro et musique house', 'Live DJ': 'DJ sur le toit', 'Live Music Evenings': 'Soirée de musique live', 'Dinner-Party Show': 'Souper-spectacle', 'Pass The Aux — Karaoke Sundays': 'Karaoké du dimanche', 'Gypsy Disco': 'Soirée disco', 'Mea Culpa': 'Mea Culpa', 'Beach DJs': 'DJ sur la plage', 'Mujeres que luchan': 'Femmes qui luttent, exposition', 'Volleyball Club Wednesdays': 'Volleyball du mercredi', 'Pinta Caritas Navideño en La Plancha': 'Maquillage de Noël pour les enfants', 'Paseo de las Mestizas 2027': 'Défilé des Mestizas', 'Origins': 'Origins', 'Ceremonies': 'Cérémonies' };
const sansJour = (t) => t.replace(/ (lunes a s[aá]bados?|(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)( de espect[aá]culo)?)$/i, '');
// Première heure écrite clairement. « 8 a 12 pm » reste ambigu : pas d'heure.
export function heureDe(t = '') {
  const m = /(\d{1,2})(?::(\d{2}))?\s*(?:(?:a|to|-|–)\s*\d{1,2}(?::\d{2})?\s*)?(a\.?\s?m|p\.?\s?m|h(?:oras|rs)?\b)/i.exec(t); if (!m) return null;
  if (/\d\s*(a|to|-|–)\s*\d/i.test(m[0]) && !/h/i.test(m[3])) return null;
  let x = +m[1]; if (/^p/i.test(m[3]) && x < 12) x += 12; if (/^a/i.test(m[3]) && x === 12) x = 0; return x > 23 ? null : `${p2(x)}:${m[2] ?? '00'}`;
}
const JOURS = [/domingos?\b|sundays?\b/i, /lunes|mondays?\b/i, /martes|tuesdays?\b/i, /mi[eé]rcoles|wednesdays?\b/i, /jueves|thursdays?\b/i, /viernes|fridays?\b/i, /s[aá]bados?\b|saturdays?\b/i];
const objet = (o) => ({ id: `t-${hache(`${o.src[0]}${o.cle ?? o.nom}`)}`, famille: ENFANT.test(`${o.nom} ${o.cat ?? ''}`) ? true : ADULTE.test(o.nom) || DISCO.test(o.lieu ?? '') ? false : null, ...o, cle: undefined, cat: undefined });

/* ---------- Yucatán Today ---------- */
const dateYT = (t) => { const m = /(\d{4})\/([a-z]{3})\w*\/(\d{1,2})/i.exec(t ?? ''); return m && MOIS[m[2].toLowerCase()] ? `${m[1]}-${p2(MOIS[m[2].toLowerCase()])}-${p2(m[3])}` : null; };
export function lireYucatanToday(html) {
  const par = new Map();
  for (const [a] of html.matchAll(/<article[\s\S]*?<\/article>/g)) {
    const g = (re) => re.exec(a)?.[1], nom = propre(g(/title-event">([^<]*)/)), slug = g(/\/eventos\/([^?"]+)/), du = dateYT(g(/date-start="([^"]*)/)), au = dateYT(g(/date-end="([^"]*)/)) ?? du;
    if (!nom || !slug || !du || HORS.test(nom) || CONNUS.test(sansAccent(nom))) continue;
    const e = par.get(nom) ?? { nom, slug, cat: g(/class="category">([^<]*)/) ?? '', dates: [], du, au, rec: g(/data-recurrencia="([^"]*)/) ?? '' }; e.dates.push(du); if (au > e.au) e.au = au; par.set(nom, e);
  }
  return [...par.values()].map((e) => { const jours = e.rec === 'Semana' ? [...new Set(e.dates.map((d) => new Date(`${d}T12:00:00Z`).getUTCDay()))].sort() : null; if (jours && /lunes a s[aá]bado/i.test(e.nom)) jours.splice(0, 9, 1, 2, 3, 4, 5, 6); return { ...e, dates: [...new Set(e.dates)].sort(), jours }; });
}
export function lireDetailYT(html) {
  const lieu = propre(/<strong>Ubicaci[oó]n<\/strong><\/p>\s*<p>([\s\S]*?)<\/p>/i.exec(html)?.[1]), cout = propre(/class="cost">[\s\S]*?class="label">([\s\S]*?)<\/div>/i.exec(html)?.[1]), desc = propre(/<div class="description">([\s\S]*?)<\/div>/i.exec(html)?.[1]);
  const m = /\$\s?([\d,.]+)/.exec(cout ?? ''); return { lieu: lieu || null, heure: heureDe(desc), prix: /gratuit|gratis|libre/i.test(cout) ? 'Gratuit' : m ? `Dès ${m[1].replace(/,/g, ' ').replace(/\.00$/, '')} pesos` : null, ville: villeDe(lieu, desc)?.nom ?? null };
}
/* ---------- Tulum Now : la page ne montre que la prochaine date ---------- */
export function lireTulumNow(html) {
  const t = REGIONS.find((r) => r.nom === 'Tulum');
  return html.split('<li class="geodir-post ').slice(1).map((p) => {
    const nom = propre(/entry-title "><a[^>]*>([^<]*)/.exec(p)?.[1]), n = /data-post-id="(\d+)/.exec(p)?.[1], m = /geodir-schedule-start[^>]*>\s*(?:<[^>]*>\s*)*([A-Z][a-z]+) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}) ([ap])m/.exec(p);
    if (!nom || !n || !m || HORS.test(nom) || CONNUS.test(sansAccent(nom))) return null;
    const date = `${m[3]}-${p2(MOIS[m[1].toLowerCase()])}-${p2(m[2])}`, h = (+m[4] % 12) + (m[6] === 'p' ? 12 : 0), jours = /every night|daily/i.test(nom) ? [0, 1, 2, 3, 4, 5, 6] : /weekend/i.test(nom) ? [0, 6] : JOURS.map((re, i) => (re.test(nom) ? i : -1)).filter((i) => i >= 0), [titre, ou] = nom.split(/ at (?=[^ ]+[^@]*$)/);
    return objet({ cle: n, nom: titre, lang: 'en', region: t.nom, lat: t.lat, lon: t.lon, approx: true, du: date, au: date, dates: [date], jours: jours.length && jours.includes(new Date(`${date}T12:00:00Z`).getUTCDay()) ? jours : null, heure: `${p2(h)}:${m[5]}`, lieu: ou ?? 'Tulum', prix: null, theme: theme(nom), src: ['Tulum Now', `${TN}/?p=${n}&post_type=gd_event`] });
  }).filter(Boolean);
}
/* ---------- Vamos Eventos : données structurées ---------- */
export function lireVamos(html, region) {
  const l = []; for (const [, j] of html.matchAll(/application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) try { const v = JSON.parse(j), f = (x) => { if (Array.isArray(x)) x.forEach(f); else if (x && typeof x === 'object') { if (/Event$/.test([x['@type']].flat()[0] ?? '') && x.startDate) l.push(x); else Object.values(x).forEach(f); } }; f(v); } catch { /* bloc illisible */ }
  return l.map((x) => {
    const r = REGIONS.find((y) => y.nom === region), nom = propre(x.name), date = String(x.startDate).slice(0, 10), pays = x.location?.address?.addressCountry; if (!nom || !/^\d{4}-\d\d-\d\d$/.test(date) || HORS.test(nom) || (pays && !/MX|M[eé]xico/i.test(pays.name ?? pays))) return null;
    const salle = propre(x.location?.name).replace(/festivalpassport/i, ''); if (/aquaworld/i.test(salle)) return null; const v = villeDe(salle) ?? villeDe(x.location?.address?.addressLocality) ?? r; let url; try { url = new URL(x.url, VE).href; } catch { return null; }
    return objet({ cle: url, nom, lang: 'es', region: v.nom, lat: v.lat, lon: v.lon, approx: true, du: date, au: date, dates: [date], jours: null, heure: null, lieu: salle || v.nom, prix: null, theme: theme(nom) ?? 'spectacle', src: ['Vamos Eventos', url] });
  }).filter(Boolean);
}
/* ---------- SITUR-Q : calendrier du ministère du Tourisme du Quintana Roo ---------- */
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dateSQ = (t = '') => { const m = /(\d{1,2}) (?:de )?([a-z]+) (?:del? )?(\d{4})/i.exec(t), k = m ? MES.indexOf(m[2].toLowerCase()) : -1; return k < 0 ? null : `${m[3]}-${p2(k + 1)}-${p2(m[1])}`; };
const MUNICIPES = { 'Benito Juárez': 'Cancún', 'Othón P. Blanco': 'Chetumal', Solidaridad: 'Playa del Carmen' };
// Congrès, salons professionnels et formations : ce ne sont pas des sorties.
const PRO = /congreso|convenci[oó]n|cumbre|simposi|webinar|diplomad|capacitaci|certificaci|expo (turismo|construc|industr)|foro |innovation|l[ií]deres|comercio exterior|networking/i;
export function lireSiturq(html) {
  return html.split(/<div class="card" data-id="/).slice(1).map((c) => {
    const g = (re) => re.exec(c)?.[1], nom = propre(g(/card-title[^>]*>([^<]*)/)), cle = g(/\/evento\/([0-9a-f-]{36})/), du = dateSQ(g(/class="date[^>]*>([^<]*)/)), ville = propre(g(/data-municipality="([^"]*)"/)), desc = propre(g(/card-text[^>]*>([\s\S]*?)<\/p>/));
    return nom && cle && du && !PRO.test(`${nom} ${desc.slice(0, 120)}`) && !HORS.test(nom) && !CONNUS.test(sansAccent(nom)) ? { nom, cle, du, ville: MUNICIPES[ville] ?? ville, desc } : null;
  }).filter(Boolean);
}
// Sans date de fin, la page écrit celle du jour de la lecture : on garde alors un seul jour.
export function lireDetailSQ(html, du, aujourdhui) {
  const dates = propre(/events-details[\s\S]*?<span>([\s\S]*?)<\/span>/.exec(html)?.[1]).split(' - ').map(dateSQ), lieu = propre(/Direcci[oó]n:\s*<span[^>]*>([\s\S]*?)<\/span>/.exec(html)?.[1]), h = /Horario:\s*(\d{1,2}):(\d{2})/.exec(html);
  const a = dates[0] ?? du, z = dates[1] > a && dates[1] !== aujourdhui ? dates[1] : a; return { du: a, au: z, lieu: lieu || null, heure: h && +h[1] < 24 && `${h[1]}${h[2]}` !== '0000' ? `${p2(h[1])}:${h[2]}` : null };
}
/* ---------- Collecte ---------- */
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function page(u) { const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8' }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.text(); }
const permis = async (o) => { const t = await fetch(`${o}/robots.txt`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.text() : '')).catch(() => ''); return (u) => autorise(t, new URL(u).pathname + new URL(u).search); };
// « avant » : la dernière liste. Une source en panne garde ses événements encore à venir ; une page de détail n'est relue qu'une fois par semaine.
export async function trouver(avant = [], aujourdhui, { lire = page, maxDetails = 45, details = {} } = {}) {
  const etat = {}, garde = (nom) => avant.filter((e) => e.src[0] === nom && (e.jours || e.au >= aujourdhui)), une = async (nom, f) => { try { const l = await f(); if (!l.length) throw new Error('liste vide'); etat[nom] = l.filter(Boolean).length; return l; } catch (e) { etat[nom] = `panne : ${e.message.slice(0, 80)}`; return garde(nom); } };
  const yt = une('Yucatán Today', async () => {
    const ok = lire === page ? await permis(YT) : () => true; if (!ok(`${YT}/eventos`)) throw new Error('robots.txt');
    const l = lireYucatanToday(await lire(`${YT}/eventos`)).filter((e) => e.au >= aujourdhui), vieux = new Date(Date.parse(aujourdhui) - 7 * 864e5).toISOString().slice(0, 10); let n = 0;
    for (const e of l) if ((!details[e.slug] || details[e.slug].lu < vieux) && n < maxDetails && ok(`${YT}/eventos/${e.slug}`)) { n++; try { details[e.slug] = { ...lireDetailYT(await lire(`${YT}/eventos/${encodeURI(decodeURI(e.slug))}`)), lu: aujourdhui }; if (lire === page) await pause(400); } catch { /* repris au prochain passage */ } }
    const vus = new Set(l.map((e) => e.slug)); for (const k of Object.keys(details)) if (!k.startsWith('sq:') && !vus.has(k)) delete details[k];
    return l.map((e) => { const d = details[e.slug]; if (!d) return null; const v = villeDe(e.nom, d.lieu) ?? villeDe(d.ville); if (!v) return null;
      const long = !e.jours && e.dates.length < 2 && e.au > e.du; return objet({ cle: e.slug, nom: sansJour(e.nom), lang: 'es', cat: e.cat, region: v.nom, lat: v.lat, lon: v.lon, approx: true, du: e.du, au: e.rec === 'Semana' ? e.dates.at(-1) : e.au, dates: e.dates, jours: e.jours, heure: long || (/brunch/i.test(e.nom) && d.heure > '15') ? null : d.heure, lieu: d.lieu?.replace(/, (\d{5} .*|M[eé]rida, Yuc.*|Yuc\.?.*)$/, '') || v.nom, prix: d.prix, theme: theme(e.cat, e.nom), src: ['Yucatán Today', `${YT}/eventos/${e.slug}`] }); }).filter(Boolean);
  });
  const tn = une('Tulum Now', async () => { if (lire === page && !(await permis(TN))(`${TN}/events/`)) throw new Error('robots.txt'); return lireTulumNow(await lire(`${TN}/events/`)); });
  const ve = une('Vamos Eventos', async () => { const ok = lire === page ? await permis(VE) : () => true, l = []; for (const [s, r] of [['merida', 'Mérida'], ['cancun', 'Cancún'], ['playa-del-carmen', 'Playa del Carmen']]) { if (!ok(`${VE}/${s}`)) continue; l.push(...lireVamos(await lire(`${VE}/${s}`), r)); if (lire === page) await pause(400); } return l; });
  const sq = une('Tourisme Quintana Roo', async () => {
    const ok = lire === page ? await permis(SQ) : () => true; if (!ok(`${SQ}/eventos`)) throw new Error('robots.txt');
    const tout = lireSiturq(await lire(`${SQ}/eventos`)), recent = new Date(Date.parse(aujourdhui) - 45 * 864e5).toISOString().slice(0, 10), fin = new Date(Date.parse(aujourdhui) + 200 * 864e5).toISOString().slice(0, 10), l = tout.filter((e) => e.du >= recent && e.du <= fin); if (!tout.length) throw new Error('liste vide'); let n = 0;
    for (const e of l) if (!details[`sq:${e.cle}`] && n < 20 && ok(`${SQ}/evento/${e.cle}`)) { n++; try { details[`sq:${e.cle}`] = lireDetailSQ(await lire(`${SQ}/evento/${e.cle}`), e.du, aujourdhui); if (lire === page) await pause(400); } catch { /* repris au prochain passage */ } }
    const vus = new Set(l.map((e) => `sq:${e.cle}`)); for (const k of Object.keys(details)) if (k.startsWith('sq:') && !vus.has(k)) delete details[k];
    const r = l.map((e) => { const d = details[`sq:${e.cle}`]; if (!d || d.au < aujourdhui) return null; const v = villeDe(d.lieu, e.nom) ?? villeDe(e.ville); if (!v) return null;
      return objet({ cle: e.cle, nom: e.nom, lang: 'es', region: v.nom, lat: v.lat, lon: v.lon, approx: true, du: d.du, au: d.au, dates: d.du === d.au ? [d.du] : undefined, jours: null, heure: d.au === d.du ? d.heure : null, lieu: d.lieu ?? v.nom, prix: null, theme: theme(e.nom), src: ['Tourisme Quintana Roo', `${SQ}/evento/${e.cle}`] }); }).filter(Boolean);
    return r.length ? r : [null]; // Une liste lue mais sans rien à venir n'est pas une panne.
  });
  const vus = new Set(), l = (await Promise.all([yt, tn, ve, sq])).flat().filter(Boolean).filter((e) => e.jours || e.au >= aujourdhui).filter((e) => { const k = sansAccent(`${e.nom}|${e.region}|${e.du}`).toLowerCase(); return !vus.has(k) && vus.add(k); });
  return { l: l.sort((a, b) => a.du.localeCompare(b.du) || (a.heure ?? '99').localeCompare(b.heure ?? '99')), etat, details };
}
