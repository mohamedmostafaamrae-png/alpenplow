import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Cog, Truck } from 'lucide-react';
import {
  buildSculptedWheelMesh,
  buildTrackPodMesh,
  buildUpgradeShowcaseMesh,
  SnowplowTruck,
  WheelBuildMaterials,
} from '../game/models/SnowplowTruck';
import { PaintId, UpgradeKey, VehicleId, WheelStyleId } from '../game/types';

const VEHICLE_BADGE_MAP: Record<VehicleId, { badge: string; alt: string }> = {
  pickup: {
    badge: '4x4 PLOW',
    alt: 'Ranger 4x4 alpine snowplow pickup 3D model',
  },
  unimog: {
    badge: 'V-PLOW CAT',
    alt: 'Alpine Unimog municipal snowcat 3D model',
  },
  bulldozer: {
    badge: 'HEAVY DOZER',
    alt: 'Titan heavy tracked snow bulldozer 3D model',
  },
};

const VEHICLE_THUMB_CACHE: Record<string, string> = {};
const UPGRADE_THUMB_CACHE: Partial<Record<UpgradeKey, string>> = {};
const WHEEL_THUMB_CACHE: Partial<Record<WheelStyleId, string>> = {};

function createStudioMaterials(): WheelBuildMaterials & {
  blade: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  glowCyan: THREE.MeshStandardMaterial;
  glowAmber: THREE.MeshStandardMaterial;
  hopper: THREE.MeshStandardMaterial;
} {
  return {
    tire: new THREE.MeshStandardMaterial({ color: '#171a21', roughness: 0.86, metalness: 0.08 }),
    rim: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.14, metalness: 0.94 }),
    accent: new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.28, metalness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: '#5c6676', roughness: 0.34, metalness: 0.82 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.12, metalness: 0.96 }),
    chassis: new THREE.MeshStandardMaterial({ color: '#1e2634', roughness: 0.68, metalness: 0.42 }),
    caliper: new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.28, metalness: 0.48 }),
    blade: new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.28, metalness: 0.58 }),
    hazard: new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.4, metalness: 0.35 }),
    copper: new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.22, metalness: 0.88 }),
    glowCyan: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
    glowAmber: new THREE.MeshStandardMaterial({
      color: '#fb923c',
      emissive: '#f97316',
      emissiveIntensity: 1.3,
      roughness: 0.24,
    }),
    hopper: new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.82 }),
  };
}

function disposeObjectTree(root: THREE.Object3D, disposeMaterials = true): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (disposeMaterials && m.material) {
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material.dispose();
        }
      }
    }
  });
}

function createStudioRenderer(width: number, height: number): {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  envTex: THREE.Texture;
} {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.setSize(width, height);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight('#c8e2ff', '#1e293b', 1.2));
  const key = new THREE.DirectionalLight('#fff2da', 2.45);
  key.position.set(5.5, 7.5, 6.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#60a5fa', 1.35);
  rim.position.set(-6, 4, -5);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
  return { renderer, scene, camera, envTex };
}

function renderWheelStudioSnapshots(): void {
  if (typeof document === 'undefined') return;
  if (
    WHEEL_THUMB_CACHE.standard &&
    WHEEL_THUMB_CACHE.studded &&
    WHEEL_THUMB_CACHE.monster &&
    WHEEL_THUMB_CACHE.tracks
  ) {
    return;
  }

  try {
    const { renderer, scene, camera, envTex } = createStudioRenderer(360, 225);
    const mats = createStudioMaterials();

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.65, 0.09, 32),
      new THREE.MeshStandardMaterial({ color: '#141d2e', roughness: 0.38, metalness: 0.5 })
    );
    floor.position.y = -0.68;
    scene.add(floor);

    (['standard', 'studded', 'monster', 'tracks'] as WheelStyleId[]).forEach((style) => {
      if (WHEEL_THUMB_CACHE[style]) return;

      let asset: THREE.Group;
      if (style === 'tracks') {
        asset = buildTrackPodMesh(1.85, 0.92, 0.56, false, mats);
        asset.rotation.y = 0.52;
        asset.position.y = -0.08;
        camera.position.set(2.55, 1.15, 2.95);
        camera.lookAt(0, -0.08, 0);
      } else {
        asset = buildSculptedWheelMesh(0.56, 0.44, style, mats);
        asset.rotation.y = 0.46;
        camera.position.set(1.85, 0.82, 2.25);
        camera.lookAt(0, -0.04, 0);
      }

      scene.add(asset);
      renderer.render(scene, camera);
      WHEEL_THUMB_CACHE[style] = renderer.domElement.toDataURL('image/webp', 0.92);
      scene.remove(asset);
      disposeObjectTree(asset, false);
    });

    Object.values(mats).forEach((m) => m.dispose());
    floor.geometry.dispose();
    (floor.material as THREE.Material).dispose();
    envTex.dispose();
    renderer.dispose();
    renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Fallback handled gracefully
  }
}

