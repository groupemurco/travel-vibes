// Les situations d'une première journée sur place : une seule touche depuis l'accueil, une réponse utile à l'heure qu'il est.
import { test, expect } from '@playwright/test'; import { ouvrir, propre } from './outils.js';
const a = async (page, heure, hash) => { await page.clock.install({ time: new Date(`2026-12-29T${heure}:00-05:00`) }); await page.clock.resume(); return ouvrir(page, hash); };
const porte = (page, nom) => page.locator('main .trois').getByRole('button', { name: nom, exact: true }).click(), h1 = (page) => page.locator('main h1');
const demander = async (page, q) => { await page.locator('.loupe').click(); const c = page.locator('main input[type=search]'); await c.fill(q); await c.press('Enter'); return page.locator('.bulle.guide').last(); };
test('une touche depuis l’accueil mène à chaque envie, et le retour revient à l’accueil', async ({ page }) => {
  const err = await a(page, '10:00');
  for (const [n, t] of [['Avec les enfants', 'Avec les enfants'], ['Beach clubs', 'Beach clubs'], ['Restaurants', 'Restaurants'], ['Événements', 'Événements'], ['Fruits et marchés', 'Fruits et marchés'], ['Coucher du soleil', 'Coucher du soleil'], ['Jours de pluie', 'Jours de pluie']]) {
    await porte(page, n); await expect(h1(page)).toHaveText(t); await expect(page.locator('main .carte-l, main .ligne, main .liste > li').first()).toBeVisible(); await propre(page); await page.locator('main').getByRole('button', { name: 'Accueil', exact: true }).click(); await expect(page.locator('main .trois')).toBeVisible();
  }
  expect(err).toEqual([]);
});
test('le soir, l’accueil montre la plage de demain et les tables du souper', async ({ page }) => {
  await a(page, '18:05'); await expect(page.locator('main .jour')).toContainText('Demain'); await expect(page.getByRole('heading', { name: 'Où souper' })).toBeVisible(); await porte(page, 'Restaurants'); await expect(page.locator('main')).toContainText('pour le souper d’abord');
});
test('beach clubs : le prix par adulte se lit avant la description', async ({ page }) => {
  await a(page, '10:00'); await porte(page, 'Beach clubs'); await expect(page.locator('main .li-prix').first()).toHaveText(/Sans minimum|par adulte|Minimum non vérifié/); await page.getByRole('button', { name: 'Comparer les prix' }).click(); await expect(page.locator('dialog[open] .somme').first()).toBeVisible(); await propre(page, 'dialog');
});
test('questions en mots simples : enfant, pluie, coucher de soleil passé, journée à Holbox', async ({ page }) => {
  const err = await a(page, '19:30');
  await expect(await demander(page, 'activité avec un enfant de 2 ans')).toContainText('près de toi'); await expect(await demander(page, 'il pleut, on fait quoi ?')).toContainText('À l’abri');
  await expect(await demander(page, 'un verre au coucher du soleil')).toContainText('Demain, le soleil se couche'); await propre(page);
  await page.locator('.loupe').click(); const c = page.locator('main input[type=search]'); await c.fill('une journée à Holbox'); await c.press('Enter'); await expect(page.locator('dialog[open]')).toContainText('Holbox'); await expect(page.locator('dialog .etapes .nom-etape').first()).toBeVisible(); await propre(page, 'dialog'); expect(err).toEqual([]);
});
