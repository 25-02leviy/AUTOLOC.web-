// src/pages/activity/ActivityLogs.jsx
import { useFetch } from "../../hooks/useFetch";
import { getActivityLogs } from "../../services/domainServices";
import TableUI from "../../components/TableUI";
import LoadingState from "../../components/LoadingState";
import { formatDateTime } from "../../utils/formatters";
import { ShieldCheck, History } from "lucide-react";

export function ActivityLogs() {
  const { data: logs, loading } = useFetch(getActivityLogs);

  const columns = [
    {
      key: "timestamp",
      label: "Date & Heure",
      render: (t) => <span className="font-mono text-muted">{formatDateTime(t)}</span>,
    },
    {
      key: "user",
      label: "Opérateur",
      render: (u) => <strong>{u}</strong>,
    },
    {
      key: "action",
      label: "Opération Réalisée",
      render: (a) => <span className="badge badge-secondary">{a}</span>,
    },
    {
      key: "details",
      label: "Détails & Objet de l'opération",
      render: (d) => <span className="font-mono text-dark">{d}</span>,
    },
  ];

  if (loading) return <LoadingState message="Chargement du journal d'audit..." />;

  return (
    <div className="activity-logs-page">
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// TRAÇABILITÉ DES ACTIONS SYSTÈME</span>
          <h2 className="page-title">JOURNAL D'ACTIVITÉ </h2>
        </div>
        <div className="security-badge">
          <ShieldCheck size={16} className="text-success me-1" />
          <span>JOURNALISME SÉCURISÉ ACTIF</span>
        </div>
      </div>

      <TableUI
        columns={columns}
        data={logs || []}
        exportFilename="journal_audit_autoloc"
        title={`Opérations Enregistrées (${logs?.length || 0})`}
      />
    </div>
  );
}

export default ActivityLogs;
