// src/components/modal/ModalUi.jsx
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function ModalUi({ show, title, onClose, children, size = "md" }) {
  if (!show) return null;

  return createPortal(
    <div className="modal-backdrop-overlay" onClick={onClose}>
      <div
        className={`modal-window modal-size-${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-decorator">// AUTOLOC </span>
            <h3 className="modal-title">{title}</h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fermer la boîte de dialogue"
          >
            <X size={18} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export default ModalUi;
