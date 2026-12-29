import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
// Faux Google : il note ce que le guide demande et répond comme la documentation le décrit. Aucune vraie demande ne part.
const FAUX = `(() => {
  const dit = (e) => { const l = JSON.parse(localStorage.getItem('essai') ?? '[]'); l.push(e.outerHTML); localStorage.setItem('essai', JSON.stringify(l)); };
  customElements.define('gmp-advanced-place-details', class extends HTMLElement { connectedCallback() { dit(this); this.insertAdjacentHTML('beforeend', '<p>Contenu de Google</p>'); this.place = { id: 'x', location: { lat: () => 20.2, lng: () => -87.4 } }; setTimeout(() => this.dispatchEvent(new Event('gmp-load'))); } });
  customElements.define('gmp-place-search', class extends HTMLElement { connectedCallback() { dit(this); const q = this.querySelector('gmp-place-text-search-request'), loin = q.getAttribute('text-query').startsWith('Hartwood'); this.places = [{ id: loin ? 'loin' : 'lieu-1', location: { lat: () => loin ? 19.4 : 20.1495, lng: () => loin ? -99.1 : -87.4594 } }];
    if (this.hasAttribute('selectable')) { const b = document.createElement('button'); b.textContent = 'Résultat de Google'; b.onclick = () => { const e = new Event('gmp-select'); e.place = { id: 'lieu-neuf', location: { lat: () => 20.21, lng: () => -87.46 } }; this.dispatchEvent(e); }; this.append(b); } setTimeout(() => this.dispatchEvent(new Event('gmp-load'))); } });
  window.pret();
})();`;
const preparer = async (page, x = {}) => { await page.route(/maps\.googleapis\.com/, (r) => r.fulfill({ contentType: 'text/javascript', body: FAUX })); await page.addInitScript((y) => { if (!localStorage.getItem('guide.google')) localStorage.setItem('guide.google', JSON.stringify({ cle: 'cle-factice-pour-essai-seulement-000', ...y })); }, x); };
const demandes = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('essai') ?? '[]')), google = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('guide.google')));
const toucher = async (page) => { await page.locator('dialog [data-a="google"]').click(); return page.frameLocator('dialog iframe'); };
test('fiche : note, prix et heures sans demander ce que la clé gratuite exclut', async ({ page }) => {
  await preparer(page); const err = await ouvrir(page); await fiche(page, 'resto:arca'); let f = await toucher(page);
  await expect(f.getByText('Contenu de Google')).toBeVisible(); let l = await demandes(page); expect(l.length).toBe(2); expect(l[0]).toMatch(/max-result-count="1"/); for (const m of ['gmp-place-rating', 'gmp-place-price', 'gmp-place-opening-hours', 'gmp-place-attribution']) expect(l[1]).toContain(m); for (const m of ['gmp-place-media', 'gmp-place-reviews']) expect(l[1]).not.toContain(m);
  await ouvrir(page); await fiche(page, 'resto:arca'); await expect(page.locator('dialog .google .versgoogle')).toHaveAttribute('href', /maps\.google\.com\/\?cid=\d+$/); f = await toucher(page); await expect(f.getByText('Contenu de Google')).toBeVisible(); l = await demandes(page); expect(l.length).toBe(3); expect(l[2]).toContain('gmp-advanced');
  const g = await google(page); expect([g.n, g.f, g.r, g.lieux['resto:arca']]).toEqual([3, 2, 1, 'lieu-1']); expect(JSON.stringify(g)).not.toContain('Contenu'); expect(err).toEqual([]);
});
test('un homonyme dans une autre ville n’est jamais affiché', async ({ page }) => {
  await preparer(page); await ouvrir(page); await fiche(page, 'resto:hartwood'); const f = await toucher(page); await expect(f.locator('#etat')).toContainText('trop loin'); await expect(f.getByRole('link', { name: 'Chercher dans Google Maps' })).toBeVisible(); expect((await demandes(page)).length).toBe(1);
});
test('nouveaux lieux avec clé : une demande par recherche, lieu gardé sous ton propre nom', async ({ page }) => {
  await preparer(page); const err = await ouvrir(page, '#decouvrir'); await expect(page.locator('h1')).toHaveText('Nouveaux lieux'); await propre(page);
  await page.locator('[data-a="googleRayon"][data-v="10"]').click(); await page.locator('[data-k="gouvert"]').check(); await page.getByRole('button', { name: 'Tacos' }).click(); expect(await demandes(page)).toEqual([]); await page.getByRole('button', { name: 'Chercher avec Google ici même' }).click(); const f = page.frameLocator('dialog iframe');
  await expect(f.getByText('Résultat de Google')).toBeVisible(); const l = await demandes(page); expect(l.length).toBe(1); for (const m of ['text-query="tacos"', 'is-open-now', 'max-result-count="20"', 'location-restriction=']) expect(l[0]).toContain(m); await propre(page, 'dialog');
  await f.getByText('Résultat de Google').click(); await expect(f.getByText('Contenu de Google')).toBeVisible(); await expect(f.getByRole('link', { name: 'Itinéraire' })).toHaveAttribute('href', /destination_place_id=lieu-neuf/);
  await f.getByRole('button', { name: 'Garder', exact: true }).click(); await f.locator('input').fill('Tacos du coin'); await f.getByRole('button', { name: 'Garder ce lieu' }).click(); await expect(page.locator('#avis')).toContainText('Gardé');
  await f.getByRole('button', { name: 'Retour aux résultats' }).first().click(); await expect(f.getByText('Résultat de Google')).toBeVisible(); expect((await demandes(page)).length).toBe(2);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('guide.trouvailles')).map(({ date, ...x }) => x))).toEqual([{ id: 'lieu-neuf', nom: 'Tacos du coin' }]); expect((await google(page)).n).toBe(2); expect(err).toEqual([]);
});
test('nouveaux lieux sans clé : des résultats libres, un lien direct et aucune demande à Google', async ({ page }) => {
  const vus = []; page.on('request', (r) => { if (/googleapis|gstatic/.test(r.url())) vus.push(r.url()); }); const err = await ouvrir(page, '#decouvrir'), d = page.locator('dialog[open]'); await expect(page.locator('main')).not.toContainText(/clé/); await propre(page);
  await page.getByRole('button', { name: 'Tacos' }).click(); await expect(d.locator('.liste > li')).not.toHaveCount(0); await expect(d.locator('.versgoogle')).toHaveAttribute('href', /maps\/search\/\?api=1&query=tacos\+Tulum/); await propre(page, 'dialog');
  await expect(d.locator('[role="status"]')).toHaveCount(0); const n = await d.locator('.liste h3').allTextContents(); expect(new Set(n).size).toBeGreaterThan(9); await d.locator('[data-a="fermer"]').click();
  await page.locator('[name="q"]').last().fill('ramen'); await page.getByRole('button', { name: 'Chercher autour de moi' }).click(); await expect(d.locator('.versgoogle')).toHaveAttribute('href', /query=ramen/); expect(vus).toEqual([]); expect(err).toEqual([]);
});
test('ce qui manque mène à la fiche Google Maps', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'resto:akuma'); const l = page.locator('dialog a[href*="maps.google.com/?cid="]'); expect(await l.count()).toBeGreaterThan(2); for (const u of await l.evaluateAll((x) => x.map((a) => a.href))) expect(u).toMatch(/maps\.google\.com\/\?cid=\d+$/);
});
test('nouveaux lieux : une liste ouverte trop tôt se complète quand les commerces arrivent', async ({ page }) => {
  let libre; const attente = new Promise((f) => { libre = f; }); await page.route(/data\/lieux\.json/, async (r) => { await attente; await r.continue(); }); await ouvrir(page, '#decouvrir'); const d = page.locator('dialog[open]');
  await page.getByRole('button', { name: 'Tacos' }).click(); await expect(d.locator('[role="status"]')).toContainText('Chargement'); const avant = await d.locator('.liste > li').count(); libre();
  await expect(d.locator('[role="status"]')).toHaveCount(0); expect(await d.locator('.liste > li').count()).toBeGreaterThan(avant);
});
