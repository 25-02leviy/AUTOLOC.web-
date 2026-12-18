// src/pages/rentals/Rentals.jsx
import { useState, useMemo, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus, Key, CheckCircle, CreditCard, Eye, RotateCcw } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getRentals,
  createRental,
  returnVehicleRental,
  getClients,
  getVehicles,
  getReservations,
  createPayment,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatCurrency, getStatusBadge } from "../../utils/formatters";
import dayjs from "dayjs";
import { useAuth } from "../../context/authContext";

export function Rentals() {
  const toast = useToast();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: rentals, loading, reFetch } = useFetch(getRentals);
  const { data: clients } = useFetch(getClients);
  const { data: vehicles, reFetch: refetchVehicles } = useFetch(getVehicles);
  const { data: reservations, reFetch: refetchReservations } = useFetch(getReservations);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReservationPicker, setShowReservationPicker] = useState(false);
  const [showConvertedReservations, setShowConvertedReservations] = useState(false);
  const [reservationSelection, setReservationSelection] = useState("");
  const [reservationToConvert, setReservationToConvert] = useState(null);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [activeRental, setActiveRental] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!location.state?.openCreateRental) return;
    setReservationToConvert(null);
    setShowCreateModal(true);
    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: null,
    });
  }, [location, navigate]);

  const confirmedReservations = useMemo(
    () => (reservations || []).filter((reservation) => reservation.status === "CONFIRMEE"),
    [reservations]
  );
  const convertedReservations = useMemo(
    () => (reservations || []).filter((reservation) => reservation.status === "CONVERTIE"),
    [reservations]
  );

  const clientOptions = useMemo(
    () => (clients || []).map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` })),
    [clients]
  );

  const availableVehicleOptions = useMemo(
    () =>
      (vehicles || [])
        .filter((v) =>
          v.status === "DISPONIBLE" ||
          v.status === "RESERVE" ||
          (reservationToConvert && String(v.id) === String(reservationToConvert.vehicleId))
        )
        .map((v) => ({
          value: v.id,
          label: `${v.brand} ${v.model} [${v.plateNumber}] - $${v.dailyRate}/j`,
        })),
    [vehicles, reservationToConvert]
  );

  const createFormFields = useMemo(
    () => [
      {
        name: "clientId",
        label: "Client locataire",
        type: "select",
        options: clientOptions,
        required: true,
        disabled: !!reservationToConvert,
      },
      {
        name: "vehicleId",
        label: "Véhicule à louer",
        type: "select",
        options: availableVehicleOptions,
        required: true,
        disabled: !!reservationToConvert,
      },
      {
        name: "startDate",
        label: "Date de départ",
        type: "date",
        required: true,
        disabled: !!reservationToConvert,
      },
      {
        name: "expectedEndDate",
        label: "Date de retour prévue",
        type: "date",
        required: true,
        disabled: !!reservationToConvert,
      },
      { name: "startMileage", label: "Kilométrage de départ (km)", type: "number", min: 0, required: true },
      {
        name: "dailyRate",
        label: "Tarif journalier convenu ($/j)",
        type: "number",
        min: 10,
        required: true,
        disabled: !!reservationToConvert,
      },
    ],
    [availableVehicleOptions, clientOptions, reservationToConvert]
  );

  const createInitialData = useMemo(() => {
    const reservationVehicle = reservationToConvert
      ? vehicles?.find((vehicle) => String(vehicle.id) === String(reservationToConvert.vehicleId))
      : null;
    return {
      clientId: reservationToConvert?.clientId ?? clients?.[0]?.id ?? "",
      vehicleId: reservationToConvert?.vehicleId ?? availableVehicleOptions?.[0]?.value ?? "",
      startDate: reservationToConvert?.startDate ?? dayjs().format("YYYY-MM-DD"),
      expectedEndDate: reservationToConvert?.endDate ?? dayjs().add(3, "day").format("YYYY-MM-DD"),
      startMileage: reservationVehicle?.mileage ?? 20000,
      dailyRate: reservationToConvert?.dailyRate ?? 60,
    };
  }, [reservationToConvert, vehicles, clients, availableVehicleOptions]);

  const loadSelectedReservation = () => {
    const reservation = confirmedReservations.find(
      (item) => String(item.id) === String(reservationSelection)
    );
    if (!reservation) return;
    setReservationToConvert(reservation);
    setShowReservationPicker(false);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await createRental({
        ...formData,
        ...(reservationToConvert ? { reservationId: reservationToConvert.id } : {}),
        recordedBy: user?.fullname || "Agent d'accueil",
      });
      toast.success("Contrat de location ouvert avec succès.");
      setShowCreateModal(false);
      setReservationToConvert(null);
      await reFetch();
      await refetchVehicles();
      await refetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnSubmit = async (formData) => {
    if (!activeRental) return;
    setSubmitting(true);
    try {
      await returnVehicleRental(activeRental.id, formData);
      toast.success(`Véhicule restitué pour le contrat #${activeRental.id}. Le véhicule est de nouveau disponible.`);
      setShowReturnModal(false);
      setActiveRental(null);
      await reFetch();
      await refetchVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSubmit = async (formData) => {
    if (!activeRental) return;
    setSubmitting(true);
    try {
      await createPayment({
        rentalId: activeRental.id,
        amount: Number(formData.amount),
        paymentMethod: formData.paymentMethod,
        reference: formData.reference,
        date: formData.date,
      });
      toast.success(`Paiement de ${formatCurrency(formData.amount)} enregistré.`);
      setShowPayModal(false);
      setActiveRental(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "id",
      label: "Contrat",
      render: (id) => <strong className="font-mono">#{id}</strong>,
    },
    {
      key: "reservationId",
      label: "Réservation source",
      render: (id) =>
        id ? <span className="font-mono text-accent">Réservation #{id} · convertie</span> : "Location directe",
    },
    {
      key: "clientId",
      label: "Client",
      render: (cliId) => {
        const c = clients?.find((cl) => cl.id === cliId);
        return c ? <div><strong>{c.lastName?.toUpperCase()}</strong> {c.firstName}</div> : "Client";
      },
    },
    {
      key: "vehicleId",
      label: "Véhicule",
      render: (vId) => {
        const v = vehicles?.find((vh) => vh.id === vId);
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
          {formatDate(r.startDate)} → {formatDate(r.expectedEndDate)}
        </span>
      ),
    },
    {
      key: "totalAmount",
      label: "Montant Total",
      render: (tot) => <strong>{formatCurrency(tot)}</strong>,
    },
    {
      key: "paidAmount",
      label: "Payé / Reste",
      render: (_, r) => {
        const rest = r.totalAmount - (r.paidAmount || 0);
        return (
          <div>
            <span className="text-success">{formatCurrency(r.paidAmount || 0)}</span>
            {rest > 0 ? (
              <span className="d-block text-danger small font-mono"> (Dû : {formatCurrency(rest)})</span>
            ) : (
              <span className="d-block text-muted small font-mono"> (Soldé)</span>
            )}
          </div>
        );
      },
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
      key: "return",
      title: "Enregistrer le retour du véhicule",
      label: "Retour",
      variant: "accent",
      icon: <RotateCcw size={14} />,
      condition: (r) => r.status === "EN_COURS",
      onClick: (r) => {
        setActiveRental(r);
        setShowReturnModal(true);
      },
    },
    {
      key: "pay",
      title: "Encaisser un paiement",
      label: "Payer",
      variant: "success",
      icon: <CreditCard size={14} />,
      condition: (r) => r.totalAmount > (r.paidAmount || 0),
      onClick: (r) => {
        setActiveRental(r);
        setShowPayModal(true);
      },
    },
  ];

  if (loading) return <LoadingState message="Chargement des locations..." />;

  const remainingForActive = activeRental ? activeRental.totalAmount - (activeRental.paidAmount || 0) : 0;

  return (
    <div className="rentals-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// GESTION CENTRALE DES CONTRATS</span>
          <h2 className="page-title">LOCATIONS EN COURS & HISTORIQUE</h2>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowConvertedReservations(true)}
            disabled={convertedReservations.length === 0}
          >
            Réservations converties
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setReservationSelection(String(confirmedReservations[0]?.id || ""));
              setShowReservationPicker(true);
            }}
            disabled={confirmedReservations.length === 0}
          >
            Charger une réservation
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setReservationToConvert(null);
              setShowCreateModal(true);
            }}
          >
            <Plus size={16} className="me-1" /> Nouvelle Location
          </button>
        </div>
      </div>

      <TableUI
        columns={columns}
        data={rentals || []}
        actions={actions}
        exportFilename="contrats_location"
        title={`Contrats de Location (${rentals?.length || 0})`}
      />

      {/* MODAL NOUVELLE LOCATION */}
      <ModalUi
        show={showCreateModal}
        title={reservationToConvert
          ? `Valider la réservation #${reservationToConvert.id}`
          : "Créer un Contrat de Location"}
        onClose={() => {
          setShowCreateModal(false);
          setReservationToConvert(null);
        }}
        size="lg"
      >
        <ReusableForm
          fields={createFormFields}
          initialData={createInitialData}
          onSubmit={handleCreateSubmit}
          isSubmitting={submitting}
          buttonText={reservationToConvert
            ? "Valider la réservation & ouvrir le contrat"
            : "Valider & Ouvrir le Contrat"}
          onCancel={() => {
            setShowCreateModal(false);
            setReservationToConvert(null);
          }}
        />
      </ModalUi>

      <ModalUi
        show={showReservationPicker}
        title="Charger une réservation confirmée"
        onClose={() => setShowReservationPicker(false)}
      >
        {confirmedReservations.length > 0 ? (
          <>
            <div className="form-group">
              <label htmlFor="confirmed-reservation" className="form-label">
                Réservation à valider
              </label>
              <select
                id="confirmed-reservation"
                className="form-control"
                value={reservationSelection}
                onChange={(event) => setReservationSelection(event.target.value)}
              >
                {confirmedReservations.map((reservation) => {
                  const client = clients?.find((item) => String(item.id) === String(reservation.clientId));
                  const vehicle = vehicles?.find((item) => String(item.id) === String(reservation.vehicleId));
                  return (
                    <option key={reservation.id} value={reservation.id}>
                      #{reservation.id} · {client ? `${client.firstName} ${client.lastName}` : "Client"} · {vehicle ? `${vehicle.brand} ${vehicle.model}` : "Véhicule"} · {reservation.startDate} – {reservation.endDate}
                    </option>
                  );
                })}
              </select>
              <small className="form-text text-muted">
                La réservation passera à CONVERTIE après la création réussie du contrat.
              </small>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowReservationPicker(false)}
              >
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={loadSelectedReservation}
                disabled={!reservationSelection}
              >
                Charger la réservation
              </button>
            </div>
          </>
        ) : (
          <p>Aucune réservation confirmée en attente de validation.</p>
        )}
      </ModalUi>

      <ModalUi
        show={showConvertedReservations}
        title="Vérifier les réservations converties"
        onClose={() => setShowConvertedReservations(false)}
      >
        <div className="table-responsive">
          <table className="app-table">
            <thead>
              <tr>
                <th>Réservation</th>
                <th>Client / Véhicule</th>
                <th>Période</th>
                <th>Contrat associé</th>
              </tr>
            </thead>
            <tbody>
              {convertedReservations.map((reservation) => {
                const rental = (rentals || []).find(
                  (item) => String(item.reservationId) === String(reservation.id)
                );
                const client = clients?.find(
                  (item) => String(item.id) === String(reservation.clientId)
                );
                const vehicle = vehicles?.find(
                  (item) => String(item.id) === String(reservation.vehicleId)
                );
                return (
                  <tr key={reservation.id}>
                    <td>#{reservation.id}</td>
                    <td>
                      {client ? `${client.firstName} ${client.lastName}` : "Client"}<br />
                      <small className="text-muted">
                        {vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.plateNumber})` : "Véhicule"}
                      </small>
                    </td>
                    <td>{reservation.startDate} – {reservation.endDate}</td>
                    <td>
                      {rental
                        ? <span className="font-mono">Contrat #{rental.id}</span>
                        : <span className="text-danger">Contrat associé introuvable</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ModalUi>

      {/* MODAL ENREGISTRER RETOUR DE VÉHICULE */}
      <ModalUi
        show={showReturnModal}
        title={`Restitution Véhicule // Contrat #${activeRental?.id}`}
        onClose={() => setShowReturnModal(false)}
      >
        {activeRental && (
          <ReusableForm
            fields={[
              {
                name: "actualEndDate",
                label: "Date de retour effective",
                type: "date",
                max: dayjs().format("YYYY-MM-DD"),
                required: true,
              },
              {
                name: "endMileage",
                label: "Kilométrage au compteur de retour (km)",
                type: "number",
                min: activeRental.startMileage,
                required: true,
                helperText: `Kilométrage de départ : ${activeRental.startMileage} km`,
              },
              {
                name: "vehicleCondition",
                label: "État constaté lors de la restitution",
                type: "select",
                options: [
                  { value: "Excellent", label: "Excellent - Conforme à l'état initial" },
                  { value: "Bon", label: "Bon - Usure normale" },
                  { value: "Moyen", label: "Moyen - Nettoyage requis" },
                  { value: "En révision", label: "En révision - Choc ou anomalie détectée" },
                ],
                required: true,
              },
            ]}
            initialData={{
              actualEndDate: dayjs().format("YYYY-MM-DD"),
              endMileage: activeRental.startMileage + 150,
              vehicleCondition: "Bon",
            }}
            onSubmit={handleReturnSubmit}
            isSubmitting={submitting}
            buttonText="Clôturer la location et libérer le véhicule"
            onCancel={() => setShowReturnModal(false)}
          />
        )}
      </ModalUi>

      {/* MODAL ENCAISSEMENT PAIEMENT */}
      <ModalUi
        show={showPayModal}
        title={`Enregistrer Paiement // Contrat #${activeRental?.id}`}
        onClose={() => setShowPayModal(false)}
      >
        {activeRental && (
          <div>
            <div className="payment-modal-info mb-3">
              <span>|  Montant Total : <strong>{formatCurrency(activeRental.totalAmount)}</strong></span>
              <span> | Déjà Réglé : <strong className="text-success">{formatCurrency(activeRental.paidAmount || 0)}</strong></span>
              <span> | Reste à Payer : <strong className="text-danger">{formatCurrency(remainingForActive)} </strong>|</span>
            </div>
            {/* separete */}
<div className="section-transitional-divider1"></div>
  {/* separete */}
            <ReusableForm
              fields={[
                {
                  name: "amount",
                  label: "Montant encaissé ($)",
                  type: "number",
                  min: 1,
                  max: remainingForActive,
                  required: true,
                },
                {
                  name: "paymentMethod",
                  label: "Mode de règlement",
                  type: "select",
                  options: [
                    { value: "Carte bancaire", label: "Carte bancaire" },
                    { value: "Espèces", label: "Espèces" },
                    { value: "Virement bancaire", label: "Virement bancaire" },
                    { value: "Autre", label: "Autre" },
                  ],
                  required: true,
                },
                {
                  name: "reference",
                  label: "Référence de transaction / Quittance",
                  placeholder: "Ex: Reçu CB n°..., Chèque de caution...",
                  requiredWhen: (data) => data.paymentMethod !== "Espèces",
                  helperText: "Obligatoire pour tous les modes sauf les espèces.",
                },
                { name: "date", label: "Date du paiement", type: "date", max: dayjs().format("YYYY-MM-DD"), required: true },
              ]}
              initialData={{
                amount: remainingForActive,
                paymentMethod: "Carte bancaire",
                reference: "",
                date: dayjs().format("YYYY-MM-DD"),
              }}
              onSubmit={handlePaymentSubmit}
              isSubmitting={submitting}
              buttonText="Valider l'encaissement"
              onCancel={() => setShowPayModal(false)}
            />
          </div>
        )}
      </ModalUi>
    </div>
  );
}

export default Rentals;


            
