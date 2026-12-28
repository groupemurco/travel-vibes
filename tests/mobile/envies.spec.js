import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const agir = (page, a, v) => page.evaluate(([a, v]) => { const b = document.createElement('button'); b.dataset.a = a; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); }, [a, v]);
const D = 'dialog[open]', pret = (page) => page.waitForResponse(/data\/agenda\.json/).then(() => page.waitForTimeout(400));
test('sorties : chaque univers s’ouvre d’un toucher, ses filtres aussi, sans rien déborder', async ({ page }) => {
  const err = await ouvrir(page, '#explorer');
  for (const nom of ['Beach clubs', 'Gastronomie', 'Vie locale', 'Activités', 'Apéros et soirées', 'Petits plaisirs', 'Événements', 'Nouveaux lieux', 'Plages du jour', 'Bien-être']) { await page.locator('main .cartes button', { hasText: nom }).first().click(); await expect(page.locator('main h1')).toHaveText(nom); await propre(page); if (nom !== 'Bien-être') { await page.getByRole('button', { name: 'Explorer' }).first().click(); await expect(page.locator('main h1')).toHaveText('Découvre le Mexique autrement'); } }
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
  await ouvrir(page, '#chercher'); await page.locator('main input[type=search]').fill('pilates'); await page.getByRole('button', { name: 'Tout voir : Yoga et pilates' }).click(); await expect(page.locator('main h1')).toHaveText('Bien-être'); await expect(page.locator('main .puces [aria-pressed=true]')).toContainText(['Yoga et pilates']);
});
test('texte agrandi à 130 % sur un petit écran : rien ne déborde', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await ouvrir(page); await page.addStyleTag({ content: 'html{font-size:130%}' });
  for (const u of ['clubs', 'soir', 'agenda']) { await agir(page, 'raccourci', `activites|u:${u}`); await propre(page); } await agir(page, 'comparer', 'activite:la-zebra|activite:ziggys'); await expect(page.locator(D)).toBeVisible(); await propre(page, 'dialog');
});
