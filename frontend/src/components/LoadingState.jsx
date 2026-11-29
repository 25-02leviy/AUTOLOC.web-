// src/components/LoadingState.jsx
import { Loader2 } from "lucide-react";

export function LoadingState({ message = "Chargement des données du système..." }) {
  return (
    <div className="state-container loading-state">
      <div className="spinner-wrap">
        <Loader2 size={32} className="spin-accent" />
      </div>
      <p className="state-text font-mono">{message}</p>
      <span className="state-sub text-muted">// STATUS: CONEXION_A_LA_DB</span>
    </div>
  );
}

export default LoadingState;
