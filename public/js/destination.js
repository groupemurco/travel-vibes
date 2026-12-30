// Tout ce qui est propre à la destination : le reste du code n'a pas à la connaître. Une autre destination commence par remplacer ce fichier et les données.
export const DESTINATION = {
  id: 'riviera-maya', nom: 'Riviera Maya et Yucatán', fuseau: 'America/Cancun', decalage: '-05:00',
  depart: { nom: 'Tulum', lat: 20.2114, lon: -87.4654 },
  // Quartiers qu'on nomme en parlant : nom, comment il s'écrit, centre approximatif, et ce que le guide avoue ne pas savoir.
  quartiers: [['Aldea Zama', /aldea\s*zam/, 20.1996, -87.4628], ['La Veleta', /veleta/, 20.2015, -87.477], ['La Veleta', /region\s*(15|quinze)/, 20.2015, -87.477, 'Aucune source lue ne décrit une table de Region 15. Les plus proches documentées sont à La Veleta.'], ['Centro', /tulum centro|centro de tulum|centre[- ]ville/, 20.2114, -87.4654], ['Zone hôtelière', /zone hoteliere|plage de tulum/, 20.15, -87.456]],
  etats: ['Quintana Roo', 'Yucatán', 'Campeche'],
  regions: [
    ['Tulum', 20.21, -87.46], ['Akumal', 20.395, -87.315], ['Playa del Carmen', 20.63, -87.075], ['Puerto Morelos', 20.848, -86.878],
    ['Cancún', 21.15, -86.83], ['Isla Mujeres', 21.235, -86.735], ['Cozumel', 20.50, -86.945], ['Holbox', 21.524, -87.378],
    ['Bacalar', 18.678, -88.392], ['Mahahual', 18.7157, -87.7077], ['Chetumal', 18.503, -88.305], ['Felipe Carrillo Puerto', 19.579, -88.045],
    ['Valladolid', 20.69, -88.20, 'Yucatán'], ['Mérida', 20.967, -89.624, 'Yucatán'], ['Progreso', 21.283, -89.664, 'Yucatán'], ['Izamal', 20.932, -89.018, 'Yucatán'],
    ['Uxmal', 20.36, -89.771, 'Yucatán'], ['Celestún', 20.859, -90.40, 'Yucatán'], ['Sisal', 21.165, -90.031, 'Yucatán'], ['Río Lagartos', 21.597, -88.158, 'Yucatán'], ['El Cuyo', 21.516, -87.678, 'Yucatán'],
    ['Campeche', 19.845, -90.537, 'Campeche'], ['Champotón', 19.348, -90.723, 'Campeche'], ['Isla Aguada', 18.785, -91.49, 'Campeche'], ['Ciudad del Carmen', 18.637, -91.825, 'Campeche'], ['Calakmul', 18.507, -89.394, 'Campeche'],
  ],
  // Îles sans pont : nom, sud, nord, ouest, est. On n'y va qu'en bateau.
  sansAuto: ['Holbox'], // Rues sans autos : on y va à pied ou en voiturette.
  iles: [['Cozumel', 20.25, 20.62, -87.04, -86.7], ['Isla Mujeres', 21.19, 21.275, -86.765, 0], ['Holbox', 21.47, 90, -87.46, -87.1]],
  // Où l'on laisse l'auto avant de prendre le bateau (OpenStreetMap).
  quais: { Cozumel: ['Playa del Carmen', 20.62093, -87.07497], Holbox: ['Chiquilá', 21.4278, -87.3393], 'Isla Mujeres': ['Puerto Juárez, à Cancún', 21.18374, -86.80695] },
  // Limite ouest du Quintana Roo (OpenStreetMap, simplifiée) : à l'est, l'heure de Cancún ; à l'ouest, une heure plus tôt.
  limite: { ouest: 'America/Merida', points: [[21.6, -87.54], [21, -87.53], [20.65, -87.74], [20.28, -88.14], [20.25, -88.41], [20.19, -88.52], [20.09, -88.69], [19.88, -88.83], [19.7, -89.05], [19.64, -89.19], [19.42, -89.15], [18.39, -89.12], [17.8, -89.15]] },
  // Jours de fermeture connus (0 = dimanche). Vérifiés le 26 décembre 2026.
  ferme: { 'bacalar-bateau': [3], chankanaab: [0], 'cozumel-puntasur': [0] },
};
