// src/components/ThreeCarViewer.jsx
// Visualiseur 3D interactif animé développé avec Three.js : inspection 360°, customisation de carrosserie, mode fil de fer technique et points de contrôle.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RotateCw, Eye, Sparkles, Box, ShieldCheck, Gauge, Wrench, BatteryCharging } from "lucide-react";

// Convertit aussi les matériaux incomplets sans supposer qu'ils ont une couleur.
// Certains maillages GLB contiennent des emplacements de matériau sans `color`.
function createSafePhysicalMaterial(source) {
  const material = new THREE.MeshPhysicalMaterial();
  if (!source?.isMaterial) return material;

  material.name = source.name || "";
  if (source.color?.isColor) material.color.copy(source.color);
  if (source.emissive?.isColor) material.emissive.copy(source.emissive);

  // Garder les cartes PBR du fichier (peinture, normales, rugosité, métal, etc.).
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

export function ThreeCarViewer({
  initialColor = "#ffffff",
  height = "380px",
  showControls = true,
  vehicleName = "PREMIUM VEHICLE 3D MATRIX",
  modelType = "sport",
  showGrid = true,
}) {
  const mountRef = useRef(null);
  const [paintColor, setPaintColor] = useState(initialColor);
  // Le mode maillage est activé par défaut pour retrouver le rendu de la référence.
  const [isWireframe, setIsWireframe] = useState(modelType === "sport");
  const [isAutoRotate, setIsAutoRotate] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState(null);

  const sceneRef = useRef(null);
  const carGroupRef = useRef(null);
  const bodyMaterialsRef = useRef([]);
  const wheelsRef = useRef([]);
  const modelPartsRef = useRef([]);
  const isWireframeRef = useRef(modelType === "sport");
  const isAutoRotateRef = useRef(true);
  const paintColorRef = useRef(initialColor);
  const bodyTexturesRef = useRef(new Set());

  // Ces refs gardent une seule scène WebGL pendant les changements de contrôles.
  useEffect(() => {
    isWireframeRef.current = isWireframe;
    modelPartsRef.current.forEach(({ mesh, solidMaterial, wireMaterial, wireLines }) => {
      mesh.material = isWireframe ? wireMaterial : solidMaterial;
      wireLines.visible = isWireframe;
    });
  }, [isWireframe]);

  useEffect(() => {
    isAutoRotateRef.current = isAutoRotate;
  }, [isAutoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. SCÈNE, CAMÉRA & RENDERER
    const width = container.clientWidth;
    const heightPx = container.clientHeight || 380;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0xf4f3ef);
    scene.fog = new THREE.Fog(0xf4f3ef, 18, 42);

    const camera = new THREE.PerspectiveCamera(40, width / heightPx, 0.1, 100);
    const isSportModel = modelType === "sport";
    camera.position.set(isSportModel ? 4.6 : 5.5, isSportModel ? 2.25 : 2.8, isSportModel ? 5.2 : 6.5);
    camera.lookAt(0, isSportModel ? 0.72 : 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, heightPx);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // Pipeline cinématique : couleurs cohérentes et reflets mieux exposés.
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // L'environnement de studio donne des reflets aux matériaux métalliques du GLB.
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const studioEnvironment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = studioEnvironment;
    pmremGenerator.dispose();
    container.appendChild(renderer.domElement);

    // 2. LUMIÈRES CINÉMATIQUES
    // Remplissage hémisphérique : ciel froid, rebond chaud du sol.
    const ambientLight = new THREE.HemisphereLight(0xeaf2ff, 0x53483c, 1.15);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight1.position.set(6, 10, 8);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    dirLight1.shadow.camera.left = -6;
    dirLight1.shadow.camera.right = 6;
    dirLight1.shadow.camera.top = 6;
    dirLight1.shadow.camera.bottom = -6;
    dirLight1.shadow.bias = -0.00015;
    dirLight1.shadow.normalBias = 0.025;
    scene.add(dirLight1);

    // Touche dorée ambrée #a57b0a pour la lumière de contour
    const goldRimLight = new THREE.PointLight(0xa57b0a, 2.2, 20);
    goldRimLight.position.set(-6, 3, -4);
    scene.add(goldRimLight);

    const frontLight = new THREE.PointLight(0xffffff, 1.2, 15);
    frontLight.position.set(0, 1.5, 6);
    scene.add(frontLight);

    // 3. SOL & GRILLE HAUTE TECHNOLOGIE
    if (showGrid) {
      const gridHelper = new THREE.GridHelper(16, 32, 0xa57b0a, 0xe4e4e7);
      gridHelper.position.y = -0.01;
      scene.add(gridHelper);
    }

    const planeGeo = new THREE.PlaneGeometry(30, 30);
    const planeMat = new THREE.ShadowMaterial({ opacity: 0.25 });
    const shadowFloor = new THREE.Mesh(planeGeo, planeMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.02;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // 4. CHARGEMENT DU VÉHICULE DÉTAILLÉ (GLB)
    // Le modèle fourni contient carrosserie, vitrages, optiques et roues séparés.
    const carGroup = new THREE.Group();
    // Le pivot reste sur l'intersection centrale de la grille pendant la rotation.
    carGroup.position.set(0, 0, 0);
    carGroupRef.current = carGroup;
    scene.add(carGroup);
    bodyMaterialsRef.current = [];
    modelPartsRef.current = [];
    wheelsRef.current = [];

    const wireSurface = new THREE.MeshStandardMaterial({
      color: 0xf3f2ee, roughness: 0.96, metalness: 0.02, side: THREE.DoubleSide,
    });
    const wireLineMaterial = new THREE.LineBasicMaterial({
      color: 0x282a2d, transparent: true, opacity: 0.78,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const addCarPart = (mesh, solidMaterial, attachToCarGroup = true) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const wireMaterial = Array.isArray(solidMaterial)
        ? solidMaterial.map(() => wireSurface)
        : wireSurface;
      mesh.material = isWireframeRef.current ? wireMaterial : solidMaterial;
      const wireLines = new THREE.LineSegments(
        new THREE.WireframeGeometry(mesh.geometry), wireLineMaterial
      );
      wireLines.visible = isWireframeRef.current;
      wireLines.renderOrder = 2;
      mesh.add(wireLines);
      if (attachToCarGroup) carGroup.add(mesh);
      modelPartsRef.current.push({ mesh, solidMaterial, wireMaterial, wireLines });
    };

    let disposed = false;
    const modelUrl = modelType === "sedan"
      ? "/models/graphite-four-door-sedan.glb"
      : "/models/Koenigsegg.glb";
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const vehicle = gltf.scene;
        vehicle.traverse((object) => {
          if (!object.isMesh) return;
          const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
          const solidMaterials = sourceMaterials.map((source) => {
            const name = (source?.name || "").toLowerCase();
            const material = createSafePhysicalMaterial(source);

            // Peinture blanche personnalisable; les cartes du GLB gardent leur relief de surface.
            if (name.includes("paint") || name.includes("car texture")) {
              material.color.set(paintColorRef.current);
              material.metalness = modelType === "sport" ? 0.2 : 0.45;
              material.roughness = 0.22;
              material.clearcoat = 0.95;
              material.clearcoatRoughness = 0.12;
              bodyMaterialsRef.current.push(material);
            } else if (name.includes("glass") || name.includes("window")) {
              material.roughness = Math.min(material.roughness || 0.12, 0.18);
              material.clearcoat = 0.8;
              material.transparent = true;
              material.opacity = 0.9;
            }
            return material;
          });
          addCarPart(object, Array.isArray(object.material) ? solidMaterials : solidMaterials[0], false);
        });

        // Une mise à l'échelle uniforme garde les proportions exactes du véhicule.
        const rawBounds = new THREE.Box3().setFromObject(vehicle);
        const rawSize = rawBounds.getSize(new THREE.Vector3());
        const longestAxis = Math.max(rawSize.x, rawSize.z);
        const targetLength = modelType === "sport" ? 5.3 : 4.7;
        vehicle.scale.setScalar(targetLength / longestAxis);
        carGroup.add(vehicle);
        vehicle.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(vehicle);
        const centerInPivot = carGroup.worldToLocal(
          bounds.getCenter(new THREE.Vector3()),
        );
        // Le véhicule centré reste au-dessus du pivot fixe, sans orbiter autour de lui.
        vehicle.position.x -= centerInPivot.x;
        vehicle.position.z -= centerInPivot.z;
        vehicle.updateMatrixWorld(true);
        const groundedBounds = new THREE.Box3().setFromObject(vehicle);
        vehicle.position.y += -groundedBounds.min.y + 0.015;
      },
      undefined,
      (error) => {
        if (!disposed) console.error(`Impossible de charger ${modelUrl}.`, error);
      }
    );
    // Angle trois-quarts plus lisible; aucune dimension de la carrosserie n'est écrasée.
    if (modelType === "sport") carGroup.rotation.y = -0.32;
    // 5. CONTRÔLE D'ORBITE À LA SOURIS / TOUCH
    let isDragging = false;
    let prevMousePos = { x: 0, y: 0 };

    const onMouseDown = (e) => {
      isDragging = true;
      prevMousePos = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e) => {
      if (!isDragging || !carGroupRef.current) return;
      const deltaX = e.clientX - prevMousePos.x;
      const deltaY = e.clientY - prevMousePos.y;
      carGroupRef.current.rotation.y += deltaX * 0.008;
      prevMousePos = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    // 6. ANIMATION LOOP
    let animationFrameId;
    const clock = new THREE.Clock();
    const rotationSpeed = 0.3;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const deltaTime = clock.getDelta();

      if (isAutoRotateRef.current && !isDragging && carGroupRef.current) {
        carGroupRef.current.rotation.y += deltaTime * rotationSpeed;
        // Rotation des roues pour effet cinématique
        wheelsRef.current.forEach((w) => {
          w.rotation.x += 0.01;
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    // Redimensionnement réactif
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight || 380;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
          ///////////////////////////////////////////

          const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      resizeObserver.disconnect();
      if (dom && dom.parentNode) {
        dom.parentNode.removeChild(dom);
      }
      ///////////////////////////////////////////

      // Libère les buffers, les textures GLB et les deux familles de matériaux.
      const disposableMaterials = new Set();
      const disposableTextures = new Set();
      modelPartsRef.current.forEach(({ solidMaterial, wireMaterial, wireLines }) => {
        [solidMaterial, wireMaterial, wireLines.material].flat().forEach((material) => {
          if (!material) return;
          disposableMaterials.add(material);
          Object.values(material).forEach((value) => {
            if (value && value.isTexture) disposableTextures.add(value);
          });
        });
      });
      disposableMaterials.forEach((material) => material.dispose());
      bodyTexturesRef.current.forEach((texture) => texture.dispose());
      disposableTextures.forEach((texture) => texture.dispose());
      bodyTexturesRef.current.clear();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      studioEnvironment.dispose();
      renderer.dispose();
    };
  }, [height, modelType, showGrid]);

  // Changement dynamique de la couleur
  const changeColor = (hex) => {
    paintColorRef.current = hex;
    setPaintColor(hex);
    bodyMaterialsRef.current.forEach((mat) => {
      mat.color.set(hex);
    });
  };

  const toggleWireframe = () => {
    setIsWireframe((prev) => !prev);
  };

  const toggleAutoRotate = () => {
    setIsAutoRotate((prev) => !prev);
  };

  const hotspots = [
    {
      id: "engine",
      title: "Groupe Motopropulseur",
      status: "Optimal // 100% Vérifié",
      icon: <BatteryCharging size={16} className="text-accent" />,
      desc: "Motorisation hybride/thermique avec diagnostic télémétrique actif.",
    },
    {
      id: "brakes",
      title: "Système de Freinage",
      status: "Plaquettes OK (18 200 km)",
      icon: <ShieldCheck size={16} className="text-accent" />,
      desc: "Disques ventilés contrôlés lors de la dernière inspection.",
    },
    {
      id: "telemetry",
      title: "Module Télématique 3D",
      status: "Connexion Flotte Active",
      icon: <Gauge size={16} className="text-accent" />,
      desc: "Suivi en temps réel de la consommation et de la position GPS.",
    },
  ];

  return (
    <div className="three-car-container">
      <div className="three-car-header">
        <div className="three-title-wrap">
          <span className="matrix-badge">// 3D_REALTIME_INSPECTOR</span>
          <h4 className="three-model-name">{vehicleName}</h4>
        </div>
        <div className="three-status-indicator">
          <span className="live-dot"></span>
          <span>CALCULATEUR FLOTTE EN DIRECT</span>
        </div>
      </div>

      <div
        ref={mountRef}
        className="three-canvas-viewport"
        style={{ height }}
        title="Glissez avec la souris pour faire pivoter le véhicule à 360°"
      />

      {showControls && (
        <div className="three-controls-bar">
          <div className="control-group">
            <span className="control-label">Carrosserie :</span>
            <div className="color-swatches">
              {[
                { hex: "#ffffff", label: "Blanc Nacré" },
                { hex: "#18181b", label: "Noir Obsidienne" },
                { hex: "#a57b0a", label: "Bronze Ambré" },
                { hex: "#52525b", label: "Gris Titane" },
              ].map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  className={`swatch-btn ${paintColor === c.hex ? "active" : ""}`}
                  style={{ backgroundColor: c.hex }}
                  onClick={() => changeColor(c.hex)}
                  title={c.label}
                  aria-label={c.label}
                />
              ))}
            </div>
          </div>

          <div className="control-group action-buttons">
            <button
              type="button"
              className={`btn-toggle ${isWireframe ? "active" : ""}`}
              onClick={toggleWireframe}
              title="Activer la vue fil de fer technique"
            >
              <Box size={14} className="me-1" />
              <span>{isWireframe ? "Mode Solide" : "Mode Fil de Fer"}</span>
            </button>

            <button
              type="button"
              className={`btn-toggle ${isAutoRotate ? "active" : ""}`}
              onClick={toggleAutoRotate}
              title="Activer/Désactiver la rotation automatique"
            >
              <RotateCw size={14} className={`me-1 ${isAutoRotate ? "spin-slow" : ""}`} />
              <span>{isAutoRotate ? "Pause 360°" : "Rotation 360°"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Points d'inspection rapide */}
      <div className="inspection-hotspots-grid">
        {hotspots.map((hs) => (
          <div
            key={hs.id}
            className={`hotspot-card ${activeHotspot === hs.id ? "active" : ""}`}
            onClick={() => setActiveHotspot(activeHotspot === hs.id ? null : hs.id)}
          >
            <div className="hotspot-head">
              {hs.icon}
              <span className="hotspot-title">{hs.title}</span>
            </div>
            <div className="hotspot-status">{hs.status}</div>
            <p className="hotspot-desc">{hs.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ThreeCarViewer;
