import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const PHOTO = 'public/icons/180.png';
const sansPartage = (page) => page.addInitScript(() => { try { Object.defineProperty(navigator, 'canShare', { value: undefined }); } catch { /* déjà absent */ } });
test('signaler une erreur : la fiche le dit, puis on peut le retirer', async ({ page }) => {
  const err = await ouvrir(page); await fiche(page, 'resto:arca'); await page.locator('dialog .signaler').click(); await page.locator('[data-f="signaler"] .btn').click(); await expect(page.locator('#faute')).toContainText('Coche');
  await page.locator('.choix label', { hasText: 'Le prix' }).click(); await page.locator('[data-f="signaler"] textarea').fill('Le menu a changé.'); await propre(page); await page.locator('[data-f="signaler"] .btn').click();
  await page.getByText('Le garder pour moi').click(); await page.reload(); await expect(page.locator('.ouverture')).toHaveCount(0); await fiche(page, 'resto:arca'); await expect(page.locator('dialog .signale')).toContainText('Le menu a changé.');
  await page.locator('dialog .signale').getByText('Retirer').click(); await expect(page.locator('dialog .signale')).toHaveCount(0); expect(err).toEqual([]);
});
test('un endroit, sa photo, une note et les favoris survivent à un changement de téléphone', async ({ page, browser }) => {
  await sansPartage(page); await page.addInitScript(() => localStorage.getItem('guide.favoris') ?? localStorage.setItem('guide.favoris', JSON.stringify(['resto:arca', 'activite:gran-cenote'])));
  const err = await ouvrir(page, '#plan'); await page.getByText('Ajouter un endroit').click(); await page.locator('[name=nom]').fill('Fruiterie du coin'); await page.locator('[name=c]').selectOption('fruiterie'); await page.locator('#ou').fill('20.2114, -87.4654'); await page.locator('[data-f="endroit"] textarea').fill('Mangues mûres.'); await page.locator('[data-f="endroit"] .btn').click();
  await expect(page.locator('dialog h2, dialog h1').first()).toContainText('Fruiterie du coin'); await page.locator('dialog .carnet input[type=file]').setInputFiles(PHOTO); await expect(page.locator('#avis')).toContainText('Photo ajoutée');
  await page.goto('/#pratique'); const [t] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a="exporter"]').click()]); const f = await t.path();
  const c = await browser.newContext(), p = await c.newPage(); await ouvrir(p, '#pratique'); const [choix] = await Promise.all([p.waitForEvent('filechooser'), p.locator('label', { has: p.locator('[data-c="importer"]') }).click()]); await p.evaluate(() => { const i = document.querySelector('[data-c="importer"]'); i.replaceWith(i.cloneNode()); }); // L'écran se redessine pendant le choix.
  await choix.setFiles({ name: 'sauvegarde.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(f) }); await expect(p.locator('#avis')).toContainText('restaurées', { timeout: 15000 }); // Ordinateur chargé : l’import peut attendre son tour.
  const r = await p.evaluate(() => [JSON.parse(localStorage.getItem('guide.favoris')).sort(), JSON.parse(localStorage.getItem('guide.perso')).map((x) => [x.id, x.nom, x.t])]); expect(r[0]).toEqual(['activite:gran-cenote', 'resto:arca']); expect(r[1][0].slice(1)).toEqual(['Fruiterie du coin', 'Mangues mûres.']);
  await p.reload(); await expect(p.locator('.ouverture')).toHaveCount(0); await fiche(p, `perso:${r[1][0][0]}`); await expect.poll(() => p.locator('dialog .galerie img').evaluateAll((l) => l[0]?.naturalWidth ?? 0)).toBeGreaterThan(50); await c.close(); expect(err).toEqual([]);
});
