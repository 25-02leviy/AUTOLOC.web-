// =============================================================================
// src/components/ThreePageHero.jsx
// =============================================================================
// COMPOSANT : Bannière 3D animée par section / module.
//
// Ce composant génère un canvas Three.js WebGL UNIQUE par page de l'application.
// Chaque scène est thématisée selon le module affiché (véhicules, clients, etc.).
//
// FONCTIONNEMENT :
// - Reçoit un prop "sceneType" qui détermine la scène 3D affichée.
// - Reçoit un prop "title" et "subtitle" pour le texte superposé.
// - Utilise IntersectionObserver pour n'animer QUE les scènes visibles à l'écran.
// - Chaque scène utilise des primitives Three.js légères (pas de modèles 3D lourds).
// - Le thème visuel respecte : noir + blanc + or ambré #a57b0a.
//
// SCÈNES DISPONIBLES :
//   "dashboard"     → Anneau rotatif doré + sphères orbitales (centre de contrôle)
//   "vehicles"      → Berline générique CC0 du parc automobile
//   "categories"    → Formes géométriques morphantes (classification)
//   "clients"       → Silhouettes abstraites en cercle (répertoire humain)
//   "reservations"  → Cubes-calendrier flottants (planning prévisionnel)
//   "rentals"       → Clé dorée géante rotative (contrats de location)
//   "payments"      → Pièces et cartes flottantes (trésorerie)
//   "expenses"      → Colonnes 3D montantes/descendantes (graphique de charges)
//   "suppliers"     → Engrenages mécaniques rotatifs (partenaires techniques)
//   "reports"       → Camembert 3D + colonnes de données (analytique)
//   "logs"          → Flux de particules descendantes type "Matrix" (audit)
//   "users"         → Bouclier rotatif avec cadenas (sécurité des accès)
// =============================================================================

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Copie les cartes et propriétés PBR sans supposer que chaque matériau GLB
// possède une couleur définie : certains sous-maillages ont un matériau partiel.
function createSafePhysicalMaterial(source) {
  const material = new THREE.MeshPhysicalMaterial();
  if (!source?.isMaterial) return material;

  material.name = source.name || "";
  if (source.color?.isColor) material.color.copy(source.color);
  if (source.emissive?.isColor) material.emissive.copy(source.emissive);
  [
    "map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap",
    "alphaMap", "bumpMap", "displacementMap", "lightMap", "envMap",
  ].forEach((property) => {
    if (property in material) material[property] = source[property] || null;
  });
  ["metalness", "roughness", "opacity", "alphaTest", "emissiveIntensity", "aoMapIntensity"]
    .forEach((property) => {
      if (Number.isFinite(source[property])) material[property] = source[property];
    });
  if (source.normalScale?.isVector2) material.normalScale.copy(source.normalScale);
  material.side = source.side ?? THREE.FrontSide;
  material.transparent = Boolean(source.transparent);
  material.vertexColors = Boolean(source.vertexColors);
  material.needsUpdate = true;
  return material;
}

// Boîte à arêtes adoucies : évite les angles de jouet sur les objets rectangulaires.
function roundedBox(width, height, depth, radius = 0.04) {
  const safeRadius = Math.min(radius, width * 0.2, height * 0.2, depth * 0.2);
  return new RoundedBoxGeometry(width, height, depth, 4, safeRadius);
}

// ---------------------------------------------------------------------------
// FONCTION UTILITAIRE : Créer un matériau doré standardisé (#a57b0a)
// Utilisé dans toutes les scènes pour l'accent visuel ambré.
// ---------------------------------------------------------------------------
function goldMaterial(wireframe = false) {
  return new THREE.MeshStandardMaterial({
    color: 0xa57b0a,
    metalness: 0.82,
    roughness: 0.28,
    emissive: 0x241803,
    emissiveIntensity: 0.14,
    wireframe,
  });
}

// ---------------------------------------------------------------------------
// FONCTION UTILITAIRE : Créer un matériau noir mat standard
// ---------------------------------------------------------------------------
function darkMaterial(wireframe = false) {
  return new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.42,
    roughness: 0.38,
    wireframe,
  });
}

// ---------------------------------------------------------------------------
// FONCTION UTILITAIRE : Créer un matériau blanc / gris clair
// ---------------------------------------------------------------------------
function lightMaterial(wireframe = false) {
  return new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    metalness: 0.18,
    roughness: 0.42,
    wireframe,
  });
}

