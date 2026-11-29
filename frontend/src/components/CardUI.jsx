// =============================================================================
// src/components/CardUI.jsx
// =============================================================================
// CONTENEUR MODULAIRE (CARD UI)
//
// - Reçoit les propriétés suivantes :
//     • title     : titre de la section (ex: "REVENUS MENSUELS")
//     • subtitle  : sous-titre descriptif en nuances de gris
//     • action    : élément React placé à droite dans l'en-tête (ex: bouton ou lien)
//     • children  : contenu encapsulé (tableaux, graphiques Recharts, formulaires)
//     • footer    : pied de carte optionnel
//     • className : classes CSS additionnelles
// =============================================================================

export function CardUI({ title, subtitle, children, action, footer, className = "" }) {
  return (
    <section className={`app-card-container ${className}`.trim()}>
      {/* En-tête conditionnel */}
      {(title || subtitle || action) && (
        <div className="card-ui-header">
          <div className="card-ui-heading">
            {title && <h2 className="card-ui-title">{title}</h2>}
            {subtitle && <p className="card-ui-subtitle text-muted">{subtitle}</p>}
          </div>
          {action && <div className="card-ui-action">{action}</div>}
        </div>
      )}

      {/* Corps principal de la carte */}
      <div className="card-ui-body">{children}</div>

      {/* Pied de carte conditionnel */}
      {footer && <div className="card-ui-footer border-top">{footer}</div>}
    </section>
  );
}

export default CardUI;
