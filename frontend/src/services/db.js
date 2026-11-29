// =============================================================================
// src/services/db.js
// =============================================================================
// BASE DE DONNÉES LOCALE CENTRALISÉE (PERSISTANCE LOCALSTORAGE)
//
// OBJECTIF ET FONCTIONNEMENT :
// - Ce module émule une base de données relationnelle persistée dans le LocalStorage
//   du navigateur sous la clé "AGY_CAR_RENTAL_DB_V2".
// - Il fournit un jeu complet de données initiales (seed) réalistes comprenant :
//     • 3 utilisateurs avec rôles distincts (Administrateur, Gestionnaire, Employé)
//     • 6 catégories officielles de véhicules (Économique, Berline, SUV, etc.)
//     • 8 véhicules avec immatriculation, kilométrage, tarifs et statuts variés
//     • 4 clients avec pièces d'identité et permis de conduire
//     • 3 réservations prévisionnelles
//     • 3 contrats de location effectifs avec montants et compteurs
//     • 3 encaissements financiers
//     • 4 dépenses d'exploitation (carburant, assurance, révisions)
//     • 4 fournisseurs officiels (garages, assureurs, pièces)
//     • 5 entrées dans le journal d'activité infalsifiable
//
// COMMENT MODIFIER OU RÉINITIALISER :
// - Pour ajouter de nouvelles valeurs par défaut : éditez l'objet `INITIAL_DATA` ci-dessous.
// - Pour forcer une réinitialisation en cours d'exécution : exécutez
//   `localStorage.removeItem("AGY_CAR_RENTAL_DB_V2")` dans la console puis rafraîchissez.
// =============================================================================

const STORAGE_KEY = "AGY_CAR_RENTAL_DB_V2";

