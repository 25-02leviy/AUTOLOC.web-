// src/pages/reservations/Reservations.jsx
import { useState, useMemo } from "react";
import { Plus, Edit2, XCircle, CheckCircle, ArrowRightCircle, Trash2, Calendar } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getReservations,
  createReservation,
  updateReservation,
  cancelReservation,
  deleteReservation,
  getClients,
  getVehicles,
  createRental,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatCurrency, getStatusBadge } from "../../utils/formatters";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";

export function Reservations() {
  const toast = useToast();
  const navigate = useNavigate();

  const { data: reservations, loading, reFetch } = useFetch(getReservations);
  const { data: clients } = useFetch(getClients);
  const { data: vehicles, reFetch: refetchVehicles } = useFetch(getVehicles);

  const [showModal, setShowModal] = useState(false);
  const [editingRes, setEditingRes] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [resToCancel, setResToCancel] = useState(null);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [resToConvert, setResToConvert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const clientOptions = useMemo(
    () => (clients || []).map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName} (${c.phone})` })),
    [clients]
  );

  const vehicleOptions = useMemo(
    () =>
      (vehicles || [])
        .filter((v) => v.status !== "EN_MAINTENANCE")
        .map((v) => ({
          value: v.id,
          label: `${v.brand} ${v.model} [${v.plateNumber}] - $${v.dailyRate}/j (${v.status})`,
        })),
    [vehicles]
  );

  const formFields = [
    { name: "clientId", label: "Client concerné", type: "select", options: clientOptions, required: true },
    { name: "vehicleId", label: "Véhicule demandé", type: "select", options: vehicleOptions, required: true },
    { name: "startDate", label: "Date de début", type: "date", required: true },
    { name: "endDate", label: "Date de fin", type: "date", required: true },
    { name: "dailyRate", label: "Tarif journalier négocié ($/j)", type: "number", min: 10, required: true },
    {
      name: "status",
      label: "Statut de réservation",
      type: "select",
      options: [
        { value: "CONFIRMEE", label: "CONFIRMEE" },
        { value: "EN_ATTENTE", label: "EN_ATTENTE" },
        { value: "CONVERTIE", label: "CONVERTIE (via contrat de location)", disabled: true },
      ],
      helperText: "Le statut CONVERTIE est défini automatiquement lors de l'ouverture du contrat.",
      required: true,
    },
  ];

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingRes) {
        await updateReservation(editingRes.id, formData);
        toast.success("Réservation mise à jour.");
      } else {
        await createReservation(formData);
        toast.success("Réservation créée avec succès.");
      }
      setShowModal(false);
      setEditingRes(null);
      await reFetch();
      await refetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelReservation = async () => {
    if (!resToCancel) return;
    setSubmitting(true);
    try {
      await cancelReservation(resToCancel.id);
      toast.warning(`Réservation #${resToCancel.id} annulée.`);
      setShowCancelModal(false);
      setResToCancel(null);
      await reFetch();
      await refetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertAction = async () => {
    if (!resToConvert) return;
    setSubmitting(true);
    try {
      const vehicle = vehicles?.find((v) => v.id === resToConvert.vehicleId);
      await createRental({
        reservationId: resToConvert.id,
        clientId: resToConvert.clientId,
        vehicleId: resToConvert.vehicleId,
        startDate: resToConvert.startDate,
        expectedEndDate: resToConvert.endDate,
        dailyRate: resToConvert.dailyRate,
        startMileage: vehicle?.mileage || 0,
      });
      toast.success(`Réservation convertie en contrat de location.`);
      setShowConvertModal(false);
      setResToConvert(null);
      await reFetch();
      await refetchVehicles();
      navigate("/rentals");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "id",
      label: "Réf.",
      render: (id) => <strong className="font-mono">#{id}</strong>,
    },
    {
      key: "clientId",
      label: "Client",
      render: (cliId) => {
        const c = clients?.find((cl) => cl.id === cliId);
        return c ? `${c.firstName} ${c.lastName}` : "Client inconnu";
      },
    },
    {
      key: "vehicleId",
      label: "Véhicule",
      render: (vehId) => {
        const v = vehicles?.find((vh) => vh.id === vehId);
        return v ? (
          <div>
            <span>{v.brand} {v.model}</span>
            <small className="d-block text-muted font-mono"> ( {v.plateNumber} )</small>
          </div>
        ) : "Véhicule";
      },
    },
    {
      key: "startDate",
      label: "Période",
      render: (_, r) => (
        <span>
          {formatDate(r.startDate)} → {formatDate(r.endDate)}
        </span>
      ),
    },
    {
      key: "estimatedTotal",
      label: "Montant Estimé",
      render: (tot) => <strong className="text-accent">{formatCurrency(tot)}</strong>,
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

  const actions = [
    {
      key: "convert",
      title: "Convertir en Location",
      variant: "success",
      icon: <ArrowRightCircle size={15} />,
      condition: (r) => r.status === "CONFIRMEE",
      onClick: (r) => {
        setResToConvert(r);
        setShowConvertModal(true);
      },
    },
    {
      key: "cancel",
      title: "Annuler la réservation",
      variant: "warning",
      icon: <XCircle size={15} />,
      condition: (r) => r.status === "CONFIRMEE" || r.status === "EN_ATTENTE",
      onClick: (r) => {
        setResToCancel(r);
        setShowCancelModal(true);
      },
    },
    {
      key: "edit",
      title: "Modifier",
      variant: "neutral",
      icon: <Edit2 size={15} />,
      condition: (r) => r.status !== "CONVERTIE" && r.status !== "ANNULEE",
      onClick: (r) => {
        setEditingRes(r);
        setShowModal(true);
      },
    },
  ];

  if (loading) return <LoadingState message="Chargement des réservations..." />;

  return (
    <div className="reservations-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// PLANNING PRÉVISIONNEL ET DISPONIBILITÉS</span>
          <h2 className="page-title">GESTION DES RÉSERVATIONS</h2>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingRes(null);
            setShowModal(true);
          }}
        >
          <Plus size={16} className="me-1" /> Créer une Réservation
        </button>
      </div>

      <TableUI
        columns={columns}
        data={reservations || []}
        actions={actions}
        exportFilename="reservations_flotte"
        title="Dossiers de Réservation"
      />

      {/* MODAL CRÉATION / ÉDITION */}
      <ModalUi
        show={showModal}
        title={editingRes ? `Modifier la réservation #${editingRes.id}` : "Nouvelle Réservation"}
        onClose={() => setShowModal(false)}
        size="lg"
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingRes || {
              clientId: clients?.[0]?.id || "",
              vehicleId: vehicles?.[0]?.id || "",
              startDate: dayjs().add(1, "day").format("YYYY-MM-DD"),
              endDate: dayjs().add(5, "day").format("YYYY-MM-DD"),
              dailyRate: 50,
              status: "CONFIRMEE",
            }
          }
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      {/* CONFIRMATION ANNULATION */}
      <ConfirmModal
        show={showCancelModal}
        title="Annuler la réservation"
        message={`Confirmez-vous l'annulation de la réservation #${resToCancel?.id} ? Le véhicule sera libéré dans le parc.`}
        variant="warning"
        confirmText="Annuler la réservation"
        onConfirm={handleCancelReservation}
        onClose={() => setShowCancelModal(false)}
        isSubmitting={submitting}
      />

      {/* CONFIRMATION CONVERSION EN LOCATION */}
      <ConfirmModal
        show={showConvertModal}
        title="Transformer en Location Réelle"
        message={`Voulez-vous transformer la réservation #${resToConvert?.id} en contrat de location effectif ? Le véhicule passera en statut 'LOUÉ'.`}
        variant="primary"
        confirmText="Créer le Contrat de Location"
        onConfirm={handleConvertAction}
        onClose={() => setShowConvertModal(false)}
        isSubmitting={submitting}
      />
    </div>
  );
}

export default Reservations;
