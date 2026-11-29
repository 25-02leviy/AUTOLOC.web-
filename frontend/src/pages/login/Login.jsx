// src/pages/login/Login.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Car, Lock, User, ArrowRight } from "lucide-react";
import { useAuth } from "../../context/authContext";
import { useToast } from "../../context/ToastContext";
import api from "../../services/api";

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [admin, setAdmin] = useState({ fullname: "", username: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);

  // Au démarrage, l'API décide si la première création d'administrateur est requise.
  useEffect(() => {
    api.auth.setupStatus()
      .then(({ data }) => setSetupRequired(!data.hasAdmin))
      .catch(() => toast.error("Serveur inaccessible. Vérifiez que le backend est démarré."))
      .finally(() => setStatusLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await login({ username, password });
    if (result.success) {
      toast.success("Authentification réussie. Bienvenue dans l'agence !");
      navigate("/");
    } else {
      toast.error(result.message || "Identifiants invalides");
    }
    setSubmitting(false);
  };

  const handleSetup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.auth.setupAdmin(admin);
      setSetupRequired(false);
      setUsername(admin.username);
      setPassword(admin.password);
      const result = await login({ username: admin.username, password: admin.password });
      if (result.success) navigate("/");
      else toast.error(result.message || "Compte créé. Connectez-vous avec vos identifiants.");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Création impossible");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="login-root-container">
      <div className="login-card-window">
        <span className="login-line login-line-top" aria-hidden="true"></span>
        <span className="login-line login-line-right" aria-hidden="true"></span>
        <span className="login-line login-line-bottom" aria-hidden="true"></span>
        <span className="login-line login-line-left" aria-hidden="true"></span>
        <div className="login-header-section">
          <div className="login-brand-row">
            <div className="login-icon-wrap">
              <Car size={32} className="text-accent" />
            </div>
            <span className="login-system-tag">AUTOLOC</span>
          </div>
          <h2 className="login-main-title">CONNEXION</h2>
          <p className="login-desc text-muted">{setupRequired ? "Initialisez le compte administrateur principal." : "Connectez-vous avec votre compte d'agence."}</p>
        </div>

        {statusLoading ? <p className="text-muted">Vérification de l'initialisation…</p> : setupRequired ? (
        <form onSubmit={handleSetup} className="login-form-body">
          <div className="login-input-group"><label htmlFor="admin-fullname" className="form-label">Nom complet</label><input id="admin-fullname" name="fullname" className="form-control" value={admin.fullname} onChange={(e) => setAdmin({ ...admin, fullname: e.target.value })} required minLength={3} /></div>
          <div className="login-input-group"><label htmlFor="admin-username" className="form-label">Nom d'utilisateur</label><input id="admin-username" name="username" className="form-control" value={admin.username} onChange={(e) => setAdmin({ ...admin, username: e.target.value })} required minLength={3} /></div>
          <div className="login-input-group"><label htmlFor="admin-email" className="form-label">Email</label><input id="admin-email" name="email" type="email" className="form-control" value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} required /></div>
          <div className="login-input-group"><label htmlFor="admin-password" className="form-label">Mot de passe (8 caractères minimum)</label><input id="admin-password" name="password" type="password" className="form-control" value={admin.password} onChange={(e) => setAdmin({ ...admin, password: e.target.value })} required minLength={8} /></div>
          <button className="btn btn-primary login-submit-btn" disabled={submitting}>{submitting ? "Création…" : "Créer le compte administrateur"}</button>
        </form>
        ) : <form onSubmit={handleSubmit} className="login-form-body">
          <div className="login-input-group">
            <label htmlFor="login-username" className="form-label">Identifiant ou Email</label>
            <div className="input-with-icon">
              <User size={16} className="input-icon" />
              <input
                id="login-username"
                name="username"
                type="text"
                className="form-control"
                placeholder="Ex: admin ou email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="login-input-group">
            <label htmlFor="login-password" className="form-label">Mot de passe sécurisé</label>
            <div className="input-with-icon">
              <Lock size={16} className="input-icon" />
              <input
                id="login-password"
                name="password"
                type="password"
                className="form-control"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary login-submit-btn"
            disabled={submitting}
          >
            {submitting ? "Vérification des accès..." : "Se connecter"}
            <ArrowRight size={16}  className="ms-2" />
          </button>
        </form>}

      </div>
    </div>
  );
}

export default Login;
