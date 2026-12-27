// L'application installée se met à jour seule : jamais de réinstallation, jamais de perte de saisie.
const occupe = () => !!document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
export async function suivreVersion(annoncer) {
  const sw = navigator.serviceWorker; if (!sw) return;
  let deja = !!sw.controller, prete = false, vu = Date.now();
  // La nouvelle version est déjà téléchargée au complet. On l'ouvre quand l'écran est caché, sinon on la propose.
  const ouvrir = () => { if (prete && document.hidden && !occupe()) location.reload(); };
  sw.addEventListener('controllerchange', () => { if (!deja) { deja = true; return; } prete = true; if (document.hidden) ouvrir(); else annoncer(); });
  const r = await sw.register('sw.js', { updateViaCache: 'none' }).catch(() => null);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { ouvrir(); return; }
    if (prete) annoncer(); else if (Date.now() - vu > 20 * 60e3) { vu = Date.now(); r?.update().catch(() => {}); }
  });
}
