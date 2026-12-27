// Preuve d'une mise à jour réelle, sur le site publié, comme un téléphone où l'application est déjà installée.
// 1) node scripts/maj-en-ligne.mjs preparer <url> <dossier du profil>   2) publier   3) node scripts/maj-en-ligne.mjs verifier <url> <dossier du profil>
import { chromium, devices } from '@playwright/test'; import fs from 'node:fs'; import path from 'node:path';
const [mode, base, dossier] = process.argv.slice(2), temoin = path.join(dossier, 'temoin.json');
const c = await chromium.launchPersistentContext(dossier, { ...devices['Pixel 7'], locale: 'fr-CA', timezoneId: 'America/Cancun' }), p = c.pages()[0] ?? await c.newPage();
const perso = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^guide\.(favoris|vus|profil|notes|sorties|souvenirs|temoin)/.test(k))));
const coque = () => p.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('coque-')).join());
const ouvrir = (cle) => p.evaluate((v) => { const b = document.createElement('button'); b.dataset.a = 'fiche'; b.dataset.v = v; document.body.append(b); b.click(); b.remove(); }, cle);
try {
  await p.goto(base); await p.locator('main h1').first().waitFor(); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  if (mode === 'preparer') {
    await p.evaluate(() => localStorage.setItem('guide.temoin', '1'));
    for (const cle of ['resto:arca', 'plage:akumal', 'activite:xelha']) { await ouvrir(cle); await p.locator('dialog[open] [data-a=favori]').first().click(); await p.locator('dialog .fermer').first().click(); await p.locator('dialog[open]').waitFor({ state: 'detached' }); }
    const t = { coque: await coque(), perso: await perso() }; fs.writeFileSync(temoin, JSON.stringify(t)); console.log('Version', t.coque, '; favoris', t.perso['guide.favoris']);
  } else {
    const t = JSON.parse(fs.readFileSync(temoin)); await p.waitForFunction(async (a) => { const k = (await caches.keys()).filter((x) => x.startsWith('coque-')); return k.length === 1 && k[0] !== a; }, t.coque, { timeout: 45000, polling: 500 });
    const b = p.getByRole('button', { name: 'Ouvrir', exact: true }); const propose = await b.waitFor({ timeout: 10000 }).then(() => true, () => false); if (propose) await b.click(); else await p.reload(); await p.locator('main h1').first().waitFor();
    const n = await perso(), garde = ['guide.favoris', 'guide.temoin', 'guide.profil'].every((k) => t.perso[k] === n[k]);
    await c.setOffline(true); await p.reload(); const horsLigne = await p.locator('main h1').first().waitFor({ timeout: 15000 }).then(() => true, () => false); await c.setOffline(false);
    console.log(`${t.coque} -> ${await coque()}\nBouton « Ouvrir » proposé : ${propose}\nFavoris et préférences gardés : ${garde} ${n['guide.favoris']}\nOuverture hors ligne après la mise à jour : ${horsLigne}`); process.exitCode = garde && horsLigne ? 0 : 1;
  }
} finally { await c.close(); }
