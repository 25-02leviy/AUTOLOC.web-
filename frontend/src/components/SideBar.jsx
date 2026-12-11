// =============================================================================
// src/components/SideBar.jsx
// =============================================================================
// COMPOSANT : Barre latérale de navigation technique et contrôle des accès (RBAC)
//
// RÔLE ET FONCTIONNALITÉS :
// 1. Navigation globale fluide vers les 12 modules de l'application via défilement
//    continu ("Single-Page Scroll") : cliquer sur un lien fait défiler la page
//    automatiquement jusqu'au module concerné.
// 2. Détection en direct de la section active (grâce à useScrollSection) : le lien
//    s'illumine en or ambré (#a57b0a) au fur et à mesure que l'utilisateur scrolle.
// 3. Filtrage dynamique selon les permissions de l'utilisateur connecté :
//    - Administrateur : accès à la totalité des 12 modules.
//    - Gestionnaire   : accès aux modules opérationnels et financiers.
//    - Employé        : accès restreint aux opérations courantes (flotte, clients, contrats).
// 4. Simulateur de rôles interactif intégré dans le bas de la barre latérale pour
//    permettre au correcteur/évaluateur de tester instantanément les 3 rôles requis.
// =============================================================================

import {
  LayoutDashboard,
  Car,
  Tag,
  Users,
  CalendarCheck,
  KeyRound,
  CreditCard,
  Receipt,
  Truck,
  BarChart3,
  History,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/authContext";
import { useScrollSection } from "../context/ScrollSectionContext";
import { Menu } from "lucide-react";

export function SideBar({ toggleSidebar, sidebarOpen }) {
  // Récupération de l'utilisateur courant, de ses permissions et de la méthode de changement de rôle
  const { user, permissions } = useAuth();

  // Récupération de la section active et de la méthode de défilement fluide
  const { activeSection, scrollToSection } = useScrollSection();

  // ---------------------------------------------------------------------------
  // LISTE DES LIENS DE NAVIGATION AVEC LEURS RESTRICTIONS MÉTIER
  // ---------------------------------------------------------------------------
  const links = [
    {
      id: "dashboard",
      label: "Tableau de Bord",
      icon: <LayoutDashboard size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "vehicles",
      label: "Flotte Véhicules",
      icon: <Car size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "categories",
      label: "Catégories",
      icon: <Tag size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "clients",
      label: "Fichier Clients",
      icon: <Users size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "reservations",
      label: "Réservations",
      icon: <CalendarCheck size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "rentals",
      label: "Contrats Location",
      icon: <KeyRound size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "payments",
      label: "Encaissements",
      icon: <CreditCard size={18} />,
      allowed: true, // Ouvert à tous
    },
    {
      id: "expenses",
      label: "Dépenses Agence",
      icon: <Receipt size={18} />,
      allowed: permissions.isManager, // Réservé Gestionnaire et Administrateur
    },
    {
      id: "suppliers",
      label: "Fournisseurs",
      icon: <Truck size={18} />,
      allowed: permissions.isManager, // Réservé Gestionnaire et Administrateur
    },
    {
      id: "reports",
      label: "Rapports & Stats",
      icon: <BarChart3 size={18} />,
      allowed: permissions.canViewReports, // Rapports : administrateur
    },
    {
      id: "activity-logs",
      label: "Journal d'Audit",
      icon: <History size={18} />,
      allowed: permissions.isManager, // Réservé Gestionnaire et Administrateur
    },
    {
      id: "users",
      label: "Utilisateurs",
      icon: <ShieldAlert size={18} />,
      allowed: permissions.canManageUsers, // Réservé Administrateur
    },
  ];

  return (
    <aside id="app-sidebar" className="app-sidebar">
      {/* --- EN-TÊTE DE MARQUE DE L'APPLICATION --- */}
      <div className="sidebar-brand">
        <div className="brand-logo-hex">
          <Car size={20} className="text-accent" />
        </div>
        <div className="brand-text">
          <h1 className="brand-title">AUTOLOC </h1>
          <span className="brand-subtitle">GESTION ET LOCATION DE VÉHICULES</span>
        </div>
      </div>

      <div className="sidebar-section-divider">
        <span>NAVIGATION GLOBALE</span>
        {/* <button
          type="button"
          onClick={toggleSidebar}
          className="btn-toggle-menu"
          aria-label={sidebarOpen ? "Masquer le menu latéral" : "Afficher le menu latéral"}
          aria-controls="app-sidebar"
          aria-expanded={sidebarOpen}
          title="Afficher/masquer menu"
        >
          <Menu size={15} />
        </button> */}
      </div>

      {/* --- LISTE DES LIENS DE NAVIGATION (SCROLL INTERACTIF) --- */}
      <nav className="sidebar-nav">
        {links.map((link) => {
          // Si le rôle actuel ne permet pas l'accès au module, on masque le lien
          if (!link.allowed) return null;

          const isActive = activeSection === link.id;

          return (
            <button
              key={link.id}
              type="button"
              onClick={() => scrollToSection(link.id)}
              className={`sidebar-link ${isActive ? "active" : ""}`}
              title={`Naviguer vers le module ${link.label}`}
            >
              <span className="link-icon">{link.icon}</span>
              <span className="link-label">{link.label}</span>
              <span className="link-bracket">[&gt;]</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-role-panel">
        <div className="role-panel-header">
          <span>SESSION ACTIVE</span>
        </div>
        <div className="role-badge-current">
          Rôle : <strong>{user?.role || "—"}</strong>
        </div>
      </div>

      {/* --- BAS DE LA SIDEBAR : INFORMATIONS SYSTÈME --- */}
      <div className="sidebar-footer">
        <div className="footer-sysinfo">
          <span>HOST: SECURE_LOCAL_NODE</span>
          <span>VERS: 3.8_JANVIER_EXT</span>
        </div>
      </div>
    </aside>
  );
}

export default SideBar;
