// =============================================================================
// src/context/ToastContext.jsx
// =============================================================================
// SYSTÈME DE NOTIFICATIONS TOAST (FLASH MESSAGES)
//
// OBJECTIF ET UTILISATION :
// - Permet à n'importe quel composant de déclencher des notifications non-bloquantes :
//     • toast.success("Opération réussie !")
//     • toast.error("Une erreur est survenue...")
//     • toast.warning("Attention : action requise")
//     • toast.info("Information système")
// - Les toasts s'affichent en bas à droite de l'écran avec animations d'entrée.
// - Disparition automatique au bout de 4 secondes (ou fermeture manuelle au clic sur X).
// =============================================================================

import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  // Ajoute un message flash dans la file d'attente
  const addToast = useCallback((message, type = "success", duration = 4000) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  // Supprime un toast spécifique
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Interface d'utilisation simplifiée
  const toast = {
    success: (msg, dur) => addToast(msg, "success", dur),
    error: (msg, dur) => addToast(msg, "error", dur),
    warning: (msg, dur) => addToast(msg, "warning", dur),
    info: (msg, dur) => addToast(msg, "info", dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Portail de rendu des notifications en bas à droite */}
      <div className="toast-portal" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast-item toast-${item.type}`}>
            <div className="toast-icon">
              {item.type === "success" && <CheckCircle2 size={18} />}
              {item.type === "error" && <AlertCircle size={18} />}
              {item.type === "warning" && <AlertTriangle size={18} />}
              {item.type === "info" && <Info size={18} />}
            </div>
            <div className="toast-body">{item.message}</div>
            <button
              type="button"
              className="toast-close"
              onClick={() => removeToast(item.id)}
              aria-label="Fermer cette notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Hook personnalisé pour consommer le système de toast
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast doit être utilisé au sein de ToastProvider");
  }
  return context;
}

export default ToastContext;