function renderUpgradeStudioSnapshots(): void {
  if (typeof document === 'undefined') return;
  const keys: UpgradeKey[] = ['blade', 'engine', 'tires', 'spreader', 'magnet'];
  if (keys.every((k) => Boolean(UPGRADE_THUMB_CACHE[k]))) return;

  try {
    const { renderer, scene, camera, envTex } = createStudioRenderer(360, 225);
    const mats = createStudioMaterials();

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.62, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: '#141e30', roughness: 0.38, metalness: 0.5 })
    );
    plinth.position.y = -0.74;
    scene.add(plinth);

    const framing: Record<UpgradeKey, { cam: [number, number, number]; look: [number, number, number]; rotY: number }> = {
      blade: { cam: [2.45, 1.25, 3.15], look: [0, 0.06, 0], rotY: 0.36 },
      engine: { cam: [2.25, 1.32, 2.45], look: [0, 0.24, 0], rotY: 0.42 },
      tires: { cam: [2.05, 0.92, 2.45], look: [0.06, 0.04, 0], rotY: 0.28 },
      spreader: { cam: [2.1, 0.98, 2.45], look: [0, -0.02, 0], rotY: 0.35 },
      magnet: { cam: [2.02, 1.04, 2.32], look: [0, 0.02, 0], rotY: 0.35 },
    };

    keys.forEach((key) => {
      if (UPGRADE_THUMB_CACHE[key]) return;
      const mesh = buildUpgradeShowcaseMesh(key, mats);
      const f = framing[key];
      mesh.rotation.y = f.rotY;
      camera.position.set(...f.cam);
      camera.lookAt(...f.look);

      scene.add(mesh);
      renderer.render(scene, camera);
      UPGRADE_THUMB_CACHE[key] = renderer.domElement.toDataURL('image/webp', 0.92);
      scene.remove(mesh);
      disposeObjectTree(mesh, false);
    });

    Object.values(mats).forEach((m) => m.dispose());
    plinth.geometry.dispose();
    (plinth.material as THREE.Material).dispose();
    envTex.dispose();
    renderer.dispose();
    renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Fallback handled gracefully
  }
}

function renderVehicleStudioSnapshots(paintId: PaintId, wheelStyle: WheelStyleId): void {
  if (typeof document === 'undefined') return;
  const ids: VehicleId[] = ['pickup', 'unimog', 'bulldozer'];
  const missing = ids.filter((id) => !VEHICLE_THUMB_CACHE[`${id}_${paintId}_${wheelStyle}`]);
  if (missing.length === 0) return;

  try {
    const { renderer, scene, camera, envTex } = createStudioRenderer(440, 275);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.85, 4.1, 0.22, 36),
      new THREE.MeshStandardMaterial({ color: '#1b2638', roughness: 0.42, metalness: 0.55 })
    );
    plinth.position.y = -0.12;
    scene.add(plinth);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.88, 0.055, 8, 42),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.75,
        metalness: 0.75,
        roughness: 0.25,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.01;
    scene.add(ring);

    // Frame slightly wider & centered on cab/beacon height so tall dozers never clip
    camera.position.set(7.45, 3.85, 8.75);
    camera.lookAt(0, 1.26, 0.2);

    const truck = new SnowplowTruck(4);
    scene.add(truck.group);

    missing.forEach((id) => {
      truck.applyUpgrades(id, 2, 2, 2, paintId, wheelStyle, 2, 2);
      truck.group.rotation.y = 0.08;
      truck.updateVisuals(0.016, 0, 0, false, false, 1.2);
      renderer.render(scene, camera);
      VEHICLE_THUMB_CACHE[`${id}_${paintId}_${wheelStyle}`] = renderer.domElement.toDataURL(
        'image/webp',
        0.92
      );
    });

    scene.remove(truck.group);
    disposeObjectTree(truck.group, true);
    plinth.geometry.dispose();
    (plinth.material as THREE.Material).dispose();
    ring.geometry.dispose();
    (ring.material as THREE.Material).dispose();
    envTex.dispose();
    renderer.dispose();
    renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Fallback handled gracefully
  }
}

