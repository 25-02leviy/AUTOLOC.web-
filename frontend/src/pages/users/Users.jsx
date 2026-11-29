// src/pages/users/Users.jsx
import { useState } from "react";
import { Plus, Edit2, Trash2, ShieldCheck, UserX, UserCheck, ShieldAlert } from "lucide-react";
import { useFetch } from "../../hooks/useFetch";
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import ModalUi from "../../components/modal/ModalUi";
import ConfirmModal from "../../components/modal/ConfirmModal";
import ReusableForm from "../../components/ReusableForm";
import LoadingState from "../../components/LoadingState";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/authContext";
import { formatDateTime } from "../../utils/formatters";

export function Users() {
  const toast = useToast();
  const { user: currentUser, permissions } = useAuth();
  const { data: users, loading, reFetch } = useFetch(getUsers);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Vérification de sécurité / Unauthorized State (Exigence obligatoire)
  if (!permissions.canManageUsers) {
    return (
      <div className="unauthorized-page-container">
        <div className="unauthorized-box">
          <ShieldAlert size={48} className="text-danger mb-3" />
          <h3>ACCÈS NON AUTORISÉ (CODE 403)</h3>
          <p className="text-muted">
            Le module de gestion des comptes et privilèges est strictement réservé au rôle
            <strong> ADMINISTRATEUR</strong>. Votre rôle actuel est : <strong>{currentUser?.role}</strong>.
          </p>
          <p className="small text-muted font-mono">
            // Vous pouvez utiliser le sélecteur rapide de rôle en bas à gauche de la barre latérale pour tester ce module.
          </p>
        </div>
      </div>
    );
  }

  const formFields = [
    { name: "fullname", label: "Nom complet & Prénom", placeholder: "Ex: Alexandre Dumas", required: true },
    { name: "username", label: "Identifiant de connexion", placeholder: "Ex: a.dumas", required: true },
    { name: "email", label: "Adresse e-mail", type: "email", placeholder: "dumas@autoloc.com", required: true },
    // Le backend ne crée jamais de compte sans mot de passe initial.
    ...(!editingUser
      ? [{ name: "password", label: "Mot de passe initial", type: "password", required: true, helperText: "8 à 30 caractères." }]
      : []),
    {
      name: "role",
      label: "Rôle attribué",
      type: "select",
      options: [
        { value: "ADMIN", label: "ADMINISTRATEUR (Accès complet & Audit)" },
        { value: "MANAGER", label: "GESTIONNAIRE (Flotte, Réservations, Statistiques)" },
        { value: "EMPLOYE", label: "EMPLOYE (Guichet, Locations & Paiements)" },
      ],
      required: true,
    },
    // Le DTO de création active le compte par défaut; seul le PATCH permet de changer son statut.
    ...(editingUser
      ? [{
          name: "active",
          label: "Statut du compte",
          type: "checkbox",
          helpText: "Compte activé (accès autorisé au système)",
        }]
      : []),
  ];

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, formData);
        toast.success(`Utilisateur ${formData.fullname} mis à jour.`);
      } else {
        await createUser(formData);
        toast.success(`Compte créé pour ${formData.fullname}.`);
      }
      setShowModal(false);
      setEditingUser(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleUserStatus = async (usr) => {
    try {
      await updateUser(usr.id, { active: !usr.active });
      toast.info(`Compte de ${usr.fullname} ${!usr.active ? "activé" : "désactivé"}.`);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    }
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    setSubmitting(true);
    try {
      await deleteUser(userToDelete.id);
      toast.success("Utilisateur supprimé.");
      setShowDelete(false);
      setUserToDelete(null);
      await reFetch();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: "fullname",
      label: "Utilisateur (Alias)",
      render: (_, u) => (
        <div>
          <strong>{u.fullname}</strong>
          <small className="d-block text-muted font-mono"> ({u.username})</small>
        </div>
      ),
    },
    {
      key: "email",
      label: "Email",
      render: (e) => <span className="small">{e}</span>,
    },
    {
      key: "role",
      label: "Rôle",
      render: (r) => (
        <span
          className={`badge ${
            r === "ADMINISTRATEUR" ? "badge-danger" : r === "GESTIONNAIRE" ? "badge-warning" : "badge-secondary"
          }`}
        >
          {r}
        </span>
      ),
    },
    {
      key: "active",
      label: "Statut Compte",
      render: (act) => (
        <span className={`badge ${act ? "badge-success" : "badge-danger"}`}>
          {act ? "ACTIF" : "DÉSACTIVÉ"}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Créé le",
      render: (d) => <span className="font-mono small">{formatDateTime(d)}</span>,
    },
  ];

  const actions = [
    {
      key: "toggle",
      title: "Activer ou Désactiver le compte",
      variant: "neutral",
      icon: (u) => (u.active ? <UserX size={15} /> : <UserCheck size={15} />),
      onClick: toggleUserStatus,
    },
    {
      key: "edit",
      title: "Modifier les privilèges",
      variant: "neutral",
      icon: <Edit2 size={15} />,
      onClick: (u) => {
        setEditingUser(u);
        setShowModal(true);
      },
    },
    {
      key: "delete",
      title: "Supprimer le compte",
      variant: "danger",
      icon: <Trash2 size={15} />,
      onClick: (u) => {
        setUserToDelete(u);
        setShowDelete(true);
      },
    },
  ];

  if (loading) return <LoadingState message="Chargement des comptes utilisateurs..." />;

  return (
    <div className="users-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// CONTRÔLE D'ACCÈS ET HABILITATIONS</span>
          <h2 className="page-title">GESTION DES COMPTES UTILISATEURS</h2>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingUser(null);
            setShowModal(true);
          }}
        >
          <Plus size={16} className="me-1" /> Nouvel Utilisateur
        </button>
      </div>

      <TableUI
        columns={columns}
        data={users || []}
        actions={actions}
        exportFilename="utilisateurs_systeme"
        title="Comptes Autorisés"
      />

      <ModalUi
        show={showModal}
        title={editingUser ? `Modifier : ${editingUser.fullname}` : "Créer un Compte Utilisateur"}
        onClose={() => setShowModal(false)}
      >
        <ReusableForm
          fields={formFields}
          initialData={
            editingUser || {
              fullname: "",
              username: "",
              email: "",
              role: "EMPLOYE",
              active: true,
            }
          }
          onSubmit={handleSubmit}
          isSubmitting={submitting}
          onCancel={() => setShowModal(false)}
        />
      </ModalUi>

      <ConfirmModal
        show={showDelete}
        title="Supprimer un utilisateur"
        message={`Confirmez-vous la suppression du compte de « ${userToDelete?.fullname} » ?`}
        onConfirm={confirmDelete}
        onClose={() => setShowDelete(false)}
        isSubmitting={submitting}
      />
    </div>
  );
}

export default Users;
