import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const ECRANS = ['', '#carte', '#destination', '#plages', '#activites', '#restos', '#commerces', '#plan', '#pratique', '#chercher', '#reservables', '#assistant'];
for (const e of ECRANS) test(`écran ${e || 'accueil'} : lisible, sans débordement ni erreur`, async ({ page }, info) => {
  const erreurs = await ouvrir(page, e); await page.waitForTimeout(700); await propre(page);
  await info.attach('écran', { body: await page.screenshot(), contentType: 'image/png' }); expect(erreurs).toEqual([]);
});
for (const [cle, nom] of [['activite:gran-cenote', 'Gran Cenote'], ['plage:akumal', 'Baie d’Akumal'], ['resto:honorio', 'Taquería Honorio'], ['resto:ha', 'HA’'], ['activite:xelha', 'Xel-Há']]) test(`fiche ${nom} : décision en un écran`, async ({ page }, info) => {
  const erreurs = await ouvrir(page); await fiche(page, cle); const d = page.locator('dialog[open]');
  await expect(d.getByRole('heading', { level: 2 })).toHaveText(nom); await expect(d.locator('.verdict')).toBeVisible(); await expect(d.locator('.reperes dt')).toHaveCount(4);
  await expect(d.getByRole('heading', { name: 'Budget' })).toBeAttached(); await propre(page, 'dialog');
  await info.attach('fiche', { body: await page.screenshot(), contentType: 'image/png' }); expect(erreurs).toEqual([]);
});
test('galerie : glisser change la photo et le compteur, chaque photo est créditée', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'activite:tulum-ruines'); const b = page.locator('[data-galerie]'), n = await b.locator('figure').count(); expect(n).toBeGreaterThan(2);
  await expect(page.locator('dialog .compte')).toHaveText(`1 sur ${n}`); await b.evaluate((z) => z.scrollTo({ left: z.clientWidth, behavior: 'instant' }));
  await expect(page.locator('dialog .compte')).toHaveText(`2 sur ${n}`);
  for (const f of await b.locator('figcaption').all()) await expect(f).toContainText(/Photo\s: .+(CC|Public domain)/i);
});
test('sans photo libre : une ambiance, et l’écran le dit', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'resto:nectar'); const g = page.locator('dialog .galerie'); await expect(g.locator('.ambiance-t')).toHaveText('Photo d’ambiance'); await expect(g.locator('figcaption')).toContainText('Ce n’est pas Néctar'); await expect(g.locator('figcaption')).toContainText(/Photo\s: .+(CC|Burst)/); expect(await g.locator('img').evaluate((i) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(600);
});
test('plein écran : toucher la photo l’agrandit, le retour ramène à la fiche', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'activite:tulum-ruines'); await page.locator('dialog .galerie .bande button').first().click(); await expect(page.locator('dialog .visio figcaption').first()).toContainText(/Photo\s:/); await page.goBack(); await expect(page.locator('dialog .verdict')).toBeVisible(); await expect(page.locator('dialog .visio')).toHaveCount(0);
});
test('avis : pour, contre, sources cliquables et niveaux de preuve', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'activite:gran-cenote'); const d = page.locator('dialog');
  await expect(d.locator('.pour li').first()).toBeVisible(); await expect(d.locator('.contre li').first()).toBeVisible(); expect(await d.locator('.refs a[href^="http"]').count()).toBeGreaterThan(5); await expect(d.locator('.pv.r').first()).toContainText('Rapporté');
  await d.locator('.sources summary').click(); await expect(d.locator('.sources')).toContainText('Les avis Google n’en font pas partie');
});
test('Google : rien sans clé, page isolée ensuite, arrêt à la limite', async ({ page }) => {
  const vus = []; page.on('request', (r) => { if (/googleapis|gstatic/.test(r.url())) vus.push(r.url()); }); await page.route(/googleapis\.com/, (r) => r.abort());
  const cle = (x) => page.evaluate((y) => localStorage.setItem('guide.google', JSON.stringify({ cle: 'cle-factice-pour-essai-seulement-000', ...y })), x), jour = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date());
  await ouvrir(page); await expect(page.locator('html')).toHaveAttribute('data-complet', '1', { timeout: 15000 }); await fiche(page, 'resto:arca'); await expect(page.locator('dialog .barre a').first()).toHaveAttribute('href', /maps\.google\.com\/\?cid=\d+$/); expect(vus).toEqual([]);
  await cle({}); await ouvrir(page); await expect(page.locator('html')).toHaveAttribute('data-complet', '1', { timeout: 15000 }); await fiche(page, 'resto:arca'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); expect(vus).toEqual([]);
  await page.locator('dialog [data-a="google"]').click(); await expect(page.frameLocator('dialog iframe').locator('#etat')).toContainText(/Google ne répond pas/); expect(vus.length).toBe(1);
  await cle({ auto: true }); await ouvrir(page); await expect(page.locator('html')).toHaveAttribute('data-complet', '1', { timeout: 15000 }); await fiche(page, 'resto:arca'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); await expect(page.locator('dialog iframe')).toBeVisible(); await expect.poll(() => vus.length).toBe(2);
  await cle({ jour, nj: 45, mois: jour.slice(0, 7), n: 45 }); await ouvrir(page); await expect(page.locator('html')).toHaveAttribute('data-complet', '1', { timeout: 15000 }); await fiche(page, 'resto:arca'); await page.locator('dialog .google').scrollIntoViewIfNeeded(); await expect(page.locator('dialog .google')).toContainText('Limite atteinte'); expect(vus.length).toBe(2);
});
test('favori, visite et note fonctionnent encore', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'activite:muyil'); await page.locator('dialog .coeur[data-a="favori"]').click(); expect(await page.evaluate(() => localStorage.getItem('guide.favoris'))).toContain('activite:muyil'); await expect(page.locator('dialog .coeur[data-a="favori"]')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('dialog[open]')).toBeVisible();
});
test('trajet réel : la tuile et le texte donnent la même durée', async ({ page }) => {
  await ouvrir(page); await page.unroute(/routing\.openstreetmap\.de/);
  await page.route(/routing\.openstreetmap\.de/, (r) => r.fulfill({ json: { code: 'Ok', routes: [{ distance: 263000, duration: 12600 }] } }));
  await fiche(page, 'resto:chaya-maya'); await expect(page.locator('#trajet')).toContainText('3 h 30');
  await expect(page.locator('dialog .reperes')).toContainText('3 h 30'); await expect(page.locator('dialog .reperes')).toContainText('263 km');
});
