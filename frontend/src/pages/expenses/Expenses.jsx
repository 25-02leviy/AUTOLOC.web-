// src/pages/expenses/Expenses.jsx
import { useState, useMemo } from "react";
import { Plus, Edit2, Trash2, Receipt, Filter } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { formatCurrency, formatDate } from "../../utils/formatters";
import dayjs from "dayjs";
import { useAuth } from "../../context/authContext";

export function Expenses() {
  const toast = useToast();
  const { permissions } = useAuth();

  const { data: expenses, loading, reFetch } = useFetch(getExpenses);

  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [expToDelete, setExpToDelete] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const categoriesList = [
    "Entretien des véhicules",
    "Achat de carburant",
    "Réparation",
    "Assurance",
    "Frais administratifs",
    "Autres dépenses",
  ];

  const formFields = [
    {
      name: "category",
      label: "Catégorie de la charge",
      type: "select",
      options: categoriesList.map((c) => ({ value: c, label: c })),
      required: true,
    },
    { name: "amount", label: "Montant engagé ($)", type: "number", min: 1, required: true },
    {
      name: "date",
      label: "Date de la dépense",
      type: "date",
      max: dayjs().format("YYYY-MM-DD"),
      required: true,
    },
  ];

  // Le backend Expense accepte uniquement amount, category et date.
  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingExp) {
        await updateExpense(editingExp.id, formData);
        toast.success("Dépense mise à jour.");
      } else {
        await createExpense(formData);
        toast.success("Dépense comptabilisée.");
      }
      setShowModal(false);
      setEditingExp(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!expToDelete) return;
    setSubmitting(true);
    try {
      await deleteExpense(expToDelete.id);
      toast.success("Dépense supprimée des registres.");
      setShowDelete(false);
      setExpToDelete(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredExpenses = useMemo(() => {
    if (!expenses) return [];
    return expenses.filter((expense) => {
      const date = String(expense.date || "").slice(0, 10);
      return (
        (categoryFilter === "ALL" || expense.category === categoryFilter) &&
        (!fromDate || date >= fromDate) &&
        (!toDate || date <= toDate)
      );
    });
  }, [expenses, categoryFilter, fromDate, toDate]);

  const totalFiltered = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const columns = [
    {
      key: "date",
      label: "Date",
      render: (d) => formatDate(d),
    },
    {
      key: "category",
      label: "Catégorie",
      render: (cat) => <span className="badge badge-secondary">{cat}</span>,
    },
    {
      key: "amount",
      label: "Montant",
      render: (amt) => <strong className="text-danger font-mono">- {formatCurrency(amt)}</strong>,
    },
  ];

  const actions = permissions.canManageExpenses
    ? [
        {
          key: "edit",
          title: "Modifier",
          variant: "neutral",
          icon: <Edit2 size={15} />,
          onClick: (exp) => {
            setEditingExp(exp);
            setShowModal(true);
          },
        },
        ...(permissions.canDeleteRecords ? [{
          key: "delete",
          title: "Supprimer",
          variant: "danger",
          icon: <Trash2 size={15} />,
          onClick: (exp) => {
            setExpToDelete(exp);
            setShowDelete(true);
          },
        }] : []),
      ]
    : [];

  if (loading) return <LoadingState message="Chargement des charges et dépenses..." />;

  return (
    <div className="expenses-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// SUIVI DES CHARGES D'EXPLOITATION</span>
          <h2 className="page-title">REGISTRE DES DÉPENSES</h2>
        </div>
        <div className="d-flex align-items-center gap-3">
          <div className="summary-stat-box">
            <span>Total Charges :</span>
            <strong className="text-danger font-mono">- {formatCurrency(totalFiltered)}</strong>
          </div>
          {permissions.canManageExpenses && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingExp(null);
                setShowModal(true);
              }}
            >
              <Plus size={16} className="me-1" /> Enregistrer une Dépense
            </button>
          )}
        </div>
      </div>

      <div className="filter-card mb-4">
        <div className="filter-header">
          <Filter size={15} className="text-accent me-1" />
          <label htmlFor="expense-category-filter">FILTRER PAR NATURE DE DÉPENSE</label>
        </div>
        <div className="filter-controls-row">
          <div className="filter-item">
            <select
              id="expense-category-filter"
              name="categoryFilter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="form-control-sm"
            >
              <option value="ALL">Toutes les catégories de dépenses ({expenses?.length})</option>
              {categoriesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label htmlFor="expense-from-date">Du</label>
            <input
              id="expense-from-date"
              type="date"
              className="form-control-sm"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div className="filter-item">
            <label htmlFor="expense-to-date">Au</label>
            <input
              id="expense-to-date"
              type="date"
              className="form-control-sm"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
        </div>
      </div>

      <TableUI
        columns={columns}
        data={filteredExpenses}
        actions={actions}
        exportFilename="registre_depenses"
        title="Dépenses Engagées"
      />

      <ModalUi
        show={showModal}
        title={editingExp ? "Modifier la dépense" : "Nouvelle Dépense"}
        onClose={() => setShowModal(false)}
        size="lg"
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingExp || {
              category: "Entretien des véhicules",
              amount: "",
              date: dayjs().format("YYYY-MM-DD"),
            }
          }
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      <ConfirmModal
        show={showDelete}
        title="Supprimer la dépense"
        message={`Confirmez-vous la suppression de cette dépense de ${formatCurrency(expToDelete?.amount)} ?`}
        onConfirm={confirmDelete}
        onClose={() => setShowDelete(false)}
        isSubmitting={submitting}
      />
    </div>
  );
}

export default Expenses;
