import { test, expect } from '@playwright/test';
import { fiche, ouvrir, propre } from './outils.js';
const HIER = new Date(Date.now() - 864e5).toISOString();
test('fraîcheur : l’accueil dit l’âge des données et mène à leur état', async ({ page }) => {
  await ouvrir(page); const b = page.locator('.fraicheur'); await expect(b).toContainText(/mise à jour/i); await b.click();
  await expect(page.locator('#etat')).toBeInViewport(); await expect(page.locator('#etat .sante').first()).toBeVisible(); await propre(page, '#etat');
});
test('panne : une source tombée et un arrêt complet se voient', async ({ page }) => {
  let statut = null; await page.route(/data\/statut\.json/, async (r) => { const j = await (await r.fetch()).json(); for (const s of Object.values(j)) Object.assign(s, statut(s)); await r.fulfill({ json: j }); });
  const frais = new Date().toISOString(); statut = () => ({ ok: false, essai: frais, reussite: HIER, echecs: 4 }); await ouvrir(page); await expect(page.locator('.fraicheur .sante')).not.toHaveClass(/bon/);
  const vieux = new Date(Date.now() - 6 * 864e5).toISOString(); statut = () => ({ ok: true, essai: vieux, reussite: vieux }); await page.reload(); await expect(page.locator('.fraicheur .sante')).toHaveClass(/arret/);
});
test('presse : titres en français, lien vers l’article, traduction de secours', async ({ page }) => {
  await page.route(/data\/nouvelles\.json/, (r) => r.fulfill({ json: { articles: [{ titre: 'Llega el sargazo', media: 'diario.mx', url: 'https://diario.mx/a', date: HIER, direct: true, fr: 'Les sargasses arrivent' }, { titre: 'Playa limpia', media: 'otro.mx', url: 'https://otro.mx/b', date: HIER, direct: true, fr: null }] } }));
  await page.route(/api\.mymemory/, (r) => r.fulfill({ json: { responseStatus: 200, responseData: { translatedText: 'Plage propre' }, matches: [] } }));
  await ouvrir(page, '#plages'); await expect(page.locator('.presse a').first()).toHaveText(/Les sargasses arrivent/); await expect(page.locator('.presse a').first()).toHaveAttribute('href', /translate\.google\.com.*diario\.mx/); await expect(page.locator('.presse')).toContainText('Plage propre'); await expect(page.locator('.presse')).not.toContainText('Llega el sargazo');
});
test('installation : les étapes correspondent au téléphone', async ({ page }, info) => {
  await ouvrir(page, '#pratique'); await expect(page.locator('#installer')).toContainText(info.project.name === 'iphone' ? 'Partager' : 'trois points');
});
test('Google : coûts visibles sans clé, compteur et plafond partagé avec une clé', async ({ page }) => {
  await ouvrir(page, '#pratique'); await expect(page.locator('#google')).toContainText('Désactivé'); for (const x of await page.locator('#google summary').all()) await x.click(); await expect(page.locator('.tarifs tbody tr')).toHaveCount(3); await propre(page, '#google');
  await page.evaluate(() => { const j = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date()); localStorage.setItem('guide.google', JSON.stringify({ cle: 'cle-factice-pour-essai-seulement-000', mois: j.slice(0, 7), n: 1900, f: 1700, r: 200, jour: j, nj: 12, passe: { '2026-11': 840 } })); });
  await page.reload(); const g = page.locator('#google'); await expect(g.locator('.conso')).toContainText(/1.900.*2.300/s); await expect(g).toContainText('Rien ne devient payant'); await expect(g.locator('.total b')).toHaveText('0 $'); await expect(g).toContainText('12 sur 75'); await g.locator('.conso summary').click(); await propre(page, '#google'); expect((await g.locator('.conso .petit').boundingBox()).width).toBeGreaterThan(250);
  await page.locator('[data-c="googleTel"]').selectOption('4'); await expect(g).toContainText('Plafond atteint'); await fiche(page, 'resto:arca'); await expect(page.locator('dialog .google')).toContainText('Limite de sécurité atteinte'); await expect(page.locator('dialog .google button')).toHaveCount(0);
});
test('fiche enrichie : prix, sources et avertissement de fermeture', async ({ page }) => {
  await ouvrir(page); await fiche(page, 'resto:le-chique'); await expect(page.locator('dialog[open]')).toContainText(/3.900/); await propre(page, 'dialog');
});
test('fermeture possible : la fiche prévient avant le trajet', async ({ page }) => { await ouvrir(page); await fiche(page, 'resto:frailes'); await expect(page.locator('dialog[open]')).toContainText('peut-être fermée'); });
test.describe('hors ligne', () => {
  test.use({ serviceWorkers: 'allow' });
  test('le guide se rouvre sans réseau', async ({ page, context }, info) => {
    test.skip(info.project.name === 'iphone', 'WebKit de Playwright ne simule pas le service worker hors ligne.');
    await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => { for (const n of await caches.keys()) if ((await (await caches.open(n)).keys()).some((r) => r.url.endsWith('contenu.json'))) return true; return false; });
    await context.setOffline(true); await page.reload(); await expect(page.locator('.attente')).toHaveCount(0); await page.goto('/#restos'); await expect(page.locator('main')).toContainText(/Restaurants|tables|Michelin/i);
  });
});
