// src/pages/payments/Payments.jsx
import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getPayments,
  createPayment,
  getRentals,
  getClients,
  getVehicles,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { formatCurrency, formatDate } from "../../utils/formatters";
import dayjs from "dayjs";

export function Payments() {
  const toast = useToast();
  const { data: payments, loading, reFetch } = useFetch(getPayments);
  const { data: rentals } = useFetch(getRentals);
  const { data: clients } = useFetch(getClients);
  const { data: vehicles } = useFetch(getVehicles);

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pendingRentalOptions = useMemo(() => {
    return (rentals || [])
      .filter((r) => r.totalAmount > (r.paidAmount || 0))
      .map((r) => {
        const client = clients?.find((c) => c.id === r.clientId);
        const vehicle = vehicles?.find((v) => v.id === r.vehicleId);
        const due = r.totalAmount - (r.paidAmount || 0);
        return {
          value: r.id,
          label: `Contrat #${r.id} · ${client ? `${client.firstName} ${client.lastName}` : "Client"} · ${vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.plateNumber})` : "Véhicule"} · ${r.status === "EN_COURS" ? "En cours" : "Solde à régler"} · Solde : ${formatCurrency(due)}`,
        };
      });
  }, [rentals, clients, vehicles]);

  const formFields = [
    {
      name: "rentalId",
      label: "Location avec un solde à régler",
      type: "select",
      options: pendingRentalOptions,
      required: true,
    },
    {
      name: "amount",
      label: "Montant encaissé ($)",
      type: "number",
      min: 1,
      required: true,
      helperText: "Règle métier : Ne peut pas excéder le solde restant dû.",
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
      label: "Référence de transaction",
      placeholder: "Ex. : CB-REC-99412",
      requiredWhen: (data) => data.paymentMethod !== "Espèces",
      helperText: "Obligatoire pour tous les modes sauf les espèces.",
    },
    { name: "date", label: "Date du paiement", type: "date", max: dayjs().format("YYYY-MM-DD"), required: true },
  ];

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await createPayment(formData);
      toast.success(`Encaissement de ${formatCurrency(formData.amount)} validé.`);
      setShowModal(false);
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
      label: "Réf. Paiement",
      render: (id) => <strong className="font-mono">#{id}</strong>,
    },
    {
      key: "rentalId",
      label: "Contrat Associé",
      render: (rId) => {
        const r = rentals?.find((ren) => ren.id === rId);
        const cl = clients?.find((c) => c.id === r?.clientId);
        return (
          <div>
            <span className="font-mono text-accent">Contrat #{rId} </span>
            <small className="d-block text-muted">(Client conserné(e) : {cl ? `${cl.firstName} ${cl.lastName}` : "—"})</small>
          </div>
        );
      },
    },
    {
      key: "amount",
      label: "Montant Encaissé",
      render: (amt) => <strong className="text-success">{formatCurrency(amt)}</strong>,
    },
    {
      key: "paymentMethod",
      label: "Mode de Paiement",
      render: (m) => <span className="badge badge-secondary">{m}</span>,
    },
    {
      key: "paymentDate",
      label: "Date du Paiement",
      render: (d) => formatDate(d),
    },
    {
      key: "reference",
      label: "Quittance",
      render: (ref) => <span className="font-mono text-muted">{ref || "—"}</span>,
    },
  ];

  if (loading) return <LoadingState message="Chargement des encaissements..." />;

  const totalCollected = (payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="payments-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// SUIVI DE LA TRÉSORERIE ENTRANTE</span>
          <h2 className="page-title">JOURNAL DES PAIEMENTS</h2>
        </div>
        <div className="d-flex align-items-center gap-3">
          <div className="summary-stat-box">
            <span>Cumul Encaissé :</span>
            <strong className="text-success font-mono">{formatCurrency(totalCollected)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
            disabled={pendingRentalOptions.length === 0}
          >
            <Plus size={16} className="me-1" /> Nouvel Encaissement
          </button>
        </div>
      </div>

      <TableUI
        columns={columns}
        data={payments || []}
        exportFilename="journal_paiements"
        title="Transactions Validées"
      />

      <ModalUi
        show={showModal}
        title="Enregistrer un Règlement"
        onClose={() => setShowModal(false)}
      >
        <ReusableForm
          fields={formFields}
          initialData={{
            rentalId: pendingRentalOptions[0]?.value || "",
            amount: "",
            paymentMethod: "Carte bancaire",
            reference: "",
            date: dayjs().format("YYYY-MM-DD"),
          }}
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          buttonText="Valider le paiement"
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>
    </div>
  );
}

export default Payments;