// ---------------------------------------------------------------------------
// FONCTION UTILITAIRE : Ajouter un ensemble de particules dorées flottantes
// "count" particules dispersées dans un cube de taille "spread".
// ---------------------------------------------------------------------------
function addGoldenParticles(scene, count = 60, spread = 8) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) {
    // Positions aléatoires dans un cube [-spread, +spread]
    positions[i] = (Math.random() - 0.5) * spread * 2;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xa57b0a,
    size: 0.035,
    transparent: true,
    opacity: 0.7,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);
  return points;
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°1 : DASHBOARD (Centre de Contrôle)
// → Anneau torique doré tournant + 8 sphères en orbite + grille au sol
// =============================================================================
function buildDashboardScene(scene) {
  // Grand anneau torique doré (torus = beignet)
  const torusGeo = new THREE.TorusGeometry(2.2, 0.12, 24, 96);
  const torus = new THREE.Mesh(torusGeo, goldMaterial());
  torus.rotation.x = Math.PI / 2.5; // Inclinaison pour effet 3D
  scene.add(torus);

  // Second anneau plus petit, perpendiculaire
  const torus2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.6, 0.08, 24, 80),
    darkMaterial()
  );
  torus2.rotation.z = Math.PI / 2;
  scene.add(torus2);

  // 8 sphères orbitales qui tourneront autour du centre
  const orbiters = [];
  for (let i = 0; i < 8; i++) {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 40, 32),
      i % 2 === 0 ? goldMaterial() : darkMaterial()
    );
    sphere.userData = {
      angle: (Math.PI * 2 * i) / 8, // Répartition uniforme sur 360°
      radius: 2.8,
      speed: 0.003 + Math.random() * 0.002,
      yOffset: (Math.random() - 0.5) * 0.6,
    };
    scene.add(sphere);
    orbiters.push(sphere);
  }

  // Particules ambiantes
  const particles = addGoldenParticles(scene, 80, 6);

  // Fonction d'animation appelée à chaque frame
  return (time) => {
    torus.rotation.z = time * 0.3;   // Rotation lente de l'anneau principal
    torus2.rotation.x = time * 0.2;  // Rotation du second anneau
    // Chaque sphère orbite autour du centre
    orbiters.forEach((s) => {
      s.userData.angle += s.userData.speed;
      s.position.x = Math.cos(s.userData.angle) * s.userData.radius;
      s.position.z = Math.sin(s.userData.angle) * s.userData.radius;
      s.position.y = Math.sin(time * 0.8 + s.userData.angle) * 0.12 + s.userData.yOffset;
    });
    // Les particules tournent lentement
    particles.rotation.y = time * 0.05;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°2 : VEHICLES (Flotte Automobile)
// → 4 roues en rotation + châssis en fil de fer
// =============================================================================
function buildVehiclesScene(scene) {
  // Le Parc automobile garde la berline générique CC0, à son échelle naturelle.
  const vehicleGroup = new THREE.Group();
  vehicleGroup.position.y = -0.8;
  scene.add(vehicleGroup);
  let disposed = false;
  const loader = new GLTFLoader();
  loader.load(
    "/models/graphite-four-door-sedan.glb",
    (gltf) => {
      if (disposed) return;
      const vehicle = gltf.scene;
      vehicle.traverse((object) => {
        if (!object.isMesh) return;
        const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
        const materials = sourceMaterials.map((source) => {
          const material = createSafePhysicalMaterial(source);
          if ((source?.name || "").toLowerCase().includes("paint")) {
            material.metalness = 0.45;
            material.roughness = 0.22;
            material.clearcoat = 0.95;
            material.clearcoatRoughness = 0.12;
          }
          object.castShadow = true;
          object.receiveShadow = true;
          return material;
        });
        object.material = Array.isArray(object.material) ? materials : materials[0];
      });

      // Échelle uniforme : la longueur, la largeur et la hauteur du GLB restent proportionnelles.
      const rawBounds = new THREE.Box3().setFromObject(vehicle);
      const rawSize = rawBounds.getSize(new THREE.Vector3());
      const scale = 3.0 / Math.max(rawSize.x, rawSize.z);
      vehicle.scale.setScalar(scale);
      vehicle.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(vehicle);
      const center = bounds.getCenter(new THREE.Vector3());
      vehicle.position.set(-center.x, -bounds.min.y + 0.04, -center.z);
      vehicleGroup.add(vehicle);
    },
    undefined,
    (error) => {
      if (!disposed) console.error("Impossible de charger la berline générique CC0.", error);
    }
  );

  const animate = (time) => {
    vehicleGroup.rotation.y = time * 0.1;
  };
  animate.dispose = () => { disposed = true; };
  return animate;
}
// =============================================================================
function buildCategoriesScene(scene) {
  // Chaque forme représente une catégorie de véhicule
  const shapes = [];
  const geometries = [
    roundedBox(0.6, 0.6, 0.6, 0.055),        // Économique (cube simple)
    new THREE.SphereGeometry(0.4, 48, 32),         // Berline (sphère lisse)
    new THREE.DodecahedronGeometry(0.45, 1),             // SUV (octaèdre robuste)
    new THREE.ConeGeometry(0.35, 0.7, 32),           // Pick-up (cône pointu)
    new THREE.CylinderGeometry(0.1, 0.4, 0.7, 32, 1), // Minibus (tronc de cône)
    new THREE.TorusKnotGeometry(0.3, 0.08, 64, 8), // Luxe (nœud torique complexe)
  ];

  geometries.forEach((geo, i) => {
    const mat = i % 2 === 0 ? goldMaterial() : darkMaterial();
    const mesh = new THREE.Mesh(geo, mat);
    // Disposer les formes en cercle
    const angle = (Math.PI * 2 * i) / geometries.length;
    mesh.userData = { baseAngle: angle, orbitRadius: 2.5, rotSpeed: 0.5 + i * 0.15 };
    scene.add(mesh);
    shapes.push(mesh);
  });

  // Anneau central décoratif
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.03, 16, 64),
    goldMaterial()
  );
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  const particles = addGoldenParticles(scene, 50, 5);

  return (time) => {
    shapes.forEach((s) => {
      const a = s.userData.baseAngle + time * 0.3;
      s.position.x = Math.cos(a) * s.userData.orbitRadius;
      s.position.z = Math.sin(a) * s.userData.orbitRadius;
      s.position.y = Math.sin(time * 0.7 + s.userData.baseAngle) * 0.12;
      s.rotation.x = time * s.userData.rotSpeed;
      s.rotation.y = time * s.userData.rotSpeed * 0.7;
    });
    ring.rotation.z = time * 0.15;
    particles.rotation.y = time * 0.04;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°4 : CLIENTS (Fichier Clients)
// → Silhouettes abstraites (tête + corps) disposées en cercle
// =============================================================================
function buildClientsScene(scene) {
  const figures = [];
  const count = 6;

  for (let i = 0; i < count; i++) {
    const group = new THREE.Group();
    // Tête = petite sphère
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 40, 32),
      i === 0 ? goldMaterial() : darkMaterial()
    );
    head.position.y = 0.7;
    group.add(head);

    // Corps = cylindre (torse)
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.22, 0.6, 32, 1),
      i === 0 ? goldMaterial() : lightMaterial()
    );
    body.position.y = 0.3;
    group.add(body);

    // Disposition en cercle
    const angle = (Math.PI * 2 * i) / count;
    group.position.x = Math.cos(angle) * 2.5;
    group.position.z = Math.sin(angle) * 2.5;
    group.lookAt(0, 0.5, 0); // Chaque silhouette regarde le centre

    group.userData = { baseAngle: angle };
    scene.add(group);
    figures.push(group);
  }

  // Cercle central doré (point de convergence)
  const centerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.6, 0.04, 16, 48),
    goldMaterial()
  );
  centerRing.rotation.x = Math.PI / 2;
  scene.add(centerRing);

  const particles = addGoldenParticles(scene, 50, 5);

  return (time) => {
    figures.forEach((fig, i) => {
      // Lévitation ondulante pour chaque silhouette
      fig.position.y = Math.sin(time * 0.45 + fig.userData.baseAngle) * 0.04;
    });
    centerRing.rotation.z = time * 0.5;
    centerRing.position.y = Math.sin(time) * 0.1 + 0.3;
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°5 : RESERVATIONS (Planning)
// → Blocs-calendrier flottants + horloge abstraite
// =============================================================================
function buildReservationsScene(scene) {
  const blocks = [];
  // 12 blocs représentant les mois / créneaux
  for (let i = 0; i < 12; i++) {
    const w = 0.3 + Math.random() * 0.3;
    const h = 0.2 + Math.random() * 0.5;
    const block = new THREE.Mesh(
      roundedBox(w, h, 0.08, 0.012),
      i % 3 === 0 ? goldMaterial() : darkMaterial()
    );
    // Disposition en grille 4x3
    block.position.x = (i % 4 - 1.5) * 1.2;
    block.position.y = Math.floor(i / 4) * 0.9 - 0.5;
    block.position.z = (Math.random() - 0.5) * 2;
    block.userData = { baseY: block.position.y, phase: Math.random() * Math.PI * 2 };
    scene.add(block);
    blocks.push(block);
  }

  // Aiguille d'horloge centrale (cylindre fin doré)
  const needle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.8, 24),
    goldMaterial()
  );
  needle.position.set(0, 0, 1);
  scene.add(needle);

  const particles = addGoldenParticles(scene, 40, 6);

  return (time) => {
    blocks.forEach((b) => {
      b.position.y = b.userData.baseY + Math.sin(time * 0.55 + b.userData.phase) * 0.04;
      b.rotation.y = Math.sin(time * 0.5 + b.userData.phase) * 0.1;
    });
    needle.rotation.z = time * 0.8; // L'aiguille tourne comme une horloge
    particles.rotation.y = time * 0.04;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°6 : RENTALS (Contrats de Location)
// → Clé dorée géante rotative + pages de contrat flottantes
// =============================================================================
function buildRentalsScene(scene) {
  // Manche de la clé (cylindre)
  const keyGroup = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 2, 32),
    goldMaterial()
  );
  shaft.rotation.z = Math.PI / 2;
  keyGroup.add(shaft);

  // Anneau de la clé (torus)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.07, 16, 48),
    goldMaterial()
  );
  ring.position.x = -1.2;
  keyGroup.add(ring);

  // Dents de la clé (petits cubes)
  for (let i = 0; i < 3; i++) {
    const tooth = new THREE.Mesh(
      roundedBox(0.12, 0.25 - i * 0.05, 0.08, 0.016),
      goldMaterial()
    );
    tooth.position.set(0.6 + i * 0.2, -0.15, 0);
    keyGroup.add(tooth);
  }
  scene.add(keyGroup);

  // Pages de contrat (rectangles plats) flottant autour de la clé
  const pages = [];
  for (let i = 0; i < 5; i++) {
    const page = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.8),
      lightMaterial()
    );
    const angle = (Math.PI * 2 * i) / 5;
    page.userData = { angle, radius: 2.5 };
    scene.add(page);
    pages.push(page);
  }

  const particles = addGoldenParticles(scene, 50, 5);

  return (time) => {
    // La clé tourne lentement sur elle-même
    keyGroup.rotation.y = time * 0.18;
    keyGroup.rotation.x = Math.sin(time * 0.35) * 0.07;
    keyGroup.position.y = Math.sin(time * 1.2) * 0.15;

    // Les pages orbitent et oscillent
    pages.forEach((p) => {
      const a = p.userData.angle + time * 0.25;
      p.position.x = Math.cos(a) * p.userData.radius;
      p.position.z = Math.sin(a) * p.userData.radius;
      p.position.y = Math.sin(time + p.userData.angle) * 0.3;
      p.rotation.y = a + Math.PI / 2;
    });
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°7 : PAYMENTS (Trésorerie)
// → Pièces de monnaie (cylindres plats) tombant en cascade + carte bancaire
// =============================================================================
function buildPaymentsScene(scene) {
  const coins = [];
  for (let i = 0; i < 15; i++) {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.06, 48),
      i % 3 === 0 ? goldMaterial() : darkMaterial()
    );
    coin.userData = {
      baseX: (Math.random() - 0.5) * 5,
      baseZ: (Math.random() - 0.5) * 4,
      speed: 0.3 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    };
    scene.add(coin);
    coins.push(coin);
  }

  // Carte bancaire (rectangle plat noir avec bande dorée)
  const cardGroup = new THREE.Group();
  const card = new THREE.Mesh(
    roundedBox(1.4, 0.9, 0.04, 0.035),
    darkMaterial()
  );
  cardGroup.add(card);
  const stripe = new THREE.Mesh(
    roundedBox(1.4, 0.12, 0.05, 0.018),
    goldMaterial()
  );
  stripe.position.y = 0.2;
  cardGroup.add(stripe);
  cardGroup.position.set(0, 0, 0.5);
  scene.add(cardGroup);

  const particles = addGoldenParticles(scene, 40, 6);

  return (time) => {
    // Pièces qui flottent et tournent
    coins.forEach((c) => {
      c.position.x = c.userData.baseX + Math.sin(time * 0.5) * 0.3;
      c.position.z = c.userData.baseZ;
      // Animation de chute cyclique
      c.position.y = ((time * c.userData.speed + c.userData.phase) % 4) - 2;
      c.rotation.x = time * 2;
      c.rotation.z = time * 1.5;
    });
    // Carte qui oscille doucement
    cardGroup.rotation.y = Math.sin(time * 0.35) * 0.08;
    cardGroup.rotation.x = Math.sin(time * 0.3) * 0.035;
    cardGroup.position.y = Math.sin(time) * 0.15;
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°8 : EXPENSES (Charges d'Exploitation)
// → Colonnes de graphique 3D montant et descendant dynamiquement
// =============================================================================
function buildExpensesScene(scene) {
  const bars = [];
  const barCount = 8;
  for (let i = 0; i < barCount; i++) {
    const maxH = 0.5 + Math.random() * 2;
    const bar = new THREE.Mesh(
      roundedBox(0.4, 1, 0.4, 0.035),
      i % 2 === 0 ? goldMaterial() : darkMaterial()
    );
    bar.position.x = (i - barCount / 2 + 0.5) * 0.7;
    bar.userData = { maxHeight: maxH, phase: i * 0.4 };
    scene.add(bar);
    bars.push(bar);
  }

  // Ligne de base (plan fin horizontal)
  const baseline = new THREE.Mesh(
    new THREE.BoxGeometry(barCount * 0.7 + 0.5, 0.02, 0.6),
    lightMaterial()
  );
  baseline.position.y = -0.5;
  scene.add(baseline);

  const particles = addGoldenParticles(scene, 30, 5);

  return (time) => {
    bars.forEach((b) => {
      // Hauteur qui pulse sinusoïdalement
      const h = (Math.sin(time * 1.5 + b.userData.phase) * 0.5 + 0.5) * b.userData.maxHeight + 0.2;
      b.scale.y = h;
      b.position.y = h / 2 - 0.5;
    });
    particles.rotation.y = time * 0.04;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°9 : SUPPLIERS (Fournisseurs)
// → Engrenages mécaniques imbriqués en rotation
// =============================================================================
// Engrenage extrudé avec dents réelles et trou central, au lieu d’un simple anneau.
function createToothedGearGeometry(radius, toothDepth, toothCount = 14) {
  const shape = new THREE.Shape();
  const rootRadius = radius - toothDepth * 0.55;
  const tipRadius = radius + toothDepth * 0.65;
  const profile = [rootRadius, tipRadius, tipRadius, rootRadius];
  const pointCount = toothCount * profile.length;

  for (let i = 0; i < pointCount; i += 1) {
    const angle = (i / pointCount) * Math.PI * 2;
    const r = profile[i % profile.length];
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, radius * 0.28, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  const bevel = Math.min(toothDepth * 0.12, 0.025);
  return new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(toothDepth * 0.8, 0.06),
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 8,
  });
}

function buildSuppliersScene(scene) {
  const gears = [];

  // Fonction utilitaire pour créer un engrenage simplifié (torus = roue dentée)
  const makeGear = (radius, tube, x, y, z, isGold) => {
    const gear = new THREE.Mesh(
      createToothedGearGeometry(radius, tube, 14),
      isGold ? goldMaterial() : darkMaterial()
    );
    gear.position.set(x, y, z);
    scene.add(gear);

    // Axe central de l'engrenage
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(tube * 1.5, tube * 1.5, 0.15, 32),
      isGold ? darkMaterial() : goldMaterial()
    );
    axle.position.set(x, y, z);
    axle.rotation.x = Math.PI / 2;
    scene.add(axle);

    return gear;
  };

  gears.push(makeGear(1.2, 0.1, 0, 0, 0, true));       // Grand engrenage central
  gears.push(makeGear(0.7, 0.08, 1.9, 0, 0, false));    // Petit engrenage droit
  gears.push(makeGear(0.9, 0.09, -1.5, 1.2, 0, false)); // Engrenage haut-gauche
  gears.push(makeGear(0.5, 0.06, 1.0, -1.3, 0, true));  // Petit engrenage bas

  const particles = addGoldenParticles(scene, 40, 5);

  return (time) => {
    // Les engrenages tournent en sens alternés (comme de vrais engrenages)
    gears[0].rotation.z = time * 0.4;
    gears[1].rotation.z = -time * 0.4 * (1.2 / 0.7);  // Vitesse inversée proportionnelle
    gears[2].rotation.z = -time * 0.4 * (1.2 / 0.9);
    gears[3].rotation.z = time * 0.4 * (1.2 / 0.5);
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°10 : REPORTS (Rapports & Statistiques)
// → Camembert 3D (secteurs) + colonnes de données montantes
// =============================================================================
function buildReportsScene(scene) {
  // Secteurs du camembert (chaque secteur est un cylindre coupé)
  const pieGroup = new THREE.Group();
  const sliceCount = 5;
  const sliceColors = [0xa57b0a, 0x18181b, 0x52525b, 0xa1a1aa, 0xd4d4d8];
  for (let i = 0; i < sliceCount; i++) {
    const angle = (Math.PI * 2) / sliceCount;
    const geo = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 64, 1, false, i * angle, angle - 0.05);
    const mat = new THREE.MeshStandardMaterial({
      color: sliceColors[i],
      metalness: 0.5,
      roughness: 0.4,
    });
    const slice = new THREE.Mesh(geo, mat);
    slice.userData = { index: i };
    pieGroup.add(slice);
  }
  pieGroup.position.set(-1.5, 0, 0);
  scene.add(pieGroup);

  // Mini colonnes de données à droite
  const cols = [];
  for (let i = 0; i < 5; i++) {
    const col = new THREE.Mesh(
      roundedBox(0.3, 1, 0.3, 0.025),
      i % 2 === 0 ? goldMaterial() : darkMaterial()
    );
    col.position.set(1.5 + i * 0.5, 0, 0);
    col.userData = { maxH: 0.5 + Math.random() * 1.5, phase: i * 0.5 };
    scene.add(col);
    cols.push(col);
  }

  const particles = addGoldenParticles(scene, 40, 5);

  return (time) => {
    pieGroup.rotation.y = time * 0.3;
    pieGroup.position.y = Math.sin(time) * 0.1;
    cols.forEach((c) => {
      const h = (Math.sin(time + c.userData.phase) * 0.5 + 0.5) * c.userData.maxH + 0.3;
      c.scale.y = h;
      c.position.y = h / 2 - 0.5;
    });
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°11 : LOGS (Journal d'Audit)
// → Flux de particules descendantes type "Matrix" (pluie de données)
// =============================================================================
function buildLogsScene(scene) {
  // Colonnes de données tombantes (beaucoup de petits cubes)
  const dataBlocks = [];
  for (let i = 0; i < 80; i++) {
    const block = new THREE.Mesh(
      roundedBox(0.06, 0.06, 0.06, 0.008),
      Math.random() > 0.7 ? goldMaterial() : darkMaterial()
    );
    block.userData = {
      col: (Math.random() - 0.5) * 8,   // Position horizontale (colonne)
      depth: (Math.random() - 0.5) * 4,  // Profondeur
      speed: 0.5 + Math.random() * 1.5,  // Vitesse de chute
      offset: Math.random() * 6,         // Décalage initial
    };
    scene.add(block);
    dataBlocks.push(block);
  }

  // Lignes horizontales (scanlines) pour l'effet terminal
  for (let i = 0; i < 5; i++) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.01, 0.01),
      goldMaterial()
    );
    line.position.y = i * 1.5 - 3;
    line.position.z = -1;
    scene.add(line);
  }

  return (time) => {
    dataBlocks.forEach((b) => {
      b.position.x = b.userData.col;
      b.position.z = b.userData.depth;
      // Chute cyclique de haut en bas
      b.position.y = 3 - ((time * b.userData.speed + b.userData.offset) % 6);
      b.rotation.x = time * 3;
    });
  };
}

// =============================================================================
// CONSTRUCTEUR DE SCÈNE N°12 : USERS (Gestion des Comptes)
// → Bouclier de sécurité hexagonal rotatif + cadenas
// =============================================================================
function buildUsersScene(scene) {
  // Bouclier hexagonal (forme = cylindre à 6 côtés)
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 0.2, 6),
    goldMaterial()
  );
  shield.rotation.x = Math.PI / 2; // Face vers la caméra
  scene.add(shield);

  // Cadre intérieur du bouclier
  const innerShield = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.22, 6),
    darkMaterial()
  );
  innerShield.rotation.x = Math.PI / 2;
  scene.add(innerShield);

  // Cadenas au centre
  const lockBody = new THREE.Mesh(
    roundedBox(0.5, 0.5, 0.15, 0.04),
    darkMaterial()
  );
  lockBody.position.y = -0.1;
  scene.add(lockBody);

  const lockArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.05, 16, 40, Math.PI),
    goldMaterial()
  );
  lockArc.position.y = 0.15;
  scene.add(lockArc);

  // Étoiles de sécurité en orbite
  const stars = [];
  for (let i = 0; i < 6; i++) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12),
      goldMaterial()
    );
    star.userData = { angle: (Math.PI * 2 * i) / 6, radius: 2.2 };
    scene.add(star);
    stars.push(star);
  }

  const particles = addGoldenParticles(scene, 40, 5);

  return (time) => {
    shield.rotation.z = time * 0.15;
    innerShield.rotation.z = -time * 0.1;
    lockArc.rotation.z = Math.sin(time * 2) * 0.15;
    stars.forEach((s) => {
      const a = s.userData.angle + time * 0.4;
      s.position.x = Math.cos(a) * s.userData.radius;
      s.position.y = Math.sin(a) * s.userData.radius * 0.6;
      s.rotation.x = time * 2;
      s.rotation.y = time * 1.5;
    });
    particles.rotation.y = time * 0.03;
  };
}

