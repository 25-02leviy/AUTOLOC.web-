// src/components/ReusableForm.jsx
// Formulaire dynamique hautement réutilisable suivant et étendant l'architecture du projet de référence.
// AJOUT : prise en charge du type "file" pour l'upload d'images (converti en base64 pour le stockage local).

import { useState, useEffect } from "react";

export function ReusableForm({
  title,
  subtitle,
  fields = [],
  initialData = {},
  onSubmit,
  buttonText = "Enregistrer",
  buttonType = "primary",
  isSubmitting = false,
  onCancel,
  cancelText = "Annuler",
}) {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});

  // Réinitialise le formulaire à chaque changement d'initialData (ex: ouverture pour édition)
  useEffect(() => {
    setFormData(initialData || {});
    setErrors({});
  }, [initialData]);

  // Gestion des changements de champs texte / nombre / select / checkbox
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const updatedValue = type === "checkbox" ? checked : value;
    const nextFormData = { ...formData, [name]: updatedValue };
    setFormData(nextFormData);
    // Efface l'erreur dès que l'utilisateur modifie la valeur
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
    const newlyOptionalFields = fields
      .filter((field) => field.requiredWhen && errors[field.name] && !field.requiredWhen(nextFormData))
      .map((field) => field.name);
    if (newlyOptionalFields.length) {
      setErrors((prev) => ({
        ...prev,
        ...Object.fromEntries(newlyOptionalFields.map((fieldName) => [fieldName, null])),
      }));
    }
  };

  // -----------------------------------------------------------------------
  // NOUVEAU : Gestion des champs de type "file" (upload d'image)
  // Le fichier est lu en base64 via FileReader et stocké dans formData[name]
  // Cela permet de persister l'image dans le LocalStorage sans backend.
  // -----------------------------------------------------------------------
  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files?.[0];
    if (!file) return;

    // Vérification du type MIME : uniquement images
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({
        ...prev,
        [name]: "Le fichier doit être une image (JPG, PNG, WEBP).",
      }));
      return;
    }

    // Vérification de la taille : maximum 5 Mo
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        [name]: "L'image ne doit pas dépasser 5 Mo.",
      }));
      return;
    }

    // Lecture asynchrone du fichier en base64
    const reader = new FileReader();
    reader.onload = (event) => {
      // event.target.result contient la chaîne "data:image/jpeg;base64,..."
      setFormData((prev) => ({ ...prev, [name]: event.target.result }));
      if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: null }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Validation avant soumission
  const validate = () => {
    const newErrors = {};
    fields.forEach((field) => {
      const val = formData[field.name];
      const required = field.required || field.requiredWhen?.(formData);
      // Champ obligatoire vide
      if (required && (val === undefined || val === null || val === "")) {
        newErrors[field.name] = `Le champ ${field.label || field.name} est obligatoire.`;
      }
      // Vérification du minimum pour les nombres
      if (field.type === "number" && field.min !== undefined && Number(val) < field.min) {
        newErrors[field.name] = `La valeur minimale autorisée est ${field.min}.`;
      }
      // Vérification du maximum pour les nombres
      if (field.type === "number" && field.max !== undefined && Number(val) > field.max) {
        newErrors[field.name] = `La valeur maximale autorisée est ${field.max}.`;
      }
      if (field.type === "date" && field.max && val && val > field.max) {
        newErrors[field.name] = `La date ne peut pas dépasser le ${field.max}.`;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Soumission du formulaire
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="reusable-form" noValidate>
      {(title || subtitle) && (
        <div className="form-header">
          {title && <h3 className="form-title">{title}</h3>}
          {subtitle && <p className="form-subtitle text-muted">{subtitle}</p>}
        </div>
      )}

      <div className="form-grid">
        {fields.map((field) => {
          const hasError = !!errors[field.name];
          const required = field.required || field.requiredWhen?.(formData);
          const spanClass = field.fullWidth ? "col-span-full" : "col-span-half";

          return (
            <div key={field.name} className={`form-group ${spanClass} ${hasError ? "has-error" : ""}`}>
              <label htmlFor={field.name} className="form-label">
                {field.label} {required && <span className="text-accent">*</span>}
              </label>

              {/* ---- SELECT ---- */}
              {field.type === "select" ? (
                <select
                  id={field.name}
                  name={field.name}
                  value={formData[field.name] ?? ""}
                  onChange={handleChange}
                  required={required}
                  disabled={field.disabled || isSubmitting}
                  className="form-control"
                >
                  <option value="" disabled>
                    {field.placeholder || "— Sélectionner une option —"}
                  </option>
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                      {opt.label}
                    </option>
                  ))}
                </select>

              ) : field.type === "textarea" ? (
                /* ---- TEXTAREA ---- */
                <textarea
                  id={field.name}
                  name={field.name}
                  rows={field.rows || 3}
                  placeholder={field.placeholder}
                  value={formData[field.name] ?? ""}
                  onChange={handleChange}
                  required={required}
                  disabled={field.disabled || isSubmitting}
                  className="form-control"
                />

              ) : field.type === "checkbox" ? (
                /* ---- CHECKBOX ---- */
                <div className="form-check-inline">
                  <input
                    id={field.name}
                    type="checkbox"
                    name={field.name}
                    checked={Boolean(formData[field.name])}
                    onChange={handleChange}
                    disabled={field.disabled || isSubmitting}
                    className="form-checkbox"
                  />
                  <span className="check-text">{field.helpText || field.label}</span>
                </div>

              ) : field.type === "file" ? (
                /* ---- FILE (UPLOAD IMAGE) — NOUVEAU ----
                   Gère la lecture du fichier en base64 via handleFileChange.
                   Si une image existe déjà (mode édition), on l'affiche en prévisualisation. */
                <div className="file-input-wrapper">
                  {/* Prévisualisation de l'image actuelle si elle existe déjà */}
                  {formData[field.name] && (
                    <div className="file-preview">
                      <img
                        src={formData[field.name]}
                        alt="Aperçu du véhicule"
                        className="file-preview-img"
                      />
                      <span className="file-preview-label">Image actuelle</span>
                    </div>
                  )}
                  {/* Input de sélection de fichier */}
                  <input
                    id={field.name}
                    type="file"
                    name={field.name}
                    accept={field.accept || "image/*"}
                    onChange={handleFileChange}
                    disabled={field.disabled || isSubmitting}
                    className="form-control file-input"
                    /* Note : pas de "value" sur input[type=file] — c'est géré via handleFileChange */
                  />
                </div>

              ) : (
                /* ---- INPUT TEXTE / NOMBRE / DATE / etc. ---- */
                <input
                  id={field.name}
                  type={field.type || "text"}
                  placeholder={field.placeholder}
                  name={field.name}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  autoComplete={field.autoComplete}
                  value={formData[field.name] ?? ""}
                  onChange={handleChange}
                  required={required}
                  disabled={field.disabled || isSubmitting}
                  className="form-control"
                />
              )}

              {/* Texte d'aide contextuel (s'affiche uniquement si pas d'erreur) */}
              {field.helperText && !hasError && (
                <small className="form-text text-muted">{field.helperText}</small>
              )}
              {/* Message d'erreur de validation */}
              {hasError && <small className="form-error-msg">{errors[field.name]}</small>}
            </div>
          );
        })}
      </div>

      {/* Boutons d'action : Annuler + Valider */}
      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {cancelText}
          </button>
        )}
        <button
          type="submit"
          className={`btn btn-${buttonType}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Traitement en cours..." : buttonText}
        </button>
      </div>
    </form>
  );
}

export default ReusableForm;
