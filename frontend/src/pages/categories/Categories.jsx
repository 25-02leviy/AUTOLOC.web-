// src/pages/categories/Categories.jsx
import { useState } from "react";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getVehicles,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/authContext";

export function Categories() {
  const toast = useToast();
  const { permissions } = useAuth();
  const { data: categories, loading, reFetch } = useFetch(getCategories);
  const { data: vehicles } = useFetch(getVehicles);

  const [showModal, setShowModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [catToDelete, setCatToDelete] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const formFields = [
    { name: "name", label: "Nom de la catégorie", placeholder: "Ex: SUV, Berline, Luxe", required: true },
  ];

  // Le DTO CategoryDto du backend ne stocke que le nom de la catégorie.
  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, formData);
        toast.success(`Catégorie « ${formData.name} » mise à jour.`);
      } else {
        await createCategory(formData);
        toast.success(`Catégorie « ${formData.name} » créée.`);
      }
      setShowModal(false);
      setEditingCat(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePrompt = (cat) => {
    const hasVehicles = vehicles?.some((v) => v.categoryId === cat.id);
    if (hasVehicles) {
      toast.error("Impossible de supprimer une catégorie liée à des véhicules actifs.");
      return;
    }
    setCatToDelete(cat);
    setShowDelete(true);
  };

  const confirmDelete = async () => {
    if (!catToDelete) return;
    setSubmitting(true);
    try {
      await deleteCategory(catToDelete.id);
      toast.success("Catégorie supprimée.");
      setShowDelete(false);
      setCatToDelete(null);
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
      label: "Catégorie",
      render: (name) => <strong>{name}</strong>,
    },
    {
      key: "id",
      label: "Véhicules associés",
      render: (id) => {
        const count = vehicles?.filter((v) => v.categoryId === id).length || 0;
        return <span className="badge badge-secondary">{count} véhicule(s)</span>;
      },
    },
  ];

  const actions = permissions.canManageCategories
    ? [
        {
          key: "edit",
          title: "Modifier",
          variant: "neutral",
          icon: <Edit2 size={15} />,
          onClick: (cat) => {
            setEditingCat(cat);
            setShowModal(true);
          },
        },
        {
          key: "delete",
          title: "Supprimer",
          variant: "danger",
          icon: <Trash2 size={15} />,
          onClick: handleDeletePrompt,
        },
      ]
    : [];

  if (loading) return <LoadingState message="Chargement des catégories..." />;

  return (
    <div className="categories-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// CLASSIFICATION DU PARC</span>
          <h2 className="page-title">CATÉGORIES DE VÉHICULES</h2>
        </div>
        {permissions.canManageCategories && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingCat(null);
              setShowModal(true);
            }}
          >
            <Plus size={16} className="me-1" /> Nouvelle Catégorie
          </button>
        )}
      </div>

      <TableUI
        columns={columns}
        data={categories || []}
        actions={actions}
        exportFilename="categories_vehicules"
        title="Catégories Actives"
      />

      <ModalUi
        show={showModal}
        title={editingCat ? `Modifier : ${editingCat.name}` : "Nouvelle Catégorie"}
        onClose={() => setShowModal(false)}
      >
        <ReusableForm
          fields={formFields}
          initialData={editingCat || { name: "" }}
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      <ConfirmModal
        show={showDelete}
        title="Supprimer la catégorie"
        message={`Voulez-vous supprimer la catégorie « ${catToDelete?.name} » ?`}
        onConfirm={confirmDelete}
        onClose={() => setShowDelete(false)}
        isSubmitting={submitting}
      />
    </div>
  );
}

export default Categories;
