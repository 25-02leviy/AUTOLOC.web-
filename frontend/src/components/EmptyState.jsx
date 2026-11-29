// src/components/EmptyState.jsx
import { Database, Plus } from "lucide-react";

export function EmptyState({
  title = "Aucune donnée disponible",
  message = "La base de données ne contient aucun enregistrement pour ce module.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="state-container empty-state">
      <div className="empty-icon-box">
        <Database size={36} />
      </div>
      <h4 className="empty-title">{title}</h4>
      <p className="empty-message text-muted">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary mt-3" onClick={onAction}>
          <Plus size={16} className="me-1" /> {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
