// =============================================================================
// src/context/ScrollSectionContext.jsx
// =============================================================================
// CONTEXTE REACT : Gestion du défilement continu et synchronisation des sections.
//
// Ce contexte permet à n'importe quel composant de l'application (Sidebar,
// Navbar, boutons de défilement rapide) de :
// 1. Connaître la section actuellement visible à l'écran (activeSection).
// 2. Déclencher un défilement fluide vers une section cible (scrollToSection).
// 3. Obtenir la liste ordonnée des sections autorisées selon les permissions RBAC.
//
// CONFORME À L'EXIGENCE :
// "si je scroll je pourrais tomber à la page de navigation suivante, comme si
//  le tout faisait une seule page"
// =============================================================================

import { createContext, useContext, useState, useCallback, useMemo } from "react";
import { useAuth } from "./authContext";

// Création du contexte avec des valeurs par défaut sécurisées
const ScrollSectionContext = createContext({
  activeSection: "dashboard",
  setActiveSection: () => {},
  scrollToSection: () => {},
  sections: [],
  currentSectionIndex: 0,
  goToNextSection: () => {},
  goToPrevSection: () => {},
});

// =============================================================================
// DÉFINITION MAÎTRESSE DES 12 MODULES DE L'AGENCE
// =============================================================================
// Chaque entrée définit son identifiant unique, son titre de navigation,
// son sous-titre d'accroche et le type de scène 3D ThreePageHero correspondante.
// =============================================================================
export const ALL_SECTIONS = [
  {
    id: "dashboard",
    path: "/",
    label: "Tableau de Bord",
    fullTitle: "CENTRE DE CONTRÔLE DE FLOTTE",
    subtitle: "Aperçu opérationnel en temps réel, 9 indicateurs obligatoires et graphiques.",
    sceneType: "dashboard",
    permissionKey: "allowed", // Accessible à tous
  },
  {
    id: "vehicles",
    path: "/vehicles",
    label: "Flotte Véhicules",
    fullTitle: "PARC DES VÉHICULES AUTOMOBILES",
    subtitle: "Gestion télémétrique du parc, statuts de disponibilité et inspection 3D.",
    sceneType: "vehicles",
    permissionKey: "allowed",
  },
  {
    id: "categories",
    path: "/categories",
    label: "Catégories",
    fullTitle: "CLASSIFICATION & GAMMES",
    subtitle: "Segmentation de la flotte : Économique, Berline, SUV, Minibus, Luxe.",
    sceneType: "categories",
    permissionKey: "allowed",
  },
  {
    id: "clients",
    path: "/clients",
    label: "Fichier Clients",
    fullTitle: "RÉPERTOIRE DES CLIENTS",
    subtitle: "Gestion des fiches d'identité, permis de conduire et historique de locations.",
    sceneType: "clients",
    permissionKey: "allowed",
  },
  {
    id: "reservations",
    path: "/reservations",
    label: "Réservations",
    fullTitle: "GESTION DES RÉSERVATIONS",
    subtitle: "Dossiers de réservation prévisionnels avec contrôle strict des conflits de dates.",
    sceneType: "reservations",
    permissionKey: "allowed",
  },
  {
    id: "rentals",
    path: "/rentals",
    label: "Contrats Location",
    fullTitle: "CONTRATS DE LOCATION EFFECTIFS",
    subtitle: "Exécution des contrats, calcul automatique du montant, départ et retour atelier.",
    sceneType: "rentals",
    permissionKey: "allowed",
  },
  {
    id: "payments",
    path: "/payments",
    label: "Encaissements",
    fullTitle: "SUIVI FINANCIER & PAIEMENTS",
    subtitle: "Encaissement des règlements (Espèces, Carte, Virement) et solde dû.",
    sceneType: "payments",
    permissionKey: "allowed",
  },
  {
    id: "expenses",
    path: "/expenses",
    label: "Dépenses Agence",
    fullTitle: "CHARGES D'EXPLOITATION & ENTRETIEN",
    subtitle: "Suivi des frais : carburant, réparations, assurance et maintenance de flotte.",
    sceneType: "expenses",
    permissionKey: "isManager", // Gestionnaire ou Administrateur
  },
  {
    id: "suppliers",
    path: "/suppliers",
    label: "Fournisseurs",
    fullTitle: "RÉSEAU DES FOURNISSEURS",
    subtitle: "Partenaires professionnels : garages, pièces détachées et assureurs.",
    sceneType: "suppliers",
    permissionKey: "isManager", // Gestionnaire ou Administrateur
  },
  {
    id: "reports",
    path: "/reports",
    label: "Rapports & Stats",
    fullTitle: "RAPPORTS D'ACTIVITÉ & ANALYTIQUE",
    subtitle: "Statistiques avancées, rentabilité, véhicules phares et exportations.",
    sceneType: "reports",
    permissionKey: "canViewReports",
  },
  {
    id: "activity-logs",
    path: "/activity-logs",
    label: "Journal d'Audit",
    fullTitle: "JOURNAL D'ACTIVITÉ & TRACABILITÉ",
    subtitle: "Piste d'audit infalsifiable de toutes les opérations du système.",
    sceneType: "logs",
    permissionKey: "isManager", // Gestionnaire ou Administrateur
  },
  {
    id: "users",
    path: "/users",
    label: "Utilisateurs",
    fullTitle: "GESTION DES UTILISATEURS & ACCÈS",
    subtitle: "Attribution des rôles et contrôle de sécurité de la plateforme.",
    sceneType: "users",
    permissionKey: "canManageUsers", // Administrateur uniquement
  },
];

