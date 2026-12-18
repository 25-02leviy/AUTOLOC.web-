// =============================================================================
// src/pages/vehicles/Vehicles.jsx
// =============================================================================
// MODULE DE GESTION DES VÉHICULES — Page complète du parc automobile
//
// FONCTIONNALITÉS :
// - Affichage des véhicules en mode GRILLE (CardP animées) ou en mode TABLEAU (TableUI)
// - Filtrage par catégorie et par statut de disponibilité
// - Création d'un véhicule via ReusableForm (avec upload d'image obligatoire)
// - Modification d'un véhicule existant
// - Suppression avec confirmation (bloquée si le véhicule est actuellement loué)
// - Inspection 3D interactive via ThreeCarViewer
// - Consultation de l'historique des locations d'un véhicule
//
// DEVISE : Dollar américain ($)
// TYPOGRAPHIE : OCR A Extended (monospace du thème AUTOLOC)
// IMAGE : Stockée en base64 dans le LocalStorage (mode mock sans backend)
// =============================================================================

import { useState, useMemo } from "react";
import { Plus, Edit2, Trash2, Eye, Box, Filter, LayoutGrid, List } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getCategories,
  getRentals,
  getReservations,
} from "../../services/domainServices";

// Composants UI réutilisables
import TableUI from "../../components/TableUI";
import CardP from "../../components/CardP";           // ← Carte animée style CardP
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import ThreeCarViewer from "../../components/ThreeCarViewer"; // ← NE PAS MODIFIER (3D)
import LoadingState from "../../components/LoadingState";

// Utilitaires et contextes
import { useToast } from "../../context/ToastContext";
import { formatCurrency, getStatusBadge } from "../../utils/formatters";
import { useAuth } from "../../context/authContext";

const VEHICLES_PER_PAGE = 10;