export const VehicleIllustration: React.FC<{
  vehicleId: VehicleId;
  colorHex?: string;
  paintId?: PaintId;
  wheelStyle?: WheelStyleId;
  compact?: boolean;
}> = ({ vehicleId, colorHex = '#e85d26', paintId = 'rescue', wheelStyle = 'standard', compact = false }) => {
  const cacheKey = `${vehicleId}_${paintId}_${wheelStyle}`;
  const [thumbUrl, setThumbUrl] = useState<string | null>(() => VEHICLE_THUMB_CACHE[cacheKey] ?? null);
  const [failed, setFailed] = useState(false);
  const meta = VEHICLE_BADGE_MAP[vehicleId];

  useEffect(() => {
    if (!VEHICLE_THUMB_CACHE[cacheKey]) {
      renderVehicleStudioSnapshots(paintId, wheelStyle);
    }
    setThumbUrl(VEHICLE_THUMB_CACHE[cacheKey] ?? null);
  }, [cacheKey, paintId, wheelStyle]);

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.18),rgba(13,22,37,0.92)_76%)] flex items-center justify-center">
      {thumbUrl && !failed ? (
        <img
          src={thumbUrl}
          alt={meta.alt}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain object-center"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-300">
          <Truck className="w-7 h-7 text-amber-300" />
          <span className="text-[10px] font-semibold tracking-wider uppercase">{meta.badge}</span>
        </div>
      )}

      {!compact && (
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1.5 pointer-events-none">
          <span
            className="w-3 h-3 rounded-full border border-white/60 shadow-sm shrink-0"
            style={{ backgroundColor: colorHex }}
            title="Selected finish"
          />
        </div>
      )}
    </div>
  );
};

export const UpgradePhoto: React.FC<{ upgradeKey: UpgradeKey; title: string }> = ({
  upgradeKey,
  title,
}) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(
    () => UPGRADE_THUMB_CACHE[upgradeKey] ?? null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!UPGRADE_THUMB_CACHE[upgradeKey]) {
      renderUpgradeStudioSnapshots();
    }
    setThumbUrl(UPGRADE_THUMB_CACHE[upgradeKey] ?? null);
  }, [upgradeKey]);

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[radial-gradient(circle_at_50%_42%,rgba(245,158,11,0.14),rgba(13,22,37,0.92)_76%)] flex items-center justify-center">
      {thumbUrl && !failed ? (
        <img
          src={thumbUrl}
          alt={title}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain object-center"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-300">
          <Cog className="w-7 h-7 text-amber-300" />
          <span className="text-[11px] font-semibold">{title}</span>
        </div>
      )}
    </div>
  );
};

export const WheelPhoto: React.FC<{ wheelId: WheelStyleId; title: string }> = ({
  wheelId,
  title,
}) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(() => WHEEL_THUMB_CACHE[wheelId] ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!WHEEL_THUMB_CACHE[wheelId]) {
      renderWheelStudioSnapshots();
    }
    setThumbUrl(WHEEL_THUMB_CACHE[wheelId] ?? null);
  }, [wheelId]);

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.15),rgba(13,22,37,0.92)_76%)] flex items-center justify-center">
      {thumbUrl && !failed ? (
        <img
          src={thumbUrl}
          alt={title}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain object-center"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-300">
          <Cog className="w-7 h-7 text-sky-300" />
          <span className="text-[11px] font-semibold">{title}</span>
        </div>
      )}
    </div>
  );
};

export const StageWeatherIcon: React.FC<{ stageId: number }> = ({ stageId }) => {
  if (stageId === 1) {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="rgba(251,191,36,0.18)" />
        <circle cx="18" cy="17" r="6" fill="#fcd34d" />
        <path d="M7 26 L15 18 L21 24 L26 20 L30 26 Z" fill="#e2e8f0" />
      </svg>
    );
  }
  if (stageId === 2) {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="rgba(96,165,250,0.18)" />
        <rect x="13" y="12" width="10" height="16" rx="1.5" fill="#cbd5e1" />
        <polygon points="11,13 18,6 25,13" fill="#f8fafc" />
        <circle cx="18" cy="18" r="2.5" fill="#fbbf24" />
      </svg>
    );
  }
  if (stageId === 3) {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="rgba(147,197,253,0.18)" />
        <path d="M11 20 A5 5 0 0 1 19 14 A6 6 0 0 1 26 20 Z" fill="#e2e8f0" />
        <circle cx="13" cy="26" r="1.6" fill="#ffffff" />
        <circle cx="18" cy="28" r="1.6" fill="#ffffff" />
        <circle cx="23" cy="25" r="1.6" fill="#ffffff" />
      </svg>
    );
  }
  if (stageId === 4) {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="rgba(251,146,60,0.22)" />
        <circle cx="18" cy="19" r="6.5" fill="#fb923c" />
        <path d="M6 26 L16 17 L29 26 Z" fill="#fed7aa" />
      </svg>
    );
  }
  if (stageId === 5) {
    return (
      <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill="rgba(99,102,241,0.22)" />
        <path d="M21 10 A8 8 0 1 0 26 23 A6.5 6.5 0 1 1 21 10 Z" fill="#fde68a" />
        <circle cx="25" cy="12" r="1.5" fill="#fffbeb" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="rgba(56,189,248,0.22)" />
      <path d="M18 8 V28 M9 13 L27 23 M27 13 L9 23" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};