// =============================================================================
// TABLE DE DISPATCH : associe chaque identifiant de scène à son constructeur.
// Pour ajouter une nouvelle scène 3D, il suffit d'ajouter une entrée ici.
// =============================================================================
const SCENE_BUILDERS = {
  dashboard: buildDashboardScene,
  vehicles: buildVehiclesScene,
  categories: buildCategoriesScene,
  clients: buildClientsScene,
  reservations: buildReservationsScene,
  rentals: buildRentalsScene,
  payments: buildPaymentsScene,
  expenses: buildExpensesScene,
  suppliers: buildSuppliersScene,
  reports: buildReportsScene,
  logs: buildLogsScene,
  users: buildUsersScene,
};

// =============================================================================
// COMPOSANT REACT PRINCIPAL : ThreePageHero
// =============================================================================
// Props attendues :
//   sceneType  → Identifiant de la scène 3D (ex: "dashboard", "vehicles")
//   title      → Titre affiché en surimpression sur la scène
//   subtitle   → Sous-titre / description du module
//   height     → Hauteur du canvas (par défaut "320px")
// =============================================================================
export function ThreePageHero({
  sceneType = "dashboard",
  title = "MODULE",
  subtitle = "",
  height = "320px",
}) {
  const mountRef = useRef(null);     // Référence au conteneur DOM du canvas
  const isVisibleRef = useRef(true); // Indique si le composant est visible à l'écran

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // --- INITIALISATION DE LA SCÈNE THREE.JS ---
    const width = container.clientWidth;
    const heightPx = parseInt(height) || 320;

    // Scène : fond blanc avec brouillard subtil
    const scene = new THREE.Scene();
    // Fond clair restauré : la lumière de studio et les matériaux conservent leur relief.
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.FogExp2(0xffffff, 0.06);

    // Caméra perspective
    const rightAlignedScenes = new Set([
      "vehicles",
      "categories",
      "clients",
      "rentals",
      "payments",
      "expenses",
      "reports",
      "users",
    ]);
    const camera = new THREE.PerspectiveCamera(
      rightAlignedScenes.has(sceneType) ? 48 : 42,
      width / heightPx,
      0.1,
      50
    );
    const artworkOffset = rightAlignedScenes.has(sceneType) ? 0 : 4;
    camera.position.set(4 - artworkOffset, 2.5, 5);
    camera.lookAt(-artworkOffset, 0, 0);

    // Renderer WebGL avec antialiasing
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, heightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // Rendu colorimétrique plus riche pour les métaux et les accents dorés.
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Une pièce de studio produit des reflets doux sur les matières métalliques.
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const studioEnvironment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = studioEnvironment;
    pmremGenerator.dispose();
    container.appendChild(renderer.domElement);

    // --- ÉCLAIRAGE STANDARD (commun à toutes les scènes) ---
    // Lumière ambiante douce
    // Remplissage doux : ciel clair et rebond chaud sous les objets.
    scene.add(new THREE.HemisphereLight(0xf3f6ff, 0x66583f, 1.35));

    // Lumière directionnelle principale (effet de jour)
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.2);
    mainLight.position.set(5, 8, 6);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(1024, 1024);
    mainLight.shadow.camera.left = -7;
    mainLight.shadow.camera.right = 7;
    mainLight.shadow.camera.top = 7;
    mainLight.shadow.camera.bottom = -7;
    mainLight.shadow.bias = -0.0002;
    scene.add(mainLight);

    // Deux sources de contour créent des reflets plus lisibles sur les formes métalliques.
    const softbox = new THREE.DirectionalLight(0xffffff, 0.65);
    softbox.position.set(-6, 4, 2);
    scene.add(softbox);
    const warmRim = new THREE.PointLight(0xd49b27, 1.6, 18);
    warmRim.position.set(2, 2, -5);
    scene.add(warmRim);

    // Lumière d'accent dorée (#a57b0a) venant de l'arrière-gauche
    const goldLight = new THREE.PointLight(0xa57b0a, 2.5, 25);
    goldLight.position.set(-5, 3, -3);
    scene.add(goldLight);

    // Sol mat : reçoit les ombres et ancre les objets dans la scène.
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.82;
    floor.receiveShadow = true;
    scene.add(floor);

    // Le sol reste clair et sans grille pour les scènes des autres modules.


    // --- CONSTRUCTION DE LA SCÈNE SPÉCIFIQUE AU MODULE ---
    // Le constructeur retourne une fonction d'animation (time) => { ... }
    const builder = SCENE_BUILDERS[sceneType] || buildDashboardScene;
    const animateScene = builder(scene);

    // Active les ombres sur les formes des scènes, y compris celles ajoutées par constructeur.
    scene.traverse((object) => {
      if (object.isMesh && object !== floor) object.castShadow = true;
    });

    // --- INTERSECTION OBSERVER : n'anime que si le composant est visible ---
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.1 } // Visible dès que 10% du composant est à l'écran
    );
    observer.observe(container);

    // --- BOUCLE D'ANIMATION PRINCIPALE ---
    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);

      // N'exécute le rendu que si le composant est visible (économie CPU/GPU)
      if (!isVisibleRef.current) return;

      const elapsed = clock.getElapsedTime();
      animateScene(elapsed); // Appelle la fonction d'animation propre à la scène
      renderer.render(scene, camera);
    };
    animate();

    // --- GESTION DU REDIMENSIONNEMENT RESPONSIF ---
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = parseInt(height) || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // --- NETTOYAGE COMPLET AU DÉMONTAGE DU COMPOSANT ---
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      if (animateScene.dispose) animateScene.dispose();
      resizeObserver.disconnect();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      // Libère géométries et matières de toutes les scènes au changement de page.
      const disposableTextures = new Set();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value && value.isTexture) disposableTextures.add(value);
            });
            material.dispose();
          });
        }
      });
      disposableTextures.forEach((texture) => texture.dispose());
      studioEnvironment.dispose();
      renderer.dispose();
    };
  }, [sceneType, height]); // Re-crée la scène si le type change

  return (
    <div className="page-hero-3d-wrapper">
      {/* Canvas Three.js (le renderer sera ajouté ici par JavaScript) */}
      <div
        ref={mountRef}
        className="page-hero-canvas"
        style={{ height }}
      />
      {/* Texte superposé sur la scène 3D */}
      <div className="page-hero-overlay">
        <span className="hero-pretitle">// {sceneType.toUpperCase()}_MODULE_3D</span>
        <h2 className="hero-title">{title}</h2>
        {subtitle && <p className="hero-subtitle">{subtitle}</p>}
        <div className="hero-scroll-hint">
          <span>▼ DÉFILER POUR EXPLORER ▼</span>
        </div>
      </div>
    </div>
  );
}

export default ThreePageHero;
