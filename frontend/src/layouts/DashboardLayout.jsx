// =============================================================================
// src/layouts/DashboardLayout.jsx
// =============================================================================
// MISE EN PAGE PRINCIPALE : Structure globale du tableau de bord.
//
// RÔLE ET ORGANISATION :
// - Vérifie la session active de l'utilisateur (redirection automatique vers /login
//   si non authentifié).
// - Intègre le ScrollSectionProvider pour coordonner la synchronisation de la
//   Sidebar, de la Navbar et du défilement continu mono-page.
// - Structure visuelle à 2 colonnes :
//     1. Barre latérale gauche rétractable (<SideBar />)
//     2. Zone de contenu principale (<NavBar /> en haut + <Outlet /> en dessous).
// =============================================================================

import { useState } from "react";
import { Outlet, Navigate } from "react-router-dom";
import SideBar from "../components/SideBar";
import NavBar from "../components/NavBar";
import { useAuth } from "../context/authContext";
import { ScrollSectionProvider } from "../context/ScrollSectionContext";
import LoadingState from "../components/LoadingState";

export function DashboardLayout() {
  const { user, loading } = useAuth();
  // État d'ouverture/fermeture de la barre latérale (responsive)
  const [openSidebar, setOpenSidebar] = useState(true);

  // État de chargement pendant la vérification du token et des rôles
  if (loading) {
    return <LoadingState message="Initialisation du système de gestion de flotte..." />;
  }

  // Protège aussi les retours arrière : sans token ou utilisateur validé, seul le login reste accessible.
  if (!localStorage.getItem("token") || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <ScrollSectionProvider>
      <div className={`dashboard-layout-root ${openSidebar ? "sidebar-expanded" : "sidebar-collapsed"}`}>
        {/* Barre latérale de navigation technique */}
        <SideBar
          toggleSidebar={() => setOpenSidebar((isOpen) => !isOpen)}
          sidebarOpen={openSidebar}
        />

        {/* Conteneur principal de travail */}
        <div className="layout-content-wrapper">
          {/* Barre supérieure avec indicateur de section et profil */}
          <NavBar
            toggleSidebar={() => setOpenSidebar((isOpen) => !isOpen)}
            sidebarOpen={openSidebar}
          />

          {/* Zone d'affichage des modules (ContinuousScrollPage via Outlet) */}
          <main className="layout-main-viewport">
            <Outlet />
          </main>
        </div>
      </div>
    </ScrollSectionProvider>
  );
}

export default DashboardLayout;