// =============================================================================
// COMPOSANT PRINCIPAL
// =============================================================================
export function Vehicles() {
  // ---- Contextes globaux ----
  const toast = useToast();
  const { permissions } = useAuth();

  // ---- Chargement des données depuis le service (LocalStorage mock) ----
  const { data: vehicles, loading: vLoading, reFetch: refetchVehicles } = useFetch(getVehicles);
  const { data: categories } = useFetch(getCategories);
  const { data: rentals } = useFetch(getRentals);
  const { data: reservations } = useFetch(getReservations);

  // ---- État des filtres de la barre de filtrage ----
  const [selectedCatFilter, setSelectedCatFilter]       = useState("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("ALL");

  // ---- Mode d'affichage : "grid" (cartes CardP) ou "table" (tableau) ----
  // Par défaut on affiche les cartes pour mettre en valeur les véhicules
  const [viewMode, setViewMode] = useState("grid");
  const [vehiclePage, setVehiclePage] = useState(1);

  // ---- États des modales ----
  const [showFormModal, setShowFormModal]     = useState(false);
  const [editingVehicle, setEditingVehicle]   = useState(null);  // null = création, objet = édition
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState(null);
  const [inspectVehicle, setInspectVehicle]   = useState(null);  // Modal inspection 3D
  const [historyVehicle, setHistoryVehicle]   = useState(null);  // Modal historique
  const [submitting, setSubmitting]           = useState(false);

  // ---- Construction des options de catégorie pour le select du formulaire ----
  // On affiche "NomCatégorie (Base $XX)" pour informer l'employé
  const categoryOptions = useMemo(() => {
    return (categories || []).map((cat) => ({
      value: cat.id,
      label: cat.name,
    }));
  }, [categories]);

  // ---- Définition des champs du formulaire ReusableForm ----
  // L'ordre des champs est intentionnel : identité → technique → commercial
  const formFields = [
    // --- Identité du véhicule ---
    {
      name: "brand",
      label: "Marque",
      placeholder: "Ex: Peugeot, Mercedes, Toyota",
      required: true,
    },
    {
      name: "model",
      label: "Modèle",
      placeholder: "Ex: 208, RAV4, Classe C",
      required: true,
    },
    {
      name: "plateNumber",
      label: "Immatriculation",
      placeholder: "Ex: AA-208-XX",
      required: true,
    },
    {
      name: "year",
      label: "Année de fabrication",
      type: "number",
      min: 2010,
      max: 2030,
      required: true,
    },
    {
      name: "color",
      label: "Couleur",
      placeholder: "Ex: Blanc Nacré, Noir Obsidienne",
      required: true,
    },

    // --- Caractéristiques techniques ---
    {
      name: "fuelType",
      label: "Type de carburant",
      type: "select",
      options: [
        { value: "Essence",   label: "Essence" },
        { value: "Diesel",    label: "Diesel" },
        { value: "Hybride",   label: "Hybride" },
        { value: "Electrique",label: "Électrique" },
      ],
      required: true,
    },
    {
      name: "seatCount",
      label: "Nombre de places",
      type: "number",
      min: 2,
      max: 15,
      required: true,
    },
    {
      name: "categoryId",
      label: "Catégorie de véhicule",
      type: "select",
      options: categoryOptions,
      required: true,
    },

    // --- Données commerciales ---
    {
      name: "dailyRate",
      label: "Tarif journalier ($/j)",  // ← USD
      type: "number",
      min: 10,
      required: true,
    },
    {
      name: "mileage",
      label: "Kilométrage actuel (km)",
      type: "number",
      min: 0,
      required: true,
    },

    // --- État et disponibilité ---
    {
      name: "condition",
      label: "État mécanique et carrosserie",
      type: "select",
      options: [
        { value: "Excellent",    label: "Excellent" },
        { value: "Bon",          label: "Bon" },
        { value: "Moyen",        label: "Moyen" },
        { value: "En révision",  label: "En révision" },
      ],
      required: true,
    },
    {
      name: "status",
      label: "Statut de disponibilité",
      type: "select",
      options: [
        { value: "DISPONIBLE",    label: "DISPONIBLE" },
        { value: "LOUE",          label: "LOUÉ" },
        { value: "EN_MAINTENANCE",label: "EN MAINTENANCE" },
        { value: "RESERVE",       label: "RÉSERVÉ" },
      ],
      required: true,
    },

    // -------------------------------------------------------------------------
    // CHAMP IMAGE — OBLIGATOIRE à l'ajout, optionnel en modification
    // La photo est convertie en base64 par ReusableForm et stockée dans le mock.
    // Avec le vrai backend NestJS, ce champ sera envoyé via FormData multipart.
    // -------------------------------------------------------------------------
    {
      name: "imageUrl",
      label: "Photo du véhicule (obligatoire)",
      type: "file",        // ← ReusableForm gère ce type et convertit en base64
      accept: "image/*",
      required: true,      // Obligatoire à la création — backend en fera de même
      fullWidth: true,     // Occupe toute la largeur du formulaire
      helperText: "JPG, PNG ou WEBP — 5 Mo maximum. L'image apparaîtra au centre de la carte du véhicule.",
    },
  ];

  // ---- Filtrage des véhicules selon la catégorie et le statut sélectionnés ----
  const filteredVehicles = useMemo(() => {
    if (!vehicles) return [];
    return vehicles.filter((v) => {
      const matchCat  = selectedCatFilter   === "ALL" || v.categoryId === selectedCatFilter;
      const hasActiveReservation = (reservations || []).some((reservation) =>
        String(reservation.vehicleId) === String(v.id)
        && ["EN_ATTENTE", "CONFIRMEE"].includes(reservation.status)
      );
      const matchStat = selectedStatusFilter === "ALL"
        || (selectedStatusFilter === "AVEC_RESERVATION" ? hasActiveReservation : v.status === selectedStatusFilter);
      return matchCat && matchStat;
    });
  }, [vehicles, reservations, selectedCatFilter, selectedStatusFilter]);

  const vehiclePageCount = Math.max(1, Math.ceil(filteredVehicles.length / VEHICLES_PER_PAGE));
  const visiblePage = Math.min(vehiclePage, vehiclePageCount);
  const visibleVehicles = filteredVehicles.slice(
    (visiblePage - 1) * VEHICLES_PER_PAGE,
    visiblePage * VEHICLES_PER_PAGE
  );

  // =========================================================================
  // HANDLERS (actions utilisateur)
  // =========================================================================

  /** Ouvre le formulaire en mode CRÉATION */
  const handleCreate = () => {
    setEditingVehicle(null);   // null = pas de données pré-remplies
    setShowFormModal(true);
  };

  /** Ouvre le formulaire en mode ÉDITION avec les données du véhicule */
  const handleEdit = (veh) => {
    setEditingVehicle(veh);
    setShowFormModal(true);
  };

  /**
   * Soumission du formulaire (création ou mise à jour).
   * formData contient toutes les valeurs saisies, dont imageUrl en base64.
   */
  const handleSubmitForm = async (formData) => {
    setSubmitting(true);
    try {
      if (editingVehicle) {
        // --- MISE À JOUR : on envoie toutes les modifications ---
        await updateVehicle(editingVehicle.id, formData);
        toast.success(`Véhicule ${formData.brand} ${formData.model} mis à jour.`);
      } else {
        // --- CRÉATION : nouvelle fiche véhicule avec photo ---
        await createVehicle(formData);
        toast.success(`Véhicule ${formData.brand} ${formData.model} ajouté au parc.`);
      }
      setShowFormModal(false);
      setEditingVehicle(null);
      await refetchVehicles(); // Recharge la liste depuis le mock
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Erreur de sauvegarde");
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Demande de suppression : vérifie d'abord que le véhicule n'est pas loué.
   * Les véhicules avec statut "LOUE" ne peuvent pas être supprimés (règle métier).
   */
  const handleDeletePrompt = (veh) => {
    if (veh.status === "LOUE") {
      toast.error("Règle métier : Impossible de supprimer un véhicule actuellement loué.");
      return;
    }
    setVehicleToDelete(veh);
    setShowConfirmDelete(true);
  };

  /** Confirme et exécute la suppression après confirmation de l'utilisateur */
  const confirmDelete = async () => {
    if (!vehicleToDelete) return;
    setSubmitting(true);
    try {
      await deleteVehicle(vehicleToDelete.id);
      toast.success(`Véhicule ${vehicleToDelete.brand} ${vehicleToDelete.model} supprimé.`);
      setShowConfirmDelete(false);
      setVehicleToDelete(null);
      await refetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Erreur lors de la suppression");
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // CONFIGURATION DU TABLEAU (mode "table")
  // Les colonnes définissent ce qui s'affiche dans TableUI
  // =========================================================================
  const columns = [
    {
      key: "brand",
      label: "Véhicule",
      // Rendu personnalisé : Marque + Modèle en gras + plaque en sous-titre
      render: (_, v) => (
        <div>
          <div className="fw-bold">{v.brand} {v.model}</div>
          <small className="text-muted font-mono">{v.plateNumber}</small>
        </div>
      ),
    },
    {
      key: "categoryId",
      label: "Catégorie",
      render: (catId) => {
        // Cherche le nom de la catégorie dans la liste chargée
        const cat = categories?.find((c) => c.id === catId);
        return <span className="category-pill">{cat?.name || "Standard"}</span>;
      },
    },
    {
      key: "fuelType",
      label: "Énergie / Pl.",
      render: (_, v) => <span>{v.fuelType} • {v.seatCount} pl.</span>,
    },
    {
      key: "dailyRate",
      label: "Prix / Jour (USD)",
      // Affichage du tarif en dollars via formatCurrency (maintenant en USD)
      render: (rate) => <strong className="text-accent">{formatCurrency(rate)}</strong>,
    },
    {
      key: "mileage",
      label: "Kilométrage",
      render: (km) => <span className="font-mono">{Number(km).toLocaleString()} km</span>,
    },
    {
      key: "condition",
      label: "État",
      render: (cond) => (
        <span className={`badge ${cond === "Excellent" || cond === "Bon" ? "badge-success" : "badge-warning"}`}>
          {cond}
        </span>
      ),
    },
    {
      key: "status",
      label: "Statut",
      render: (status) => {
        const b = getStatusBadge(status);
        return <span className={`badge ${b.className}`}>{b.label}</span>;
      },
    },
  ];

  // Actions disponibles selon les permissions de l'utilisateur connecté
  const actions = [
    {
      key: "inspect",
      title: "Inspection 3D interactive",
      variant: "accent",
      icon: <Box size={15} />,
      onClick: (veh) => setInspectVehicle(veh),
    },
    {
      key: "history",
      title: "Historique des locations",
      variant: "neutral",
      icon: <Eye size={15} />,
      onClick: (veh) => setHistoryVehicle(veh),
    },
    // Bouton Modifier : visible uniquement si l'utilisateur peut gérer les véhicules
    ...(permissions.canManageVehicles
      ? [
          {
            key: "edit",
            title: "Modifier le véhicule",
            variant: "neutral",
            icon: <Edit2 size={15} />,
            onClick: handleEdit,
          },
        ]
      : []),
    // Bouton Supprimer : visible uniquement si l'utilisateur peut supprimer des enregistrements
    ...(permissions.canDeleteRecords
      ? [
          {
            key: "delete",
            title: "Supprimer du parc",
            variant: "danger",
            icon: <Trash2 size={15} />,
            onClick: handleDeletePrompt,
          },
        ]
      : []),
  ];

  // ---- Affichage du spinner pendant le chargement initial ----
  if (vLoading) return <LoadingState message="Chargement du parc automobile..." />;

  // =========================================================================
  // RENDU PRINCIPAL
  // =========================================================================
  return (
    <div className="vehicles-page">

      {/* -----------------------------------------------------------------
          EN-TÊTE DE PAGE
          Titre de la section + bouton d'ajout (si autorisé)
          ----------------------------------------------------------------- */}
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// GESTION DE LA FLOTTE AUTOMOBILE</span>
          <h2 className="page-title">PARC DES VÉHICULES</h2>
        </div>

        {/* Bouton "Ajouter un Véhicule" — visible uniquement pour les gestionnaires/admins */}
        {permissions.canManageVehicles && (
          <button type="button" className="btn btn-primary" onClick={handleCreate}>
            <Plus size={16} className="me-1" /> Ajouter un Véhicule
          </button>
        )}
      </div>

      {/* -----------------------------------------------------------------
          BARRE DE FILTRAGE + TOGGLE MODE D'AFFICHAGE
          ----------------------------------------------------------------- */}
      <div className="filter-card mb-4">
        <div className="filter-header">
          <Filter size={15} className="text-accent me-1" />
          <span>FILTRER LA FLOTTE</span>

          {/* Boutons bascule GRILLE / TABLEAU — placés à droite du titre du filtre */}
          <div className="view-toggle-btns" style={{ marginLeft: "auto", display: "flex", gap: "6px" }}>
            {/* Mode grille (CardP) */}
            <button
              type="button"
              className={`btn btn-sm ${viewMode === "grid" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("grid")}
              title="Affichage en grille de cartes"
            >
              <LayoutGrid size={14} />
            </button>
            {/* Mode tableau (TableUI) */}
            <button
              type="button"
              className={`btn btn-sm ${viewMode === "table" ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setViewMode("table")}
              title="Affichage en tableau"
            >
              <List size={14} />
            </button>
          </div>
        </div>

        {/* Contrôles de filtrage */}
        <div className="filter-controls-row">
          {/* Filtre par catégorie */}
          <div className="filter-item">
            <label htmlFor="vehicle-category-filter">Catégorie :</label>
            <select
              id="vehicle-category-filter"
              name="categoryFilter"
              value={selectedCatFilter}
              onChange={(e) => { setSelectedCatFilter(e.target.value); setVehiclePage(1); }}
              className="form-control-sm"
            >
              <option value="ALL">Toutes les catégories ({vehicles?.length})</option>
              {categories?.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre par statut */}
          <div className="filter-item">
            <label htmlFor="vehicle-status-filter">Statut de disponibilité :</label>
            <select
              id="vehicle-status-filter"
              name="statusFilter"
              value={selectedStatusFilter}
              onChange={(e) => { setSelectedStatusFilter(e.target.value); setVehiclePage(1); }}
              className="form-control-sm"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="DISPONIBLE">DISPONIBLE</option>
              <option value="LOUE">LOUÉ</option>
              <option value="EN_MAINTENANCE">EN MAINTENANCE</option>
              <option value="RESERVE">RÉSERVÉ</option>
              <option value="AVEC_RESERVATION">AVEC RÉSERVATION ACTIVE</option>
            </select>
          </div>

          {/* Bouton de réinitialisation des filtres (visible seulement si un filtre est actif) */}
          {(selectedCatFilter !== "ALL" || selectedStatusFilter !== "ALL") && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary align-self-end"
              onClick={() => {
                setSelectedCatFilter("ALL");
                setSelectedStatusFilter("ALL");
                setVehiclePage(1);
              }}
            >
              Réinitialiser filtres
            </button>
          )}
        </div>
      </div>

      {/* -----------------------------------------------------------------
          AFFICHAGE DES VÉHICULES
          Deux modes : grille de cartes CardP ou tableau classique
          ----------------------------------------------------------------- */}

      {viewMode === "grid" ? (
        <>
        <div
          className="vehicles-card-grid"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "24px",
            justifyContent: "flex-start",
            padding: "8px 0 32px",
          }}
        >
          {filteredVehicles.length === 0 ? (
            /* Message si aucun véhicule ne correspond aux filtres actifs */
            <div style={{ padding: "48px", textAlign: "center", width: "100%", color: "#5e5a50" }}>
              <p style={{ fontFamily: "monospace", fontSize: "13px" }}>
                Aucun véhicule ne correspond aux filtres sélectionnés.
              </p>
            </div>
          ) : (
            visibleVehicles.map((v) => {
              // Retrouve l'objet catégorie complet pour afficher son nom dans la carte
              const cat = categories?.find((c) => c.id === v.categoryId);

              return (
                <div key={v.id} style={{ position: "relative" }}>
                  {/*
                   * CardP reçoit les données du véhicule formatées :
                   * - title        : "Marque Modèle"
                   * - description  : "Plaque • Année • Carburant • X pl."
                   * - price        : tarif journalier brut (formaté en $ dans CardP)
                   * - categoryName : nom de la catégorie
                   * - status       : DISPONIBLE / LOUE / EN_MAINTENANCE / RESERVE
                   * - imageUrl     : photo base64 ou URL backend
                   */}
                  <CardP
                    title={`${v.brand} ${v.model}`}
                    description={`${v.plateNumber} • ${v.year} • ${v.fuelType} • ${v.seatCount} pl.`}
                    price={v.dailyRate}
                    categoryName={cat?.name}
                    status={v.status}
                    imageUrl={v.imageUrl}
                  />

                  {/* Boutons d'action flottants au dessus de la carte (Inspect / Edit / Delete) */}
                  <div
                    className="card-action-overlay"
                    style={{
                      position: "absolute",
                      top: "calc(15% + 8px)",
                      right: "8px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      zIndex: 10,
                    }}
                  >
                    {/* Inspection 3D */}
                    <button
                      type="button"
                      className="btn btn-sm btn-accent"
                      title="Inspection 3D interactive"
                      onClick={() => setInspectVehicle(v)}
                      style={{ padding: "4px 7px" }}
                    >
                      <Box size={13} />
                    </button>

                    {/* Historique des locations */}
                    <button
                      type="button"
                      className="btn btn-sm btn-neutral"
                      title="Historique des locations"
                      onClick={() => setHistoryVehicle(v)}
                      style={{ padding: "4px 7px" }}
                    >
                      <Eye size={13} />
                    </button>

                    {/* Modifier — affiché uniquement si permission */}
                    {permissions.canManageVehicles && (
                      <button
                        type="button"
                        className="btn btn-sm btn-neutral"
                        title="Modifier le véhicule"
                        onClick={() => handleEdit(v)}
                        style={{ padding: "4px 7px" }}
                      >
                        <Edit2 size={13} />
                      </button>
                    )}

                    {/* Supprimer — affiché uniquement si permission */}
                    {permissions.canDeleteRecords && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        title="Supprimer du parc"
                        onClick={() => handleDeletePrompt(v)}
                        style={{ padding: "4px 7px" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        {filteredVehicles.length > 0 && (
          <nav className="vehicle-pagination" aria-label="Pagination des véhicules">
            <span className="text-muted">
              {((visiblePage - 1) * VEHICLES_PER_PAGE) + 1}–{Math.min(visiblePage * VEHICLES_PER_PAGE, filteredVehicles.length)} sur {filteredVehicles.length} véhicules
            </span>
            <div className="vehicle-pagination-controls">
              <button type="button" className="btn-page" disabled={visiblePage === 1}
                onClick={() => setVehiclePage(visiblePage - 1)}>Précédent</button>
              <span aria-live="polite">Page {visiblePage} / {vehiclePageCount}</span>
              <button type="button" className="btn-page" disabled={visiblePage === vehiclePageCount}
                onClick={() => setVehiclePage(visiblePage + 1)}>Suivant</button>
            </div>
          </nav>
        )}
        </>
      ) : (
        /*
         * MODE TABLEAU — Affichage classique via le composant TableUI réutilisable.
         * Mêmes données, présentées en lignes avec actions sur chaque ligne.
         */
        <TableUI
          columns={columns}
          data={filteredVehicles}
          dataPerPageDefault={VEHICLES_PER_PAGE}
          actions={actions}
          exportFilename="flotte_vehicules"
          title={`Véhicules Référencés (${filteredVehicles.length})`}
        />
      )}

      {/* =================================================================
          MODALES
          ================================================================= */}

      {/* -----------------------------------------------------------------
          MODALE CRÉATION / ÉDITION via ReusableForm
          size="lg" pour afficher confortablement tous les champs
          ----------------------------------------------------------------- */}
      <ModalUi
        show={showFormModal}
        title={
          editingVehicle
            ? `Modifier : ${editingVehicle.brand} ${editingVehicle.model}`
            : "Ajouter un Véhicule"
        }
        onClose={() => setShowFormModal(false)}
        size="lg"
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingVehicle || {
              // Valeurs par défaut pour un nouveau véhicule
              brand:      "",
              model:      "",
              plateNumber:"",
              year:       2024,
              color:      "Blanc",
              fuelType:   "Essence",
              seatCount:  5,
              categoryId: categories?.[0]?.id || "",
              dailyRate:  50,
              mileage:    0,
              condition:  "Excellent",
              status:     "DISPONIBLE",
              imageUrl:   "",   // ← sera rempli par l'upload dans ReusableForm
            }
          }
          onSubmit={handleSubmitForm}
          isSubmitting={submitting}
          buttonText={editingVehicle ? "Mettre à jour" : "Enregistrer dans la flotte"}
          onCancel={() => setShowFormModal(false)}
        />
      </ModalUi>

      {/* -----------------------------------------------------------------
          MODALE CONFIRMATION DE SUPPRESSION
          Affiche un message d'avertissement avec détails du véhicule
          ----------------------------------------------------------------- */}
      <ConfirmModal
        show={showConfirmDelete}
        title="Supprimer un véhicule"
        message={`Confirmez-vous le retrait définitif du véhicule « ${vehicleToDelete?.brand} ${vehicleToDelete?.model} » (${vehicleToDelete?.plateNumber}) ? Cette action est irréversible.`}
        confirmText="Supprimer définitivement"
        onConfirm={confirmDelete}
        onClose={() => setShowConfirmDelete(false)}
        isSubmitting={submitting}
      />

      {/* -----------------------------------------------------------------
          MODALE INSPECTION 3D INTERACTIVE
          ThreeCarViewer = composant 3D WebGL — NE PAS MODIFIER
          ----------------------------------------------------------------- */}
      <ModalUi
        show={Boolean(inspectVehicle)}
        title={`INSPECTION 3D // ${inspectVehicle?.brand} ${inspectVehicle?.model} [${inspectVehicle?.plateNumber}]`}
        onClose={() => setInspectVehicle(null)}
        size="lg"
      >
        {inspectVehicle && (
          <div>
            {/* Visualiseur 3D — couleur adaptée à la couleur réelle du véhicule */}
            <ThreeCarViewer
              modelType="sedan"
              showGrid={false}
              height="350px"
              initialColor={
                inspectVehicle.color?.toLowerCase().includes("noir")
                  ? "#18181b"    // Voiture noire → modèle 3D noir
                  : "#ffffff"    // Toute autre couleur → modèle 3D blanc
              }
              vehicleName={`${inspectVehicle.brand.toUpperCase()} ${inspectVehicle.model.toUpperCase()}`}
            />
            {/* Statistiques clés sous le viewer 3D */}
            <div className="vehicle-inspect-stats mt-3">
              <div className="stat-pill">
                <span>Catégorie :</span>
                <strong>{categories?.find((c) => c.id === inspectVehicle.categoryId)?.name || "—"}</strong>
              </div>
              <div className="stat-pill">
                <span>Kilométrage :</span>
                <strong>{Number(inspectVehicle.mileage).toLocaleString()} km</strong>
              </div>
              <div className="stat-pill">
                <span>Tarif Journalier :</span>
                {/* formatCurrency retourne maintenant "$XX.XX" (USD) */}
                <strong className="text-accent">{formatCurrency(inspectVehicle.dailyRate)}/j</strong>
              </div>
              <div className="stat-pill">
                <span>Statut :</span>
                <strong className="text-warning">{inspectVehicle.status}</strong>
              </div>
            </div>
          </div>
        )}
      </ModalUi>

      {/* -----------------------------------------------------------------
          MODALE HISTORIQUE DES LOCATIONS DU VÉHICULE
          Filtre les locations de la liste globale pour ce véhicule
          ----------------------------------------------------------------- */}
      <ModalUi
        show={Boolean(historyVehicle)}
        title={`Historique des locations : ${historyVehicle?.brand} ${historyVehicle?.model}`}
        onClose={() => setHistoryVehicle(null)}
        size="md"
      >
        {historyVehicle && (
          <div>
            {/* Résumé rapide */}
            <div className="history-summary mb-3">
              <span>Immatriculation : <strong>{historyVehicle.plateNumber}</strong></span>
              <span>Total locations : <strong>
                {rentals?.filter((r) => r.vehicleId === historyVehicle.id).length || 0}
              </strong></span>
            </div>

            {/* Tableau des locations de ce véhicule */}
            <div className="table-responsive">
              <table className="app-table-mini">
                <thead>
                  <tr>
                    <th>Contrat</th>
                    <th>Date début</th>
                    <th>Date fin</th>
                    <th>Total (USD)</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {rentals
                    ?.filter((r) => r.vehicleId === historyVehicle.id)
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>#{r.id}</strong></td>
                        <td>{r.startDate}</td>
                        <td>{r.expectedEndDate}</td>
                        {/* Montant formaté en USD */}
                        <td>{formatCurrency(r.totalAmount)}</td>
                        <td><span className="badge badge-secondary">{r.status}</span></td>
                      </tr>
                    ))}

                  {/* Message si aucune location trouvée pour ce véhicule */}
                  {rentals?.filter((r) => r.vehicleId === historyVehicle.id).length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-3 text-muted">
                        Aucune location enregistrée pour ce véhicule pour le moment.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ModalUi>

    </div>
  );
}

export default Vehicles;
