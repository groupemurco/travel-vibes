import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
// Faux Google : il note ce que le guide demande et répond comme la documentation le décrit. Aucune vraie demande ne part.
const FAUX = `(() => {
  const dit = (e) => { const l = JSON.parse(localStorage.getItem('essai') ?? '[]'); l.push(e.outerHTML); localStorage.setItem('essai', JSON.stringify(l)); };
  customElements.define('gmp-advanced-place-details', class extends HTMLElement { connectedCallback() { dit(this); this.insertAdjacentHTML('beforeend', '<p>Contenu de Google</p>'); const a = this.querySelector('gmp-place-reviews'); a.searchReviewsCount = a.getAttribute('query') === 'espera' ? 0 : 4; this.place = { id: 'x', location: { lat: () => 20.2, lng: () => -87.4 } }; setTimeout(() => this.dispatchEvent(new Event('gmp-load'))); } });
  customElements.define('gmp-place-search', class extends HTMLElement { connectedCallback() { dit(this); const q = this.querySelector('gmp-place-text-search-request'), loin = q.getAttribute('text-query').startsWith('Hartwood'); this.places = [{ id: loin ? 'loin' : 'lieu-1', location: { lat: () => loin ? 19.4 : 20.1495, lng: () => loin ? -99.1 : -87.4594 } }];
    if (this.hasAttribute('selectable')) { const b = document.createElement('button'); b.textContent = 'Résultat de Google'; b.onclick = () => { const e = new Event('gmp-select'); e.place = { id: 'lieu-neuf', location: { lat: () => 20.21, lng: () => -87.46 } }; this.dispatchEvent(e); }; this.append(b); } setTimeout(() => this.dispatchEvent(new Event('gmp-load'))); } });
  window.pret();
})();`;
const preparer = async (page, x = {}) => { await page.route(/maps\.googleapis\.com/, (r) => r.fulfill({ contentType: 'text/javascript', body: FAUX })); await page.addInitScript((y) => { if (!localStorage.getItem('guide.google')) localStorage.setItem('guide.google', JSON.stringify({ cle: 'cle-factice-pour-essai-seulement-000', ...y })); }, x); };
const demandes = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('essai') ?? '[]')), google = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('guide.google')));
test('fiche : photos, note, avis récents et filtres, sans payer la recherche deux fois', async ({ page }) => {
  await preparer(page); const err = await ouvrir(page); await fiche(page, 'resto:arca'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); const f = page.frameLocator('dialog iframe');
  await expect(f.getByText('Contenu de Google')).toBeVisible(); let l = await demandes(page); expect(l.length).toBe(2); expect(l[0]).toMatch(/max-result-count="1"/); for (const m of ['gmp-place-media', 'gmp-place-rating', 'gmp-place-price', 'gmp-place-opening-hours', 'rank-preference="newest"', 'gmp-place-attribution']) expect(l[1]).toContain(m);
  await f.getByRole('button', { name: 'Menu' }).click(); await expect.poll(async () => (await demandes(page)).length).toBe(3); expect((await demandes(page))[2]).toContain('query="menú"');
  await f.getByRole('button', { name: 'Attente' }).click(); await expect(f.locator('#etat')).toContainText('Aucun');
  await ouvrir(page); await fiche(page, 'resto:arca'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); await expect(f.getByText('Contenu de Google')).toBeVisible(); l = await demandes(page); expect(l.length).toBe(5); expect(l[4]).toContain('gmp-advanced');
  const g = await google(page); expect([g.n, g.f, g.r, g.lieux['resto:arca']]).toEqual([5, 4, 1, 'lieu-1']); expect(JSON.stringify(g)).not.toContain('Contenu'); expect(err).toEqual([]);
});
test('un homonyme dans une autre ville n’est jamais affiché', async ({ page }) => {
  await preparer(page); await ouvrir(page); await fiche(page, 'resto:hartwood'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); await expect(page.frameLocator('dialog iframe').locator('#etat')).toContainText('trop loin'); await expect(page.frameLocator('dialog iframe').getByRole('link', { name: 'Chercher dans Google Maps' })).toBeVisible(); expect((await demandes(page)).length).toBe(1);
});
test('nouveaux lieux : une demande par recherche, lieu gardé sous ton propre nom', async ({ page }) => {
  await preparer(page); const err = await ouvrir(page, '#decouvrir'); await expect(page.locator('h1')).toHaveText('Nouveaux lieux'); await propre(page); expect(await demandes(page)).toEqual([]);
  await page.locator('[data-a="googleRayon"][data-v="10"]').click(); await page.locator('[data-k="gouvert"]').check(); await page.getByRole('button', { name: 'Tacos' }).click(); const f = page.frameLocator('dialog iframe');
  await expect(f.getByText('Résultat de Google')).toBeVisible(); let l = await demandes(page); expect(l.length).toBe(1); for (const m of ['text-query="tacos"', 'is-open-now', 'min-rating="4"', 'max-result-count="20"', 'location-restriction=']) expect(l[0]).toContain(m); await propre(page, 'dialog');
  await f.getByText('Résultat de Google').click(); await expect(f.getByText('Contenu de Google')).toBeVisible(); await expect(f.getByRole('link', { name: 'Itinéraire' })).toHaveAttribute('href', /destination_place_id=lieu-neuf/);
  await f.getByRole('button', { name: 'Garder', exact: true }).click(); await f.locator('input').fill('Tacos du coin'); await f.getByRole('button', { name: 'Garder ce lieu' }).click(); await expect(page.locator('#avis')).toContainText('Gardé');
  await f.getByRole('button', { name: 'Retour aux résultats' }).first().click(); await expect(f.getByText('Résultat de Google')).toBeVisible(); expect((await demandes(page)).length).toBe(2);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('guide.trouvailles')).map(({ date, ...x }) => x))).toEqual([{ id: 'lieu-neuf', nom: 'Tacos du coin' }]);
  await page.locator('dialog [data-a="fermer"]').click(); await page.getByRole('button', { name: /Tacos du coin/ }).click(); await expect(f.getByText('Contenu de Google')).toBeVisible(); expect((await google(page)).n).toBe(3); expect(err).toEqual([]);
});
test('nouveaux lieux : sans clé, une marche à suivre et aucune demande', async ({ page }) => {
  const vus = []; page.on('request', (r) => { if (/googleapis/.test(r.url())) vus.push(r.url()); }); await ouvrir(page, '#decouvrir'); await page.getByRole('button', { name: 'Ajouter ma clé' }).click(); await expect(page.locator('#google')).toBeInViewport(); expect(vus).toEqual([]);
});
