// =============================================================================
// src/utils/formatters.js
// =============================================================================
// UTILITAIRES DE FORMATAGE DES DONNÉES FINANCIÈRES, CALENDRIER & BADGES
//
// OBJECTIF :
// - Standardise l'affichage visuel des nombres monétaires en Euros (€).
// - Formate les dates au format français (JJ/MM/AAAA) grâce à dayjs.
// - Associe chaque statut métier (ex: DISPONIBLE, LOUE, EN_MAINTENANCE) à un
//   libellé lisible et une classe CSS de badge appropriée (vert, ambré, rouge, etc.).
// =============================================================================

import dayjs from "dayjs";

/**
 * Formate un nombre en montant monétaire français (ex: 1 250,00 €)
 * @param {number|string} val - Montant à formater
 * @returns {string} Chaîne monétaire formatée
 */
export const formatCurrency = (val) => {
  // Formate un montant en dollars américains (USD)
  // Exemple : 95 → "$95.00"
  const num = Number(val) || 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
};

/**
 * Formate une chaîne ISO en date courte (ex: 12/11/2026)
 * @param {string|Date} val - Date d'entrée
 * @returns {string} Date au format DD/MM/YYYY
 */
export const formatDate = (val) => {
  if (!val) return "—";
  return dayjs(val).format("DD/MM/YYYY");
};

/**
 * Formate une date avec heure et minute (ex: 12/11/2026 14:30)
 * @param {string|Date} val - Horodatage d'entrée
 * @returns {string} Date et heure
 */
export const formatDateTime = (val) => {
  if (!val) return "—";
  return dayjs(val).format("DD/MM/YYYY HH:mm");
};

/**
 * Retourne le libellé en français et la classe CSS pour styliser un statut
 * @param {string} status - Clé de statut (ex: DISPONIBLE, EN_MAINTENANCE, etc.)
 * @returns {{ label: string, className: string }}
 */
export const getStatusBadge = (status) => {
  switch (status) {
    case "DISPONIBLE":
      return { label: "Disponible", className: "badge-success" };
    case "LOUE":
      return { label: "Loué", className: "badge-warning" };
    case "EN_MAINTENANCE":
      return { label: "En maintenance", className: "badge-danger" };
    case "RESERVE":
      return { label: "Réservé", className: "badge-accent" };
    case "EN_COURS":
      return { label: "En cours", className: "badge-warning" };
    case "TERMINEE":
      return { label: "Terminée", className: "badge-success" };
    case "EN_RETARD":
      return { label: "En retard", className: "badge-danger" };
    case "CONFIRMEE":
      return { label: "Confirmée", className: "badge-success" };
    case "EN_ATTENTE":
      return { label: "En attente", className: "badge-secondary" };
    case "ANNULEE":
      return { label: "Annulée", className: "badge-danger" };
    case "CONVERTIE":
      return { label: "Convertie", className: "badge-secondary" };
    default:
      return { label: status || "—", className: "badge-secondary" };
  }
};
