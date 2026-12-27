// Une vraie mise à jour, avec le vrai service worker : l'application change, les données personnelles restent.
import { test, expect } from '@playwright/test'; import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fiche } from './outils.js';
test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright ne simule pas les service workers avec WebKit');
test.use({ serviceWorkers: 'allow' });
let dir, srv; const PORT = 4186, URL_ = `http://localhost:${PORT}/`;
test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maj-')); fs.cpSync('public', dir, { recursive: true });
  srv = spawn(process.execPath, ['scripts/serveur.mjs', String(PORT), dir]); await new Promise((r) => srv.stdout.once('data', r));
});
test.afterAll(() => { srv?.kill(); if (dir) fs.rmSync(dir, { recursive: true, force: true }); });
test('favoris, profil et notes survivent à une nouvelle version et à un lieu qui change de numéro', async ({ page }) => {
  test.setTimeout(90_000);
  const lieux = path.join(dir, 'data/lieux.json'), L = JSON.parse(fs.readFileSync(lieux)), a = L.lieux.find((l) => l.c === 'marche'), b = L.lieux.find((l) => l.c === 'boulangerie');
  await page.goto(URL_); await expect(page.locator('.attente')).toHaveCount(0);
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForFunction(() => caches.open('donnees').then((c) => c.match('data/lieux.json')).then(Boolean)); await page.reload();
  await page.evaluate(() => { localStorage.setItem('guide.temoin', '1'); });
  for (const l of [a, b]) { await expect(async () => { await fiche(page, `lieu:${l.i}`); }).toPass({ timeout: 20_000 }); await page.locator('dialog [data-a=favori]').click(); await page.locator('dialog .fermer').first().click(); }
  const avant = await page.evaluate(() => JSON.parse(localStorage.getItem('guide.favoris'))); expect(avant).toHaveLength(2);

  // Le service hébergé publie : nouveau code, un lieu renuméroté, un lieu disparu.
  L.lieux = L.lieux.filter((l) => l.i !== b.i).map((l) => (l.i === a.i ? { ...l, i: 'n999999999999' } : l)); fs.writeFileSync(lieux, JSON.stringify(L));
  fs.appendFileSync(path.join(dir, 'js/appareil.js'), '\nwindow.NOUVELLE = true;\n'); execFileSync(process.execPath, ['scripts/version.mjs', dir]);
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
  const ouvrir = page.getByRole('button', { name: 'Ouvrir', exact: true }); await expect(ouvrir).toBeVisible({ timeout: 30_000 });
  await ouvrir.click(); await page.waitForFunction(() => window.NOUVELLE === true); await expect(page.locator('.attente')).toHaveCount(0);

  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('guide.favoris'))), { timeout: 20_000 }).toEqual(['lieu:n999999999999', `lieu:${b.i}`]);
  expect(await page.evaluate(() => localStorage.getItem('guide.temoin'))).toBe('1');
  await page.evaluate(() => { location.hash = 'plan'; });
  const fav = page.locator('section', { has: page.getByRole('heading', { name: 'Favoris', exact: true }) }); await expect(fav.locator('li')).toHaveCount(2);
  await fiche(page, `lieu:${b.i}`); await expect(page.locator('dialog')).toContainText('Ce lieu n’est plus dans les données du guide');

  // Et sans réseau, tout est encore là.
  await page.context().setOffline(true); await page.reload(); await expect(page.locator('.attente')).toHaveCount(0); await expect(fav.locator('li')).toHaveCount(2);
});
