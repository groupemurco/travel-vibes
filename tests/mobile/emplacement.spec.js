import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const cles = ['resto:arca', 'resto:kisin', 'activite:coba', 'activite:holbox-traversier', 'plage:playa-paraiso'];
test('chaque genre de fiche se met sur le GPS', async ({ page }) => {
  const err = await ouvrir(page);
  for (const k of cles) {
    await fiche(page, k); const b = page.locator('dialog .placer'); await expect(b.getByRole('link', { name: 'Lancer Google Maps' })).toHaveAttribute('href', /google\.com\/maps\/dir\/\?api=1&destination=.+&travelmode=driving&dir_action=navigate/);
    await expect(b.getByRole('link', { name: 'Waze' })).toHaveAttribute('href', /waze\.com\/ul\?(ll|q)=.+navigate=yes/); await propre(page); await page.locator('dialog [data-a="fermer"]').first().click(); await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  expect(err).toEqual([]);
});
test('la position se copie pour le GPS de l’auto', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copie = t; } } }));
  await ouvrir(page); await fiche(page, 'resto:arca'); await page.getByRole('button', { name: 'Copier la position' }).click(); await expect(page.locator('#avis')).toContainText('Copié');
  expect(await page.evaluate(() => window.copie)).toMatch(/^20\.\d{5}, -87\.\d{5}$/);
});
