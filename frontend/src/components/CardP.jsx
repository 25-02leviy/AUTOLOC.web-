// =============================================================================
// src/components/CardP.jsx
// =============================================================================
// COMPOSANT CARTE VÉHICULE — Style CardP animé avec bordure dorée
//
// RÔLE :
// - Affiche les informations d'UN seul véhicule sous forme de carte visuelle.
// - Utilise l'animation de bordure en 4 lignes (top / right / bottom / left)
//   qui se dessinent depuis les coins au survol (effet "cadre animé").
// - Au survol, une ombre dorée (#a57b0a) apparaît en bas de la carte.
// - L'image du véhicule est affichée au centre de la carte.
// - La devise est le dollar américain ($).
//
// PROPS ATTENDUES :
// - title        {string}  — Marque + Modèle (ex: "Toyota RAV4")
// - description  {string}  — Détails : plaque, année, carburant, places
// - price        {number}  — Tarif journalier en USD ($)
// - categoryName {string}  — Nom de la catégorie (ex: "SUV")
// - status       {string}  — Statut DISPONIBLE / LOUE / EN_MAINTENANCE / RESERVE
// - imageUrl     {string}  — URL ou base64 de la photo du véhicule
// - className    {string}  — Classe CSS optionnelle supplémentaire
//
// UTILISATION DANS Vehicles.jsx :
//   <CardP
//     title={`${v.brand} ${v.model}`}
//     description={`${v.plateNumber} • ${v.year} • ${v.fuelType} • ${v.seatCount} pl.`}
//     price={v.dailyRate}
//     categoryName={cat?.name}
//     status={v.status}
//     imageUrl={v.imageUrl}
//   />
// =============================================================================

import "./cardP.css";

// -----------------------------------------------------------
// Utilitaire local : traduit le statut en badge lisible
// -----------------------------------------------------------
function StatusBadge({ status }) {
  // Association statut → libellé + couleur CSS
  const badges = {
    DISPONIBLE:    { label: "Disponible",     cls: "card-badge--success"  },
    LOUE:          { label: "Loué",           cls: "card-badge--warning"  },
    EN_MAINTENANCE:{ label: "Maintenance",    cls: "card-badge--danger"   },
    RESERVE:       { label: "Réservé",        cls: "card-badge--accent"   },
  };
  const b = badges[status] || { label: status || "—", cls: "card-badge--secondary" };
  return <span className={`card-badge ${b.cls}`}>{b.label}</span>;
}

// -----------------------------------------------------------
// Composant principal CardP
// -----------------------------------------------------------
function CardP({
  title       = "Véhicule sans nom",
  description = "Aucune description.",
  price,
  categoryName,
  status,
  imageUrl,
  className = "",
}) {
  // Formater le prix en dollars américains avec 2 décimales
  // Exemple : 95 → "$95.00/j"
  const formattedPrice =
    price !== null && price !== undefined
      ? `$${Number(price).toFixed(2)}/j`
      : "—";

  // Image à afficher : priorité à l'image réelle, sinon un placeholder SVG inline
  const imgSrc = imageUrl || null;

  return (
    // L'article englobe la carte ; le className externe permet des surcharges depuis la page parente
    <article className={`product-card ${className}`.trim()}>
      <div className="card">

        {/* ----------------------------------------------------------------
            LIGNE DU HAUT : catégorie à gauche, prix à droite
            ---------------------------------------------------------------- */}
        <div className="product-card__top">
          {/* Catégorie + badge de statut groupés à gauche */}
          <div className="product-card__top-left">
            <span className="product-card__category">
              {categoryName || "Catégorie"}
            </span>
            {/* Badge de statut : couleur différente selon DISPONIBLE/LOUE/etc. */}
            <StatusBadge status={status} />
          </div>

          {/* Prix journalier en USD à droite */}
          <span className="product-card__price">{formattedPrice}</span>
        </div>

        {/* ----------------------------------------------------------------
            ZONE CENTRALE : photo du véhicule
            Si aucune image n'est fournie, on affiche un placeholder stylisé
            ---------------------------------------------------------------- */}
        <div className="product-card__image-wrapper">
          {imgSrc ? (
            // Photo réelle uploadée (base64 ou URL backend)
            <img
              src={imgSrc}
              alt={title}
              className="product-card__image"
            />
          ) : (
            // Placeholder si pas d'image : icône voiture SVG sobre
            <div className="product-card__image-placeholder" aria-hidden="true">
              {/* SVG minimaliste représentant une silhouette de voiture */}
              <svg viewBox="0 0 80 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="8" y="18" width="64" height="14" rx="3" fill="#d4c9b0"/>
                <path d="M16 18 L24 8 L56 8 L64 18 Z" fill="#c2b89a"/>
                <circle cx="22" cy="34" r="6" fill="#09090b"/>
                <circle cx="22" cy="34" r="3" fill="#fffef4"/>
                <circle cx="58" cy="34" r="6" fill="#09090b"/>
                <circle cx="58" cy="34" r="3" fill="#fffef4"/>
                <rect x="26" y="10" width="12" height="7" rx="1" fill="#b8d4e8" opacity="0.7"/>
                <rect x="42" y="10" width="12" height="7" rx="1" fill="#b8d4e8" opacity="0.7"/>
              </svg>
              <span className="placeholder-text">Photo non disponible</span>
            </div>
          )}
        </div>

        {/* ----------------------------------------------------------------
            BAS DE CARTE : nom du véhicule + description technique
            ---------------------------------------------------------------- */}
        <div className="product-card__content">
          {/* Titre principal : Marque + Modèle */}
          <h2 className="product-card__title">{title}</h2>
          {/* Description : plaque • année • carburant • places */}
          <p className="product-card__description">{description}</p>
        </div>

        {/* ----------------------------------------------------------------
            LIGNES D'ANIMATION DE BORDURE
            Chacune part d'un coin et se déploie au survol de la carte.
            Couleur : #e9c15b (or)
            Délai progressif : top → right → bottom → left
            ---------------------------------------------------------------- */}
        <i className="line top"    aria-hidden="true"></i>
        <i className="line right"  aria-hidden="true"></i>
        <i className="line bottom" aria-hidden="true"></i>
        <i className="line left"   aria-hidden="true"></i>

      </div>
    </article>
  );
}

export default CardP;
