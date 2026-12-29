// Vitesse sur un téléphone moyen : processeur bridé 4 fois, réseau 4G lente. Trois essais, médiane.
// usage : node scripts/mesurer.mjs [adresse]     (sans adresse : le dossier public/, servi sur un port libre)
import { spawn } from 'node:child_process'; import { chromium, devices } from '@playwright/test';
const port = 4200 + process.pid % 700, adresse = process.argv[2] ?? `http://localhost:${port}/`, local = !process.argv[2]; // Un port à part : un vieux serveur oublié ferait mesurer une ancienne version.
const serveur = local && spawn(process.execPath, ['scripts/serveur.mjs', `${port}`], { stdio: 'ignore' }); if (local) await new Promise((r) => setTimeout(r, 800));
const nav = await chromium.launch(), mediane = (l) => l.sort((a, b) => a - b)[l.length >> 1], essais = [];
try {
  for (let i = 0; i < 3; i++) {
    const c = await nav.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p); let octets = 0, n = 0;
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    cdp.on('Network.loadingFinished', (e) => { octets += e.encodedDataLength; n++; });
    await p.addInitScript(() => { window.__m = { lcp: 0, cls: 0, tbt: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { __m.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) __m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { __m.tbt += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true }); });
    await p.goto(adresse, { waitUntil: 'commit' }); await p.locator('main h1').first().waitFor(); await p.waitForTimeout(9000);
    essais.push(await p.evaluate(() => ({ ...__m, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0 })).then((m) => ({ ...m, ko: octets / 1024, n }))); await c.close();
  }
} finally { await nav.close(); if (serveur) serveur.kill(); }
const m = (k) => mediane(essais.map((e) => e[k]));
console.log(`Premier affichage ${(m('fcp') / 1000).toFixed(2)} s (but 1,8)\nImage principale  ${(m('lcp') / 1000).toFixed(2)} s (but 2,5)\nDécalages         ${m('cls').toFixed(3)} (but 0,1)\nBlocages          ${Math.round(m('tbt'))} ms (but 200)\nTransfert         ${Math.round(m('ko'))} Ko en ${m('n')} requêtes`);