const INITIAL_DATA = {
  users: [
    {
      id: "usr-1",
      fullname: "M. Administrateur Général",
      username: "admin",
      email: "admin@autoloc.com",
      role: "ADMINISTRATEUR", // ADMINISTRATEUR, GESTIONNAIRE, EMPLOYE
      active: true,
      createdAt: "2026-01-10T08:00:00Z",
    },
    {
      id: "usr-2",
      fullname: "Sophie Delorme",
      username: "sophie.d",
      email: "sophie@autoloc.com",
      role: "GESTIONNAIRE",
      active: true,
      createdAt: "2026-01-15T09:30:00Z",
    },
    {
      id: "usr-3",
      fullname: "Marc Antoine",
      username: "marc.a",
      email: "marc@autoloc.com",
      role: "EMPLOYE",
      active: true,
      createdAt: "2026-02-01T10:00:00Z",
    },
  ],
  categories: [
    {
      id: "cat-1",
      name: "Économique",
      description: "Véhicules compacts à faible consommation, idéals pour la ville.",
      basePrice: 35,
    },
    {
      id: "cat-2",
      name: "Berline",
      description: "Confort routier supérieur pour longs trajets et déplacements professionnels.",
      basePrice: 65,
    },
    {
      id: "cat-3",
      name: "SUV",
      description: "Spacieux, tout-terrain et sécurité maximale pour la famille.",
      basePrice: 90,
    },
    {
      id: "cat-4",
      name: "Pick-up",
      description: "Puissance de charge robuste pour chantiers et transports de matériel.",
      basePrice: 110,
    },
    {
      id: "cat-5",
      name: "Minibus",
      description: "Transport de groupe 9 à 15 places assises avec climatisation renforcée.",
      basePrice: 140,
    },
    {
      id: "cat-6",
      name: "Véhicule de luxe",
      description: "Prestige, finitions haut de gamme et motorisation d'élite.",
      basePrice: 220,
    },
  ],
  vehicles: [
    // -------------------------------------------------------------------------
    // VÉHICULES SEED — imageUrl est vide ("") par défaut dans les données initiales.
    // L'employé devra uploader une photo lors de l'ajout via le formulaire.
    // La photo sera convertie en base64 et stockée dans le LocalStorage.
    // -------------------------------------------------------------------------
    {
      id: "veh-1",
      brand: "Peugeot",
      model: "208 PureTech",
      plateNumber: "AA-208-XX",
      year: 2023,
      color: "Blanc Nacré",
      fuelType: "Essence",       // Essence, Diesel, Hybride, Electrique
      seatCount: 5,
      categoryId: "cat-1",
      dailyRate: 38,             // Tarif en USD ($)
      mileage: 18200,
      condition: "Excellent",    // Excellent, Bon, Moyen, En révision
      status: "DISPONIBLE",      // DISPONIBLE, LOUE, EN_MAINTENANCE, RESERVE
      imageUrl: "",              // Photo vide par défaut — à uploader via le formulaire
    },
    {
      id: "veh-2",
      brand: "Mercedes-Benz",
      model: "Classe C 220d",
      plateNumber: "MB-777-LK",
      year: 2024,
      color: "Noir Obsidienne",
      fuelType: "Diesel",
      seatCount: 5,
      categoryId: "cat-2",
      dailyRate: 85,
      mileage: 12400,
      condition: "Excellent",
      status: "LOUE",
      imageUrl: "",
    },
    {
      id: "veh-3",
      brand: "Toyota",
      model: "RAV4 Hybride AWD",
      plateNumber: "TY-450-JP",
      year: 2023,
      color: "Gris Titane",
      fuelType: "Hybride",
      seatCount: 5,
      categoryId: "cat-3",
      dailyRate: 95,
      mileage: 34100,
      condition: "Bon",
      status: "DISPONIBLE",
      imageUrl: "",
    },
    {
      id: "veh-4",
      brand: "Ford",
      model: "Ranger Double Cabine",
      plateNumber: "FR-980-TG",
      year: 2022,
      color: "Gris Anthracite",
      fuelType: "Diesel",
      seatCount: 5,
      categoryId: "cat-4",
      dailyRate: 115,
      mileage: 48900,
      condition: "Bon",
      status: "LOUE",
      imageUrl: "",
    },
    {
      id: "veh-5",
      brand: "Porsche",
      model: "Taycan 4S",
      plateNumber: "PO-911-EV",
      year: 2024,
      color: "Blanc Pur & Carbone",
      fuelType: "Electrique",
      seatCount: 4,
      categoryId: "cat-6",
      dailyRate: 260,
      mileage: 6300,
      condition: "Excellent",
      status: "DISPONIBLE",
      imageUrl: "",
    },
    {
      id: "veh-6",
      brand: "Renault",
      model: "Trafic Grand Confort",
      plateNumber: "RN-303-TR",
      year: 2021,
      color: "Blanc Glacier",
      fuelType: "Diesel",
      seatCount: 9,
      categoryId: "cat-5",
      dailyRate: 145,
      mileage: 72000,
      condition: "Moyen",
      status: "EN_MAINTENANCE",
      imageUrl: "",
    },
    {
      id: "veh-7",
      brand: "Tesla",
      model: "Model Y Performance",
      plateNumber: "TS-888-YY",
      year: 2024,
      color: "Noir Cosmique",
      fuelType: "Electrique",
      seatCount: 5,
      categoryId: "cat-3",
      dailyRate: 120,
      mileage: 14500,
      condition: "Excellent",
      status: "RESERVE",
      imageUrl: "",
    },
    {
      id: "veh-8",
      brand: "Audi",
      model: "A6 Avant S-Line",
      plateNumber: "AU-606-SL",
      year: 2023,
      color: "Gris Daytona",
      fuelType: "Hybride",
      seatCount: 5,
      categoryId: "cat-2",
      dailyRate: 98,
      mileage: 26800,
      condition: "Excellent",
      status: "DISPONIBLE",
      imageUrl: "",
    },
  ],
  clients: [
    {
      id: "cli-1",
      firstName: "Jean-Yves",
      lastName: "Dumas",
      address: "14 Rue du Général de Gaulle, 75008 Paris",
      phone: "+33 6 12 34 56 78",
      email: "jy.dumas@pro-logistics.fr",
      idNumber: "CNI-9874561230",
      driverLicenseNumber: "PERM-75489621A",
      registeredAt: "2026-01-12",
    },
    {
      id: "cli-2",
      firstName: "Claire",
      lastName: "Lambert",
      address: "88 Avenue des Fleurs, 69002 Lyon",
      phone: "+33 6 45 78 96 12",
      email: "c.lambert@techgroup.io",
      idNumber: "PASSPORT-FRA-9921",
      driverLicenseNumber: "PERM-36521487B",
      registeredAt: "2026-01-20",
    },
    {
      id: "cli-3",
      firstName: "Alexandre",
      lastName: "Bernadotte",
      address: "25 Boulevard de l'Innovation, 31000 Toulouse",
      phone: "+509 3368 2047",
      email: "bernadotte.events@ujeph.edu",
      idNumber: "CNI-4521879632",
      driverLicenseNumber: "PERM-12458963C",
      registeredAt: "2026-02-02",
    },
    {
      id: "cli-4",
      firstName: "Nathalie",
      lastName: "Vidal",
      address: "3 Allée des Chênes, 33000 Bordeaux",
      phone: "+33 6 98 12 45 67",
      email: "n.vidal@vidal-consulting.com",
      idNumber: "PASSPORT-FRA-5541",
      driverLicenseNumber: "PERM-98523614D",
      registeredAt: "2026-02-14",
    },
  ],
  reservations: [
    {
      id: "res-1",
      clientId: "cli-4",
      vehicleId: "veh-7",
      startDate: "2026-11-15",
      endDate: "2026-11-20",
      dailyRate: 120,
      estimatedTotal: 600,
      status: "CONFIRMEE", // EN_ATTENTE, CONFIRMEE, ANNULEE, CONVERTIE
      createdAt: "2026-11-10T11:20:00Z",
    },
    {
      id: "res-2",
      clientId: "cli-3",
      vehicleId: "veh-5",
      startDate: "2026-11-18",
      endDate: "2026-11-22",
      dailyRate: 260,
      estimatedTotal: 1040,
      status: "EN_ATTENTE",
      createdAt: "2026-11-11T14:45:00Z",
    },
    {
      id: "res-3",
      clientId: "cli-1",
      vehicleId: "veh-2",
      startDate: "2026-11-05",
      endDate: "2026-11-12",
      dailyRate: 85,
      estimatedTotal: 595,
      status: "CONVERTIE",
      createdAt: "2026-11-01T09:15:00Z",
    },
  ],
  rentals: [
    {
      id: "ren-1",
      reservationId: "res-3",
      clientId: "cli-1",
      vehicleId: "veh-2",
      startDate: "2026-11-05",
      expectedEndDate: "2026-11-13",
      actualEndDate: null,
      startMileage: 12400,
      endMileage: null,
      dailyRate: 85,
      durationDays: 8,
      totalAmount: 680,
      paidAmount: 680,
      status: "EN_COURS", // EN_COURS, TERMINEE, EN_RETARD
      createdAt: "2026-11-05T09:00:00Z",
      recordedBy: "Sophie Delorme",
    },
    {
      id: "ren-2",
      reservationId: null,
      clientId: "cli-2",
      vehicleId: "veh-4",
      startDate: "2026-11-08",
      expectedEndDate: "2026-11-14",
      actualEndDate: null,
      startMileage: 48900,
      endMileage: null,
      dailyRate: 115,
      durationDays: 6,
      totalAmount: 690,
      paidAmount: 400,
      status: "EN_COURS",
      createdAt: "2026-11-08T10:30:00Z",
      recordedBy: "Marc Antoine",
    },
    {
      id: "ren-3",
      reservationId: null,
      clientId: "cli-3",
      vehicleId: "veh-1",
      startDate: "2026-10-15",
      expectedEndDate: "2026-10-22",
      actualEndDate: "2026-10-22",
      startMileage: 17500,
      endMileage: 18200,
      dailyRate: 38,
      durationDays: 7,
      totalAmount: 266,
      paidAmount: 266,
      status: "TERMINEE",
      createdAt: "2026-10-15T08:30:00Z",
      recordedBy: "Sophie Delorme",
    },
  ],
  payments: [
    {
      id: "pay-1",
      rentalId: "ren-1",
      amount: 680,
      paymentMethod: "Carte bancaire", // Especes, Carte bancaire, Virement bancaire, Autre
      paymentDate: "2026-11-05T09:15:00Z",
      reference: "CB-REC-99412",
      notes: "Paiement intégral réglé au retrait du véhicule",
    },
    {
      id: "pay-2",
      rentalId: "ren-2",
      amount: 400,
      paymentMethod: "Virement bancaire",
      paymentDate: "2026-11-08T10:45:00Z",
      reference: "VIR-PRO-55410",
      notes: "Acompte initial de 400€ - solde de 290€ à régler au retour",
    },
    {
      id: "pay-3",
      rentalId: "ren-3",
      amount: 266,
      paymentMethod: "Espèces",
      paymentDate: "2026-10-15T08:40:00Z",
      reference: "ESP-88710",
      notes: "Règlement en espèces au guichet",
    },
  ],
  expenses: [
    {
      id: "exp-1",
      vehicleId: "veh-6",
      supplierId: "sup-1",
      category: "Entretien des véhicules", // Entretien, Carburant, Réparation, Assurance, Frais administratifs, Autre
      amount: 420,
      date: "2026-11-02",
      description: "Changement courroie et disques de frein avant",
    },
    {
      id: "exp-2",
      vehicleId: "veh-3",
      supplierId: "sup-2",
      category: "Achat de carburant",
      amount: 85,
      date: "2026-11-04",
      description: "Plein de courtoisie et additif d'injection",
    },
    {
      id: "exp-3",
      vehicleId: null,
      supplierId: "sup-3",
      category: "Assurance",
      amount: 1250,
      date: "2026-11-01",
      description: "Prime trimestrielle flotte multirisque complète",
    },
    {
      id: "exp-4",
      vehicleId: "veh-4",
      supplierId: "sup-1",
      category: "Réparation",
      amount: 310,
      date: "2026-10-28",
      description: "Remplacement optique arrière gauche fêlé",
    },
  ],
  suppliers: [
    {
      id: "sup-1",
      name: "Garage Moderne & Carrosserie",
      serviceType: "Garages automobiles / Entretien",
      contactPerson: "Paul Mercier",
      phone: "+33 1 45 88 77 66",
      email: "contact@garagemoderne.fr",
      address: "12 Avenue de l'Industrie, 93200 Saint-Denis",
    },
    {
      id: "sup-2",
      name: "TotalEnergies Station Pro",
      serviceType: "Stations-service / Carburant",
      contactPerson: "Service Flotte Pro",
      phone: "+33 1 55 44 33 22",
      email: "flotte@totalenergies-pro.fr",
      address: "RN 10, Sortie 4, 78180 Montigny",
    },
    {
      id: "sup-3",
      name: "Allianz Flotte Pro Assurances",
      serviceType: "Compagnies d'assurance",
      contactPerson: "Isabelle Moreau",
      phone: "+33 1 40 22 11 00",
      email: "imoreau@allianz-courtiers.fr",
      address: "1 Cours Michelet, 92800 La Défense",
    },
    {
      id: "sup-4",
      name: "Euro Pièces Automobiles",
      serviceType: "Fournisseurs de pièces détachées",
      contactPerson: "Karim Saïdi",
      phone: "+33 1 48 99 22 11",
      email: "commandes@europiecesauto.com",
      address: "ZAC des Vignes, 94000 Créteil",
    },
  ],
  activityLogs: [
    {
      id: "log-1",
      user: "Sophie Delorme",
      action: "Création d'une location",
      details: "Location #ren-2 créée pour Claire Lambert (Ford Ranger FR-980-TG)",
      timestamp: "2026-11-08T10:30:00Z",
    },
    {
      id: "log-2",
      user: "M. Administrateur Général",
      action: "Enregistrement d'un véhicule",
      details: "Ajout du véhicule Tesla Model Y (TS-888-YY) dans la flotte",
      timestamp: "2026-11-09T14:15:00Z",
    },
    {
      id: "log-3",
      user: "Marc Antoine",
      action: "Enregistrement d'un paiement",
      details: "Encaissement de 400.00 € par Virement pour la location #ren-2",
      timestamp: "2026-11-08T10:45:00Z",
    },
    {
      id: "log-4",
      user: "Sophie Delorme",
      action: "Réservation confirmée",
      details: "Réservation #res-1 confirmée pour Nathalie Vidal",
      timestamp: "2026-11-10T11:20:00Z",
    },
    {
      id: "log-5",
      user: "M. Administrateur Général",
      action: "Connexion à l'application",
      details: "Connexion réussie depuis le terminal sécurisé",
      timestamp: "2026-11-12T08:00:00Z",
    },
  ],
};

// Lecture / Écriture persistante
export function getDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATA));
      return JSON.parse(JSON.stringify(INITIAL_DATA));
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn("Storage reading error, using memory fallback", err);
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }
}

export function saveDb(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Storage saving error", err);
  }
}

// Enregistrement d'audit (Module 3.13)
export function logActivity(user, action, details) {
  const db = getDb();
  const newLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    user: user?.fullname || user?.username || "Système",
    action,
    details,
    timestamp: new Date().toISOString(),
  };
  db.activityLogs = [newLog, ...(db.activityLogs || [])].slice(0, 100);
  saveDb(db);
}
