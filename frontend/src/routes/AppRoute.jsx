// =============================================================================
// src/routes/AppRoute.jsx
// =============================================================================
// ROUTEUR CENTRAL DE L'APPLICATION
//
// Ce fichier définit l'ensemble des routes accessibles dans AUTOLOC 3D.
//
// FONCTIONNEMENT EN DÉFILEMENT CONTINU ("Single-Page Scroll") :
// 1. La route principale "/" affiche l'expérience complète en continu via
//    ContinuousScrollPage : tous les modules de gestion sont empilés
//    verticalement avec leurs bannières 3D dédiées.
// 2. Les routes nommées (ex: "/vehicles", "/rentals", "/clients") chargent
//    également la page maîtresse continue mais effectuent un défilement fluide
//    automatique vers l'ancre du module demandé.
// 3. La page de connexion "/login" reste isolée sans barre de navigation.
// 4. Toute route inconnue est redirigée vers la racine "/".
// =============================================================================

import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import ContinuousScrollPage from "../pages/ContinuousScrollPage";
import Login from "../pages/login/Login";

export function AppRoute() {
  return (
    <Routes>
      {/* Route publique : Authentification */}
      <Route path="/login" element={<Login />} />

      {/* Routes protégées intégrées au DashboardLayout */}
      <Route element={<DashboardLayout />}>
        {/* Vue maîtresse principale (Scroll continu de tous les modules) */}
        <Route index element={<ContinuousScrollPage />} />

        {/* Accès direct à un module via l'URL (ex: /vehicles, /rentals, /expenses) */}
        <Route path="/:sectionName" element={<ContinuousScrollPage />} />
      </Route>

      {/* Redirection automatique pour toutes les URL non reconnues */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoute;
