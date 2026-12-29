// La photo d'ouverture : celle que l'accueil choisira avec les données du moment, au point de départ du guide.
// Elle part ainsi avec la page, au lieu d'attendre le code et les données. Une erreur ici garde la photo par défaut.
import fs from 'node:fs/promises';
export const DEFAUT = 'photos/a/clear-blue-water-under-full-palm-trees.webp';
export async function photoDuJour() {
  try {
    const avant = globalThis.fetch; globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(await fs.readFile(new URL(`../public/${u}`, import.meta.url), 'utf8')) });
    await import('../public/js/vues.js'); // En premier : les écrans s'importent l'un l'autre.
    const { chargerBase } = await import('../public/js/donnees.js'), { reindexer } = await import('../public/js/etat.js'), { accueil } = await import('../public/js/accueil.js');
    await chargerBase(); globalThis.fetch = avant; reindexer();
    const src = String(accueil()).match(/<img class="fond[^>]*? src="(photos\/[\w/-]+\.webp)"/)?.[1];
    if (src) { await fs.access(new URL(`../public/${src}`, import.meta.url)); return src; }
  } catch (e) { console.log('photo d’ouverture par défaut :', e.message); }
  return DEFAUT;
}