// =============================================================================
// FOURNISSEUR DU CONTEXTE (PROVIDER)
// =============================================================================
export function ScrollSectionProvider({ children }) {
  const { permissions } = useAuth();
  const [activeSection, setActiveSection] = useState("dashboard");

  // Filtre la liste des sections affichables selon les permissions de l'utilisateur connecté
  const allowedSections = useMemo(() => {
    return ALL_SECTIONS.filter((sec) => {
      if (sec.permissionKey === "allowed") return true;
      if (sec.permissionKey === "isManager") return permissions.isManager;
      if (sec.permissionKey === "canViewReports") return permissions.canViewReports;
      if (sec.permissionKey === "isAdmin") return permissions.isAdmin;
      if (sec.permissionKey === "canManageUsers") return permissions.canManageUsers;
      return true;
    });
  }, [permissions]);

  // Index de la section active dans la liste filtrée
  const currentSectionIndex = useMemo(() => {
    const idx = allowedSections.findIndex((s) => s.id === activeSection);
    return idx >= 0 ? idx : 0;
  }, [allowedSections, activeSection]);

  // Fonction permettant de faire défiler la page de manière fluide vers une section donnée
  const scrollToSection = useCallback((sectionId) => {
    const element = document.getElementById(`section-${sectionId}`);
    if (element) {
      // Défilement fluide natif du navigateur
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSection(sectionId);
      // Met à jour le hash de l'URL sans recharger la page
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", `#${sectionId}`);
      }
    }
  }, []);

  // Défilement vers la section suivante
  const goToNextSection = useCallback(() => {
    if (currentSectionIndex < allowedSections.length - 1) {
      const nextSec = allowedSections[currentSectionIndex + 1];
      scrollToSection(nextSec.id);
    }
  }, [currentSectionIndex, allowedSections, scrollToSection]);

  // Défilement vers la section précédente
  const goToPrevSection = useCallback(() => {
    if (currentSectionIndex > 0) {
      const prevSec = allowedSections[currentSectionIndex - 1];
      scrollToSection(prevSec.id);
    }
  }, [currentSectionIndex, allowedSections, scrollToSection]);

  const value = {
    activeSection,
    setActiveSection,
    scrollToSection,
    sections: allowedSections,
    currentSectionIndex,
    goToNextSection,
    goToPrevSection,
  };

  return (
    <ScrollSectionContext.Provider value={value}>
      {children}
    </ScrollSectionContext.Provider>
  );
}

// Hook personnalisé pour consommer le contexte facilement dans les composants
export function useScrollSection() {
  const context = useContext(ScrollSectionContext);
  if (!context) {
    throw new Error("useScrollSection doit être utilisé au sein d'un ScrollSectionProvider");
  }
  return context;
}

export default ScrollSectionContext;
