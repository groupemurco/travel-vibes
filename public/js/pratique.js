// Contenu pratique rédigé et sourcé. Les fruits de mai à décembre viennent d’une liste nationale plus générale.
export const FRUITS = {
  1: { l: ['Papaye', 'Ananas', 'Mandarine', 'Orange', 'Goyave', 'Sapotille (chicozapote)', 'Melon', 'Fraise', 'Banane'], s: 'Profeco, liste de janvier reprise par N+', u: 'https://www.nmas.com.mx/salud/que-frutas-verduras-se-dan-enero-mexico-beneficios-comer-alimentos-temporada/' },
  2: { l: ['Orange', 'Ananas', 'Papaye', 'Goyave', 'Premières mangues'], s: 'adn40, janvier 2026', u: 'https://www.adn40.mx/salud/2026-01-22/frutas-temporada-que-encontraras-en-mercados-enero-febrero/' },
  3: { l: ['Mamey', 'Papaye', 'Melon', 'Orange'], s: 'El Universal, liste de mars', u: 'https://www.eluniversal.com.mx/menu/los-mejores-alimentos-para-comer-en-marzo/' },
  4: { l: ['Mangue', 'Ananas', 'Papaye', 'Mamey', 'Orange'], s: 'Profeco, liste d’avril 2025 reprise par adn40', u: 'https://www.adn40.mx/mexico/2025-04-13/profeco-revela-cuales-son-las-frutas-y-verduras-de-temporada-en-abril-lista-completa' },
  5: { l: ['Mangue', 'Ananas', 'Melon', 'Mamey', 'Papaye', 'Pastèque'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  6: { l: ['Mangue', 'Ananas', 'Mamey', 'Melon', 'Pastèque', 'Figue'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  7: { l: ['Mangue', 'Figue de Barbarie', 'Papaye', 'Ananas', 'Pastèque', 'Figue'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  8: { l: ['Goyave', 'Figue de Barbarie', 'Mangue', 'Papaye', 'Ananas', 'Grenade'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  9: { l: ['Grenade', 'Goyave', 'Figue de Barbarie', 'Papaye', 'Orange', 'Pastèque'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  10: { l: ['Mandarine', 'Goyave', 'Papaye', 'Orange', 'Grenade', 'Pamplemousse'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  11: { l: ['Mandarine', 'Goyave', 'Orange', 'Papaye', 'Lime', 'Fraise'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
  12: { l: ['Mandarine', 'Goyave', 'Chérimole', 'Sapotille (chicozapote)', 'Ananas', 'Papaye'], s: 'Fundación Grupo Azpro, calendrier national', u: 'https://www.ms.fundaciongazpro.org.mx/nutrinotas/frutas-de-temporada-en-mexico/' },
};
// Où faire les courses, ville par ville, d'après des guides locaux ouverts et lus.
export const EPICERIE = {
  Tulum: { l: [
    ['Le marché Ca’axihil', 'Calle Orión Sur, surtout le matin : fruits, légumes, viande, poisson et petites cantines. Garde du comptant.'],
    ['Les plus beaux produits', 'Chedraui est le magasin préféré d’un couple qui les a comparés : fruits frais, boucherie et poissonnerie propres, comptoirs pour manger sur place. La Comer est le plus grand et le plus récent.', ['Atlas Adventured', 'https://atlasadventured.com/guide-to-tulum-restaurants/']],
    ['Les petites fruiteries', 'Souvent le meilleur prix, mais inégales : les fruits attendent dehors, à la chaleur. Vas-y tôt et choisis à l’œil.', ['Atlas Adventured', 'https://atlasadventured.com/guide-to-tulum-restaurants/']],
    ['Fruits surgelés à smoothies', 'La Macarena vend en gros sacs, à bon prix. Le choix est plus limité pour le reste.', ['Atlas Adventured', 'https://atlasadventured.com/guide-to-tulum-restaurants/']],
    ['Pour payer moins', 'Mi Bodega Aurrera est donné comme le moins cher. Súper Akí dépanne pour le sec, mais ses fruits et son poisson ont déçu.', ['Atlas Adventured', 'https://atlasadventured.com/guide-to-tulum-restaurants/']],
    ['Bio et végétal', 'Seedling, rue Orión au centre : jus pressés, produits en vrac, desserts sans gluten. La fiche date de 2023 et le dernier avis de 2024, alors appelle avant : 984 114 6347. Gypsea Market, encore conseillé par de vieux guides, est signalé fermé depuis octobre 2026.', ['HappyCow', 'https://www.happycow.net/reviews/seedling-tulum-103057']],
    ['Marchés du dimanche', 'Le Mercado Maya, le dimanche de 9 h à 16 h : fruits, œufs, viande, tamales et pains des producteurs. L’horaire n’est pas daté : confirme-le avant.', ['Loco Gringo', 'https://www.locogringo.com/local-markets']],
    ['Eau et sacs', 'La cruche de 20 L coûte de 47 à 60 pesos, sans la consigne. Apporte tes sacs : les magasins n’en donnent pas.'],
  ], s: 'Rent a Ren Tulum, guide des supermarchés', u: 'https://rentarentulum.com/guia/supermercados-y-compras-en-tulum/', lu: '2026-12-29' },
  'Playa del Carmen': { l: [
    ['Le DAC', 'Avenue 30 Norte, près de Constituyentes : le grand marché de fruits et légumes frais. Un guide de 2018 le donne ouvert tous les jours, avec une fermeture à 14 h le dimanche.', ['Let’s Retire in Mexico', 'https://www.topmexicorealestate.com/lets-retire-in-mexico/tag/markets/']],
    ['Bio et végétal', 'Farmer’s Market Playa, en face du DAC : légumes bio, noix, farines, fromages végétaux et pain artisanal. Encore recommandé en décembre 2025.', ['HappyCow', 'https://happycow.net/reviews/farmers-market-playa-playa-del-carmen-229752']],
    ['Les supermarchés', 'Chedraui, Walmart, Mega Soriana et Súper Akí ouvrent vers 7 h ou 8 h et ferment vers 22 h ou 23 h, selon une liste de 2021.', ['Ruptura 360', 'https://ruptura360.mx/lado-b/horarios-supermercados-en-playa-del-carmen/']],
  ], lu: '2026-12-29' },
  'Puerto Morelos': { l: [
    ['Le marché hebdomadaire', 'À l’ouest de la place, près de l’église, de 9 h à midi, de la fin novembre à la fin avril : fruits, pains, plats maison. Mercredi et samedi, à confirmer.', ['Loco Gringo', 'https://www.locogringo.com/local-markets']],
    ['Le marché de la jungle', 'Le dimanche de 10 h à 13 h, de décembre à avril, dans la Zona Urbana. Déjeuner maya préparé par des femmes du village et danse vers 11 h 30.', ['Loco Gringo', 'https://www.locogringo.com/local-markets']],
  ], lu: '2026-12-29' },
  Akumal: { l: [
    ['Le marché de fruits', 'Juste après l’arche, à gauche, le mercredi de 9 h à midi, plus petit le samedi. Horaire non daté : confirme-le avant.', ['Loco Gringo', 'https://www.locogringo.com/local-markets']],
    ['Puerto Aventuras', 'Marché de producteurs derrière la marina, à gauche du bureau de poste, mercredi et samedi de 8 h à 16 h, à confirmer.', ['Loco Gringo', 'https://www.locogringo.com/local-markets']],
  ], lu: '2026-12-29' },
  Bacalar: { l: [
    ['Le marché municipal', 'Avenue 9 et calle 28, tous les jours de 7 h 30 à 17 h. Le plus vivant est le matin.'],
    ['Les épiceries', 'Súper Akí, de 7 h à 22 h, accepte les cartes. Willys et Dunosusa dépannent.'],
    ['Les grandes surfaces', 'Aucune à Bacalar : il faut aller à Chetumal, à près de 40 km. Fais tes réserves en chemin.'],
  ], s: 'Conoce Bacalar', u: 'https://conocebacalar.com/directorio/supermercados/', lu: '2026-12-29' },
};
export const LIVRAISON = [
  { nom: 'Rappi', d: 'Épicerie Chedraui et La Comer, pharmacie et restaurants. Page active pour Tulum.', u: 'https://www.rappi.com.mx/tulum/tiendas/marca-chedraui' },
  { nom: 'Uber Eats', d: 'Restaurants, OXXO, 7-Eleven, pharmacies YZA et Chedraui. Page active pour Tulum.', u: 'https://www.ubereats.com/mx-en/city/tulum-qr' },
];
export const TRANSPORT = [
  { nom: 'Taxi', d: 'Rarement avec compteur. Demande le prix avant de monter et garde du comptant.', u: 'https://www.lonelyplanet.com/articles/getting-around-tulum' },
  { nom: 'inDrive, DiDi et Uber', d: 'Les sources se contredisent sur Tulum. The Tulum Times décrit un statut légal flou pour Uber. Vérifie dans l’appli avant de compter dessus.', u: 'https://tulumtimes.com/es/uber-legal-limbo-tulum-ride-hailing' },
  { nom: 'Colectivos', d: 'Petites fourgonnettes le long de la route 307, l’option la moins chère. Aucun siège d’enfant.', u: 'https://www.lonelyplanet.com/articles/getting-around-tulum' },
  { nom: 'Autobus ADO', d: 'Liaisons entre Tulum, Playa del Carmen, Cancún, Bacalar, Valladolid et les aéroports.', u: 'https://www.ado.com.mx/' },
  { nom: 'Tren Maya', d: 'Horaires et billets sur le site officiel.', u: 'https://www.trenmaya.gob.mx/' },
  { nom: 'Traversier Cozumel et Isla Mujeres', d: 'Ultramar et Winjet.', u: 'https://www.ultramarferry.com/' },
  { nom: 'Traversier Holbox', d: 'Départs de Chiquilá. L’auto reste au quai.', u: 'https://holboxferry.com/' },
];
export const PHRASES = [
  ['Avec un enfant', [['Nous avons un jeune enfant.', 'Venimos con un niño pequeño.'], ['À partir de quel âge ?', '¿Desde qué edad?'], ['Avez-vous une chaise haute ?', '¿Tiene una silla alta para niños?'], ['Est-ce que les enfants paient ?', '¿Los niños pagan entrada?'], ['Avez-vous un gilet de flottaison pour enfant ?', '¿Tiene un chaleco salvavidas para niño?'], ['Où est la table à langer ?', '¿Dónde está el cambiador de bebés?'], ['Pas piquant, s’il vous plaît.', 'Sin picante, por favor.'], ['L’eau est-elle profonde ?', '¿Está profunda el agua?']]],
  ['Santé et urgence', [['Aidez-moi, s’il vous plaît !', '¡Ayúdeme, por favor!'], ['J’ai besoin d’un médecin.', 'Necesito un médico.'], ['Y a-t-il un pédiatre ?', '¿Hay un pediatra?'], ['Il ou elle a de la fièvre.', 'Tiene fiebre.'], ['Allergie à…', 'Tiene alergia a…'], ['Il ou elle a vomi.', 'Ha vomitado.'], ['Appelez une ambulance.', 'Llame a una ambulancia.'], ['Où est la pharmacie la plus proche ?', '¿Dónde está la farmacia más cercana?']]],
  ['Au restaurant', [['Une table, s’il vous plaît.', 'Una mesa, por favor.'], ['L’addition, s’il vous plaît.', 'La cuenta, por favor.'], ['Est-ce que l’eau est purifiée ?', '¿Es agua purificada?'], ['Est-ce que la glace est faite d’eau purifiée ?', '¿El hielo es de agua purificada?'], ['Le pourboire est-il inclus ?', '¿Está incluida la propina?']]],
  ['Au marché', [['Combien ça coûte ?', '¿Cuánto cuesta?'], ['Un kilo, s’il vous plaît.', 'Un kilo, por favor.'], ['Est-ce mûr pour aujourd’hui ?', '¿Está maduro para hoy?'], ['Acceptez-vous la carte ?', '¿Aceptan tarjeta?']]],
  ['En route', [['Combien pour aller à… ?', '¿Cuánto cobra para ir a…?'], ['Arrêtez-vous ici, s’il vous plaît.', 'Pare aquí, por favor.'], ['Le plein, s’il vous plaît.', 'Lleno, por favor.'], ['Mon auto est en panne.', 'Se descompuso mi coche.'], ['Y a-t-il beaucoup de sargasses aujourd’hui ?', '¿Hay mucho sargazo hoy?']]],
];
export const FAMILLE = [
  ['Eau et nourriture', 'Boire de l’eau embouteillée ou purifiée, aussi pour le brossage de dents. Rincer les fruits à l’eau purifiée et les peler.', 'https://voyage.gc.ca/destinations/mexique'],
  ['Chaleur', 'Sortir tôt, faire la sieste au frais, puis ressortir vers 16 h. Offrir de l’eau souvent.', null],
  ['Baignade', 'Rester à portée de bras. Un drapeau rouge ou noir veut dire : ne pas se baigner. Un cénote a souvent des bords profonds dès l’échelle.', 'https://voyage.gc.ca/destinations/mexique'],
  ['Cénotes et récif', 'Ne pas mettre de crème solaire avant d’entrer dans un cénote : la douche est souvent obligatoire. Préférer un vêtement anti-UV.', null],
  ['Moustiques', 'Couvrir bras et jambes à la tombée du jour et utiliser un chasse-moustiques adapté à l’âge de l’enfant. Demander conseil au pharmacien.', 'https://voyage.gc.ca/destinations/mexique'],
  ['Siège d’auto', 'Apporter le vôtre : les taxis et les colectivos n’en ont généralement pas.', null],
  ['Décalage', 'Valladolid, Chichén Itzá et Ek Balam sont une heure plus tôt que Tulum. Vérifier avant une réservation.', null],
];
export const LISTE_BASE = {
  'Sac de plage': ['Vêtement anti-UV et chapeau', 'Crème solaire minérale', 'Couches de baignade', 'Gilet de flottaison pour enfant', 'Souliers d’eau', 'Serviettes', 'Eau et collations', 'Parasol ou tente d’ombre', 'Vêtements de rechange', 'Comptant en pesos'],
  'Sac de sortie': ['Couches et lingettes', 'Porte-bébé', 'Chasse-moustiques', 'Eau', 'Chapeaux', 'Pièces d’identité', 'Trousse de premiers soins', 'Jouet calme pour la route'],
};
