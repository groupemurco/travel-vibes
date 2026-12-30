import { test, expect } from '@playwright/test';
import { ouvrir, propre } from './outils.js';
const organiser = async (page) => { await page.locator('#onglets').getByRole('button', { name: 'Planifier' }).click(); await page.getByRole('button', { name: 'Organiser une journée' }).click(); await page.locator('dialog select[data-k="jour"]').selectOption('1'); await expect(page.locator('dialog .etapes .nom-etape').first()).toBeVisible(); };
const presse = (page) => page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copie = t; } } }); });
test('organiser une journée, changer une étape et la garder', async ({ page }) => {
  const err = await ouvrir(page); await organiser(page); await propre(page);
  const noms = () => page.locator('dialog .nom-etape').allInnerTexts(), avant = await noms(); expect(avant.length).toBeGreaterThan(1);
  await page.locator('dialog [data-a="autreEtape"]').first().click(); const apres = await noms(); expect(apres[0]).not.toBe(avant[0]);
  await page.locator('dialog .nom-etape').first().click(); await expect(page.locator('dialog h2, dialog h1').first()).toContainText(apres[0]); await page.goBack(); await expect(page.locator('dialog')).toContainText('Ma journée'); expect(await noms()).toEqual(apres);
  await page.getByRole('button', { name: 'Garder cette journée' }).click(); await expect(page.locator('#avis')).toContainText('ton plan'); await expect(page.locator('#vue')).toContainText(apres[0]); await propre(page); expect(err).toEqual([]);
});
test('l’assistant ouvre la journée demandée', async ({ page }) => {
  await ouvrir(page, '?neuf#assistant'); await page.locator('[data-f="demander"] input').first().fill('Organise ma journée de demain'); await page.keyboard.press('Enter'); await expect(page.locator('dialog[open]')).toContainText('Ma journée'); await expect(page.locator('dialog select[data-k="jour"]')).toHaveValue('1');
});
test('une journée se partage et s’ajoute sur un autre téléphone, avec accord', async ({ page, browser }) => {
  await presse(page); await ouvrir(page); await organiser(page); const nom = await page.locator('dialog .nom-etape').first().innerText();
  await page.getByRole('button', { name: 'Partager', exact: true }).click(); await expect.poll(() => page.evaluate(() => window.copie)).toMatch(/#partage=[\w-]+$/);
  const lien = await page.evaluate(() => window.copie), c = await browser.newContext({ ...test.info().project.use }), autre = await c.newPage(), vus = []; autre.on('request', (r) => vus.push(r.url()));
  await autre.goto(lien); const d = autre.locator('dialog[open]'); await expect(d).toContainText('On t’a envoyé des idées'); await expect(d).toContainText(nom); await propre(autre);
  expect(vus.some((u) => u.includes('partage='))).toBe(false); expect(await autre.evaluate(() => localStorage.getItem('guide.sorties'))).toBeNull(); expect(autre.url()).not.toContain('partage');
  await d.getByRole('button', { name: 'Ajouter à mon guide' }).click(); await expect(autre.locator('#avis')).toContainText('Ajouté'); await expect(autre.locator('#vue')).toContainText(nom); await c.close();
});
test('un lien abîmé le dit simplement', async ({ page }) => { await ouvrir(page, '#partage=zzz'); await expect(page.locator('#avis')).toContainText('incomplet'); await expect(page.locator('dialog[open]')).toHaveCount(0); });
test('noter, corriger et effacer une dépense', async ({ page }) => {
  const err = await ouvrir(page, '#plan'); await page.getByRole('button', { name: 'Noter une dépense' }).click(); await page.fill('[name="montant"]', '1 250,50'); await propre(page); await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.locator('#depenses')).toContainText('MXN'); await page.reload(); await page.locator('#depenses summary').click(); await page.locator('#depenses .ligne').first().click(); await expect(page.locator('[name="montant"]')).toHaveValue('1250.5');
  const b = page.locator('dialog [data-a="effacerDepense"]'); await b.click(); await expect(b).toContainText('encore'); await b.click(); await expect(page.locator('#depenses')).toContainText('Note ce que tu paies'); expect(err).toEqual([]);
});
