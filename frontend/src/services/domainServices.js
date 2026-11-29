// =============================================================================
// src/services/domainServices.js
// =============================================================================
// COUCHE DE SERVICES MÉTIER (DOMAIN SERVICES LAYER)
//
// OBJECTIF D'ARCHITECTURE :
// - Isole les composants graphiques React des détails d'implémentation de l'API.
// - Fournit une interface standardisée et typée pour toutes les opérations CRUD
//   de l'application (Create, Read, Update, Delete).
// - S'inspire directement du motif de conception du projet de référence :
//   chaque page appelle ces fonctions simplifiées (ex: getVehicles, createRental).
// - Si vous branchez plus tard un véritable backend REST ou GraphQL en Node.js,
//   Spring Boot ou Laravel, il vous suffira de modifier l'adaptateur api.js
//   sans toucher aux composants React !
// =============================================================================

import api from "./api";

// -----------------------------------------------------------------------------
// MODULE 3.3 : GESTION DES UTILISATEURS & ACCÈS (RBAC)
// -----------------------------------------------------------------------------
// Permet à l'administrateur de gérer les comptes, rôles et statuts d'activation.
export const getUsers = () => api.users.getAll();
export const createUser = (data) => api.users.create(data);
export const updateUser = (id, data) => api.users.update(id, data);
export const deleteUser = (id) => api.users.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.4 : GESTION DU FICHIER CLIENTS
// -----------------------------------------------------------------------------
// Mémorise les coordonnées, numéro de permis, pièce d'identité et historique.
export const getClients = () => api.clients.getAll();
export const createClient = (data) => api.clients.create(data);
export const updateClient = (id, data) => api.clients.update(id, data);
export const deleteClient = (id) => api.clients.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.5 : GESTION DU PARC DE VÉHICULES
// -----------------------------------------------------------------------------
// Administre la flotte automobile, immatriculations, kilométrage et statuts.
export const getVehicles = () => api.vehicles.getAll();
export const createVehicle = (data) => api.vehicles.create(data);
export const updateVehicle = (id, data) => api.vehicles.update(id, data);
export const deleteVehicle = (id) => api.vehicles.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.6 : GESTION DES CATÉGORIES DE VÉHICULES
// -----------------------------------------------------------------------------
// Classe les véhicules par gamme (Économique, Berline, SUV, etc.) avec tarif de base.
export const getCategories = () => api.categories.getAll();
export const createCategory = (data) => api.categories.create(data);
export const updateCategory = (id, data) => api.categories.update(id, data);
export const deleteCategory = (id) => api.categories.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.7 : GESTION DES RÉSERVATIONS
// -----------------------------------------------------------------------------
// Enregistre les pré-réservations avec vérification automatique de non-chevauchement.
export const getReservations = () => api.reservations.getAll();
export const createReservation = (data) => api.reservations.create(data);
export const updateReservation = (id, data) => api.reservations.update(id, data);
export const cancelReservation = (id) => api.reservations.cancel(id);
export const deleteReservation = (id) => api.reservations.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.8 : GESTION DES LOCATIONS EFFECTIVES
// -----------------------------------------------------------------------------
// Transforme les réservations en locations réelles, gère les compteurs et retours.
export const getRentals = () => api.rentals.getAll();
export const createRental = (data) => api.rentals.create(data);
export const updateRental = (id, data) => api.rentals.update(id, data);
export const returnVehicleRental = (id, data) => api.rentals.returnVehicle(id, data);

// -----------------------------------------------------------------------------
// MODULE 3.9 : GESTION DES PAIEMENTS & ENCAISSEMENTS
// -----------------------------------------------------------------------------
// Suit les règlements clients (Espèces, Carte, Virement) et calcule le solde restant.
export const getPayments = () => api.payments.getAll();
export const createPayment = (data) => api.payments.create(data);

// -----------------------------------------------------------------------------
// MODULE 3.10 : GESTION DES DÉPENSES D'EXPLOITATION
// -----------------------------------------------------------------------------
// Suit les charges de flotte (carburant, révisions, assurance, réparations).
export const getExpenses = () => api.expenses.getAll();
export const createExpense = (data) => api.expenses.create(data);
export const updateExpense = (id, data) => api.expenses.update(id, data);
export const deleteExpense = (id) => api.expenses.delete(id);

// -----------------------------------------------------------------------------
// MODULE 3.11 : GESTION DU RÉSEAU DES FOURNISSEURS
// -----------------------------------------------------------------------------
// Garages agréés, assureurs, grossistes et stations-service partenaires.
export const getSuppliers = () => api.suppliers.getAll();
export const createSupplier = (data) => api.suppliers.create(data);
export const updateSupplier = (id, data) => api.suppliers.update(id, data);
export const deleteSupplier = (id) => api.suppliers.delete(id);

// -----------------------------------------------------------------------------
// MODULES 3.2, 3.12, 3.13 : TABLEAU DE BORD, RAPPORTS & AUDIT
// -----------------------------------------------------------------------------
// Calcule les 9 indicateurs obligatoires, graphiques, bilans et logs d'activité.
export const getDashboardMetrics = () => api.dashboard.getMetrics();
export const getReportsData = (period) => api.reports.getSummary(period);
export const getActivityLogs = () => api.activityLogs.getAll();
