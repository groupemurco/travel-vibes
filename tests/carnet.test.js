import test from 'node:test'; import assert from 'node:assert/strict';
import { depot, lirePosition } from '../public/js/carnet.js';
import { E } from '../public/js/etat.js';
import { signaleFerme } from '../public/js/signaler.js';
test('une position se lit depuis deux nombres ou un long lien Google Maps', () => {
  const p = { lat: 20.2114, lon: -87.4654 };
  for (const t of ['20.2114, -87.4654', '(20.2114, -87.4654)', '20.2114 -87.4654', 'https://www.google.com/maps/place/X/@20.5,-87.1,17z/data=!3d20.2114!4d-87.4654', 'https://www.google.com/maps/search/?api=1&query=20.2114%2C-87.4654']) assert.deepEqual(lirePosition(t), p, t);
});
test('une position illisible, lointaine ou un lien court est refusé avec une explication', () => {
  assert.match(lirePosition('https://maps.app.goo.gl/abc').erreur, /lien court/); assert.match(lirePosition('45.5019, -73.5674').erreur, /en dehors/); assert.match(lirePosition('près du marché').erreur, /illisible/); assert.match(lirePosition('').erreur, /illisible/);
});
test('le suivi public n’existe que sur une adresse GitHub Pages', () => {
  assert.equal(depot({ hostname: 'exemple.github.io', pathname: '/guide/' }), 'exemple/guide'); assert.equal(depot({ hostname: 'localhost', pathname: '/' }), null); assert.equal(depot({ hostname: 'exemple.github.io', pathname: '/' }), null);
});
test('seul un lieu signalé fermé sort des suggestions', () => {
  E.signalements = { 'resto:a': { q: ['prix'], t: '' }, 'resto:b': { q: ['ferme'], t: '' } }; assert.deepEqual(['resto:a', 'resto:b', 'resto:c'].map(signaleFerme), [false, true, false]); E.signalements = {};
});
