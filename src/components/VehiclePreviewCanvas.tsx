import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SnowplowTruck } from '../game/models/SnowplowTruck';
import { PaintId, VehicleId, WheelStyleId } from '../game/types';

export type GarageFocusPart =
  | 'overview'
  | 'blade'
  | 'engine'
  | 'tires'
  | 'spreader'
  | 'magnet'
  | 'wheels'
  | 'paint';

interface FocusPreset {
  yaw: number;
  pitch: number;
  dist: number;
  lookY: number;
  lookZ: number;
  autoSpin: boolean;
}

const FOCUS_PRESETS: Record<GarageFocusPart, FocusPreset> = {
  overview: { yaw: 0.62, pitch: 0.23, dist: 12.2, lookY: 1.42, lookZ: 0.15, autoSpin: true },
  paint: { yaw: 0.68, pitch: 0.25, dist: 11.8, lookY: 1.42, lookZ: 0.15, autoSpin: true },
  blade: { yaw: 0.44, pitch: 0.22, dist: 10.2, lookY: 1.08, lookZ: 1.45, autoSpin: false },
  wheels: { yaw: 1.38, pitch: 0.16, dist: 9.8, lookY: 0.92, lookZ: 0.15, autoSpin: false },
  tires: { yaw: 1.28, pitch: 0.18, dist: 10.0, lookY: 0.96, lookZ: 0.15, autoSpin: false },
  spreader: { yaw: 2.58, pitch: 0.28, dist: 9.8, lookY: 1.15, lookZ: -1.4, autoSpin: false },
  engine: { yaw: 0.74, pitch: 0.42, dist: 10.4, lookY: 1.52, lookZ: 0.25, autoSpin: false },
  magnet: { yaw: 2.38, pitch: 0.42, dist: 10.2, lookY: 1.46, lookZ: -0.7, autoSpin: false },
};

interface VehiclePreviewCanvasProps {
  vehicleId: VehicleId;
  wheelStyle: WheelStyleId;
  paintId: PaintId;
  bladeLevel: number;
  engineLevel: number;
  spreaderLevel: number;
  tiresLevel?: number;
  magnetLevel?: number;
  focusPart?: GarageFocusPart;
  focusNonce?: number;
}

function buildGarageFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#182232';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete slab tiles
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Subtle floor speckle
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const VehiclePreviewCanvas: React.FC<VehiclePreviewCanvasProps> = ({
  vehicleId,
  wheelStyle,
  paintId,
  bladeLevel,
  engineLevel,
  spreaderLevel,
  tiresLevel = 1,
  magnetLevel = 1,
  focusPart = 'overview',
  focusNonce = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const truckRef = useRef<SnowplowTruck | null>(null);
  const targetFocusRef = useRef<{
    preset: FocusPreset;
    userOverrode: boolean;
    snapActive: boolean;
  }>({
    preset: FOCUS_PRESETS[focusPart],
    userOverrode: false,
    snapActive: false,
  });

  useEffect(() => {
    targetFocusRef.current = {
      preset: FOCUS_PRESETS[focusPart] ?? FOCUS_PRESETS.overview,
      userOverrode: false,
      snapActive: true,
    };
  }, [focusPart, focusNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(220, container.clientWidth);
    const height = Math.max(180, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1524');
    scene.fog = new THREE.Fog('#0c1524', 18, 42);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(39, width / height, 0.2, 65);

    const hemi = new THREE.HemisphereLight('#c4e0ff', '#1e293b', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff1d6', 2.5);
    keyLight.position.set(7.5, 11.5, 8.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.45);
    rimLight.position.set(-9, 6, -8);
    scene.add(rimLight);

    const warmShopGlow = new THREE.PointLight('#f59e0b', 16, 18, 1.6);
    warmShopGlow.position.set(0, 6.2, 1.5);
    scene.add(warmShopGlow);

    // Industrial 3D Garage Hangar Bay Environment (Matches Panel 3 Showroom)
    const hangarGroup = new THREE.Group();
    const floorTex = buildGarageFloorTexture();
    const concreteFloor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: '#253246',
        roughness: 0.42,
        metalness: 0.35,
      })
    );
    concreteFloor.rotation.x = -Math.PI / 2;
    concreteFloor.position.y = -0.24;
    concreteFloor.receiveShadow = true;
    hangarGroup.add(concreteFloor);

    // Steel Hangar Wall Shell + Vertical Structural H-Beams + Overhead Rafters
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#172233',
      roughness: 0.72,
      metalness: 0.45,
      side: THREE.BackSide,
    });
    const hangarWall = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 12, 24, 1, true), wallMat);
    hangarWall.position.y = 5.6;
    hangarGroup.add(hangarWall);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#293548',
      roughness: 0.5,
      metalness: 0.65,
    });
    const lightStripMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
    const bayWindowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28 });

    const pillarCount = 12;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2;
      const px = Math.cos(a) * 18.8;
      const pz = Math.sin(a) * 18.8;

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11.2, 0.75), pillarMat);
      pillar.position.set(px, 5.2, pz);
      pillar.rotation.y = -a;
      hangarGroup.add(pillar);

      // Overhead roof trusses converging toward central skylight ring
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 12.5), pillarMat);
      rafter.position.set(px * 0.68, 9.8, pz * 0.68);
      rafter.lookAt(0, 10.6, 0);
      hangarGroup.add(rafter);

      // Luminous shop ceiling strip panels
      if (i % 2 === 0) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 4.4), lightStripMat);
        strip.position.set(px * 0.48, 8.9, pz * 0.48);
        strip.lookAt(0, 9.2, 0);
        hangarGroup.add(strip);
      }

      // Frosted Alpine Bay Windows along hangar perimeter
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), bayWindowMat);
      const wa = a + Math.PI / pillarCount;
      win.position.set(Math.cos(wa) * 19.3, 4.3, Math.sin(wa) * 19.3);
      win.lookAt(0, 4.3, 0);
      hangarGroup.add(win);
    }

    // Center Illuminated Turntable Plinth
    const plinthGroup = new THREE.Group();
    const plinthBase = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.55, 0.24, 42),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    plinthBase.position.y = -0.14;
    plinthBase.receiveShadow = true;
    plinthGroup.add(plinthBase);

    const innerDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.98, 4.02, 0.04, 42),
      new THREE.MeshStandardMaterial({
        color: '#2d3b50',
        roughness: 0.48,
        metalness: 0.42,
      })
    );
    innerDeck.position.y = -0.015;
    innerDeck.receiveShadow = true;
    plinthGroup.add(innerDeck);

    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.24, 0.055, 10, 64),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 1.15,
        metalness: 0.65,
        roughness: 0.2,
      })
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = -0.01;
    plinthGroup.add(plinthRing);

    const outerSafetyRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.15, 0.035, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 })
    );
    outerSafetyRing.rotation.x = Math.PI / 2;
    outerSafetyRing.position.y = -0.22;
    plinthGroup.add(outerSafetyRing);

    hangarGroup.add(plinthGroup);
    scene.add(hangarGroup);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const truck = new SnowplowTruck(maxAnisotropy);
    truck.applyUpgrades(
      vehicleId,
      bladeLevel,
      engineLevel,
      spreaderLevel,
      paintId,
      wheelStyle,
      tiresLevel,
      magnetLevel
    );
    scene.add(truck.group);
    truckRef.current = truck;

    let orbitYaw = FOCUS_PRESETS[focusPart].yaw;
    let orbitPitch = FOCUS_PRESETS[focusPart].pitch;
    let camDist = FOCUS_PRESETS[focusPart].dist;
    let lookY = FOCUS_PRESETS[focusPart].lookY;
    let lookZ = FOCUS_PRESETS[focusPart].lookZ;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      targetFocusRef.current.userOverrode = true;
      targetFocusRef.current.snapActive = false;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      orbitYaw -= dx * 0.011;
      orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0065, 0.12, 0.78);
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const focus = targetFocusRef.current;
      const preset = focus.preset;

      if (!dragging) {
        if (focus.userOverrode) {
          orbitYaw += dt * 0.16;
        } else if (preset.autoSpin) {
          orbitYaw += dt * 0.34;
          orbitPitch = THREE.MathUtils.damp(orbitPitch, preset.pitch, 5.5, dt);
          camDist = THREE.MathUtils.damp(camDist, preset.dist, 5.5, dt);
          lookY = THREE.MathUtils.damp(lookY, preset.lookY, 5.5, dt);
          lookZ = THREE.MathUtils.damp(lookZ, preset.lookZ, 5.5, dt);
        } else {
          const targetYaw = preset.yaw + Math.sin(elapsed * 0.75) * 0.16;
          const diff = Math.atan2(Math.sin(targetYaw - orbitYaw), Math.cos(targetYaw - orbitYaw));
          orbitYaw += diff * (1 - Math.exp(-6.5 * dt));
          orbitPitch = THREE.MathUtils.damp(orbitPitch, preset.pitch, 6.5, dt);
          camDist = THREE.MathUtils.damp(camDist, preset.dist, 6.5, dt);
          lookY = THREE.MathUtils.damp(lookY, preset.lookY, 6.5, dt);
          lookZ = THREE.MathUtils.damp(lookZ, preset.lookZ, 6.5, dt);
        }
      }

      const horiz = Math.cos(orbitPitch) * camDist;
      camera.position.set(
        Math.sin(orbitYaw) * horiz,
        Math.sin(orbitPitch) * camDist + 0.52,
        Math.cos(orbitYaw) * horiz + lookZ * 0.45
      );
      camera.lookAt(0, lookY, lookZ);

      const steerDemo = Math.sin(elapsed * 1.15) * 0.24;
      truck.updateVisuals(dt, 2.7, steerDemo, false, false, elapsed, 0.15, 0);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      truckRef.current = null;
      floorTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (!truckRef.current) return;
    truckRef.current.applyUpgrades(
      vehicleId,
      bladeLevel,
      engineLevel,
      spreaderLevel,
      paintId,
      wheelStyle,
      tiresLevel,
      magnetLevel
    );
    truckRef.current.triggerImpact(-0.18, 0.12);
  }, [
    vehicleId,
    bladeLevel,
    engineLevel,
    spreaderLevel,
    paintId,
    wheelStyle,
    tiresLevel,
    magnetLevel,
  ]);

  return (
    <div
      ref={mountRef}
      style={{ touchAction: 'none' }}
      aria-label="Live 3D garage hangar preview — drag to rotate"
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
    />
  );
};
