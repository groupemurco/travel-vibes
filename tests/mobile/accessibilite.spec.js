import { test, expect } from '@playwright/test';
import { fiche, ouvrir } from './outils.js';
// Contrôle sans bibliothèque : noms, tailles sous le doigt, contrastes, titres, identifiants.
const audit = (z) => {
  const racine = document.querySelector(z), vu = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden'; }, d = (e) => `${e.tagName}.${e.className} « ${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)} »`;
  const nom = (e) => (e.getAttribute('aria-label') || e.innerText || e.labels?.[0]?.innerText || e.getAttribute('title') || '').trim(), pb = [];
  for (const e of racine.querySelectorAll('button, a[href], input, select, textarea, summary')) {
    if (!vu(e) || e.closest('details:not([open]) > :not(summary)')) continue; if (!nom(e)) pb.push(`sans nom : ${d(e)}`);
    const r = e.getBoundingClientRect(), enLigne = e.closest('p, li, figcaption, dd, .refs, label') && !e.matches('button'); if (!enLigne && (r.height < 43.5 || r.width < 43.5)) pb.push(`trop petit ${Math.round(r.width)}×${Math.round(r.height)} : ${d(e)}`);
  }
  for (const e of racine.querySelectorAll('img')) if (!e.hasAttribute('alt')) pb.push(`image sans alt : ${e.src}`);
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), double = ids.filter((x, i) => ids.indexOf(x) !== i); if (double.length) pb.push(`identifiants doubles : ${double}`);
  const t = [...racine.querySelectorAll('h1,h2,h3,h4')].filter((e) => e.closest('details:not([open])') === null).map((e) => +e.tagName[1]); t.forEach((n, i) => { if (i && n > t[i - 1] + 1) pb.push(`titre h${n} après h${t[i - 1]}`); });
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, rgb = (s) => s.match(/[\d.]+/g).map(Number);
  for (const e of racine.querySelectorAll('*')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !vu(e) || e.closest('.galerie, .une, .affiche, .vue, .vignette, #carte, option, .notejour, .plage, [disabled], noscript')) continue;
    let f = null; for (let p = e; p && !f; p = p.parentElement) { const s = getComputedStyle(p), b = rgb(s.backgroundColor); if (s.backgroundImage !== 'none') break; if ((b[3] ?? 1) > 0.99) f = b; } if (!f) continue;
    const s = getComputedStyle(e), a = lum(rgb(s.color).slice(0, 3)), b = lum(f.slice(0, 3)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), gros = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700); if (k < (gros ? 3 : 4.5)) pb.push(`contraste ${k.toFixed(2)} : ${d(e)}`);
  }
  return [...new Set(pb)];
};
for (const e of ['', '#explorer', '#destination', '#plages', '#activites', '#restos', '#commerces', '#plan', '#pratique', '#chercher']) test(`accès ${e || 'accueil'}`, async ({ page }) => { await ouvrir(page, e); await page.waitForTimeout(900); expect(await page.evaluate(audit, 'body')).toEqual([]); });
for (const c of ['resto:hartwood', 'resto:mestixa', 'activite:gran-cenote', 'plage:akumal', 'activite:la-zebra']) test(`accès fiche ${c}`, async ({ page }) => { await ouvrir(page); await fiche(page, c); await page.waitForTimeout(400); expect(await page.evaluate(audit, 'dialog')).toEqual([]); });
test('mouvement réduit : aucune animation', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await ouvrir(page); await fiche(page, 'resto:arca'); expect(await page.locator('dialog').evaluate((d) => getComputedStyle(d).animationName)).toBe('none'); });
