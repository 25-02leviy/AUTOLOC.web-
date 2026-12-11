// src/pages/suppliers/Suppliers.jsx
import { useState } from "react";
import { Plus, Edit2, Trash2, Truck } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/authContext";

export function Suppliers() {
  const toast = useToast();
  const { permissions } = useAuth();
  const { data: suppliers, loading, reFetch } = useFetch(getSuppliers);

  const [showModal, setShowModal] = useState(false);
  const [editingSup, setEditingSup] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [supToDelete, setSupToDelete] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const formFields = [
    { name: "name", label: "Raison sociale / Entreprise", placeholder: "Ex: TotalEnergies, Garage Pro", required: true },
    { name: "contact", label: "Coordonnées du fournisseur", type: "textarea", rows: 3, required: true },
  ];

  // Le DTO SupplierDto attend un champ contact unique; le formulaire suit directement ce contrat.
  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingSup) {
        await updateSupplier(editingSup.id, formData);
        toast.success(`Prestataire « ${formData.name} » mis à jour.`);
      } else {
        await createSupplier(formData);
        toast.success(`Nouveau prestataire « ${formData.name} » enregistré.`);
      }
      setShowModal(false);
      setEditingSup(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!supToDelete) return;
    setSubmitting(true);
    try {
      await deleteSupplier(supToDelete.id);
      toast.success("Fournisseur retiré de l'annuaire.");
      setShowDelete(false);
      setSupToDelete(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Nom de la boîte / Personne ( Contact )",

      render: (_, s) => (
        <div>
          <strong>{s.name}</strong>
          {s.contact && <small className="text-muted"> ({s.contact})</small>}
        </div>
      ),
    },
  ];

  const actions = permissions.isManager
    ? [
        {
          key: "edit",
          title: "Modifier",
          variant: "neutral",
          icon: <Edit2 size={15} />,
          onClick: (s) => {
            setEditingSup(s);
            setShowModal(true);
          },
        },
        {
          key: "delete",
          title: "Supprimer",
          variant: "danger",
          icon: <Trash2 size={15} />,
          onClick: (s) => {
            setSupToDelete(s);
            setShowDelete(true);
          },
        },
      ]
    : [];

  if (loading) return <LoadingState message="Chargement des fournisseurs..." />;

  return (
    <div className="suppliers-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// PARTENAIRES ET SERVICES EXTERNES</span>
          <h2 className="page-title">ANNUAIRE FOURNISSEURS</h2>
        </div>
        {permissions.isManager && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingSup(null);
              setShowModal(true);
            }}
          >
            <Plus size={16} className="me-1" /> Ajouter un Fournisseur
          </button>
        )}
      </div>

      <TableUI
        columns={columns}
        data={suppliers || []}
        actions={actions}
        exportFilename="annuaire_fournisseurs"
        title="Prestataires Conventionnés"
      />

      <ModalUi
        show={showModal}
        title={editingSup ? `Modifier : ${editingSup.name}` : "Nouveau Fournisseur"}
        onClose={() => setShowModal(false)}
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingSup || {
              name: "",
              contact: "",
            }
          }
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      <ConfirmModal
        show={showDelete}
        title="Supprimer un prestataire"
        message={`Confirmez-vous le retrait de l'annuaire du fournisseur « ${supToDelete?.name} » ?`}
        onConfirm={confirmDelete}
        onClose={() => setShowDelete(false)}
        isSubmitting={submitting}
      />
    </div>
  );
}

export default Suppliers;
