// =============================================================================
// src/components/Card.jsx
// =============================================================================
// COMPOSANT MÉTRIQUE : Carte d'indicateur clé de performance (KPI)

// - Respecte la signature exacte des props utilisées dans votre projet initial :
//     • title   : libellé de l'indicateur (ex: "TOTAL VÉHICULES")
//     • qte     : quantité ou valeur affichée (ex: 8, "24 850,00 €")
//     • desc    : courte description textuelle explicative
//     • icon    : icône vectorielle Lucide (ex: <Car />, <DollarSign />)
//     • variant : couleur d'accentuation ("primary", "success", "warning", "danger", "accent")
// - Comprend une ligne d'accentuation dorée (#a57b0a) animée au survol.
// =============================================================================

export function Card({ title, qte, desc, icon, trend, variant = "default" }) {
  return (
    <div className={`metric-card metric-card-${variant}`}>
      {/* En-tête de la métrique avec titre et icône */}
      <div className="metric-header">
        <span className="metric-title">{title}</span>
        {icon && <div className="metric-icon-box">{icon}</div>}
      </div>

      {/* Valeur numérique ou monétaire mise en avant */}
      <div className="metric-value-row">
        <div className="metric-value">{qte}</div>
        {trend && (
          <span className={`metric-trend ${trend.positive ? "trend-up" : "trend-down"}`}>
            {trend.value}
          </span>
        )}
      </div>

      {/* Description explicative en bas de carte */}
      {desc && <p className="metric-desc text-muted">{desc}</p>}

      {/* Ligne d'accentuation dorée interactive */}
      <div className="metric-accent-line"></div>
    </div>
  );
}

export default Card;
