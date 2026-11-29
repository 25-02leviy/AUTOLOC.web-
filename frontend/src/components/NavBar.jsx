// =============================================================================
// src/components/NavBar.jsx
// =============================================================================
// COMPOSANT : Barre supérieure de statut, télémétrie et profil utilisateur.
//
// RÔLE ET FONCTIONNALITÉS :
// 1. Bouton bascule pour afficher/masquer la barre latérale sur grand/petit écran.
// 2. Témoin d'état dynamique de la base de données locale (SYS_ONLINE).
// 3. Indicateur dynamique de la section active dans le flux de défilement continu
//    (ex: [ MODULE : FLOTTE VÉHICULES ]).
// 4. Menu déroulant du profil utilisateur avec affichage du rôle actuel et
//    possibilité de déconnexion.
// =============================================================================

import { useState } from "react";
import { Menu, ChevronDown, Shield, LogOut, Sparkles, Layers } from "lucide-react";
import { useAuth } from "../context/authContext";
import { useScrollSection } from "../context/ScrollSectionContext";

export function NavBar({ toggleSidebar, sidebarOpen }) {
  const [openDropdown, setOpenDropdown] = useState(false);
  const { user, logout } = useAuth();
  const { activeSection, sections, scrollToSection } = useScrollSection();

  // Nom d'affichage de l'utilisateur connecté
  const displayName = user?.fullname || user?.username || "Utilisateur";
  const userRole = user?.role || "EMPLOYE";

  // Retrouve le libellé du module actuellement visible à l'écran
  const currentSectionMeta = sections.find((s) => s.id === activeSection) || sections[0];

  return (
    <header className="app-navbar">
      {/* --- PARTIE GAUCHE : COMMUTATEUR DU MENU ET STATUT SYSTÈME --- */}
      <div className="navbar-left">
        <button
          type="button"
          onClick={toggleSidebar}
          className="btn-toggle-menu"
          aria-label="Afficher ou masquer le menu latéral"
          aria-controls="app-sidebar"
          aria-expanded={sidebarOpen}
          title="Afficher/masquer menu"
        >
          <Menu size={20} />
        </button>

        {/* Indicateur de connectivité en temps réel */}
        <div className="system-status-indicator">
          <span className="status-label">//  </span>
          <span className="pulse-dot"></span>
          <span className="status-label"> SYS_ONLINE // </span>
        </div>

        {/* Badge dynamique indiquant le module visible en cours de défilement */}
        {currentSectionMeta && (
          <div className="quick-info-pill d-none d-md-flex">
             <Layers size={18}  className="text-accent me-1" />
            
            <span> || MODULE ACTIF : <strong style={{ color: "#a57b0a" }}>{currentSectionMeta.label.toUpperCase()}</strong></span>
          </div>
        )}
      </div>

      {/* --- PARTIE DROITE : MOTEUR 3D ACTIF & PROFIL UTILISATEUR --- */}
      <div className="navbar-right">
        {/* Témoin du moteur Three.js actif */}
        <div className="quick-info-pill">
          <Sparkles size={18} className="text-accent me-1" />
          <span size={16}>LEVIY's 3D AUTOLOC</span>
        </div>

        {/* Menu déroulant du profil utilisateur */}
        <div className="user-profile-menu">
          <button
            type="button"
            className="user-profile-btn"
            onClick={() => setOpenDropdown((prev) => !prev)}
            aria-expanded={openDropdown}
          >
            {/* Carré avatar avec l'initiale */}
            <div className="avatar-square">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="user-meta">
              <span className="user-fullname">{displayName}</span>
              <span className="user-role-tag">{userRole}</span>
            </div>
            <ChevronDown size={14} className={`chevron-icon ${openDropdown ? "rotate" : ""}`} />
          </button>

          {/* Menu déroulant au clic */}
          {openDropdown && (
            <div className="profile-dropdown-menu">
              <div className="dropdown-head">
                <strong>{displayName}</strong>
                <span className="dropdown-email">{user?.email || "compte@autoloc.com"}</span>
                <span className="dropdown-role-badge">{userRole}</span>
              </div>
              <div className="dropdown-divider"></div>

              {/* Raccourci vers le module Utilisateurs */}
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setOpenDropdown(false);
                  scrollToSection("users");
                }}
              >
                <Shield size={15} />
                <span>Gestion Utilisateurs & Rôles</span>
              </button>

              <div className="dropdown-divider"></div>

              {/* Bouton de déconnexion */}
              <button
                type="button"
                className="dropdown-item text-danger"
                onClick={() => {
                  setOpenDropdown(false);
                  logout();
                }}
              >
                <LogOut size={15} />
                <span>Déconnexion</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default NavBar;
