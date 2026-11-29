// src/pages/Dashboard.jsx
// Tableau de bord principal présentant les 9 indicateurs obligatoires, graphiques et le visualiseur 3D.

import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Car,
  CheckCircle,
  KeyRound,
  Users,
  CalendarCheck,
  TrendingUp,
  Receipt,
  DollarSign,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Layers,
} from "lucide-react";
import { useFetch } from "../hooks/useFetch";
import { getDashboardMetrics } from "../services/domainServices";
import Card from "../components/Card";
import CardUI from "../components/CardUI";
import LoadingState from "../components/LoadingState";
import ThreeCarViewer from "../components/ThreeCarViewer";
import { formatCurrency, formatDate, getStatusBadge } from "../utils/formatters";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";

export function Dashboard() {
  const { data, loading, error, reFetch } = useFetch(getDashboardMetrics);

  if (loading) {
    return <LoadingState message="Calcul des indicateurs financiers et de flotte en cours..." />;
  }

  if (error || !data) {
    return (
      <div className="alert-box-danger">
        <AlertTriangle size={20} className="me-2" />
        Erreur lors de la récupération des métriques : {error?.message || "Données indisponibles"}
      </div>
    );
  }

  const { metrics, charts, alerts, recentRentals, recentReservations } = data;

  return (
    <div className="dashboard-page">
      {/* HEADER SECTION */}
      <div className="page-header-row mb-4">
        <div>
          <span className="page-pretitle">// APERÇU OPÉRATIONNEL EN TEMPS RÉEL</span>
          <h2 className="page-title">CENTRE DE CONTRÔLE DE FLOTTE</h2>
        </div>
        <div className="page-header-actions">
          <Link to="/rentals" state={{ openCreateRental: true }} className="btn btn-primary">
            <KeyRound size={16} className="me-1" /> Nouvelle Location
          </Link>
          <button type="button" onClick={reFetch} className="btn btn-secondary">
            Rafraîchir
          </button>
        </div>
      </div>

      {/* 9 INDICATEURS OBLIGATOIRES */}
      <div className="metrics-grid mb-4">
        <Card
          title="TOTAL VÉHICULES"
          qte={metrics.totalVehicles}
          desc="Parc automobile total enregistré"
          icon={<Car size={18} />}
          variant="primary"
        />
        <Card
          title="VÉHICULES DISPONIBLES"
          qte={metrics.availableVehicles}
          desc="Prêts pour location immédiate"
          icon={<CheckCircle size={18} />}
          variant="success"
        />
        <Card
          title="VÉHICULES LOUÉS"
          qte={metrics.rentedVehicles}
          desc="Actuellement sur les routes"
          icon={<KeyRound size={18} />}
          variant="warning"
        />
        <Card
          title="TOTAL CLIENTS"
          qte={metrics.totalClients}
          desc="Clients actifs dans le répertoire"
          icon={<Users size={18} />}
        />
        <Card
          title="TOTAL RÉSERVATIONS"
          qte={metrics.totalReservations}
          desc="Dossiers préenregistrés"
          icon={<CalendarCheck size={18} />}
        />
        <Card
          title="LOCATIONS EN COURS"
          qte={metrics.activeRentals}
          desc="Contrats ouverts en exécution"
          icon={<Layers size={18} />}
          variant="warning"
        />
        <Card
          title="CHIFFRE D'AFFAIRES TOTAL"
          qte={formatCurrency(metrics.totalRevenue)}
          desc="Encaissements cumulés de l'agence"
          icon={<DollarSign size={18} />}
          variant="accent"
        />
        <Card
          title="TOTAL DES DÉPENSES"
          qte={formatCurrency(metrics.totalExpenses)}
          desc="Frais de flotte, carburant & assurance"
          icon={<Receipt size={18} />}
          variant="danger"
        />
        <Card
          title="BÉNÉFICE ESTIMÉ"
          qte={formatCurrency(metrics.estimatedProfit)}
          desc="Marge opérationnelle nette (CA - Dépenses)"
          icon={<TrendingUp size={18} />}
          variant={metrics.estimatedProfit >= 0 ? "accent" : "danger"}
        />
      </div>

      {/* SECTION 3D INTERACTIVE */}
      <div className="three-section-block mb-4">
        <CardUI
          title="INSPECTION TÉLÉMÉTRIQUE 3D DU VÉHICULE"
          subtitle="Modélisation interactive tridimensionnelle avec contrôle orbital, diagnostic de pièces et nuances de carrosserie."
        >
          <ThreeCarViewer
            modelType="sport"
            showGrid={true}
            height="460px"
            vehicleName="SIMULATEUR DE CONTRÔLE MATRICIEL // FLOTTE ACTIVE"
          />
        </CardUI>
      </div>

      {/* ALERTES VÉHICULES INDISPONIBLES OU EN MAINTENANCE */}
      {alerts && alerts.length > 0 && (
        <div className="alerts-banner-block mb-4">
          <div className="alerts-banner-header">
            <div className="d-flex align-items-center">
              <ShieldAlert size={18} className="text-warning me-2" />
              <strong>ALERTES SYSTÈME : VÉHICULES EN MAINTENANCE OU RESTRICTION</strong>
            </div>
            <span className="badge badge-warning">{alerts.length} alerte(s)</span>
          </div>
          <div className="alerts-list">
            {alerts.map((al) => (
              <div key={al.id} className="alert-item-card">
                <div className="alert-item-title">
                  <span className="plate-tag">{al.plateNumber}</span>
                  <strong>{al.model}</strong>
                </div>
                <div className="alert-item-body">
                  <span className="badge badge-danger me-2">{al.status}</span>
                  <span className="alert-message">{al.message}</span>
                </div>
                <Link to="/vehicles" className="btn btn-sm btn-outline-secondary">
                  Gérer l'atelier
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GRAPHIQUES STATISTIQUES */}
      <div className="charts-grid mb-4">
        <CardUI
          title="REVENUS & DÉPENSES MENSUELS"
          subtitle="Comparatif de la performance financière sur les derniers mois d'exploitation."
        >
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="month" stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <YAxis stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <Tooltip
                  formatter={(val) => formatCurrency(val)}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#18181b",
                    fontFamily: "OCR A Extended, monospace",
                  }}
                />
                <Legend />
                <Bar dataKey="ca" name="Chiffre d'Affaires ($)" fill="#a57b0a" />
                <Bar dataKey="depenses" name="Dépenses ($)" fill="#18181b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardUI>

        <CardUI
          title="VOLUMÉTRIE DES LOCATIONS PAR PÉRIODE"
          subtitle="Évolution du nombre de contrats actifs et validés."
        >
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <AreaChart data={charts.rentalsByPeriod}>
                <defs>
                  <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a57b0a" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#a57b0a" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis dataKey="period" stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <YAxis stroke="#18181b" fontFamily="OCR A Extended, monospace" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#18181b",
                    fontFamily: "OCR A Extended, monospace",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Locations"
                  stroke="#a57b0a"
                  fillOpacity={1}
                  fill="url(#goldGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardUI>
      </div>

      {/* TABLEAUX RÉCENTS : DERNIÈRES LOCATIONS & RÉSERVATIONS */}
      <div className="recent-tables-grid">
        <CardUI
          title="DERNIÈRES LOCATIONS ENREGISTRÉES"
          action={
            <Link to="/rentals" className="link-more">
              Toutes les locations <ArrowRight size={14} />
            </Link>
          }
        >
          <div className="table-responsive">
            <table className="app-table-mini">
              <thead>
                <tr>
                  <th>Contrat</th>
                  <th>Client</th>
                  <th>Véhicule</th>
                  <th>Total</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentRentals.map((r) => {
                  const badge = getStatusBadge(r.status);
                  return (
                    <tr key={r.id}>
                      <td>
                        <strong className="font-mono">#{r.id}</strong>
                      </td>
                      <td>{r.clientName}</td>
                      <td>{r.vehicleName}</td>
                      <td>{formatCurrency(r.totalAmount)}</td>
                      <td>
                        <span className={`badge ${badge.className}`}>{badge.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardUI>

        <CardUI
          title="RÉSERVATIONS RÉCENTES"
          action={
            <Link to="/reservations" className="link-more">
              Toutes les réservations <ArrowRight size={14} />
            </Link>
          }
        >
          <div className="table-responsive">
            <table className="app-table-mini">
              <thead>
                <tr>
                  <th>Dossier</th>
                  <th>Client</th>
                  <th>Dates</th>
                  <th>Estimé</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentReservations.map((res) => {
                  const badge = getStatusBadge(res.status);
                  return (
                    <tr key={res.id}>
                      <td>
                        <strong className="font-mono">#{res.id}</strong>
                      </td>
                      <td>{res.clientName}</td>
                      <td>
                        {formatDate(res.startDate)} → {formatDate(res.endDate)}
                      </td>
                      <td>{formatCurrency(res.estimatedTotal)}</td>
                      <td>
                        <span className={`badge ${badge.className}`}>{badge.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardUI>
      </div>
    </div>
  );
}

export default Dashboard;
