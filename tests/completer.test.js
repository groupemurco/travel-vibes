import test from 'node:test';
import assert from 'node:assert/strict';
import { appliquer, detourne, file, horairesOfficiels, menuOfficiel, photoProuvee } from '../scripts/completer.mjs';
const ld = (o) => `<html><script type="application/ld+json">${JSON.stringify(o)}</script>`, jours = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
test('heures du site officiel : lues seulement si elles sont claires', () => {
  const s = (l) => horairesOfficiels(ld({ '@type': 'Restaurant', openingHoursSpecification: l }));
  assert.equal(s([{ dayOfWeek: jours.slice(1), opens: '08:00', closes: '15:00' }, { dayOfWeek: 'Monday', opens: '00:00', closes: '00:00' }]), 'Mo off; Tu 08:00-15:00; We 08:00-15:00; Th 08:00-15:00; Fr 08:00-15:00; Sa 08:00-15:00; Su 08:00-15:00');
  assert.equal(horairesOfficiels(ld({ openingHours: 'Mo-Su 08:00-22:00' })), 'Mo-Su 08:00-22:00');
  assert.equal(s([{ dayOfWeek: 'Monday', opens: '08:00', closes: '15:00' }]), null, 'un seul jour ne dit rien des autres'); assert.equal(s([{ dayOfWeek: jours, opens: 'midi', closes: '15:00' }]), null);
  assert.equal(horairesOfficiels(ld([{ openingHours: 'Mo-Su 08:00-22:00' }, { openingHours: 'Mo-Su 10:00-20:00' }])), null, 'deux adresses : on ne devine pas'); assert.equal(horairesOfficiels('<p>Ouvert</p>'), null);
});
test('menu officiel : une page du même site, nommée menu', () => {
  assert.equal(menuOfficiel('<a href="/menu/">Menú</a>', 'https://a.mx/'), 'https://a.mx/menu/'); assert.equal(menuOfficiel('<a href="https://autre.mx/menu">Menu</a>', 'https://a.mx/'), null);
  assert.equal(menuOfficiel('<a href="/en-construccion">Menu</a>', 'https://a.mx/'), null); assert.equal(menuOfficiel('<a href="#menu">Menu</a>', 'https://a.mx/'), null); assert.equal(menuOfficiel('<a href="/x">Menu de noël 2019</a>', 'https://a.mx/'), null);
});
test('photo : le nom ET la position, sinon rien', () => {
  const lieu = { nom: 'Sexy Pizza', lat: 20.2122, lon: -87.4589 }, p = { titre: 'Sexy Pizza, Tulum QR.jpg', lat: 20.2123, lon: -87.4589, w: 2000, h: 1500, licence: 'CC BY 2.0', auteur: 'A' };
  assert.ok(photoProuvee(lieu, p)); assert.ok(!photoProuvee(lieu, { ...p, lat: 20.3 }), 'loin'); assert.ok(!photoProuvee(lieu, { ...p, titre: 'Calle de Tulum.jpg' }), 'autre sujet'); assert.ok(!photoProuvee(lieu, { ...p, licence: 'CC BY-NC 2.0' })); assert.ok(!photoProuvee(lieu, { ...p, w: 500, h: 400 })); assert.ok(!photoProuvee({ ...lieu, nom: 'Casa Tulum' }, { ...p, titre: 'Casa Tulum.jpg' }), 'un nom fait de mots courants ne prouve rien');
});
test('site racheté par un site de paris : le lien disparaît ; une donnée écrite à la main reste devant', () => {
  assert.ok(detourne('casino slot online '.repeat(4))); assert.ok(!detourne('<p>À côté du casino</p>'));
  const o = { id: 'x', nom: 'X', lien: 'https://x.mx/', horaires: { v: 'Tous les jours' } }, c = { detournes: { 'resto:x': { u: 'https://x.mx/' } }, lieux: { 'resto:x': { h: { v: 'Mo-Su 08:00-22:00', u: 'https://x.mx/', lu: '2027-02-01' }, menu: { u: 'https://x.mx/menu', lu: '2027-02-01' } } } };
  const r = appliquer(o, 'resto:x', c); assert.equal(r.lien, null); assert.equal(r.horaires.v, 'Tous les jours'); assert.equal(r.table.menus[0].u, 'https://x.mx/menu'); assert.match(appliquer({ ...o, horaires: null }, 'resto:x', c).horaires.v, /8 h à 22 h/);
});
test('file : la base et les fiches les plus trouées d’abord, un essai récent attend', () => {
  const r = (id, region, plus) => ({ id, nom: id, region, lat: 20, lon: -87, ...plus }), base = { galeries: {}, syntheses: {}, commander: {}, fiches: {}, maintenant: Date.parse('2027-02-10') };
  const contenu = { restos: [r('loin', 'Mérida'), r('pres', 'Tulum'), r('complet', 'Tulum', { horaires: {}, enfant: 'oui', photo: {}, table: { menus: [{}], repas: {} } })], activites: [], photosPlages: {} };
  const l = file({ ...base, contenu }).map((x) => x.cle); assert.deepEqual(l, ['resto:pres', 'resto:complet', 'resto:loin']); assert.equal(file({ ...base, contenu, essais: { 'resto:pres': { essai: '2027-02-05' } } }).at(-1).cle, 'resto:pres');
});
test('photos par ville : le nom entier du lieu, pas un mot courant', async () => {
  const { croiser } = await import('../scripts/photos-villes.mjs'), p = [['Panna e Cioccolato (48).jpg', 'Tulum'], ['Calle.jpg', 'Los Aguachiles, Tulum'], ['Azul.jpg', 'mar azul']];
  const r = croiser([{ nom: 'Panna e Cioccolato' }, { nom: 'Los Aguachiles' }, { nom: 'Azul' }, { nom: 'La Mar' }], p); assert.deepEqual(r.map((x) => [x.nom, x.photos.length]), [['Panna e Cioccolato', 1], ['Los Aguachiles', 1]]);
});
