// src/components/modal/ConfirmModal.jsx
import { ModalUi } from "./ModalUi";
import { AlertTriangle } from "lucide-react";

export function ConfirmModal({
  show,
  title = "Confirmation requise",
  message = "Êtes-vous sûr de vouloir effectuer cette action définitive ?",
  confirmText = "Confirmer",
  cancelText = "Annuler",
  variant = "danger", // danger, warning, primary
  onConfirm,
  onClose,
  isSubmitting = false,
}) {
  return (
    <ModalUi show={show} title={title} onClose={onClose} size="sm">
      <div className="confirm-modal-content">
        <div className={`confirm-icon-box confirm-${variant}`}>
          <AlertTriangle size={32} />
        </div>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn btn-${variant}`}
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? "En cours..." : confirmText}
          </button>
        </div>
      </div>
    </ModalUi>
  );
}

export default ConfirmModal;
