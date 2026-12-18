// src/pages/reports/Reports.jsx
import { useEffect, useState } from "react";
import { Printer, Download, Filter, BarChart2, TrendingUp, Award, Users, Car } from "lucide-react";
import { getReportsData } from "../../services/domainServices";
import CardUI from "../../components/CardUI";
import LoadingState from "../../components/LoadingState";
import { formatCurrency } from "../../utils/formatters";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#a57b0a", "#18181b", "#52525b", "#a1a1aa", "#d4d4d8"];

export function Reports() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedPeriod, setAppliedPeriod] = useState({ from: "", to: "" });
  const [repData, setRepData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getReportsData(appliedPeriod)
      .then((response) => {
        if (active) {
          setRepData(response.data);
          setError(null);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Impossible de charger les rapports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedPeriod]);

  if (loading) {
    return <LoadingState message="Génération des bilans et statistiques analytiques..." />;
  }

  if (error) {
    return (
      <div className="alert-box-danger">
        {error}
        <button
          type="button"
          className="btn btn-secondary ms-3"
          onClick={() => setAppliedPeriod({ ...appliedPeriod })}
        >
          Réessayer
        </button>
      </div>
    );
  }

  const {
    metrics,
    charts,
    topVehicles,
    topClients,
    activeRentalsCount,
    completedRentalsCount,
  } = repData || {};

  const invalidDateRange = fromDate && toDate && fromDate > toDate;
  const applyPeriod = (event) => {
    event.preventDefault();
    if (invalidDateRange) {
      setError("La date de début doit être antérieure ou égale à la date de fin.");
      return;
    }
    setError(null);
    setAppliedPeriod({ from: fromDate, to: toDate });
  };

  const handlePrint = () => {
    window.print();
  };

  const exportAllStatsCSV = () => {
    const csvContent =
      "\uFEFFIndicateur,Valeur\r\n" +
      `Chiffre d'Affaires Total,$${metrics?.totalRevenue}\n` +
      `Total Dépenses,$${metrics?.totalExpenses}\n` +
      `Bénéfice Estimé,$${metrics?.estimatedProfit}\n` +
      `Total Véhicules,${metrics?.totalVehicles}\n` +
      `Locations Actives,${activeRentalsCount}\n` +
      `Locations Clôturées,${completedRentalsCount}\r\n`;

    const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const encodedUri = URL.createObjectURL(csvBlob);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rapport_activite_autoloc_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(encodedUri);
  };

  const statusDistribution = [
    { name: "Locations En Cours", value: activeRentalsCount || 0 },
    { name: "Locations Clôturées", value: completedRentalsCount || 0 },
  ];

  return (
    <div className="reports-page printable-area">
      {/* HEADER AVEC BOUTONS EXPORT PDF / PRINT ET CSV */}
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// ANALYSE DE RENTABILITÉ ET AUDIT D'ACTIVITÉ</span>
          <h2 className="page-title">RAPPORTS & STATISTIQUES AVANCÉES</h2>
        </div>
        <div className="page-header-actions no-print">
          <button type="button" className="btn btn-secondary" onClick={exportAllStatsCSV}>
            <Download size={15} className="me-1" /> Export Tableur CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            <Printer size={15} className="me-1" /> Imprimer / Export PDF
          </button>
        </div>
      </div>

      <form className="filter-card mb-4" onSubmit={applyPeriod}>
        <div className="filter-header">
          <Filter size={15} className="text-accent me-1" />
          <span>FILTRER LES RAPPORTS PAR PÉRIODE</span>
        </div>
        <div className="filter-controls-row">
          <div className="filter-item">
            <label htmlFor="report-from-date">Du</label>
            <input
              id="report-from-date"
              type="date"
              className="form-control-sm"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div className="filter-item">
            <label htmlFor="report-to-date">Au</label>
            <input
              id="report-to-date"
              type="date"
              className="form-control-sm"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={Boolean(invalidDateRange)}>
            Appliquer
          </button>
          {invalidDateRange && (
            <small className="form-error-msg">La date « Du » doit précéder « Au ».</small>
          )}
        </div>
      </form>

      {/* SYNTHÈSE CHIFFRÉE D'AUDIT */}
      <div className="reports-summary-row mb-4">
        <div className="report-stat-card">
          <span className="stat-label">Chiffre d'Affaires Global</span>
          <span className="stat-value text-accent font-mono">{formatCurrency(metrics?.totalRevenue)}</span>
        </div>
        <div className="report-stat-card">
          <span className="stat-label">Charges Flotte & Dépenses</span>
          <span className="stat-value text-danger font-mono">- {formatCurrency(metrics?.totalExpenses)}</span>
        </div>
        <div className="report-stat-card">
          <span className="stat-label">Bénéfice Net Exploitation</span>
          <span className="stat-value text-dark font-mono">{formatCurrency(metrics?.estimatedProfit)}</span>
        </div>
        <div className="report-stat-card">
          <span className="stat-label">Marge Opérationnelle</span>
          <span className="stat-value font-mono">
            {metrics?.totalRevenue > 0
              ? `${((metrics.estimatedProfit / metrics.totalRevenue) * 100).toFixed(1)} %`
              : "0 %"}
          </span>
        </div>
      </div>

      {/* GRAPHIQUES DE RAPPORT */}
      <div className="charts-grid mb-4">
        <CardUI
          title="RAPPORT DES REVENUS ET CHARGES"
          subtitle="Distribution mensuelle des entrées et sorties financières de l'agence."
        >
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={charts?.monthlyRevenue || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="month" stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <YAxis stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Legend />
                <Bar dataKey="ca" name="Revenus ($)" fill="#a57b0a" />
                <Bar dataKey="depenses" name="Dépenses ($)" fill="#18181b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardUI>

        <CardUI
          title="RÉPARTITION LOCATIONS : EN COURS VS TERMINÉES"
          subtitle="Suivi de la dynamique contractuelle de la flotte."
        >
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} : ${(percent * 100).toFixed(0)}%`}
                >
                  <Cell fill="#a57b0a" />
                  <Cell fill="#18181b" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardUI>
      </div>

      {/* RAPPORTS DÉTAILLÉS : VÉHICULES LES PLUS LOUÉS & CLIENTS LES PLUS ACTIFS */}
      <div className="row g-4">
        <div className="col-lg-6">
          <CardUI
            title="PALMARÈS DES VÉHICULES LES PLUS LOUÉS"
            subtitle="Classement par volume de rotations et chiffre généré."
          >
            <div className="table-responsive">
              <table className="app-table-mini">
                <thead>
                  <tr>
                    <th>Rang</th>
                    <th>Véhicule</th>
                    <th>Immat.</th>
                    <th>Rotations</th>
                    <th>Gains Générés</th>
                  </tr>
                </thead>
                <tbody>
                  {(topVehicles || []).slice(0, 5).map((v, idx) => (
                    <tr key={v.id}>
                      <td>
                        <strong className="badge badge-accent">#{idx + 1}</strong>
                      </td>
                      <td>
                        <strong>{v.name}</strong>
                        <small className="d-block text-muted"> ({v.category})</small>
                      </td>
                      <td className="font-mono">{v.plate}</td>
                      <td><strong>{v.rentalCount}</strong> fois</td>
                      <td className="text-accent font-mono">{formatCurrency(v.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardUI>
        </div>

        <div className="col-lg-6">
          <CardUI
            title="TOP CLIENTS LES PLUS ACTIFS"
            subtitle="Comptes générant le volume le plus important de réservations."
          >
            <div className="table-responsive">
              <table className="app-table-mini">
                <thead>
                  <tr>
                    <th>Rang</th>
                    <th>Client</th>
                    <th>Contact</th>
                    <th>Locations</th>
                    <th>Dépenses Totales</th>
                  </tr>
                </thead>
                <tbody>
                  {(topClients || []).slice(0, 5).map((c, idx) => (
                    <tr key={c.id}>
                      <td>
                        <strong className="badge badge-secondary">#{idx + 1}</strong>
                      </td>
                      <td><strong>{c.name}</strong></td>
                      <td className="font-mono small">{c.phone}</td>
                      <td><strong>{c.rentalsCount}</strong> contrats</td>
                      <td className="text-success font-mono">{formatCurrency(c.totalSpent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardUI>
        </div>
      </div>
    </div>
  );
}

export default Reports;
