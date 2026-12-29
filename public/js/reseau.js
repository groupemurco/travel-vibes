// Photos selon le réseau. Android dit s'il est sur les données mobiles ; l'iPhone ne le dit pas, alors on choisit à la main.
import { garder } from './donnees.js';
export const MODES = { auto: 'Automatique', legeres: 'Légères', nettes: 'Nettes' };
let mode = garder.lire('photos', 'auto');
export const modePhotos = () => (MODES[mode] ? mode : 'auto');
export const reglerPhotos = (m) => { mode = m; return garder.ecrire('photos', m); };
const r = () => navigator.connection;
export const reseauConnu = () => !!r()?.type;
export const economie = () => (mode === 'legeres' ? true : mode === 'nettes' ? false : !!r() && (r().saveData === true || r().type === 'cellular' || /2g|3g/.test(r().effectiveType ?? '')));
