// Fichier produit par scripts/version.mjs. Modifier scripts/sw.modele.js.
const VERSION = '8f9a4a041b', COQUE = ["./","confidentialite.html","css/app.css","fonts/figtree.woff2","fonts/marcellus-OFL.txt","fonts/marcellus.woff","google.html","icons/180.png","icons/192.png","icons/512.png","js/accueil.js","js/agenda.js","js/ambiance.js","js/app.js","js/appareil.js","js/assistant.js","js/carnet.js","js/carte.js","js/chemin.js","js/comparer.js","js/concierge.js","js/decision.js","js/decouvrir.js","js/depenses.js","js/destination.js","js/donnees.js","js/emplacement.js","js/enfants.js","js/envies.js","js/etat.js","js/fiches.js","js/fraicheur.js","js/genres.js","js/geo.js","js/google-page.js","js/google.js","js/gourmand.js","js/heures.js","js/humeurs.js","js/ics.js","js/images.js","js/journee.js","js/listes.js","js/mesphotos.js","js/meteo.js","js/palmares.js","js/partage.js","js/pourtoi.js","js/pratique.js","js/profil.js","js/recherche.js","js/reseau.js","js/sargasses.js","js/score.js","js/signaler.js","js/souvenirs.js","js/tables.js","js/ui.js","js/version.js","js/villes.js","js/vues.js","js/zone.js","manifest.webmanifest","vendor/maplibre-gl.css","vendor/maplibre-gl.js"];
const C = `coque-${VERSION}`, DONNEES = 'donnees', TUILES = 'tuiles', PHOTOS = 'photos';
const DATA = ['plages', 'contenu', 'lieux', 'sargasses', 'avis', 'nouvelles', 'taux', 'statut', 'cyclones', 'meteo', 'liens', 'fiches', 'nouveautes', 'reperes', 'couverture', 'reservables', 'villes', 'decouvertes', 'traductions', 'michelin', 'syntheses', 'galeries', 'commander', 'cartes', 'sources', 'journal', 'version', 'evenements', 'agenda', 'ambiance'].map((n) => `data/${n}.json`);
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(Promise.all([caches.open(C).then((c) => c.addAll(COQUE.map((u) => new Request(u, { cache: 'reload' })))), caches.open(DONNEES).then((c) => Promise.allSettled(DATA.map((u) => c.add(u))))])); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('coque-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));

async function reseauDabord(req, nom, ms) {
  const c = await caches.open(nom), net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; });
  net.catch(() => {});
  const ancien = await c.match(req);
  if (!ancien) return net;
  return Promise.race([net.then((r) => (r.ok ? r : ancien)).catch(() => ancien), new Promise((f) => setTimeout(() => f(ancien), ms))]);
}
async function cacheDabord(req, cle, nom, max) {
  const c = await caches.open(nom), a = await c.match(cle); if (a) return a;
  const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
  if (r.ok) { await c.put(cle, r.clone()); if (Math.random() < 0.02) { const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - max))) await c.delete(x); } }
  return r;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (u.pathname.includes('/photos/')) e.respondWith(cacheDabord(e.request, e.request.url, PHOTOS, 1500));
    else if (u.pathname.includes('/data/')) e.respondWith(reseauDabord(e.request, DONNEES, 4000));
    else if (e.request.mode === 'navigate' && !u.pathname.endsWith('/google.html')) e.respondWith(caches.match('./', { cacheName: C }).then((r) => r ?? fetch(e.request)));
    else e.respondWith(caches.match(e.request, { cacheName: C }).then((r) => r ?? fetch(e.request)));
  } else if (u.host === 'tiles.openfreemap.org') {
    // Le numéro de version des tuiles change chaque semaine : on l'ignore pour garder la carte hors ligne valide.
    if (/\.pbf$/.test(u.pathname) && u.pathname.startsWith('/planet/')) e.respondWith(cacheDabord(e.request, u.origin + u.pathname.replace(/^\/planet\/[^/]+\//, '/planet/'), TUILES, 4000));
    else e.respondWith(reseauDabord(e.request, TUILES, 3000));
  } else if (/(upload|thumb)\.wikimedia\.org$/.test(u.host)) e.respondWith(cacheDabord(e.request, e.request.url, PHOTOS, 600));
});
// Le rappel du matin. Android réveille ce fichier quand il veut : on n'affiche rien hors de la matinée, ni deux fois le même jour.
self.addEventListener('periodicsync', (e) => { if (e.tag === 'matin') e.waitUntil(matin()); });
async function matin(t = Date.now()) {
  const c = await caches.open(DONNEES), r = await (await c.match('local/rappel.json'))?.json(); if (!r?.region) return;
  const d = new Date(t - 5 * 36e5), jour = d.toISOString().slice(0, 10), heure = d.getUTCHours(); if (heure < 6 || heure >= 14 || r.vu === jour) return;
  const x = (await (await fetch('data/matin.json', { cache: 'no-store' })).json()).jours?.[jour]?.[r.region]; if (!x) return;
  await self.registration.showNotification(x.titre, { body: x.texte, icon: 'icons/192.png', tag: 'matin', lang: 'fr-CA', data: x.cle ? `./?lieu=${encodeURIComponent(x.cle)}` : './' });
  await c.put('local/rappel.json', new Response(JSON.stringify({ ...r, vu: jour })));
}
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.openWindow(e.notification.data ?? './')); });
