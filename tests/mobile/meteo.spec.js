import { test, expect } from '@playwright/test';
import { fiche, ouvrir } from './outils.js';
// Météo simulée ici seulement, pour vérifier ce que l'application dit quand la vraie tarde, refuse ou répond.
const reponse = (u, mer) => { const q = new URL(u).searchParams, n = q.get('latitude').split(',').length, t = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(Date.now() + i * 864e5)), l = (v) => t.map(() => v);
  return Array.from({ length: n }, () => (mer ? { current: { sea_surface_temperature: 27.4 }, daily: { time: t, wave_height_max: l(0.4) } } : { daily: { time: t, weather_code: l(1), temperature_2m_max: l(28), temperature_2m_min: l(22), precipitation_probability_max: l(10), wind_speed_10m_max: l(12), wind_gusts_10m_max: l(20), uv_index_max: l(7) } })); };
const simuler = async (page, avant) => { await page.route(/api\.open-meteo\.com/, async (r) => { const u = r.request().url(); if (u.includes('hourly')) return r.abort(); if (await avant?.(r)) return; return r.fulfill({ json: reponse(u, u.includes('marine-api')) }); }); };
const note = 'dialog[open] .notejour';
test.use({ serviceWorkers: 'block' });
test('météo : la fiche ouverte trop tôt se complète seule', async ({ page }) => {
  let ouvre; const porte = new Promise((r) => { ouvre = r; }); await simuler(page, async () => { await porte; });
  await page.route('**/data/meteo.json', (r) => r.fulfill({ status: 404, body: '' }));
  await ouvrir(page); await fiche(page, 'plage:akumal'); await expect(page.locator(note)).toContainText('Prévisions en chargement'); ouvre();
  await expect(page.locator(note)).toContainText('sur 100'); await expect(page.locator('dialog[open]')).toContainText('27,4');
});
test('météo : un refus est dit clairement, sans note inventée', async ({ page }) => {
  await simuler(page, async (r) => { await r.fulfill({ status: 429, body: '' }); return true; });
  await page.route('**/data/meteo.json', (r) => r.fulfill({ status: 404, body: '' }));
  await ouvrir(page); await fiche(page, 'plage:akumal'); await expect(page.locator(note)).toContainText('La météo ne répond pas'); await expect(page.locator(`${note} strong`)).toHaveText('?');
});
test('météo : une plage lointaine demande sa prévision', async ({ page }) => {
  await simuler(page); await ouvrir(page); await page.waitForTimeout(600);
  const loin = await page.evaluate(async () => (await (await fetch('data/plages.json')).json()).plages.find((p) => p.region === 'Progreso' || p.lon < -89)?.id); expect(loin).toBeTruthy();
  await fiche(page, `plage:${loin}`); await expect(page.locator(note)).toContainText('sur 100');
});
test('météo : réseau limité, la copie hébergée prend le relais avec sa vraie date', async ({ page }) => {
  await simuler(page, async (r) => { await r.fulfill({ status: 429, body: '' }); return true; }); const maj = new Date(Date.now() - 5 * 36e5).toISOString();
  await page.route('**/data/meteo.json', (r) => { const j = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(Date.now() + i * 864e5), { code: 1, tmax: 28, tmin: 22, pluie: 10, vent: 12, rafales: 20, uv: 7, vague: 0.4 }])); return r.fulfill({ json: { maj, points: { akumal: { recu: maj, eau: 27.4, jours: j }, 'r:Tulum': { recu: maj, jours: j } } } }); });
  await ouvrir(page); await fiche(page, 'plage:akumal'); await expect(page.locator(note)).toContainText('sur 100'); await page.locator('dialog .fermer').first().click();
  await page.evaluate(() => { location.hash = 'pratique'; }); await expect(page.locator('#etat')).toContainText('copie de secours'); await expect(page.locator('#etat')).toContainText('il y a 5 h');
});
test('météo : la copie datée s’affiche sans attendre, puis la prévision fraîche la remplace', async ({ page }) => {
  let ouvre; const porte = new Promise((r) => { ouvre = r; }); await simuler(page, async () => { await porte; }); const maj = new Date(Date.now() - 5 * 36e5).toISOString();
  await page.route('**/data/meteo.json', (r) => { const j = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cancun' }).format(Date.now() + i * 864e5), { code: 1, tmax: 28, tmin: 22, pluie: 10, vent: 12, rafales: 20, uv: 7, vague: 0.4 }])); return r.fulfill({ json: { maj, points: { akumal: { recu: maj, eau: 25.1, jours: j } } } }); });
  await ouvrir(page); await fiche(page, 'plage:akumal'); await expect(page.locator('dialog[open]')).toContainText('25,1'); ouvre();
  await expect(page.locator('dialog[open]')).toContainText('27,4');
});
