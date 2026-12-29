import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const cles = ['resto:arca', 'resto:kisin', 'activite:coba', 'activite:holbox-traversier', 'plage:playa-paraiso'];
test('chaque fiche : voir l’établissement et préparer le trajet sont deux boutons distincts', async ({ page }) => {
  const err = await ouvrir(page);
  for (const k of cles) {
    await fiche(page, k); const b = page.locator('dialog .placer'); await b.locator('summary').click(); const bas = page.locator('dialog .barre'); await expect(bas.getByRole('link', { name: 'Voir sur Google Maps' })).toHaveAttribute('href', /maps\.google\.com\/\?cid=\d+$|google\.com\/maps\/search\/\?api=1&query=-?\d+\.\d+%2C-?\d+\.\d+$/); await expect(bas.getByRole('link', { name: 'Itinéraire' })).toHaveAttribute('href', /google\.com\/maps\/dir\/\?api=1&destination=(?!.*dir_action)/); await expect(page.locator('dialog a[href*="dir_action"]')).toHaveCount(0);
    await expect(b.getByRole('link', { name: 'Waze' })).toHaveAttribute('href', /waze\.com\/ul\?(ll|q)=(?!.*navigate)/); await propre(page); await page.locator('dialog [data-a="fermer"]').first().click(); await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  expect(err).toEqual([]);
});
test('la position se copie pour le GPS de l’auto', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copie = t; } } }));
  await ouvrir(page); await fiche(page, 'resto:arca'); await page.getByText('Ouvrir avec un autre GPS').click(); await page.getByRole('button', { name: 'Copier la position' }).click(); await expect(page.locator('#avis')).toContainText('Copié');
  expect(await page.evaluate(() => window.copie)).toMatch(/^20\.\d{5}, -87\.\d{5}$/);
});
