// Trois captures pour la fenêtre d'installation d'Android. Profil vierge : rien de personnel n'y figure.
import { chromium } from '@playwright/test'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
const srv = spawn(process.execPath, ['scripts/serveur.mjs', '4191']); await new Promise((r) => srv.stdout.once('data', r)); fs.mkdirSync('public/apercus', { recursive: true });
const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA', timezoneId: 'America/Cancun', serviceWorkers: 'block' });
await Promise.all(['accueil', 'plages', 'restos'].map(async (n) => { const p = await c.newPage(); await p.goto(`http://localhost:4191/#${n}`); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3000); await p.screenshot({ path: `public/apercus/${n}.jpg`, quality: 72, type: 'jpeg' }); }));
await b.close(); srv.kill();
