// src/pages/clients/Clients.jsx
import { useState } from "react";
import { Plus, Edit2, Trash2, Eye } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  getRentals,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatCurrency } from "../../utils/formatters";
import { useAuth } from "../../context/authContext";

export function Clients() {
  const toast = useToast();
  const { permissions } = useAuth();
  const { data: clients, loading, reFetch } = useFetch(getClients);
  const { data: rentals } = useFetch(getRentals);

  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);
  const [historyClient, setHistoryClient] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const formFields = [
    { name: "firstName", label: "Prénom", placeholder: "Ex: Jean-Yves", required: true },
    { name: "lastName", label: "Nom de famille", placeholder: "Ex: Dumas", required: true },
    { name: "phone", label: "Numéro de téléphone", placeholder: "Ex: +33 6 12 34 56 78", required: true },
    { name: "email", label: "Adresse électronique", type: "email", placeholder: "client@email.com", required: true },
    { name: "idNumber", label: "NIF (nombre entier)", type: "number", min: 1, step: 1, placeholder: "Ex: 123456", required: true },
    { name: "driverLicenseNumber", label: "Numéro de permis (nombre entier)", type: "number", min: 1, step: 1, placeholder: "Ex: 789012", required: true },
    { name: "address", label: "Adresse postale complète", type: "textarea", fullWidth: true, rows: 2, required: true },
  ];

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingClient) {
        await updateClient(editingClient.id, formData);
        toast.success(`Client ${formData.firstName} ${formData.lastName} mis à jour.`);
      } else {
        await createClient(formData);
        toast.success(`Nouveau client ${formData.firstName} ${formData.lastName} enregistré.`);
      }
      setShowModal(false);
      setEditingClient(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePrompt = (cli) => {
    const hasActive = rentals?.some((r) => r.clientId === cli.id && r.status === "EN_COURS");
    if (hasActive) {
      toast.error("Impossible de supprimer un client ayant une location en cours.");
      return;
    }
    setClientToDelete(cli);
    setShowDelete(true);
  };

  const confirmDelete = async () => {
    if (!clientToDelete) return;
    setSubmitting(true);
    try {
      await deleteClient(clientToDelete.id);
      toast.success("Dossier client supprimé.");
      setShowDelete(false);
      setClientToDelete(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "lastName",
      label: "Client",
      render: (_, cli) => (
        <div>
          <strong className="text-dark">
            {cli.lastName?.toUpperCase()} {cli.firstName}
          </strong>
          <div className="text-muted font-mono small">{cli.email || "Sans email"}</div>
        </div>
      ),
    },
    {
      key: "phone",
      label: "Téléphone",
      render: (phone) => <span className="font-mono">{phone}</span>,
    },
    {
      key: "idNumber",
      label: "Pièce d'identité",
      render: (idNum) => <span className="font-mono badge badge-secondary">{idNum}</span>,
    },
    {
      key: "driverLicenseNumber",
      label: "N° Permis",
      render: (perm) => <span className="font-mono text-accent">{perm || "—"}</span>,
    },
    {
      key: "registeredAt",
      label: "Inscrit le",
      render: (d) => formatDate(d),
    },
  ];

  const actions = [
    {
      key: "history",
      title: "Historique des locations",
      variant: "neutral",
      icon: <Eye size={15} />,
      onClick: (cli) => setHistoryClient(cli),
    },
    ...(permissions.canManageClients || permissions.isManager
      ? [
          {
            key: "edit",
            title: "Modifier",
            variant: "neutral",
            icon: <Edit2 size={15} />,
            onClick: (cli) => {
              setEditingClient(cli);
              setShowModal(true);
            },
          },
        ]
      : []),
    ...(permissions.canDeleteRecords
      ? [
          {
            key: "delete",
            title: "Supprimer",
            variant: "danger",
            icon: <Trash2 size={15} />,
            onClick: handleDeletePrompt,
          },
        ]
      : []),
  ];

  if (loading) return <LoadingState message="Chargement des clients..." />;

  return (
    <div className="clients-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// RÉPERTOIRE DES CONDUCTEURS ET LOCATAIRES</span>
          <h2 className="page-title">FICHIER CLIENTS</h2>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingClient(null);
            setShowModal(true);
          }}
        >
          <Plus size={16} className="me-1" /> Nouveau Client
        </button>
      </div>

      <TableUI
        columns={columns}
        data={clients || []}
        actions={actions}
        exportFilename="fichier_clients"
        title={`Clients Enregistrés (${clients?.length || 0})`}
      />

      <ModalUi
        show={showModal}
        title={editingClient ? `Modifier : ${editingClient.firstName} ${editingClient.lastName}` : "Enregistrer un Nouveau Client"}
        onClose={() => setShowModal(false)}
        size="lg"
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingClient || {
              firstName: "",
              lastName: "",
              phone: "",
              email: "",
              idNumber: "",
              driverLicenseNumber: "",
              address: "",
            }
          }
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      <ConfirmModal
        show={showDelete}
        title="Supprimer un client"
        message={`Confirmez-vous la suppression du client « ${clientToDelete?.firstName} ${clientToDelete?.lastName} » ?`}
        onConfirm={confirmDelete}
        onClose={() => setShowDelete(false)}
        isSubmitting={submitting}
      />

      {/* MODAL HISTORIQUE DU CLIENT */}
      <ModalUi
        show={Boolean(historyClient)}
        title={`Historique de location : ${historyClient?.firstName} ${historyClient?.lastName}`}
        onClose={() => setHistoryClient(null)}
      >
        {historyClient && (
          <div>
            <div className="history-summary mb-3">
              <span>Téléphone : <strong>{historyClient.phone}</strong></span>
              <span>Permis : <strong>{historyClient.driverLicenseNumber}</strong></span>
            </div>
            <div className="table-responsive">
              <table className="app-table-mini">
                <thead>
                  <tr>
                    <th>Contrat</th>
                    <th>Période</th>
                    <th>Montant Total</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {rentals
                    ?.filter((r) => r.clientId === historyClient.id)
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>#{r.id}</strong></td>
                        <td>{formatDate(r.startDate)} → {formatDate(r.expectedEndDate)}</td>
                        <td>{formatCurrency(r.totalAmount)}</td>
                        <td><span className="badge badge-secondary">{r.status}</span></td>
                      </tr>
                    ))}
                  {rentals?.filter((r) => r.clientId === historyClient.id).length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center py-3 text-muted">
                        Aucune location enregistrée pour ce client.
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

export default Clients;
