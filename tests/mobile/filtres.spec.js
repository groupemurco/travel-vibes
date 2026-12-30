import { test, expect } from '@playwright/test';
import { ouvrir, propre } from './outils.js';
const agir = (page, a, v) => page.evaluate(([a, v]) => { const b = document.createElement('button'); b.dataset.a = a; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); }, [a, v]);
test('filtres rapides : un toucher, ils suivent d’une page à l’autre, et s’effacent d’un geste', async ({ page }) => {
  const err = await ouvrir(page, '#activites'), rang = page.getByRole('group', { name: 'Filtres rapides' });
  await expect(rang.getByRole('button')).toHaveText(['Près de moi', 'Ouvert maintenant', 'À moins de 15 minutes', 'Gratuit', 'Avec les enfants', 'Ça vaut le détour', 'Trésors cachés']);
  const avant = await page.locator('main .liste > li').count(); await rang.getByRole('button', { name: 'Avec les enfants' }).click(); await expect(rang.getByRole('button', { name: 'Avec les enfants' })).toHaveAttribute('aria-pressed', 'true'); expect(await page.locator('main .liste > li').count()).toBeLessThanOrEqual(avant);
  await agir(page, 'aller', 'restos'); await expect(page.locator('main h1')).toHaveText('Restaurants'); await expect(rang.getByRole('button', { name: 'Avec les enfants' })).toHaveAttribute('aria-pressed', 'true'); await expect(rang.getByRole('button', { name: 'Gratuit' })).toHaveCount(0);
  await agir(page, 'aller', 'activites'); for (const n of ['Trésors cachés', 'Gratuit', 'Ouvert maintenant', 'Ça vaut le détour']) await rang.getByRole('button', { name: n }).click();
  const effacer = page.locator('main').getByRole('button', { name: 'Effacer les filtres' }).first(); if (await effacer.count()) await effacer.click(); else await agir(page, 'sansfiltre', ''); await expect(rang.locator('[aria-pressed=true]')).toHaveCount(0); await propre(page); expect(err).toEqual([]);
});
test('restaurants : un plat écrit filtre sans fermer le clavier, avec son prix', async ({ page }) => {
  const err = await ouvrir(page, '#restos'), champ = page.getByRole('searchbox', { name: 'Chercher un plat ou une cuisine' });
  await champ.fill('cochinita'); await expect(page.locator('#tables')).toContainText('tables pour « cochinita »'); await expect(champ).toBeFocused(); await expect(page.locator('#tables')).toContainText('Taquería Honorio'); await expect(page.locator('#tables')).toContainText('MXN');
  await champ.fill('fondue savoyarde'); await expect(page.locator('#tables')).toContainText('Aucune table du guide ne sert'); await champ.fill(''); await champ.blur();
  await page.locator('.ouvreur').click(); await page.locator('select[data-k=budget]').selectOption('150'); await page.locator('select[data-k=tri]').selectOption('valeur'); await expect(page.locator('#tables')).toContainText('rapportées au prix'); expect(await page.locator('#tables .liste > li').count()).toBeGreaterThan(1); await propre(page); expect(err).toEqual([]);
});
test('bons plans : offre, jour et source, à côté des événements', async ({ page }) => {
  const err = await ouvrir(page, '#explorer'); await page.locator('main .cartes').getByRole('button', { name: 'Bons plans', exact: true }).click(); await expect(page.locator('main h1')).toHaveText('Bons plans'); await expect(page.locator('main')).toContainText('UMi Beach Club');
  await page.locator('main .liste button.ligne').first().click(); const d = page.locator('dialog[open]'); await expect(d).toContainText('Offre'); await expect(d).toContainText('Source'); await propre(page, 'dialog'); await page.goBack();
  await page.getByRole('button', { name: 'Événements', exact: true }).click(); await expect(page.locator('main h1')).toHaveText('Événements'); await expect(page.locator('main')).not.toContainText('Volley de plage'); expect(err).toEqual([]);
});
test('beach clubs : tous d’un coup d’œil, triés par prix', async ({ page }) => {
  await ouvrir(page); await agir(page, 'raccourci', 'activites|u:clubs'); await page.getByRole('button', { name: 'Comparer les prix' }).click(); const d = page.locator('dialog[open]');
  await d.getByRole('button', { name: 'Moins cher' }).click(); await expect(d.locator('.somme').first()).toHaveText('Sans minimum'); await expect(d).toContainText('tout se consomme'); await expect(d).toContainText('piscine'); await propre(page, 'dialog');
});
test('carte : déplacer, rechercher dans la zone, tout voir', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'pas de WebGL dans le Safari des essais'); const err = await ouvrir(page, '#carte'); await expect(page.locator('#carte canvas')).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(1500); await expect(page.locator('.zone')).toBeHidden();
  await page.mouse.move(200, 500); await page.mouse.down(); await page.mouse.move(150, 460, { steps: 6 }); await page.waitForTimeout(150); await page.mouse.up(); const b = page.getByRole('button', { name: 'Rechercher dans cette zone' }); await expect(b).toBeVisible(); await b.click(); await expect(b).toBeHidden();
  await expect(page.locator('.zoneboite')).toContainText(/\d+ lieux ici/); await page.getByRole('button', { name: 'Tout voir' }).click(); await expect(page.locator('dialog[open]')).toContainText('Dans le guide'); await expect(page.locator('dialog[open]')).toContainText('Placer tout le guide ici'); await page.goBack();
  await page.getByRole('button', { name: 'Fermer la recherche' }).click(); await expect(page.locator('.zoneboite')).toHaveCount(0); expect(err).toEqual([]);
});
