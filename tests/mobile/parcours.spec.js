import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const D = 'dialog[open]';
test('fiche : le sommaire mène aux sections, la barre reste sous le pouce', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'resto:casa-banana'); await expect(page.locator(`${D} .barre a`).last()).toBeInViewport();
  await page.locator(`${D} .sommaire [data-v="s-table"]`).click(); await expect(page.locator('#s-table h3')).toBeInViewport(); await expect(page.locator(`${D} .sommaire [data-v="s-table"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#s-table a[href*="casabanana.net/menu"]')).toBeVisible(); await expect(page.locator(`${D} .sommaire .fermer`)).toBeVisible(); await expect(page.locator(`${D} .barre a`).last()).toBeInViewport();
  await expect(page.locator(`${D} .ambiance`)).toContainText('feu de bois');
});
test('retour : la touche du téléphone ferme une fiche à la fois, puis reste sur l’écran', async ({ page }) => {
  await ouvrir(page, '#restos'); await fiche(page, 'resto:arca'); await page.locator(`${D} .autour button`).first().click(); await expect(page.locator(`${D} h2`).first()).not.toHaveText('ARCA');
  await page.goBack(); await expect(page.locator(`${D} h2`).first()).toHaveText('ARCA'); await page.goBack(); await expect(page.locator(D)).toHaveCount(0); expect(page.url()).toContain('#restos');
});
test('fermer puis changer d’onglet fonctionne sans page fantôme', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'plage:akumal'); await page.locator(`${D} .outils .fermer`).click(); await expect(page.locator(D)).toHaveCount(0);
  await page.locator('#onglets [data-v="pratique"]').click(); await expect(page.locator('main h1')).toHaveText('Pratique'); await page.goBack(); await expect(page.locator('main h1').first()).not.toHaveText('Pratique');
});
test('recherche : un nom sans accent suffit, une phrase va au guide', async ({ page }) => {
  await ouvrir(page); await page.locator('.loupe').click(); const c = page.locator('main input[type=search]'); await expect(c).toBeFocused();
  await c.fill('xelha'); await expect(page.locator('#resultats li').first()).toContainText('Xel-Há'); await c.fill('zzzqqq'); await expect(page.locator('#resultats')).toContainText('Aucun lieu');
  await c.fill('Où manger des tacos à moins de 15 minutes ?'); const b = page.locator('.question.forte'); await expect(b).toContainText('tacos'); await b.click(); await expect(page.locator('.bulle.guide').last()).toContainText(/tacos/i);
});
test('profil : les prix suivent le groupe et rien ne quitte le téléphone', async ({ page }) => {
  const envois = []; page.on('request', (r) => { if (r.method() !== 'GET') envois.push(r.url()); });
  await ouvrir(page); await page.locator('.invite [data-a="profil"]').click(); await page.locator('[data-v="enfants|1"]').click(); await page.locator('[data-c="age"]').selectOption('3'); await page.locator(`${D} [data-a="gout"]`).first().click(); await page.locator('[data-a="profilPret"]').click();
  await expect(page.locator('.invite')).toHaveCount(0); await fiche(page, 'activite:xelha'); await expect(page.locator(`${D} .reperes`)).toContainText('à trois'); await expect(page.locator(`${D} .reperes`)).toContainText('À 3 ans'); await propre(page, 'dialog'); expect(envois).toEqual([]);
});
test('carte : un point ouvre un aperçu, la fiche vient ensuite', async ({ page }) => {
  await ouvrir(page, '#carte'); await expect(page.locator('#carte canvas')).toBeVisible({ timeout: 15000 });
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'surcarte'; b.dataset.v = 'resto:arca'; document.body.append(b); b.click(); b.remove(); });
  await expect(page.locator('#apercu')).toContainText('ARCA'); await expect(page.locator(D)).toHaveCount(0); await page.locator('#apercu .ligne').click(); await expect(page.locator(`${D} h2`).first()).toHaveText('ARCA');
});
test('lien partagé : il ouvre la bonne fiche et nettoie l’adresse', async ({ page }) => {
  await page.goto('/?lieu=activite%3Agran-cenote'); await expect(page.locator(`${D} h2`).first()).toHaveText('Gran Cenote'); expect(page.url()).not.toContain('lieu=');
});
test('page de conditions : lisible, avec les règles de Google', async ({ page }) => {
  await page.goto('/confidentialite.html'); await expect(page.locator('h1')).toContainText('vie privée'); await expect(page.locator('a[href*="policies.google.com/privacy"]')).toBeVisible(); await expect(page.locator('a[href*="terms_maps"]')).toBeVisible(); await propre(page);
});
test('taux vieux de plus de 12 h : les prix en dollars US restent affichés', async ({ page }) => {
  await page.route(/data\/taux\.json/, async (r) => { const j = await (await r.fetch()).json(); await r.fulfill({ json: { ...j, maj: '2026-01-01T00:00:00Z' } }); });
  await page.route(/api\.frankfurter\.dev/, (r) => r.fulfill({ json: { base: 'CAD', date: '2026-12-24', rates: { MXN: 13, USD: 0.73 } } }));
  const lu = page.waitForResponse(/frankfurter/); await ouvrir(page); await lu; await page.waitForTimeout(300); await fiche(page, 'activite:xelha'); await expect(page.locator(`${D} .reperes`)).toContainText('$ CA');
});
