import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const agir = (page, a, v) => page.evaluate(([a, v]) => { const b = document.createElement('button'); b.dataset.a = a; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); }, [a, v]);
const D = 'dialog[open]', pret = (page) => page.waitForResponse(/data\/agenda\.json/).then(() => page.waitForTimeout(400));
test('sorties : chaque univers s’ouvre d’un toucher, ses filtres aussi, sans rien déborder', async ({ page }) => {
  const err = await ouvrir(page, '#explorer');
  for (const nom of ['Avec les enfants', 'Beach clubs', 'Ateliers', 'Activités gratuites', 'Jours de pluie', 'Restaurants', 'Vie locale', 'Activités', 'Apéros et soirées', 'Petits plaisirs', 'Événements', 'Nouveaux lieux', 'Plages du jour', 'Bien-être']) { await page.locator('main .cartes').getByRole('button', { name: nom, exact: true }).first().click(); await expect(page.locator('main h1')).toHaveText(nom === 'Bien-être' ? 'Bien-être et sport' : nom); await propre(page); if (nom !== 'Bien-être') { await page.getByRole('button', { name: 'Explorer' }).first().click(); await expect(page.locator('main h1')).toHaveText('Découvre le Mexique autrement'); } }
  await page.locator('main .puces button', { hasText: 'Massages et spas' }).click(); await expect(page.locator('main')).toContainText('Quinto Elemento'); await expect(page.locator('main')).not.toContainText('Jungle Gym');
  await page.reload(); await expect(page.locator('main h1')).toBeVisible(); expect(err).toEqual([]);
});
test('beach clubs : prix engagé, ce qui revient, note expliquée', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'activite:la-zebra'); const d = page.locator(D);
  await expect(d.locator('.club')).toContainText('Ce que tu engages'); await expect(d.locator('.club')).toContainText('Ce qui revient'); await expect(d.locator('.club')).toContainText('Elle ne vient d’aucun site d’avis'); await propre(page, 'dialog');
});
test('comparer : trois au plus, retirer, et le retour ferme', async ({ page }) => {
  const err = await ouvrir(page); await agir(page, 'comparer', 'activite:la-zebra|activite:ziggys|activite:gitano-plage'); const d = page.locator(D);
  await expect(d.locator('h2, h1').first()).toHaveText('Comparer'); await expect(d.getByRole('button', { name: /Retirer/ })).toHaveCount(3); await expect(d).toContainText('Rapport qualité-prix'); await propre(page, 'dialog');
  await d.getByRole('button', { name: /Retirer/ }).first().click(); await expect(d.getByRole('button', { name: /Retirer/ })).toHaveCount(2); await expect(d.locator('.compa')).not.toContainText('La Zebra'); await page.goBack(); await expect(page.locator(D)).toHaveCount(0); expect(err).toEqual([]);
});
test('en chemin : des arrêts même sans réseau routier, et Google Maps les reçoit', async ({ page }) => {
  const err = await ouvrir(page); await agir(page, 'cheminNom', 'Bacalar'); const d = page.locator(D);
  await expect(d).toContainText('En chemin vers Bacalar'); const b = d.getByRole('button', { name: /Ajouter/ }).first(); await expect(b).toBeVisible(); await b.click();
  await expect(d.locator('a[href*="google.com/maps/dir"]')).toHaveAttribute('href', /waypoints=/); await propre(page, 'dialog');
  await d.getByRole('button', { name: 'Se baigner' }).click(); await expect(d).toContainText('En chemin vers Bacalar'); expect(err).toEqual([]);
});
test('en chemin : ouvrir une fiche puis revenir ne perd rien', async ({ page }) => {
  await ouvrir(page); await agir(page, 'cheminNom', 'Bacalar'); const d = page.locator(D); await d.getByRole('button', { name: /Ajouter/ }).first().click(); await fiche(page, 'activite:muyil'); await expect(d).toContainText('Muyil'); await page.waitForTimeout(600); await expect(d).not.toContainText('En chemin vers Bacalar');
});
test('événements : source, doute affiché et ajout au plan', async ({ page }) => {
  const la = pret(page); await ouvrir(page); await la; const id = await page.evaluate(async () => { const e = await (await fetch('data/evenements.json')).json(); return e.liste.filter((x) => x.au > '2027-04-01').at(-1)?.id ?? e.hebdo[0].id; }); await agir(page, 'evenement', id); const d = page.locator(D);
  await expect(d.locator('a[href^="https"]').first()).toBeVisible(); await propre(page, 'dialog'); await d.getByRole('button', { name: 'Planifier' }).click(); await expect(d.locator('input[name="titre"], input[name="date"]').first()).toBeVisible();
});
test('questions du quotidien : réponse, cartes et comparaison', async ({ page }) => {
  const err = await ouvrir(page); await agir(page, 'question', 'Quel beach club a le meilleur rapport qualité-prix aujourd’hui ?'); await expect(page.locator('main')).toContainText('calculé par le guide'); await page.getByRole('button', { name: 'Comparer côte à côte' }).click(); await expect(page.locator(D)).toContainText('Comparer'); await page.goBack();
  await agir(page, 'question', 'Où prendre un verre au coucher du soleil ?'); await expect(page.locator('main')).toContainText('le soleil se couche'); await propre(page); expect(err).toEqual([]);
});
test('recherche : un mot du quotidien mène à la bonne liste', async ({ page }) => {
  await ouvrir(page, '#chercher'); await page.locator('main input[type=search]').fill('pilates'); await page.getByRole('button', { name: 'Tout voir : Yoga et pilates' }).click(); await expect(page.locator('main h1')).toHaveText('Bien-être et sport'); await expect(page.locator('main .puces [aria-pressed=true]')).toContainText(['Yoga et pilates']);
});
test('texte agrandi à 130 % sur un petit écran : rien ne déborde', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await ouvrir(page); await page.addStyleTag({ content: 'html{font-size:130%}' });
  for (const u of ['clubs', 'soir', 'agenda', 'enfants', 'moment']) { await agir(page, 'raccourci', `activites|u:${u}`); await propre(page); } await agir(page, 'comparer', 'activite:la-zebra|activite:ziggys'); await expect(page.locator(D)).toBeVisible(); await propre(page, 'dialog');
});
test('une heure ou deux : le temps choisi est respecté, d’Explorer à la fiche', async ({ page }) => {
  const err = await ouvrir(page, '#explorer'); await page.getByRole('button', { name: 'Deux heures' }).click(); await expect(page.locator('main .puces [aria-pressed=true]').first()).toBeVisible(); await expect(page.locator('main .carte-l, main .ligne').first()).toBeVisible(); await propre(page);
  await page.locator('main .puces button', { hasText: 'Une heure' }).first().click(); await expect(page.locator('main .puces [aria-pressed=true]').first()).toHaveText('Une heure'); await propre(page); expect(err).toEqual([]);
});
test('enfants : un besoin coché ne garde que ce qui est prouvé, et la fiche avoue le reste', async ({ page }) => {
  const err = await ouvrir(page); await agir(page, 'raccourci', 'activites|u:enfants'); const lignes = page.locator('main .carte-l'); await expect(lignes.first()).toBeVisible(); await page.waitForTimeout(600);
  await page.locator('.ouvreur').click(); await page.locator('.affiner').getByRole('button', { name: 'Toilettes' }).click(); await expect(page.locator('main')).toContainText('n’est pas vérifié est masqué'); await propre(page);
  await fiche(page, 'activite:animaya'); await expect(page.locator(D)).toContainText('Avec un tout-petit'); await expect(page.locator(D)).toContainText('Non vérifié'); await propre(page, 'dialog'); expect(err).toEqual([]);
});
test('calendrier : aujourd’hui, le mois et des dates choisies', async ({ page }) => {
  const la = pret(page), err = await ouvrir(page); await la; await agir(page, 'raccourci', 'activites|u:agenda');
  for (const n of ['Aujourd’hui', 'Demain', 'Cette fin de semaine', 'Ce mois-ci']) { const b = page.locator('main .puces').getByRole('button', { name: n, exact: true }); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true'); await propre(page); }
  await page.locator('main .puces').getByRole('button', { name: /dates/i }).click(); await expect(page.locator('main input[type=date]')).toHaveCount(2); await propre(page); expect(err).toEqual([]);
});
test('couverture : le guide dit ce qui lui manque', async ({ page }) => {
  const err = await ouvrir(page, '#pratique'); const s = page.locator('#couverture'); await expect(s).toBeVisible(); await expect(s.locator('summary').first()).toHaveText('Prochaines fiches à compléter'); await s.locator('summary').last().click(); await expect(s.locator('meter')).toHaveCount(26); await propre(page); expect(err).toEqual([]);
});
test('un toucher n’est jamais perdu, même si les données arrivent pendant que le doigt appuie', async ({ page }) => {
  await page.route('**/data/agenda.json', async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue(); }); await ouvrir(page, '#explorer');
  await page.waitForTimeout(500); const z = await page.evaluate(() => { addEventListener('pointerdown', (e) => { window.__vise = e.target; }, true); const r = document.querySelector('main .cartes button').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2); await page.mouse.down(); await page.waitForTimeout(2600);
  expect(await page.evaluate(() => window.__vise.isConnected)).toBe(true); await page.mouse.up(); await expect(page.locator('main h1')).toHaveText('Avec les enfants');
});
