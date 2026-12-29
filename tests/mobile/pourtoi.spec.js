import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const lire = (page, k) => page.evaluate((c) => JSON.parse(localStorage.getItem(`guide.${c}`)), k);
test('l’humeur change les idées, et chaque idée s’explique', async ({ page }) => {
  const err = await ouvrir(page), bloc = page.locator('#idees-toi'), noms = () => bloc.locator('.tuile h3').allInnerTexts(); await expect(bloc.locator('.tuile').first()).toBeVisible(); const avant = await noms();
  await bloc.getByText('Bien-être').click(); await expect(bloc.locator('[aria-pressed=true]')).toHaveText('Bien-être'); expect(await noms()).not.toEqual(avant); for (const t of await bloc.locator('.tuile .tx').all()) await expect(t.locator('p').first()).not.toBeEmpty();
  await propre(page); await bloc.getByText('Bien-être').click(); await expect(bloc.locator('[aria-pressed=true]')).toHaveCount(0); expect(err).toEqual([]);
});
test('surprends-moi propose, explique, puis change', async ({ page }) => {
  const err = await ouvrir(page); await page.locator('#idees-toi [data-a=surprise]').click(); const nom = page.locator('dialog .surprise h2'); await expect(nom).toBeVisible(); await expect(page.locator('dialog .pourquoi')).toContainText('Pourquoi ici'); await propre(page, 'dialog'); const un = await nom.innerText();
  await page.locator('dialog [data-a=surprise]').click(); await expect(nom).not.toHaveText(un); await page.locator('dialog').getByText('Voir la fiche').click(); await expect(page.locator('dialog .sommaire, dialog .trajet').first()).toBeVisible(); expect(err).toEqual([]);
});
test('déjà visité, les étoiles, puis le classement', async ({ page }) => {
  const err = await ouvrir(page); await fiche(page, 'activite:cenote-azul'); await page.locator('dialog [data-a=visite]').click(); await expect(page.locator('dialog [data-a=visite]')).toHaveAttribute('aria-pressed', 'true'); await page.locator('dialog .etoiles button').nth(4).click(); await expect(page.locator('#avis')).toContainText('plus d’endroits de ce genre');
  expect((await lire(page, 'notes'))['activite:cenote-azul'].q).toBe(5); await page.goto('/#pourtoi'); await page.reload(); await expect(page.locator('.podium h3').first()).toHaveText('Cenote Azul'); await expect(page.locator('#appris')).toContainText('Tu as aimé Cenote Azul'); await propre(page); expect(err).toEqual([]);
});
test('pas pour moi : le lieu part, on peut annuler ou le remettre plus tard', async ({ page }) => {
  const err = await ouvrir(page); await fiche(page, 'resto:arca'); await page.locator('dialog [data-a=masquer]').click(); await expect(page.locator('dialog[open]')).toHaveCount(0); expect(await lire(page, 'masques')).toHaveProperty(['resto:arca']); await page.locator('#avis button').click(); await expect.poll(() => lire(page, 'masques')).toEqual({});
  await fiche(page, 'resto:arca'); await page.locator('dialog [data-a=masquer]').click(); await expect(page.locator('dialog[open]')).toHaveCount(0); await page.goto('/#pourtoi'); await page.reload(); await page.locator('#masques button').click(); await expect(page.locator('#masques')).toHaveCount(0); expect(err).toEqual([]);
});
test('tes plats préférés trouvent des tables', async ({ page }) => {
  const err = await ouvrir(page, '#pourtoi'), z = page.locator('#plats'); await z.getByText('Ceviche', { exact: true }).click(); await expect(z.locator('.tuile').first()).toContainText(/ceviche/i); await z.locator('input').fill('Aguachile'); await z.getByText('Ajouter').click(); await expect(z.locator('[aria-pressed=true]')).toHaveCount(2); await propre(page); expect((await lire(page, 'profil')).plats).toEqual(['Ceviche', 'Aguachile']); expect(err).toEqual([]);
});
test.describe('rappel du matin', () => {
  test.use({ serviceWorkers: 'allow', permissions: ['geolocation', 'notifications'] });
  test('l’avis suit la région, une seule fois, le matin seulement', async ({ page, context }, info) => {
    test.skip(info.project.name !== 'android', 'Safari ne réveille pas une application fermée'); await ouvrir(page); const sw = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    await sw.evaluate(() => { self.avis = []; self.registration.showNotification = async (t, o) => { self.avis.push([t, o.body, o.data]); }; }); // Le navigateur de test refuse d'afficher : on retient l'avis.
    const essai = (h) => sw.evaluate(async (heure) => { const { jours } = await (await fetch('data/matin.json')).json(), t = Date.parse(`${Object.keys(jours)[0]}T${heure}:00:00-05:00`); await matin(t); return self.avis; }, h); // eslint-disable-line no-undef
    expect(await essai('08')).toEqual([]); await sw.evaluate(async () => (await caches.open('donnees')).put('local/rappel.json', new Response(JSON.stringify({ region: 'Tulum' })))); expect(await essai('20')).toEqual([]); const l = await essai('08'); expect(l).toHaveLength(1); expect(l[0][0]).toMatch(/mer|plage|journée/i); expect(l[0][1]).toBeTruthy(); expect(await essai('09')).toHaveLength(1);
    expect(await sw.evaluate(async () => (await (await (await caches.open('donnees')).match('local/rappel.json')).json()).vu)).toBeTruthy();
  });
});
