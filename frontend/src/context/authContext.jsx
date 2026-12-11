// =============================================================================
// src/context/authContext.jsx
// =============================================================================
// CONTEXTE REACT : Authentification et Contrôle d'Accès par Rôles (RBAC)
//
// OBJECTIF ET FONCTIONNALITÉS :
// 1. Gestion de la session utilisateur persistée dans localStorage.
// 2. Gestion des 3 rôles obligatoires de l'application :
//    - ADMINISTRATEUR : Accès complet, gestion des utilisateurs, journal d'audit, dépenses.
//    - GESTIONNAIRE   : Gestion du parc, fournisseurs et dépenses (sans suppression).
//    - EMPLOYE        : Prise de réservations, édition de contrats, encaissement paiements.
// 3. Matrice de permissions calculée automatiquement via useMemo(permissions).
// Les rôles et identifiants viennent du serveur; le client ne peut pas simuler un rôle.
// =============================================================================

import { createContext, useContext, useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // ---------------------------------------------------------------------------
  // EFFET : Vérification ou initialisation de la session au démarrage
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    // Charger la session active depuis l'API
    api.auth
      .me()
      .then((res) => {
        setUser(res.data);
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("current_user");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // ---------------------------------------------------------------------------
  // MÉTHODE : Connexion explicite (Login)
  // ---------------------------------------------------------------------------
  const login = async (credentials) => {
    setLoading(true);
    try {
      const res = await api.auth.signIn(credentials);
      const { access_token, user: loggedUser } = res.data;
      localStorage.setItem("token", access_token);
      localStorage.setItem("current_user", JSON.stringify(loggedUser));
      setUser(loggedUser);
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || "Erreur de connexion",
      };
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // MÉTHODE : Commutateur de rôle instantané (pour le test et l'évaluation)
  // ---------------------------------------------------------------------------
  // Aucun commutateur de rôle côté navigateur : les rôles sont attribués par le backend.

  // ---------------------------------------------------------------------------
  // MÉTHODE : Déconnexion (Logout)
  // ---------------------------------------------------------------------------
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("current_user");
    setUser(null);
    // Remplace la page protégée dans l'historique pour éviter d'y revenir avec « retour ».
    navigate("/login", { replace: true });
  };

  // ---------------------------------------------------------------------------
  // MATRICE DES PERMISSIONS SELON LE RÔLE ACTUEL (RBAC)
  // ---------------------------------------------------------------------------
  const permissions = useMemo(() => {
    const role = user?.role || "EMPLOYE";
    return {
      isAdmin: role === "ADMIN" || role === "ADMINISTRATEUR",
      isManager: ["MANAGER", "GESTIONNAIRE", "ADMIN", "ADMINISTRATEUR"].includes(role),
      isEmployee: true, // Tout utilisateur a le niveau employé
      canManageUsers: role === "ADMINISTRATEUR" || role === "ADMIN",
      canManageCategories: ["ADMINISTRATEUR", "GESTIONNAIRE", "ADMIN", "MANAGER"].includes(role),
      canManageVehicles: ["ADMINISTRATEUR", "GESTIONNAIRE", "ADMIN", "MANAGER"].includes(role),
      canDeleteRecords: role === "ADMINISTRATEUR" || role === "ADMIN",
      canViewReports: role === "ADMINISTRATEUR" || role === "ADMIN",
      canManageExpenses: [
        "ADMINISTRATEUR",
        "GESTIONNAIRE",
        "ADMIN",
        "MANAGER",
      ].includes(role),
    };
  }, [user?.role]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        permissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook personnalisé pour accéder facilement aux fonctions d'authentification
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé au sein d'un AuthProvider");
  return ctx;
}

export default AuthContext;
