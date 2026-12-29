import { expect } from '@playwright/test';
export async function ouvrir(page, hash = '') {
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|access control|429/.test(m.text())) erreurs.push(m.text()); });
  await page.route(/routing\.openstreetmap\.de/, (r) => r.abort());
  await page.goto(`/${hash}`); await expect(page.locator('.attente, .ouverture')).toHaveCount(0, { timeout: 15000 }); return erreurs;
}
export const fiche = async (page, cle) => { await page.evaluate((c) => { const b = document.createElement('button'); b.dataset.a = 'fiche'; b.dataset.v = c; document.body.append(b); b.click(); b.remove(); }, cle); await expect(page.locator('dialog[open]')).toBeVisible(); };
// Rien ne doit dépasser de l'écran, ni afficher une valeur brute.
export async function propre(page, zone = 'body') {
  const r = await page.evaluate((z) => { const e = document.querySelector(z), l = innerWidth, t = e.innerText, dedans = (n) => { for (let p = n.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowX) && p !== document.body && p.tagName !== 'DIALOG') return true; } return false; };
    return { large: [...e.querySelectorAll('*')].filter((n) => { const b = n.getBoundingClientRect(); return b.width && b.right > l + 1 && !dedans(n); }).slice(0, 3).map((n) => `${n.tagName}.${n.className}`), mots: t.match(/undefined|NaN|\[object|null\b/g) ?? [] }; }, zone);
  expect(r).toEqual({ large: [], mots: [] });
}
