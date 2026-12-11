// =============================================================================
// src/hooks/useFetch.jsx
// =============================================================================
// HOOK PERSONNALISÉ : Chargement asynchrone des données avec protection anti-boucle
//
// OBJECTIF :
// - Standardise le cycle de vie des appels asynchrones dans l'application :
//     • data    : la donnée retournée par l'API (ou null initialement)
//     • loading : booléen vrai pendant le chargement (permet d'afficher <LoadingState />)
//     • error   : objet d'erreur si la requête échoue
//     • reFetch : fonction pour forcer un rechargement des données (ex: après ajout/suppression)
//     • setData : setter manuel pour mettre à jour localement les données
//
// PARTICULARITÉ TECHNIQUE MAJEURE (RÉSOLUTION DE LA BOUCLE INFINIE) :
// - Dans les versions classiques de useFetch, passer une fonction fléchée en argument
//   comme `useFetch(() => getVehicles())` crée une nouvelle référence mémoire à chaque
//   re-rendu React, ce qui déclenchait `useCallback` puis `useEffect` en boucle perpétuelle.
// - Pour immuniser totalement l'application contre ce piège :
//   Nous utilisons `useRef(apiCall)` et `useRef(selectData)`.
//   Le callback `loadData` possède ainsi un tableau de dépendances vide `[]`, garantissant
//   une stabilité absolue sans jamais re-déclencher de requêtes intempestives.
// =============================================================================

import { useCallback, useEffect, useRef, useState } from "react";

// Sélecteur par défaut : extrait la propriété data si elle existe, sinon renvoie la réponse
const defaultSelect = (response) => response?.data ?? response;

export function useFetch(apiCall, selectData = defaultSelect) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Maintien des références stables vers les fonctions d'appel et de sélection
  const apiCallRef = useRef(apiCall);
  const selectDataRef = useRef(selectData);

  // Met à jour les références à chaque rendu sans déclencher d'effet secondaire
  useEffect(() => {
    apiCallRef.current = apiCall;
    selectDataRef.current = selectData;
  });

  // Fonction maîtresse de chargement des données
  const loadData = useCallback(async (isMounted = () => true) => {
    setLoading(true);
    try {
      const response = await Promise.resolve().then(() => apiCallRef.current());
      // Vérification que le composant est toujours monté dans le DOM pour éviter les fuites mémoire
      if (isMounted()) {
        const selected = (selectDataRef.current || defaultSelect)(response);
        setData(selected);
        setError(null);
      }
    } catch (fetchError) {
      if (isMounted()) {
        setError(fetchError);
        setData(null);
      }
    } finally {
      if (isMounted()) {
        setLoading(false);
      }
    }
  }, []);

  // Déclenchement automatique au premier montage du composant
  useEffect(() => {
    let mounted = true;
    loadData(() => mounted);
    return () => {
      mounted = false; // Annulation si démonté avant la fin de la promesse
    };
  }, [loadData]);

  // Recharge les données après une écriture API; le délai regroupe les écritures rapprochées.
  useEffect(() => {
    let refreshTimer;
    const refreshAfterWrite = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => loadData(), 100);
    };
    window.addEventListener("app:data-changed", refreshAfterWrite);
    return () => {
      window.clearTimeout(refreshTimer);
      window.removeEventListener("app:data-changed", refreshAfterWrite);
    };
  }, [loadData]);

  // Fonction permettant de rafraîchir manuellement les données
  const reFetch = useCallback(() => {
    return loadData(() => true);
  }, [loadData]);

  return {
    data,
    loading,
    error,
    reFetch,
    setData,
  };
}

export default useFetch;
