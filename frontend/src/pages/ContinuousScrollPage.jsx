// =============================================================================
// src/pages/ContinuousScrollPage.jsx
// =============================================================================
// COMPOSANT MAÎTRE : Expérience mono-page continue ("Single-Page Continuous Scroll")
//
// OBJECTIF :
// Permet à l'utilisateur de parcourir TOUTE la plateforme d'administration en
// scrollant vers le bas, comme si l'ensemble formait une seule et unique page
// ("comme si le tout fesait une seule page").
//
// FONCTIONNALITÉS :
// 1. Empilement vertical fluide de l'ensemble des 12 modules de gestion.
// 2. Chaque module est précédé de sa propre bannière 3D interactive (ThreePageHero),
//    qui s'anime lorsque le module entre dans le champ visuel.
// 3. Détection automatique par IntersectionObserver de la section visible, mettant
//    à jour la Sidebar en temps réel sans intervention manuelle.
// 4. Manette flottante en bas à droite ("Quick Navigation Pill") avec boutons
//    précédent/suivant pour sauter d'un module à l'autre en un clic.
// 5. Prise en charge des ancres directes (ex: #vehicles ou #rentals).
// =============================================================================

import { useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ChevronUp, ChevronDown, Compass, ArrowDown } from "lucide-react";
import { useScrollSection } from "../context/ScrollSectionContext";
import ThreePageHero from "../components/ThreePageHero";

// Import des 12 composants de pages métiers
import Dashboard from "./Dashboard";
import Vehicles from "./vehicles/Vehicles";
import Categories from "./categories/Categories";
import Clients from "./clients/Clients";
import Reservations from "./reservations/Reservations";
import Rentals from "./rentals/Rentals";
import Payments from "./payments/Payments";
import Expenses from "./expenses/Expenses";
import Suppliers from "./suppliers/Suppliers";
import Reports from "./reports/Reports";
import ActivityLogs from "./activity/ActivityLogs";
import Users from "./users/Users";

// Dictionnaire associant chaque identifiant de section à son composant React
const COMPONENT_MAP = {
  dashboard: Dashboard,
  vehicles: Vehicles,
  categories: Categories,
  clients: Clients,
  reservations: Reservations,
  rentals: Rentals,
  payments: Payments,
  expenses: Expenses,
  suppliers: Suppliers,
  reports: Reports,
  "activity-logs": ActivityLogs,
  users: Users,
};

export function ContinuousScrollPage() {
  const {
    sections,
    activeSection,
    setActiveSection,
    currentSectionIndex,
    goToNextSection,
    goToPrevSection,
    scrollToSection,
  } = useScrollSection();

  const { sectionName } = useParams();
  const location = useLocation();

  // ---------------------------------------------------------------------------
  // EFFET 1 : Défilement vers la section demandée par l'URL, y compris après navigation.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const targetId = sectionName || location.hash.replace("#", "");
    if (!targetId) return undefined;

    const timeoutId = window.setTimeout(() => scrollToSection(targetId), 150);
    return () => window.clearTimeout(timeoutId);
  }, [sectionName, location.pathname, location.hash, scrollToSection]);

  // ---------------------------------------------------------------------------
  // EFFET 2 : IntersectionObserver pour détecter la section active lors du scroll
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const sectionNodes = document.querySelectorAll(".scroll-section-node");
    if (!sectionNodes.length) return;

    // Déclenche l'activation quand la section occupe la zone haute-médiane de l'écran
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const secId = entry.target.getAttribute("data-section-id");
            if (secId) {
              setActiveSection(secId);
            }
          }
        });
      },
      {
        root: null,
        // Zone de détection : 15% du haut à 50% du bas
        rootMargin: "-15% 0px -50% 0px",
        threshold: 0.1,
      }
    );

    sectionNodes.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
    };
  }, [sections, setActiveSection]);

  const activeMeta = sections[currentSectionIndex] || sections[0];

  return (
    <div className="continuous-scroll-stream">
      {/* ---------------------------------------------------------------------
          RENDU SÉQUENTIEL DE TOUS LES MODULES ACCESSIBLES
          --------------------------------------------------------------------- */}
      {sections.map((sec, index) => {
        const ModuleComponent = COMPONENT_MAP[sec.id];
        if (!ModuleComponent) return null;

        const nextSection = sections[index + 1];

        return (
          <section
            key={sec.id}
            id={`section-${sec.id}`}
            data-section-id={sec.id}
            className="scroll-section-node"
          >
            {/* Bannière 3D WebGL spécifique au module */}
            <ThreePageHero
              sceneType={sec.sceneType}
              title={sec.fullTitle}
              subtitle={sec.subtitle}
              height="280px"
            />

            {/* Contenu applicatif complet du module (Tableaux, formulaires, modales) */}
            <div className="module-content-wrapper">
              <ModuleComponent />
            </div>

            {/* Diviseur de transition fluide entre deux sections consécutives */}
            {nextSection && (
              <div className="section-transitional-divider">
                <div className="divider-line"></div>
                <button
                  type="button"
                  className="divider-tag btn-reset"
                  onClick={() => scrollToSection(nextSection.id)}
                  title={`Passer directement au module suivant : ${nextSection.label}`}
                >
                  {/* Texte retiré intentionnellement — seule la flèche reste pour un rendu épuré */}
                  {/* dekomante sa ki anba ap afiche on fleche ki montre ke gen yon lot modil anba */}
                  {/* <ArrowDown size={14} className="divider-arrow" /> */}
                </button>
                <div className="divider-line"></div>
              </div>
            )}
          </section>
        );
      })}

      {/* ---------------------------------------------------------------------
          CONTRÔLEUR FLOTTANT DE DÉFILEMENT RAPIDE (Quick-Nav)
          Permet de sauter d'un module à l'autre en un clic sans tout scroller
          --------------------------------------------------------------------- */}
      <aside className="floating-scroll-nav" aria-label="Contrôle de défilement">
        <div className="floating-nav-label">
          <Compass size={14} className="text-accent" />
          <span className="floating-nav-counter">
            {currentSectionIndex + 1}/{sections.length}
          </span>
          <span className="floating-nav-text">
            {activeMeta?.label?.toUpperCase()}
          </span>
        </div>

        <button
          type="button"
          className="floating-nav-btn"
          onClick={goToPrevSection}
          disabled={currentSectionIndex === 0}
          title="Section précédente"
          aria-label="Section précédente"
        >
          <ChevronUp size={16} />
        </button>

        <button
          type="button"
          className="floating-nav-btn"
          onClick={goToNextSection}
          disabled={currentSectionIndex === sections.length - 1}
          title="Section suivante"
          aria-label="Section suivante"
        >
          <ChevronDown size={16} />
        </button>
      </aside>
    </div>
  );
}

export default ContinuousScrollPage;
