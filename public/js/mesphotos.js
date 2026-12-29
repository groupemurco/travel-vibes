// Tes photos : réduites, sans la position cachée dans le fichier, et gardées dans la mémoire de ce téléphone seulement.
const COTE = 1600, parCle = new Map();
let base = null;
const ouvrir = () => (base ??= new Promise((ok, non) => {
  const r = indexedDB.open('travel-vibes', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; non(r.error); };
}));
const faire = async (mode, f) => { const b = await ouvrir(); return new Promise((ok, non) => { const t = b.transaction('photos', mode), r = f(t.objectStore('photos')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); }); };
// L'image est gardée en octets : Safari perd parfois un fichier rangé tel quel.
const image = (p) => new Blob([p.octets], { type: 'image/jpeg' });
const ranger = (p) => { const l = parCle.get(p.cle) ?? []; l.push({ id: p.id, date: p.date, url: URL.createObjectURL(image(p)), moi: true }); parCle.set(p.cle, l.sort((a, b) => a.date.localeCompare(b.date))); };
export const photosDeMoi = (cle) => parCle.get(cle) ?? [];
export const clesPhotos = () => [...parCle.keys()];
export const nbPhotos = () => [...parCle.values()].reduce((n, l) => n + l.length, 0);
// Lue une seule fois. Ajouter, sauvegarder ou restaurer attend cette lecture : une copie faite trop tôt oublierait les photos.
let lecture = null;
export const chargerPhotos = () => (lecture ??= lirePhotos());
async function lirePhotos() { try { const l = await faire('readonly', (s) => s.getAll()); parCle.clear(); l.forEach(ranger); } catch { /* navigation privée : le carnet reste vide, le guide fonctionne */ } }

// Une photo de téléphone pèse 4 à 8 Mo. Réduite, elle en prend quinze fois moins. La redessiner retire aussi la position GPS du fichier.
async function reduire(f) {
  const u = URL.createObjectURL(f);
  try {
    const i = await new Promise((ok, non) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => non(new Error('image')); x.src = u; });
    const k = Math.min(1, COTE / Math.max(i.naturalWidth, i.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) });
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return await new Promise((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('image'))), 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(u); }
}
export async function ajouterPhotos(cle, fichiers) {
  await chargerPhotos();
  let n = 0, rate = 0;
  for (const f of fichiers) {
    let blob; try { blob = await reduire(f); } catch { rate++; continue; }
    const p = { id: `${Date.now().toString(36)}${n}${Math.random().toString(36).slice(2, 6)}`, cle, date: new Date().toISOString(), octets: await blob.arrayBuffer() };
    await faire('readwrite', (s) => s.put(p)); ranger(p); n++;
  }
  return { n, rate };
}
export async function retirerPhoto(id) {
  await faire('readwrite', (s) => s.delete(id));
  for (const [cle, l] of parCle) { const p = l.find((x) => x.id === id); if (p) { URL.revokeObjectURL(p.url); const r = l.filter((x) => x !== p); if (r.length) parCle.set(cle, r); else parCle.delete(cle); return cle; } }
}
// Un lieu qui change de numéro sur la carte garde ses photos.
export async function deplacerPhotos(de, vers) {
  if (!parCle.has(de)) return;
  const l = (await faire('readonly', (s) => s.getAll())).filter((p) => p.cle === de);
  await faire('readwrite', (s) => { for (const p of l) s.put({ ...p, cle: vers }); });
  parCle.set(vers, [...photosDeMoi(vers), ...parCle.get(de)]); parCle.delete(de);
}
const enTexte = (b) => new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => non(r.error); r.readAsDataURL(b); });
export async function sortirPhotos() { await chargerPhotos(); if (!nbPhotos()) return []; const l = await faire('readonly', (s) => s.getAll()), t = []; for (const { octets, ...p } of l) t.push(JSON.stringify({ ...p, d: await enTexte(image({ octets })) })); return t; }
const DEBUT = 'data:image/jpeg;base64,';
export async function rentrerPhotos(l) {
  await chargerPhotos();
  const la = new Set([...parCle.values()].flat().map((p) => p.id)); let n = 0;
  for (const x of Array.isArray(l) ? l : []) {
    if (typeof x?.id !== 'string' || typeof x.cle !== 'string' || typeof x.date !== 'string' || la.has(x.id) || !x.d?.startsWith?.(DEBUT)) continue;
    const p = { id: x.id, cle: x.cle, date: x.date, octets: Uint8Array.from(atob(x.d.slice(DEBUT.length)), (c) => c.charCodeAt(0)).buffer };
    await faire('readwrite', (s) => s.put(p)); ranger(p); n++;
  }
  return n;
}
