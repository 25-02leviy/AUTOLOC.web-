// =============================================================================
// src/main.jsx
// =============================================================================
// POINT D'ENTRÉE JAVASCRIPT DU PROJET (VITE + REACT 19)
//
// Ce fichier monte l'arbre React sur l'élément DOM avec l'identifiant "root"
// défini dans le fichier index.html. Il charge également la feuille de style
// globale index.css (système typographique OCR A Extended et palette monochrome + or).
// =============================================================================

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
