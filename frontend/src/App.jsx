// =============================================================================
// src/App.jsx
// =============================================================================
// POINT D'ENTRÉE DES COMPOSANTS REACT (RACINE APPLICATIVE)
//
// STRUCTURE D'EMBOÎTEMENT DES CONTEXTES :
// 1. BrowserRouter : Fournit le contexte de navigation HTML5 History.
// 2. ToastProvider : Fournit le système global de notifications flash (succès, erreur, alerte).
// 3. AuthProvider  : Gère la session utilisateur, le rôle RBAC et le simulateur de profils.
// 4. AppRoute      : Définit les routes de l'application et charge le DashboardLayout.
// =============================================================================

import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/authContext";
import { ToastProvider } from "./context/ToastContext";
import AppRoute from "./routes/AppRoute";
import "./App.css";

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoute />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
