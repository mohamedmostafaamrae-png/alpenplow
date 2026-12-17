import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { SnowplowTruck } from './models/SnowplowTruck';
import {
  BoxCollider,
  buildCozyMountainTown,
  CircleCollider,
  DynamicProp,
  InteractiveSwayObject,
  TownEnvironment,
} from './models/TownBuilder';
import { TownLife } from './models/TownLife';
import { SnowField } from './SnowField';
import {
  createHazardStripeTexture,
  createSoftParticleTexture,
  createTownGroundTexture,
  MAP_LAYOUTS,
  WORLD_SIZE,
} from './textures';
import {
  CameraMode,
  ECONOMY,
  GamePhase,
  getExpansionTierForCoins,
  GraphicsQuality,
  HudSnapshot,
  MAP_EXPANSION_TIERS,
  MapExpansionTier,
  MapId,
  PaintId,
  RADIO_STATIONS,
  ShiftConfig,
  SHIFTS,
  SteeringMode,
  UpgradeLevels,
  VehicleId,
  VEHICLES,
  WHEEL_OPTIONS,
  WheelStyleId,
} from './types';

interface ParticleItem {
  active: boolean;
  kind: 'snow' | 'smoke' | 'spark';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface TipPickup {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface SnowdriftPile {
  mesh: THREE.Group;
  x: number;
  z: number;
  cleared: boolean;
}

interface JerrycanPickup {
  mesh: THREE.Group;
  ring: THREE.Mesh;
  x: number;
  z: number;
  respawnTimer: number;
  phase: number;
}

export interface TouchInputState {
  joyX: number; // -1..1 screen right
  joyY: number; // -1..1 screen down
  manualSteer?: number; // -1..1 (1 = steer left, -1 = steer right)
  manualThrottle?: number; // -1..1 (1 = gas, -1 = reverse)
  drift: boolean;
  boost: boolean;
  reverse: boolean;
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _chaseTarget = new THREE.Vector3();
const _chaseLook = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onCoinsEarned: (amount: number, newCombo?: number) => void;
  onCoinsPenalty?: (amount: number) => void;
  onShiftComplete: (summary: {
    shift: ShiftConfig;
    clearedPercent: number;
    timeSeconds: number;
    coinsEarned: number;
    bonusReward: number;
  }) => void;
  onRequestToggleShop: () => void;
  onRequestTogglePause: () => void;
  onRequestStartFromTitle: () => void;
  onToggleMute: () => void;
  onZoomChange?: (zoom: number) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onRadioChange?: (stationIndex: number) => void;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  public readonly sound = new SoundEngine();

  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.OrthographicCamera;
  private readonly perspCamera: THREE.PerspectiveCamera;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly fog: THREE.FogExp2;

  private readonly maxAnisotropy: number;
  private groundMesh: THREE.Mesh;
  private town: TownEnvironment;
  private townLife: TownLife;
  private currentMapId: MapId = 'village';
  private readonly truck: SnowplowTruck;
  private readonly snowField: SnowField;

  private readonly maxParticles = 240;
  private readonly particles: ParticleItem[] = [];
  private readonly particleInst: THREE.InstancedMesh;

  private readonly snowFallPoints: THREE.Points;
  private readonly snowFallCount = 650;

  private readonly tips: TipPickup[] = [];
  private readonly drifts: SnowdriftPile[] = [];
  private readonly jerrycans: JerrycanPickup[] = [];
  private readonly collectiblesGroup = new THREE.Group();
  private readonly borderGroup = new THREE.Group();
  private borderHazardTex: THREE.CanvasTexture | null = null;

  private phase: GamePhase = 'title';
  private shiftIndex = 0;
  private upgrades: UpgradeLevels = { blade: 1, engine: 1, tires: 1, spreader: 1, magnet: 1 };
  private activeVehicle: VehicleId = 'pickup';
  private activeWheel: WheelStyleId = 'standard';
  private activePaint: PaintId = 'rescue';
  private steeringMode: SteeringMode = 'camera';
  private invertSteering = false;
  private cameraMode: CameraMode = 'chase';
  private radioIndex = 0;

  private lifetimeCoins = 0;
  private currentExpansionTier: MapExpansionTier = MAP_EXPANSION_TIERS[0];

  private truckX = 0;
  private truckZ = 24;
  private truckYaw = Math.PI / 2;
  private prevBladeX = 2.7;
  private prevBladeZ = 24;
  private velX = 0;
  private velZ = 0;
  private angularVel = 0;

  private isDrifting = false;
  private driftCombo = 1;
  private driftPendingPoints = 0;
  private driftComboTimer = 0;
  private driftAccumDist = 0;
  private boostCharge = 0.65;
  private boostActive = false;
  private snowLoadRatio = 0;
  private fuelRatio = 1.0;
  private isRefueling = false;
  private refuelSoundAccum = 0;
  private lowFuelWarned = false;
  private rpmRatio = 0.14;
  private gearLabel: 'R' | 'N' | '1' | '2' | '3' | '4' | '5' = 'N';
  private hitstopTimer = 0;
  private cameraShake = 0;

  private shiftTimeSeconds = 0;
  private coinsEarnedThisShift = 0;
  private tipsCollected = 0;
  private totalTips = 0;
  private coinTickAccum = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private shiftCompletedFlag = false;

  private zoomLevel = 1.0;
  private dynamicSpeedZoom = 1.0;
  private lastProjectedZoom = 1.0;
  private readonly baseFrustumHeight = 32;
  private camTargetX = 0;
  private camTargetZ = 14;
  private titleOrbitAngle = 0.75;

  private readonly keysHeld = new Set<string>();
  private touchState: TouchInputState = {
    joyX: 0,
    joyY: 0,
    manualSteer: 0,
    manualThrottle: 0,
    drift: false,
    boost: false,
    reverse: false,
  };

  private frameId = 0;
  private lastTimeMs = performance.now();
  private elapsed = 0;
  private hudEmitAccum = 0;
  private chimneyEmitAccum = 0;
  private exhaustEmitAccum = 0;
  private spreaderEmitAccum = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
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

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = w / Math.max(1, h);
    const halfH = this.baseFrustumHeight * 0.5;
    this.camera = new THREE.OrthographicCamera(
      -halfH * aspect,
      halfH * aspect,
      halfH,
      -halfH,
      0.5,
      260
    );
    this.perspCamera = new THREE.PerspectiveCamera(62, aspect, 0.16, 260);

    this.fog = new THREE.FogExp2('#cfe2f2', 0.0046);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color('#c9dff2');

    this.hemiLight = new THREE.HemisphereLight('#a8d1f5', '#54647c', 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe6b8', 2.2);
    this.sunLight.position.set(42, 62, 34);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 160;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const groundTex = createTownGroundTexture(this.maxAnisotropy, this.currentMapId);
    this.groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.72,
        metalness: 0.06,
      })
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    this.snowField = new SnowField();
    this.scene.add(this.snowField.mesh);

    this.town = buildCozyMountainTown(this.maxAnisotropy, this.currentMapId);
    this.scene.add(this.town.group);

    this.townLife = new TownLife(this.currentMapId);
    this.scene.add(this.townLife.group);

    this.borderHazardTex = createHazardStripeTexture(this.maxAnisotropy);
    this.scene.add(this.borderGroup);
    this.rebuildBorderGates(this.currentExpansionTier.boundX, this.currentExpansionTier.boundZ);

    this.scene.add(this.collectiblesGroup);

    this.truck = new SnowplowTruck(this.maxAnisotropy);
    this.scene.add(this.truck.group);

    const particleGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.8,
      metalness: 0.0,
    });
    this.particleInst = new THREE.InstancedMesh(particleGeo, particleMat, this.maxParticles);
    this.particleInst.frustumCulled = false;
    this.particleInst.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(this.maxParticles * 3),
      3
    );
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        kind: 'snow',
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
      });
      _mat4.makeTranslation(0, -50, 0);
      this.particleInst.setMatrixAt(i, _mat4);
      this.particleInst.setColorAt(i, new THREE.Color('#ffffff'));
    }
    this.particleInst.instanceMatrix.needsUpdate = true;
    this.particleInst.instanceColor.needsUpdate = true;
    this.scene.add(this.particleInst);

    const sfGeo = new THREE.BufferGeometry();
    const sfPos = new Float32Array(this.snowFallCount * 3);
    for (let i = 0; i < this.snowFallCount; i++) {
      sfPos[i * 3] = (Math.random() - 0.5) * 110;
      sfPos[i * 3 + 1] = Math.random() * 28;
      sfPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    sfGeo.setAttribute('position', new THREE.BufferAttribute(sfPos, 3));
    const sfMat = new THREE.PointsMaterial({
      size: 0.42,
      map: createSoftParticleTexture(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      color: '#ffffff',
    });
    this.snowFallPoints = new THREE.Points(sfGeo, sfMat);
    this.scene.add(this.snowFallPoints);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.updateCameraProjection();
    this.loadShift(0, false);
    this.startLoop();
  }

  private get activeCamera(): THREE.Camera {
    if (this.phase === 'title') {
      return this.perspCamera;
    }
    if (this.phase !== 'playing' || this.cameraMode === 'iso') {
      return this.camera;
    }
    return this.perspCamera;
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.truck.setCockpitMode(phase === 'playing' && this.cameraMode === 'cab');
    this.updateCameraProjection();
    const shift = SHIFTS[this.shiftIndex];
    if (shift) {
      // Title screen uses the bundled menu theme (see menuMusic.ts), so the procedural radio stays off there.
      this.sound.setMusicScene(shift, phase === 'playing' || phase === 'shop');
    }
    if (phase !== 'playing') {
      this.keysHeld.clear();
      this.touchState = {
        joyX: 0,
        joyY: 0,
        manualSteer: 0,
        manualThrottle: 0,
        drift: false,
        boost: false,
        reverse: false,
      };
    }
  }

  public setCameraMode(mode: CameraMode): void {
    const safeMode: CameraMode =
      mode === 'chase' || mode === 'cab' || mode === 'iso' ? mode : 'chase';
    if (this.cameraMode === safeMode) return;
    this.cameraMode = safeMode;
    this.truck.setCockpitMode(this.phase === 'playing' && safeMode === 'cab');
    this.updateCameraProjection();
    this.emitHud();
  }

  public cycleCameraMode(): CameraMode {
    const next: CameraMode =
      this.cameraMode === 'chase' ? 'cab' : this.cameraMode === 'cab' ? 'iso' : 'chase';
    this.setCameraMode(next);
    const labels: Record<CameraMode, string> = {
      chase: '3D Chase Cam',
      cab: 'Driver Cockpit',
      iso: 'Isometric Overview',
    };
    this.showBanner(`Camera: ${labels[next]}`);
    this.callbacks.onCameraModeChange?.(next);
    return next;
  }

  public setRadioStation(index: number): void {
    const safeIdx = ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    this.radioIndex = safeIdx;
    this.sound.setRadioStation(safeIdx);
    this.emitHud();
  }

  public cycleRadioStation(): number {
    this.sound.unlock();
    const next = (this.radioIndex + 1) % RADIO_STATIONS.length;
    this.setRadioStation(next);
    const st = RADIO_STATIONS[next];
    this.showBanner(`Radio: ${st.name}`);
    this.callbacks.onRadioChange?.(next);
    return next;
  }

  public renderMinimapSnow(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.snowField.drawMinimapCoverage(
      ctx,
      width,
      height,
      this.currentExpansionTier.boundX,
      this.currentExpansionTier.boundZ
    );
  }

  public setTouchInput(partial: Partial<TouchInputState>): void {
    this.sound.unlock();
    this.touchState = { ...this.touchState, ...partial };
  }

  public triggerHorn(): void {
    this.sound.unlock();
    this.sound.playHorn();
    this.townLife.triggerCheerWave(this.truckX, this.truckZ);
    for (const sm of this.town.snowmenGroups) {
      sm.scale.set(1.18, 0.82, 1.18);
    }
  }

  public syncSaveState(
    vehicleId: VehicleId,
    wheelStyle: WheelStyleId,
    upgrades: UpgradeLevels,
    paint: PaintId,
    shiftIndex: number,
    muted: boolean,
    volume?: number,
    quality?: GraphicsQuality,
    cameraZoom?: number,
    steeringMode?: SteeringMode,
    invertSteering?: boolean,
    musicEnabled?: boolean,
    musicVolume?: number,
    lifetimeCoins?: number,
    cameraMode?: CameraMode,
    radioStation?: number
  ): void {
    this.activeVehicle = vehicleId;
    this.activeWheel = wheelStyle;
    this.upgrades = { ...upgrades };
    this.activePaint = paint;
    this.shiftIndex = shiftIndex;
    if (steeringMode) {
      this.steeringMode = steeringMode;
    }
    if (typeof invertSteering === 'boolean') {
      this.invertSteering = invertSteering;
    }
    if (cameraMode) {
      const safeCam: CameraMode =
        cameraMode === 'chase' || cameraMode === 'cab' || cameraMode === 'iso'
          ? cameraMode
          : 'chase';
      if (safeCam !== this.cameraMode) {
        this.cameraMode = safeCam;
        this.truck.setCockpitMode(this.phase === 'playing' && safeCam === 'cab');
      }
    }
    if (typeof radioStation === 'number') {
      const safeIdx =
        ((radioStation % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
      this.radioIndex = safeIdx;
      this.sound.setRadioStation(safeIdx);
    }
    if (typeof lifetimeCoins === 'number') {
      const prevTier = this.currentExpansionTier;
      this.lifetimeCoins = Math.max(0, lifetimeCoins);
      const nextTier = getExpansionTierForCoins(this.lifetimeCoins);
      if (nextTier.tier !== prevTier.tier) {
        this.currentExpansionTier = nextTier;
        this.applyExpansionBounds(nextTier, prevTier, nextTier.tier > prevTier.tier && this.phase === 'playing');
      }
    }
    this.sound.setMuted(muted);
    if (typeof volume === 'number') {
      this.sound.setVolume(volume / 100);
    }
    if (typeof musicEnabled === 'boolean' && typeof musicVolume === 'number') {
      this.sound.setMusicConfig(musicEnabled, musicVolume / 100);
    }
    if (quality && !this.isSoftwareGl) {
      const targetRatio =
        quality === 'high'
          ? Math.min(window.devicePixelRatio, 2)
          : quality === 'balanced'
            ? Math.min(window.devicePixelRatio, 1.35)
            : 1;
      this.renderer.setPixelRatio(targetRatio);
      this.renderer.shadowMap.enabled = quality !== 'eco';
      this.sunLight.castShadow = quality !== 'eco';
    }
    if (typeof cameraZoom === 'number') {
      this.zoomLevel = THREE.MathUtils.clamp(cameraZoom, 0.72, 1.45);
      this.updateCameraProjection();
    }
    this.truck.applyUpgrades(
      vehicleId,
      upgrades.blade,
      upgrades.engine,
      upgrades.spreader,
      paint,
      wheelStyle,
      upgrades.tires,
      upgrades.magnet
    );
  }

  private applyExpansionBounds(
    tier: MapExpansionTier,
    prevTier: MapExpansionTier,
    celebrate: boolean
  ): void {
    const oldX = prevTier.boundX;
    const oldZ = prevTier.boundZ;

    this.snowField.expandActiveBounds(this.currentMapId, tier.boundX, tier.boundZ);
    this.rebuildBorderGates(tier.boundX, tier.boundZ);
    this.refreshCollectibleVisibility();

    if (celebrate) {
      this.sound.playUpgrade();
      this.cameraShake = Math.max(this.cameraShake, 0.28);
      this.showBanner(`Map Expanded! Tier ${tier.tier} · ${tier.name} (±${tier.boundX}×${tier.boundZ}m)`);

      for (let i = 0; i < 16; i++) {
        const side = i % 4;
        const sx = side < 2 ? (Math.random() - 0.5) * oldX * 1.6 : side === 2 ? -oldX : oldX;
        const sz = side >= 2 ? (Math.random() - 0.5) * oldZ * 1.6 : side === 0 ? -oldZ : oldZ;
        this.spawnParticle(
          'snow',
          sx,
          0.9,
          sz,
          (Math.random() - 0.5) * 6,
          4 + Math.random() * 3,
          (Math.random() - 0.5) * 6,
          0.9,
          0.75
        );
      }
    }
  }

  private rebuildBorderGates(boundX: number, boundZ: number): void {
    while (this.borderGroup.children.length > 0) {
      const child = this.borderGroup.children[0];
      this.borderGroup.remove(child);
      this.disposeGroupResources(child);
    }

    const postGeo = new THREE.BoxGeometry(0.32, 1.15, 0.32);
    const railGeo = new THREE.BoxGeometry(6.8, 0.26, 0.16);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4a35', roughness: 0.8 });
    const hazardMat = new THREE.MeshStandardMaterial({
      map: this.borderHazardTex,
      roughness: 0.45,
      metalness: 0.25,
    });

    const locations: { x: number; z: number; ry: number }[] = [];
    const spanX = boundX + 1.5;
    const spanZ = boundZ + 1.5;

    for (let fx = -boundX + 4; fx <= boundX - 4; fx += 8) {
      locations.push({ x: fx, z: -spanZ, ry: 0 });
      locations.push({ x: fx, z: spanZ, ry: 0 });
    }
    for (let fz = -boundZ + 4; fz <= boundZ - 4; fz += 8) {
      locations.push({ x: -spanX, z: fz, ry: Math.PI / 2 });
      locations.push({ x: spanX, z: fz, ry: Math.PI / 2 });
    }

    const railInst = new THREE.InstancedMesh(railGeo, hazardMat, locations.length);
    const postInst = new THREE.InstancedMesh(postGeo, woodMat, locations.length * 2);
    railInst.castShadow = true;
    postInst.castShadow = true;

    const dummy = new THREE.Object3D();
    locations.forEach((loc, idx) => {
      dummy.position.set(loc.x, 0.72, loc.z);
      dummy.rotation.set(0, loc.ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      railInst.setMatrixAt(idx, dummy.matrix);

      const cos = Math.cos(loc.ry);
      const sin = Math.sin(loc.ry);
      [-3.1, 3.1].forEach((offset, pIdx) => {
        dummy.position.set(loc.x + offset * cos, 0.58, loc.z - offset * sin);
        dummy.rotation.set(0, loc.ry, 0);
        dummy.updateMatrix();
        postInst.setMatrixAt(idx * 2 + pIdx, dummy.matrix);
      });
    });

    railInst.instanceMatrix.needsUpdate = true;
    postInst.instanceMatrix.needsUpdate = true;
    railInst.computeBoundingSphere();
    postInst.computeBoundingSphere();

    this.borderGroup.add(railInst, postInst);
  }

  private refreshCollectibleVisibility(): void {
    const bx = this.currentExpansionTier.boundX - 1.2;
    const bz = this.currentExpansionTier.boundZ - 1.2;
    let availableTips = 0;

    for (const tip of this.tips) {
      const inBounds = Math.abs(tip.x) <= bx && Math.abs(tip.z) <= bz;
      if (inBounds) availableTips++;
      tip.mesh.visible = !tip.collected && inBounds;
    }
    this.totalTips = availableTips;

    for (const drift of this.drifts) {
      const inBounds = Math.abs(drift.x) <= bx && Math.abs(drift.z) <= bz;
      drift.mesh.visible = !drift.cleared && inBounds;
    }

    for (const can of this.jerrycans) {
      const inBounds = Math.abs(can.x) <= bx && Math.abs(can.z) <= bz;
      can.mesh.visible = can.respawnTimer <= 0 && inBounds;
    }
  }

  public adjustZoom(delta: number): void {
    this.zoomLevel = THREE.MathUtils.clamp(this.zoomLevel + delta, 0.72, 1.45);
    this.updateCameraProjection();
    this.callbacks.onZoomChange?.(this.zoomLevel);
  }

  public resetTruckPosition(): void {
    const [sx, sz, syaw] = MAP_LAYOUTS[this.currentMapId].spawn;
    this.truckX = sx;
    this.truckZ = sz;
    this.truckYaw = syaw;
    this.prevBladeX = sx + Math.sin(syaw) * 2.72;
    this.prevBladeZ = sz + Math.cos(syaw) * 2.72;
    this.velX = 0;
    this.velZ = 0;
    this.angularVel = 0;
    this.showBanner(`Rig returned to ${SHIFTS[this.shiftIndex]?.mapName ?? 'Main Avenue'}`);
  }

  private disposeGroupResources(group: THREE.Object3D): void {
    group.traverse((obj) => {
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
  }

  private swapMapIfNeeded(mapId: MapId): void {
    if (mapId === this.currentMapId) return;
    this.currentMapId = mapId;

    const groundMat = this.groundMesh.material as THREE.MeshStandardMaterial;
    groundMat.map?.dispose();
    groundMat.map = createTownGroundTexture(this.maxAnisotropy, mapId);
    groundMat.needsUpdate = true;

    this.scene.remove(this.town.group);
    this.disposeGroupResources(this.town.group);
    this.town = buildCozyMountainTown(this.maxAnisotropy, mapId);
    this.scene.add(this.town.group);

    this.scene.remove(this.townLife.group);
    this.disposeGroupResources(this.townLife.group);
    this.townLife = new TownLife(mapId);
    this.scene.add(this.townLife.group);
  }

  public loadShift(index: number, keepUpgrades = true): void {
    this.shiftIndex = index % SHIFTS.length;
    const shift = SHIFTS[this.shiftIndex];

    this.swapMapIfNeeded(shift.mapId);

    this.scene.background = new THREE.Color(shift.skyColor);
    this.fog.color.set(shift.fogColor);
    this.sunLight.color.set(shift.sunColor);
    this.sunLight.intensity = shift.sunIntensity;
    this.hemiLight.color.set(shift.hemiSky);
    this.hemiLight.groundColor.set(shift.hemiGround);
    this.hemiLight.intensity = shift.hemiIntensity;

    for (const mat of this.town.lampMaterials) {
      mat.emissiveIntensity = shift.lanternGlow;
    }
    for (const mat of this.town.windowMaterials) {
      mat.emissiveIntensity = 0.65 + shift.lanternGlow * 0.55;
    }
    this.truck.setLightingLevel(shift.lanternGlow);

    this.snowField.setMapLayout(
      shift.mapId,
      this.currentExpansionTier.boundX,
      this.currentExpansionTier.boundZ
    );
    this.snowField.reset(shift.snowDepth);

    const layout = MAP_LAYOUTS[shift.mapId];
    const [sx, sz, syaw] = layout.spawn;
    const fwdX = Math.sin(syaw);
    const fwdZ = Math.cos(syaw);
    const rightX = Math.cos(syaw);
    const rightZ = -Math.sin(syaw);

    this.truckX = sx;
    this.truckZ = sz;
    this.truckYaw = syaw;
    this.prevBladeX = sx + fwdX * 2.72;
    this.prevBladeZ = sz + fwdZ * 2.72;
    this.velX = 0;
    this.velZ = 0;
    this.angularVel = 0;
    this.isDrifting = false;
    this.driftCombo = 1;
    this.driftPendingPoints = 0;
    this.driftComboTimer = 0;
    this.driftAccumDist = 0;
    this.boostCharge = 0.65;
    this.snowLoadRatio = 0;
    this.fuelRatio = 1.0;
    this.isRefueling = false;
    this.refuelSoundAccum = 0;
    this.lowFuelWarned = false;
    this.rpmRatio = 0.14;
    this.gearLabel = 'N';
    this.shiftTimeSeconds = 0;
    this.coinsEarnedThisShift = 0;
    this.shiftCompletedFlag = false;
    this.camTargetX = sx;
    this.camTargetZ = sz - 6;

    // Clear starting apron directly under the blade & tires so truck begins on crisp cleared asphalt
    this.snowField.sweepPlow(
      this.prevBladeX,
      this.prevBladeZ,
      this.prevBladeX + fwdX * 0.5,
      this.prevBladeZ + fwdZ * 0.5,
      rightX,
      rightZ,
      fwdX,
      fwdZ,
      3.8,
      sx - fwdX * 2.3,
      sz - fwdZ * 2.3,
      2
    );

    if (keepUpgrades) {
      this.truck.applyUpgrades(
        this.activeVehicle,
        this.upgrades.blade,
        this.upgrades.engine,
        this.upgrades.spreader,
        this.activePaint,
        this.activeWheel,
        this.upgrades.tires,
        this.upgrades.magnet
      );
    }

    this.sound.setMusicScene(shift, this.phase === 'playing' || this.phase === 'shop');
    this.spawnCollectiblesAndDrifts(shift.mapId);
    this.refreshCollectibleVisibility();
    this.emitHud();
  }

  private spawnCollectiblesAndDrifts(mapId: MapId): void {
    while (this.collectiblesGroup.children.length > 0) {
      const ch = this.collectiblesGroup.children[0];
      this.collectiblesGroup.remove(ch);
      this.disposeGroupResources(ch);
    }
    this.tips.length = 0;
    this.drifts.length = 0;
    this.jerrycans.length = 0;

    const layout = MAP_LAYOUTS[mapId];
    const tipSpots = layout.tips;

    const coinMat = new THREE.MeshStandardMaterial({
      color: '#ffca3a',
      emissive: '#d98a00',
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.22,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#fff3b0',
      roughness: 0.3,
      metalness: 0.4,
    });
    const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12);
    coinGeo.rotateX(Math.PI / 2);
    const ringGeo = new THREE.TorusGeometry(0.68, 0.08, 6, 16);

    tipSpots.forEach(([tx, tz], i) => {
      const g = new THREE.Group();
      const c = new THREE.Mesh(coinGeo, coinMat);
      const r = new THREE.Mesh(ringGeo, ringMat);
      g.add(c, r);
      g.position.set(tx, 0.95, tz);
      this.collectiblesGroup.add(g);
      this.tips.push({ mesh: g, x: tx, z: tz, collected: false, phase: i * 0.7 });
    });
    this.tipsCollected = 0;
    this.totalTips = this.tips.length;

    const driftSpots = layout.drifts;
    const driftMat = new THREE.MeshStandardMaterial({
      color: '#f5faff',
      roughness: 0.72,
      metalness: 0.02,
    });
    const puffGeo = new THREE.DodecahedronGeometry(0.95, 1);

    driftSpots.forEach(([dx, dz]) => {
      const g = new THREE.Group();
      g.position.set(dx, 0, dz);
      for (let k = 0; k < 3; k++) {
        const m = new THREE.Mesh(puffGeo, driftMat);
        m.position.set((k - 1) * 0.75, 0.42 + (k === 1 ? 0.22 : 0), (k % 2) * 0.3);
        m.scale.set(1.15, 0.65, 1.05);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      }
      this.collectiblesGroup.add(g);
      this.drifts.push({ mesh: g, x: dx, z: dz, cleared: false });
    });

    // Spawn 3D Fuel Jerrycans along main & perimeter avenues
    const canRedMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.2,
    });
    const canSpoutMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.38,
      metalness: 0.15,
    });
    const canDarkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.65,
    });
    const canHaloMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });

    layout.jerrycans.forEach(([jx, jz], idx) => {
      const g = new THREE.Group();
      g.position.set(jx, 0, jz);

      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.38), canRedMat);
      tank.position.y = 0.62;
      tank.castShadow = true;
      g.add(tank);

      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), canDarkMat);
      handleBar.position.set(-0.08, 1.06, 0);
      g.add(handleBar);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 10), canDarkMat);
      cap.position.set(0.22, 1.07, 0);
      g.add(cap);

      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.36, 8), canSpoutMat);
      spout.position.set(0.32, 1.18, 0);
      spout.rotation.z = -0.62;
      g.add(spout);

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.4), canSpoutMat);
      band.position.y = 0.62;
      g.add(band);

      const halo = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.92, 20), canHaloMat.clone());
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.04;
      g.add(halo);

      this.collectiblesGroup.add(g);
      this.jerrycans.push({
        mesh: g,
        ring: halo,
        x: jx,
        z: jz,
        respawnTimer: 0,
        phase: idx * 0.85,
      });
    });
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTimer = 2.2;
  }

  private spawnParticle(
    kind: ParticleItem['kind'],
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    maxLife: number
  ): void {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.kind = kind;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.life = 0;
        p.maxLife = maxLife;
        p.scale = scale;

        if (kind === 'snow') {
          this.particleInst.setColorAt(i, new THREE.Color('#f4f9ff'));
        } else if (kind === 'smoke') {
          this.particleInst.setColorAt(i, new THREE.Color('#dfe6ef'));
        } else {
          this.particleInst.setColorAt(i, new THREE.Color('#ffd166'));
        }
        if (this.particleInst.instanceColor) {
          this.particleInst.instanceColor.needsUpdate = true;
        }
        return;
      }
    }
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.updateCameraProjection();
  };

  private updateCameraProjection(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    // Adapt smoothly across portrait phones, short landscape phones, tablets, and ultrawide desktops
    let viewportScale = 1.0;
    if (aspect < 0.85) {
      viewportScale = 1.22;
    } else if (h < 500) {
      viewportScale = 1.16;
    } else if (aspect > 2.0) {
      viewportScale = 0.94;
    }
    const halfH =
      this.baseFrustumHeight * this.zoomLevel * this.dynamicSpeedZoom * viewportScale * 0.5;
    this.camera.left = -halfH * aspect;
    this.camera.right = halfH * aspect;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();

    this.perspCamera.aspect = aspect;
    this.perspCamera.fov =
      this.phase === 'title'
        ? aspect < 0.95
          ? 52
          : 44
        : this.cameraMode === 'cab'
          ? aspect < 0.95
            ? 70
            : 65
          : aspect < 0.95
            ? 64
            : 56;
    this.perspCamera.updateProjectionMatrix();
  }

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing' && this.phase !== 'title') return;
    this.adjustZoom(e.deltaY > 0 ? 0.08 : -0.08);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    this.sound.unlock();

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.callbacks.onRequestStartFromTitle();
      }
      return;
    }

    if (!e.repeat) {
      if (code === 'Escape' || code === 'KeyP') {
        this.callbacks.onRequestTogglePause();
        return;
      }
      if (code === 'Tab') {
        this.callbacks.onRequestToggleShop();
        return;
      }
      if (code === 'KeyM') {
        this.callbacks.onToggleMute();
        return;
      }
      if (this.phase === 'playing') {
        if (code === 'KeyB') {
          this.triggerHorn();
        }
        if (code === 'KeyR') {
          this.resetTruckPosition();
        }
        if (code === 'KeyV') {
          this.cycleCameraMode();
        }
        if (code === 'KeyN') {
          this.cycleRadioStation();
        }
      }
    }

    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.keysHeld.clear();
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.activeCamera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    for (const sm of this.town.snowmenGroups) {
      sm.scale.x = THREE.MathUtils.damp(sm.scale.x, 1, 9, dt);
      sm.scale.y = THREE.MathUtils.damp(sm.scale.y, 1, 9, dt);
      sm.scale.z = THREE.MathUtils.damp(sm.scale.z, 1, 9, dt);
    }

    this.townLife.update(dt, this.elapsed, this.truckX, this.truckZ);
    this.updateInteractiveSway(dt);
    this.updateSnowfallAndSmoke(dt);
    this.updateParticles(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.phase === 'title') {
      this.sound.updateContinuous(false, 0, 0, false, false);
      this.titleOrbitAngle += dt * 0.14;
      this.truck.group.position.set(this.truckX, 0, this.truckZ);
      this.truck.group.rotation.y = this.truckYaw;
      this.truck.updateVisuals(dt, 0, 0, false, false, this.elapsed);

      // Cinematic low 3/4 alpine road hero shot placing the rig on center-right so the left menu stays unobstructed
      const fwdX = Math.sin(this.truckYaw);
      const fwdZ = Math.cos(this.truckYaw);
      const rightX = Math.cos(this.truckYaw);
      const rightZ = -Math.sin(this.truckYaw);
      const sway = Math.sin(this.titleOrbitAngle * 0.8) * 1.15;

      const camX = this.truckX + fwdX * 8.6 + rightX * (4.6 + sway);
      const camZ = this.truckZ + fwdZ * 8.6 + rightZ * (4.6 + sway);
      this.perspCamera.position.set(camX, 3.05, camZ);

      // Shift look target slightly toward camera-left in world space so the truck renders cleanly center-right
      const lookX = this.truckX + fwdX * 0.85 - rightX * 1.35;
      const lookZ = this.truckZ + fwdZ * 0.85 - rightZ * 1.35;
      this.perspCamera.lookAt(lookX, 1.38, lookZ);
      return;
    }

    if (this.phase !== 'playing') {
      this.sound.updateContinuous(false, 0, 0, false, false);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.5);
      this.updateFollowCamera(dt);
      return;
    }

    this.shiftTimeSeconds += dt;
    const shift = SHIFTS[this.shiftIndex];
    this.snowField.tickFlurry(dt, shift.flurryRate, this.elapsed);

    // 1. Unified Keyboard + Steering Wheel / Thumbstick Controls
    let throttle =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    let steer =
      (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0) -
      (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0);

    const manualSteer = this.touchState.manualSteer ?? 0;
    const manualThrottle = this.touchState.manualThrottle ?? 0;
    if (Math.abs(manualSteer) > 0.01) {
      steer = THREE.MathUtils.clamp(manualSteer, -1, 1);
    }
    if (Math.abs(manualThrottle) > 0.01) {
      throttle = THREE.MathUtils.clamp(manualThrottle, -1, 1);
    }

    const joyMag = Math.hypot(this.touchState.joyX, this.touchState.joyY);
    if (joyMag > 0.12) {
      if (this.steeringMode === 'vehicle' || this.cameraMode !== 'iso') {
        steer = THREE.MathUtils.clamp(-this.touchState.joyX, -1, 1);
        throttle = this.touchState.reverse
          ? -0.9
          : THREE.MathUtils.clamp(-this.touchState.joyY * 1.15, -1, 1);
      } else {
        // Convert screen-space thumbstick vector to isometric world XZ direction
        const jx = this.touchState.joyX / Math.max(1, joyMag);
        const jy = this.touchState.joyY / Math.max(1, joyMag);
        const targetWorldX = (jx + jy) * 0.7071;
        const targetWorldZ = (-jx + jy) * 0.7071;

        const curFwdX = Math.sin(this.truckYaw);
        const curFwdZ = Math.cos(this.truckYaw);
        const curFwdSpd = this.velX * curFwdX + this.velZ * curFwdZ;
        // Signed angle from current forward to desired world direction
        const cross = curFwdZ * targetWorldX - curFwdX * targetWorldZ;
        const dot = curFwdX * targetWorldX + curFwdZ * targetWorldZ;
        const angleDiff = Math.atan2(cross, dot);

        if (this.touchState.reverse) {
          steer = THREE.MathUtils.clamp(-angleDiff * 0.85, -1, 1);
          throttle = -0.9;
        } else if (dot < -0.62 && curFwdSpd < 3.0) {
          // Pulling stick straight opposite to truck nose engages smooth full reverse
          steer = THREE.MathUtils.clamp(-angleDiff * 0.65, -1, 1);
          throttle = -Math.min(0.95, joyMag * 1.1);
        } else {
          steer = THREE.MathUtils.clamp(angleDiff * 1.75, -1, 1);
          throttle = Math.min(1, joyMag * 1.18);
        }
      }
    } else if (this.touchState.reverse) {
      throttle = -0.9;
    }

    if (this.invertSteering) {
      steer = -steer;
    }

    const handbrake = this.keysHeld.has('Space') || this.touchState.drift;
    const boostKey =
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight') ||
      this.keysHeld.has('KeyE') ||
      this.touchState.boost;

    // 2. Vehicle + Tire/Track Stats + Upgrades + Fuel Consumption
    const vSpec = VEHICLES.find((v) => v.id === this.activeVehicle) ?? VEHICLES[0];
    const wheelSpec = WHEEL_OPTIONS.find((w) => w.id === this.activeWheel) ?? WHEEL_OPTIONS[0];
    const baseMaxSpeed = 16.5 + vSpec.speedBonus + wheelSpec.speedBonus + (this.upgrades.engine - 1) * 2.8;
    const tankMult = this.activeVehicle === 'bulldozer' ? 1.55 : this.activeVehicle === 'unimog' ? 1.25 : 1.0;

    const curSpeedProbe = Math.hypot(this.velX, this.velZ);
    if (!this.isRefueling && (Math.abs(throttle) > 0.05 || curSpeedProbe > 0.8)) {
      const burnRate =
        (0.0068 +
          Math.abs(throttle) * 0.0095 +
          (this.boostActive ? 0.015 : 0) +
          this.snowLoadRatio * 0.004) /
        tankMult;
      this.fuelRatio = Math.max(0, this.fuelRatio - burnRate * dt);
      if (this.fuelRatio < 0.22 && this.fuelRatio > 0.005 && !this.lowFuelWarned) {
        this.lowFuelWarned = true;
        this.showBanner('Low Fuel! Visit Alpine Fuel or grab a Jerrycan');
      }
    }

    const outOfFuel = this.fuelRatio <= 0.001;
    if (outOfFuel && Math.abs(throttle) > 0.25 && !this.bannerText) {
      this.showBanner('Fuel Empty (Limp Mode) — Refill at Alpine Fuel!');
    }

    const maxSpeed = outOfFuel ? Math.max(4.6, baseMaxSpeed * 0.28) : baseMaxSpeed;
    const accelForce =
      (29 + (this.upgrades.engine - 1) * 4.8) *
      (vSpec.torqueBonus + wheelSpec.torqueBonus) *
      (outOfFuel ? 0.42 : 1.0);
    const gripFactor = (6.8 + (this.upgrades.tires - 1) * 1.15) * (vSpec.driftGrip + wheelSpec.gripBonus);
    const bladeWidth = vSpec.baseBladeWidth + (this.upgrades.blade - 1) * 0.65;
    const coinMult = (1 + (this.upgrades.magnet - 1) * 0.25) * vSpec.payoutMult;
    const magnetRadius = 3.2 + (this.upgrades.magnet - 1) * 1.65;

    if (boostKey && !outOfFuel && this.boostCharge > 0.08 && throttle >= 0) {
      this.boostActive = true;
      this.boostCharge = Math.max(0, this.boostCharge - dt * 0.4);
    } else {
      this.boostActive = false;
      this.boostCharge = Math.min(1, this.boostCharge + dt * (0.06 + (this.upgrades.engine - 1) * 0.022));
    }

    const fwdX = Math.sin(this.truckYaw);
    const fwdZ = Math.cos(this.truckYaw);
    const rightX = Math.cos(this.truckYaw);
    const rightZ = -Math.sin(this.truckYaw);

    const forwardSpeed = this.velX * fwdX + this.velZ * fwdZ;
    const lateralSpeed = this.velX * rightX + this.velZ * rightZ;
    const totalSpeed = Math.hypot(this.velX, this.velZ);

    const snowUnderBlade = this.snowField.sampleDepthAt(
      this.truckX + fwdX * 2.7,
      this.truckZ + fwdZ * 2.7
    );
    const trackDragMult = this.activeWheel === 'tracks' ? 0.08 : 1.0;
    const bladeCutFactor = 1 + (this.upgrades.blade - 1) * 0.14;
    const snowDrag =
      snowUnderBlade > 0.1
        ? (0.45 * trackDragMult) /
          ((vSpec.torqueBonus + wheelSpec.torqueBonus) *
            (1 + (this.upgrades.engine - 1) * 0.28) *
            bladeCutFactor)
        : 0.0;

    const boostMult = this.boostActive ? 1.48 : 1.0;
    let newForward = forwardSpeed;
    if (throttle > 0) {
      newForward += accelForce * throttle * boostMult * dt;
    } else if (throttle < 0) {
      newForward += accelForce * 0.95 * throttle * dt;
    } else {
      newForward *= Math.exp(-3.4 * dt);
    }

    newForward *= Math.exp(-snowDrag * dt);
    const effectiveMax = maxSpeed * boostMult;
    newForward = THREE.MathUtils.clamp(newForward, -effectiveMax * 0.68, effectiveMax);

    const dirSign = newForward >= -0.35 ? 1 : -1;
    const minPivot = this.activeWheel === 'tracks' ? 0.58 : 0.36;
    const speedSteerFactor = Math.max(minPivot, Math.min(1, Math.abs(newForward) / 2.6));
    const turnRate =
      (handbrake ? 3.85 : 2.8) *
      (1 + (this.upgrades.tires - 1) * 0.11 + (this.activeWheel === 'tracks' ? 0.18 : 0));
    const targetAngVel = steer * turnRate * speedSteerFactor * dirSign;
    this.angularVel = THREE.MathUtils.damp(this.angularVel, targetAngVel, 11.5, dt);
    this.truckYaw += this.angularVel * dt;

    const nFwdX = Math.sin(this.truckYaw);
    const nFwdZ = Math.cos(this.truckYaw);
    const nRightX = Math.cos(this.truckYaw);
    const nRightZ = -Math.sin(this.truckYaw);

    const lateralDamp = handbrake ? 1.65 : gripFactor;
    const newLateral = lateralSpeed * Math.exp(-lateralDamp * dt);

    this.velX = nFwdX * newForward + nRightX * newLateral;
    this.velZ = nFwdZ * newForward + nRightZ * newLateral;

    this.truckX += this.velX * dt;
    this.truckZ += this.velZ * dt;
    this.resolveCollisions(totalSpeed);

    this.truck.group.position.set(this.truckX, 0, this.truckZ);
    this.truck.group.rotation.y = this.truckYaw;

    const bladeCenterX = this.truckX + nFwdX * 2.72;
    const bladeCenterZ = this.truckZ + nFwdZ * 2.72;
    const spreaderX = this.truckX - nFwdX * 2.38;
    const spreaderZ = this.truckZ - nFwdZ * 2.38;

    const sweep = this.snowField.sweepPlow(
      this.prevBladeX,
      this.prevBladeZ,
      bladeCenterX,
      bladeCenterZ,
      nRightX,
      nRightZ,
      nFwdX,
      nFwdZ,
      bladeWidth,
      spreaderX,
      spreaderZ,
      this.upgrades.spreader,
      this.activeVehicle === 'unimog'
    );
    if (newForward < -0.4) {
      // Backing up also clears clean tire/track ruts under the rear chassis
      this.snowField.sweepPlow(
        spreaderX,
        spreaderZ,
        spreaderX - nFwdX * 0.45,
        spreaderZ - nFwdZ * 0.45,
        nRightX,
        nRightZ,
        -nFwdX,
        -nFwdZ,
        2.5,
        spreaderX,
        spreaderZ,
        Math.max(2, this.upgrades.spreader)
      );
    }
    this.prevBladeX = bladeCenterX;
    this.prevBladeZ = bladeCenterZ;

    // Realistic Blade Snow Load & 5-Speed Racing Transmission Telemetry
    const instantLoad = Math.min(1, sweep.snowVolumePushed * 0.16);
    this.snowLoadRatio = THREE.MathUtils.damp(this.snowLoadRatio, instantLoad, 7.5, dt);

    const speedRatioRaw = totalSpeed / Math.max(1, maxSpeed);
    let gear: 'R' | 'N' | '1' | '2' | '3' | '4' | '5' = 'N';
    let targetRpm = 0.14;
    if (newForward < -0.55) {
      gear = 'R';
      targetRpm = 0.24 + Math.min(0.7, Math.abs(newForward) / (effectiveMax * 0.72));
    } else if (totalSpeed < 0.7 && Math.abs(throttle) < 0.1) {
      gear = 'N';
      targetRpm = 0.14;
    } else {
      const clampedR = Math.min(1.45, speedRatioRaw);
      const gearIdx = Math.min(5, Math.max(1, Math.floor(clampedR * 3.6) + 1));
      gear = String(gearIdx) as '1' | '2' | '3' | '4' | '5';
      const segMin = (gearIdx - 1) / 3.6;
      const segSpan = 1 / 3.6;
      const inGear = THREE.MathUtils.clamp((clampedR - segMin) / segSpan, 0, 1);
      targetRpm = 0.34 + inGear * 0.56 + (this.boostActive ? 0.12 : 0) + this.snowLoadRatio * 0.08;
    }
    this.gearLabel = gear;
    this.rpmRatio = THREE.MathUtils.damp(this.rpmRatio, Math.min(1, targetRpm), 12, dt);

    this.truck.updateVisuals(
      dt,
      newForward,
      steer,
      throttle < 0 || handbrake,
      this.boostActive,
      this.elapsed,
      throttle,
      this.snowLoadRatio
    );

    const slipRatio = totalSpeed > 3.5 ? Math.abs(lateralSpeed) / totalSpeed : 0;
    const activelyDrifting = (handbrake && totalSpeed > 4.2) || slipRatio > 0.24;
    this.isDrifting = activelyDrifting;

    if (activelyDrifting) {
      this.driftComboTimer = 1.65 + (this.upgrades.tires - 1) * 0.35;
      this.driftAccumDist += totalSpeed * dt;
      this.boostCharge = Math.min(1, this.boostCharge + dt * 0.16);

      const targetMult = Math.min(8, 1 + Math.floor(this.driftAccumDist / 10));
      if (targetMult > this.driftCombo) {
        this.driftCombo = targetMult;
        this.sound.playCoinTick(this.driftCombo);
      }

      this.driftPendingPoints +=
        (totalSpeed * dt * 1.4 + sweep.newlyClearedCells * 0.45) * this.driftCombo;

      if (Math.random() < 0.85) {
        const side = Math.random() > 0.5 ? 1 : -1;
        const wx = this.truckX - nFwdX * 1.3 + nRightX * side * 1.05;
        const wz = this.truckZ - nFwdZ * 1.3 + nRightZ * side * 1.05;
        this.spawnParticle(
          'snow',
          wx,
          0.35,
          wz,
          -nFwdX * 2.5 + nRightX * side * 3.8 + (Math.random() - 0.5) * 1.5,
          2.6 + Math.random() * 2.2,
          -nFwdZ * 2.5 + nRightZ * side * 3.8 + (Math.random() - 0.5) * 1.5,
          0.65 + Math.random() * 0.5,
          0.55
        );
      }
    } else if (this.driftPendingPoints > 0) {
      this.driftComboTimer -= dt;
      if (this.driftComboTimer <= 0) {
        this.bankDriftCombo();
      }
    }

    // Rear Heated Salt Spreader radial salt spray droplets (Lv 2+)
    if (this.upgrades.spreader >= 2 && totalSpeed > 1.15) {
      this.spreaderEmitAccum += dt;
      const sprayInterval = Math.max(0.032, 0.085 - (this.upgrades.spreader - 2) * 0.014);
      if (this.spreaderEmitAccum >= sprayInterval) {
        this.spreaderEmitAccum = 0;
        const sprayCount = Math.min(4, this.upgrades.spreader);
        const spreadVel = 3.2 + (this.upgrades.spreader - 2) * 1.15;
        for (let k = 0; k < sprayCount; k++) {
          const ang = this.elapsed * 14 + (k * Math.PI * 2) / sprayCount + Math.random() * 0.6;
          this.spawnParticle(
            'spark',
            spreaderX,
            0.55,
            spreaderZ,
            Math.cos(ang) * spreadVel - nFwdX * 1.4,
            1.1 + Math.random() * 0.9,
            Math.sin(ang) * spreadVel - nFwdZ * 1.4,
            0.22 + (this.upgrades.spreader - 2) * 0.03,
            0.34
          );
        }
      }
    }

    // Diesel exhaust stack smoke & Salt Nitro boost particles
    this.exhaustEmitAccum += dt;
    const exhaustInterval = this.boostActive ? 0.045 : Math.max(0.075, 0.14 - (this.upgrades.engine - 1) * 0.015);
    if (this.exhaustEmitAccum >= exhaustInterval && (this.rpmRatio > 0.34 || this.boostActive)) {
      this.exhaustEmitAccum = 0;
      const side = Math.random() > 0.5 ? 0.92 : -0.92;
      const ex = this.truckX + nRightX * side - nFwdX * 0.35;
      const ez = this.truckZ + nRightZ * side - nFwdZ * 0.35;
      this.spawnParticle(
        'smoke',
        ex,
        2.65,
        ez,
        -nFwdX * 1.1 + (Math.random() - 0.5) * 0.6,
        1.9 + this.rpmRatio * 1.4 + (this.upgrades.engine - 1) * 0.25,
        -nFwdZ * 1.1 + (Math.random() - 0.5) * 0.6,
        0.52 + (this.upgrades.engine - 1) * 0.06,
        0.52 + this.rpmRatio * 0.35
      );
      if (this.boostActive) {
        const sx = this.truckX - nFwdX * 2.2 + (Math.random() - 0.5) * 1.5;
        const sz = this.truckZ - nFwdZ * 2.2 + (Math.random() - 0.5) * 1.5;
        this.spawnParticle(
          'spark',
          sx,
          0.42,
          sz,
          -nFwdX * 4.5 + (Math.random() - 0.5) * 2.4,
          1.6 + Math.random() * 1.5,
          -nFwdZ * 4.5 + (Math.random() - 0.5) * 2.4,
          0.35,
          0.42
        );
      }
    }

    if (sweep.snowVolumePushed > 0.12 && Math.abs(newForward) > 1.35) {
      const isV = this.activeVehicle === 'unimog';
      const burstCount = Math.min(7, Math.ceil(sweep.snowVolumePushed * 0.62) + (this.upgrades.blade >= 3 ? 1 : 0));
      for (let b = 0; b < burstCount; b++) {
        const edgeSide = isV ? (b % 2 === 0 ? 1 : -1) : 1;
        const edgeOffset = isV
          ? edgeSide * bladeWidth * (0.34 + Math.random() * 0.18)
          : bladeWidth * (0.28 + Math.random() * 0.24);
        const px = bladeCenterX + nRightX * edgeOffset;
        const pz = bladeCenterZ + nRightZ * edgeOffset;
        const throwOut = (3.4 + Math.random() * 3.8) * edgeSide;
        this.spawnParticle(
          'snow',
          px,
          0.38 + Math.random() * 0.25,
          pz,
          nRightX * throwOut + nFwdX * (1.8 + Math.random() * 1.5),
          2.6 + Math.random() * 3.1,
          nRightZ * throwOut + nFwdZ * (1.8 + Math.random() * 1.5),
          0.5 + Math.random() * 0.62,
          0.52 + Math.random() * 0.28
        );
      }
    }

    if (sweep.newlyClearedCells > 0) {
      const tireComboBonus = 1 + (this.upgrades.tires - 1) * 0.35;
      const mult = this.driftCombo > 1 ? 1 + (this.driftCombo - 1) * 0.35 * tireComboBonus : 1;
      const earned = Math.max(1, Math.round(sweep.newlyClearedCells * ECONOMY.perClearedCell * coinMult * mult));
      this.coinsEarnedThisShift += earned;
      this.callbacks.onCoinsEarned(earned);

      this.coinTickAccum += sweep.newlyClearedCells;
      if (this.coinTickAccum >= 18) {
        this.coinTickAccum = 0;
        this.sound.playCoinTick(this.driftCombo);
      }
    }

    this.updateCollectibles(dt, bladeCenterX, bladeCenterZ, magnetRadius, coinMult);
    this.updateFuelSystem(dt);
    this.updateDynamicProps(dt, bladeCenterX, bladeCenterZ, bladeWidth, totalSpeed);

    const pedHit = this.townLife.checkVehicleHits(
      this.truckX,
      this.truckZ,
      bladeCenterX,
      bladeCenterZ,
      this.velX,
      this.velZ,
      totalSpeed,
      this.currentExpansionTier.boundX,
      this.currentExpansionTier.boundZ
    );
    if (pedHit) {
      this.coinsEarnedThisShift = Math.max(0, this.coinsEarnedThisShift - pedHit.penaltyCoins);
      this.driftPendingPoints = 0;
      this.driftCombo = 1;
      this.driftComboTimer = 0;
      this.driftAccumDist = 0;
      this.velX *= 0.84;
      this.velZ *= 0.84;
      this.truck.triggerImpact(0.28, (Math.random() - 0.5) * 0.25);
      this.cameraShake = Math.max(this.cameraShake, 0.26);
      this.sound.playPedestrianHit();
      this.showBanner(pedHit.hitLabel);
      for (let k = 0; k < 8; k++) {
        this.spawnParticle(
          'snow',
          pedHit.hitX,
          0.75,
          pedHit.hitZ,
          (Math.random() - 0.5) * 6.5,
          2.8 + Math.random() * 2.5,
          (Math.random() - 0.5) * 6.5,
          0.55,
          0.55
        );
      }
    }

    const pushIntensity = Math.min(1, sweep.snowVolumePushed * 0.28);
    this.sound.updateContinuous(
      true,
      totalSpeed / maxSpeed,
      pushIntensity,
      activelyDrifting,
      this.boostActive
    );

    const clearedPct = this.snowField.getClearedPercent();
    if (!this.shiftCompletedFlag && clearedPct >= shift.targetPercent) {
      this.shiftCompletedFlag = true;
      if (this.driftPendingPoints > 0) {
        this.bankDriftCombo();
      }
      this.sound.playShiftComplete();
      this.callbacks.onShiftComplete({
        shift,
        clearedPercent: clearedPct,
        timeSeconds: this.shiftTimeSeconds,
        coinsEarned: this.coinsEarnedThisShift,
        bonusReward: Math.round(shift.bonusReward * ECONOMY.stageBonusScale),
      });
      return;
    }

    this.updateFollowCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private bankDriftCombo(): void {
    const bankedCoins = Math.round(this.driftPendingPoints * ECONOMY.driftBankRatio);
    if (bankedCoins >= 4) {
      this.coinsEarnedThisShift += bankedCoins;
      this.callbacks.onCoinsEarned(bankedCoins, this.driftCombo);
      this.sound.playComboBanked(this.driftCombo);
      if (this.driftCombo >= 2) {
        this.showBanner(`x${this.driftCombo} Drift Banked +$${bankedCoins}`);
      }
    }
    this.driftCombo = 1;
    this.driftPendingPoints = 0;
    this.driftComboTimer = 0;
    this.driftAccumDist = 0;
  }

  private updateCollectibles(
    dt: number,
    bladeX: number,
    bladeZ: number,
    magnetRadius: number,
    coinMult: number
  ): void {
    const bx = this.currentExpansionTier.boundX - 1.2;
    const bz = this.currentExpansionTier.boundZ - 1.2;

    for (const tip of this.tips) {
      if (tip.collected) continue;
      if (Math.abs(tip.x) > bx || Math.abs(tip.z) > bz) continue;

      tip.mesh.rotation.y += dt * 2.4;
      tip.mesh.position.y = 0.95 + Math.sin(this.elapsed * 3.2 + tip.phase) * 0.18;

      const dx = this.truckX - tip.x;
      const dz = this.truckZ - tip.z;
      const dist = Math.hypot(dx, dz);

      if (dist < magnetRadius) {
        const pull = Math.min(1, dt * (8.5 + this.upgrades.magnet * 1.5));
        tip.x += dx * pull;
        tip.z += dz * pull;
        tip.mesh.position.x = tip.x;
        tip.mesh.position.z = tip.z;
        if (this.upgrades.magnet >= 2 && Math.random() < 0.35) {
          this.spawnParticle(
            'spark',
            tip.x,
            1.05,
            tip.z,
            dx * 1.4,
            0.9,
            dz * 1.4,
            0.26,
            0.25
          );
        }
      }

      if (dist < 1.85) {
        tip.collected = true;
        tip.mesh.visible = false;
        this.tipsCollected++;
        const bonus = Math.round(ECONOMY.villagerTip * coinMult);
        this.coinsEarnedThisShift += bonus;
        this.callbacks.onCoinsEarned(bonus);
        this.sound.playPickupChime();
        this.boostCharge = Math.min(1, this.boostCharge + 0.25);
        this.showBanner(`Villager Tip +$${bonus}`);

        for (let s = 0; s < 6; s++) {
          this.spawnParticle(
            'spark',
            tip.x,
            1.1,
            tip.z,
            (Math.random() - 0.5) * 5,
            3 + Math.random() * 2.5,
            (Math.random() - 0.5) * 5,
            0.5,
            0.45
          );
        }
      }
    }

    for (const drift of this.drifts) {
      if (drift.cleared) continue;
      if (Math.abs(drift.x) > bx || Math.abs(drift.z) > bz) continue;

      const dist = Math.hypot(bladeX - drift.x, bladeZ - drift.z);
      if (dist < 2.65) {
        drift.cleared = true;
        drift.mesh.visible = false;
        const reward = Math.round(ECONOMY.snowdriftBust * coinMult);
        this.coinsEarnedThisShift += reward;
        this.boostCharge = Math.min(1, this.boostCharge + 0.18);
        this.callbacks.onCoinsEarned(reward);
        this.sound.playPickupChime();
        this.cameraShake = Math.max(this.cameraShake, 0.22);
        this.showBanner(`Snowdrift Busted +$${reward}`);

        for (let s = 0; s < 14; s++) {
          this.spawnParticle(
            'snow',
            drift.x,
            0.6,
            drift.z,
            (Math.random() - 0.5) * 9,
            4 + Math.random() * 4,
            (Math.random() - 0.5) * 9,
            0.9 + Math.random() * 0.5,
            0.65
          );
        }
      }
    }
  }

  private updateFuelSystem(dt: number): void {
    const bx = this.currentExpansionTier.boundX - 1.2;
    const bz = this.currentExpansionTier.boundZ - 1.2;
    const fs = this.town.fuelStation;

    const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.04;
    fs.bayRing.scale.set(pulse, pulse, 1);
    const bayMat = fs.bayRing.material as THREE.MeshBasicMaterial;

    const distToBay = Math.hypot(this.truckX - fs.bayX, this.truckZ - fs.bayZ);
    if (distToBay <= fs.bayRadius && this.fuelRatio < 0.998) {
      if (!this.isRefueling) {
        this.showBanner('Refueling at Alpine Fuel...');
      }
      this.isRefueling = true;
      this.lowFuelWarned = false;
      this.fuelRatio = Math.min(1, this.fuelRatio + dt * 0.44);
      bayMat.opacity = 0.72;

      this.refuelSoundAccum += dt;
      if (this.refuelSoundAccum >= 0.34) {
        this.refuelSoundAccum = 0;
        this.sound.playRefuelTick();
        this.spawnParticle('spark', fs.bayX, 1.3, fs.bayZ, (Math.random() - 0.5) * 2.5, 2.2, (Math.random() - 0.5) * 2.5, 0.35, 0.38);
      }

      if (this.fuelRatio >= 0.998) {
        this.fuelRatio = 1;
        this.showBanner('Tank 100% Full!');
      }
    } else {
      this.isRefueling = false;
      this.refuelSoundAccum = 0;
      bayMat.opacity = this.fuelRatio < 0.35 ? 0.58 + Math.sin(this.elapsed * 7) * 0.18 : 0.36;
    }

    for (let i = 0; i < this.jerrycans.length; i++) {
      const can = this.jerrycans[i];
      const inBounds = Math.abs(can.x) <= bx && Math.abs(can.z) <= bz;
      if (!inBounds) {
        can.mesh.visible = false;
        continue;
      }
      if (can.respawnTimer > 0) {
        can.respawnTimer = Math.max(0, can.respawnTimer - dt);
        can.mesh.visible = false;
        continue;
      }

      can.mesh.visible = true;
      can.mesh.rotation.y += dt * 1.8;
      const ringScale = 0.94 + Math.sin(this.elapsed * 4 + can.phase) * 0.12;
      can.ring.scale.set(ringScale, ringScale, 1);

      const d = Math.hypot(this.truckX - can.x, this.truckZ - can.z);
      if (d < 2.25) {
        this.fuelRatio = Math.min(1, this.fuelRatio + 0.38);
        this.lowFuelWarned = false;
        can.respawnTimer = 24.0;
        can.mesh.visible = false;
        this.sound.playFuelCanPickup();
        this.showBanner('Jerrycan Collected · Fuel +38%');
        for (let k = 0; k < 8; k++) {
          this.spawnParticle(
            'spark',
            can.x,
            0.9,
            can.z,
            (Math.random() - 0.5) * 5,
            2.8 + Math.random() * 2.2,
            (Math.random() - 0.5) * 5,
            0.44,
            0.45
          );
        }
      }
    }
  }

  private updateInteractiveSway(dt: number): void {
    const stepSwayList = (list: InteractiveSwayObject[], stiffness: number, damping: number) => {
      for (let i = 0; i < list.length; i++) {
        const obj = list[i];
        if (
          Math.abs(obj.tiltX) > 0.0005 ||
          Math.abs(obj.tiltZ) > 0.0005 ||
          Math.abs(obj.velX) > 0.0005 ||
          Math.abs(obj.velZ) > 0.0005
        ) {
          obj.velX += (-stiffness * obj.tiltX - damping * obj.velX) * dt;
          obj.velZ += (-stiffness * obj.tiltZ - damping * obj.velZ) * dt;
          obj.tiltX = THREE.MathUtils.clamp(obj.tiltX + obj.velX * dt, -0.35, 0.35);
          obj.tiltZ = THREE.MathUtils.clamp(obj.tiltZ + obj.velZ * dt, -0.35, 0.35);
          obj.pivot.rotation.x = obj.tiltX;
          obj.pivot.rotation.z = obj.tiltZ;
        }
      }
    };
    stepSwayList(this.town.interactiveTrees, 42, 4.6);
    stepSwayList(this.town.interactiveLamps, 64, 5.8);
  }

  private updateDynamicProps(
    dt: number,
    bladeX: number,
    bladeZ: number,
    bladeWidth: number,
    truckSpeed: number
  ): void {
    const props: DynamicProp[] = this.town.dynamicProps;
    const boxes: BoxCollider[] = this.town.boxColliders;
    const bladeHitRadius = Math.max(1.5, bladeWidth * 0.44);
    const bodyHitRadius = 1.55;
    const bx = this.currentExpansionTier.boundX - 0.6;
    const bz = this.currentExpansionTier.boundZ - 0.6;

    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.hitCooldown > 0) p.hitCooldown -= dt;

      // 1. Check collision against front plow blade & truck chassis
      if (p.hitCooldown <= 0) {
        const bdx = p.x - bladeX;
        const bdz = p.z - bladeZ;
        const bDistSq = bdx * bdx + bdz * bdz;
        const bMin = bladeHitRadius + p.radius;

        const tdx = p.x - this.truckX;
        const tdz = p.z - this.truckZ;
        const tDistSq = tdx * tdx + tdz * tdz;
        const tMin = bodyHitRadius + p.radius;

        let hitNx = 0;
        let hitNz = 0;
        let didHit = false;

        if (bDistSq < bMin * bMin) {
          const d = Math.sqrt(bDistSq) || 0.001;
          hitNx = bdx / d;
          hitNz = bdz / d;
          didHit = true;
        } else if (tDistSq < tMin * tMin) {
          const d = Math.sqrt(tDistSq) || 0.001;
          hitNx = tdx / d;
          hitNz = tdz / d;
          didHit = true;
        }

        if (didHit) {
          const impactSpeed = Math.max(4.5, truckSpeed);
          const launch = (impactSpeed * 1.18) / Math.sqrt(p.mass);
          p.vx = this.velX * 0.68 + hitNx * launch * 0.72 + (Math.random() - 0.5) * 1.8;
          p.vz = this.velZ * 0.68 + hitNz * launch * 0.72 + (Math.random() - 0.5) * 1.8;
          p.vy = Math.min(9.5, (2.8 + impactSpeed * 0.34) / Math.sqrt(p.mass));

          p.vrx = (Math.random() - 0.5) * 12;
          p.vry = (Math.random() - 0.5) * 10;
          p.vrz = (Math.random() - 0.5) * 12;
          p.hitCooldown = 0.24;
          p.knocked = true;

          // Subtle physical slowdown on truck + suspension jolt proportional to prop mass
          const slowFactor = Math.max(0.84, 1 - p.mass * 0.045);
          this.velX *= slowFactor;
          this.velZ *= slowFactor;
          this.truck.triggerImpact(0.18 * p.mass, (Math.random() - 0.5) * 0.22 * p.mass);
          if (p.mass >= 1.1 && impactSpeed > 6) {
            this.cameraShake = Math.max(this.cameraShake, 0.14);
          }

          this.sound.playPropHit(p.materialSound, Math.min(1, impactSpeed / 16));

          const burstKind = p.materialSound === 'metal' ? 'spark' : 'snow';
          const burstCount = p.kind === 'snowman' ? 10 : 5;
          for (let k = 0; k < burstCount; k++) {
            this.spawnParticle(
              burstKind,
              p.x,
              0.45,
              p.z,
              (Math.random() - 0.5) * 6.5,
              2.5 + Math.random() * 3.5,
              (Math.random() - 0.5) * 6.5,
              p.kind === 'snowman' ? 0.75 : 0.45,
              0.55
            );
          }
        }
      }

      // 2. Simulate prop airborne physics, bounce, tumbling & sliding friction
      if (
        p.y > 0.001 ||
        Math.abs(p.vx) > 0.04 ||
        Math.abs(p.vy) > 0.04 ||
        Math.abs(p.vz) > 0.04
      ) {
        p.vy -= 22 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;

        if (p.y <= 0) {
          p.y = 0;
          if (p.vy < -1.8) {
            p.vy = -p.vy * 0.36;
          } else {
            p.vy = 0;
          }
          const groundFriction = Math.exp(-5.8 * dt);
          p.vx *= groundFriction;
          p.vz *= groundFriction;
          p.vrx *= groundFriction;
          p.vry *= groundFriction;
          p.vrz *= groundFriction;

          if (p.knocked) {
            // Settle nicely onto one side when resting on the snow
            const targetTiltX = Math.abs(p.rx % Math.PI) > 0.5 ? Math.sign(p.rx) * 1.42 : 0;
            p.rx = THREE.MathUtils.damp(p.rx, targetTiltX, 6, dt);
          }
        }

        // Keep props bouncing off expansion fences & building walls
        if (Math.abs(p.x) > bx) {
          p.x = Math.sign(p.x) * bx;
          p.vx *= -0.5;
        }
        if (Math.abs(p.z) > bz) {
          p.z = Math.sign(p.z) * bz;
          p.vz *= -0.5;
        }

        for (let bIdx = 0; bIdx < boxes.length; bIdx++) {
          const b = boxes[bIdx];
          const cx = THREE.MathUtils.clamp(p.x, b.x - b.hw, b.x + b.hw);
          const cz = THREE.MathUtils.clamp(p.z, b.z - b.hd, b.z + b.hd);
          const dx = p.x - cx;
          const dz = p.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq < p.radius * p.radius) {
            const d = Math.sqrt(dSq) || 0.001;
            const nx = dx / d;
            const nz = dz / d;
            p.x += nx * (p.radius - d);
            p.z += nz * (p.radius - d);
            const vn = p.vx * nx + p.vz * nz;
            if (vn < 0) {
              p.vx -= nx * vn * 1.4;
              p.vz -= nz * vn * 1.4;
            }
          }
        }

        p.group.position.set(p.x, p.y, p.z);
        p.group.rotation.set(p.rx, p.ry, p.rz);
      }
    }
  }

  private resolveCollisions(speed: number): void {
    const fwdX = Math.sin(this.truckYaw);
    const fwdZ = Math.cos(this.truckYaw);
    const rightX = Math.cos(this.truckYaw);
    const rightZ = -Math.sin(this.truckYaw);

    // Three-point collision hull: front plow blade, cab chassis, rear bumper
    const hullDiscs: { arm: number; radius: number }[] = [
      { arm: 1.95, radius: 1.36 },
      { arm: 0.0, radius: 1.42 },
      { arm: -1.45, radius: 1.22 },
    ];

    let collided = false;
    let hitHeavyWall = false;
    let maxImpactNorm = 0;
    let contactX = this.truckX;
    let contactZ = this.truckZ;
    let pitchKick = 0;
    let rollKick = 0;

    const applyImpulse = (nx: number, nz: number, arm: number, bounce = 1.26, scrape = 0.14) => {
      const vn = this.velX * nx + this.velZ * nz;
      if (vn < 0) {
        const tx = -nz;
        const tz = nx;
        const vt = this.velX * tx + this.velZ * tz;
        this.velX -= nx * vn * bounce + tx * vt * scrape;
        this.velZ -= nz * vn * bounce + tz * vt * scrape;

        // Corner-glance rotational yaw torque proportional to offset lever arm
        const normalRight = nx * rightX + nz * rightZ;
        if (Math.abs(arm) > 0.1) {
          this.angularVel += normalRight * (arm / 2.0) * Math.min(2.2, Math.abs(vn) * 0.22);
        }

        const impact = Math.min(1.4, Math.abs(vn) / 8.5);
        maxImpactNorm = Math.max(maxImpactNorm, impact);
        const normalFwd = nx * fwdX + nz * fwdZ;
        pitchKick += normalFwd * impact * 0.34;
        rollKick += normalRight * impact * 0.32;
        collided = true;
      }
    };

    // 1. Expansion Perimeter Gates (clamped across all 3 hull discs so plow never clips fences)
    const minX = -this.currentExpansionTier.boundX - 0.35;
    const maxX = this.currentExpansionTier.boundX + 0.35;
    const minZ = -this.currentExpansionTier.boundZ - 0.35;
    const maxZ = this.currentExpansionTier.boundZ + 0.35;

    for (let h = 0; h < hullDiscs.length; h++) {
      const { arm, radius } = hullDiscs[h];
      const pad = radius * 0.48;
      const px = this.truckX + fwdX * arm;
      const pz = this.truckZ + fwdZ * arm;
      if (px - pad < minX) {
        this.truckX += minX - (px - pad);
        applyImpulse(1, 0, arm, 1.3, 0.12);
        hitHeavyWall = true;
        contactX = minX;
        contactZ = pz;
      } else if (px + pad > maxX) {
        this.truckX += maxX - (px + pad);
        applyImpulse(-1, 0, arm, 1.3, 0.12);
        hitHeavyWall = true;
        contactX = maxX;
        contactZ = pz;
      }
      if (pz - pad < minZ) {
        this.truckZ += minZ - (pz - pad);
        applyImpulse(0, 1, arm, 1.3, 0.12);
        hitHeavyWall = true;
        contactX = px;
        contactZ = minZ;
      } else if (pz + pad > maxZ) {
        this.truckZ += maxZ - (pz + pad);
        applyImpulse(0, -1, arm, 1.3, 0.12);
        hitHeavyWall = true;
        contactX = px;
        contactZ = maxZ;
      }
    }

    // 2. Buildings & Solid Box Obstacles
    const boxes: BoxCollider[] = this.town.boxColliders;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      for (let h = 0; h < hullDiscs.length; h++) {
        const { arm, radius } = hullDiscs[h];
        const px = this.truckX + fwdX * arm;
        const pz = this.truckZ + fwdZ * arm;
        const closestX = THREE.MathUtils.clamp(px, b.x - b.hw, b.x + b.hw);
        const closestZ = THREE.MathUtils.clamp(pz, b.z - b.hd, b.z + b.hd);
        const dx = px - closestX;
        const dz = pz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const nz = dz / dist;
          this.truckX += nx * (radius - dist);
          this.truckZ += nz * (radius - dist);
          contactX = closestX;
          contactZ = closestZ;
          applyImpulse(nx, nz, arm, 1.28, 0.16);
          hitHeavyWall = true;
        }
      }
    }

    // 3. Trees, Streetlamps & Snowmen Monuments
    const circles: CircleCollider[] = this.town.circleColliders;
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      for (let h = 0; h < hullDiscs.length; h++) {
        const { arm, radius } = hullDiscs[h];
        const px = this.truckX + fwdX * arm;
        const pz = this.truckZ + fwdZ * arm;
        const minDist = radius + c.r;
        const dx = px - c.x;
        const dz = pz - c.z;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const nz = dz / dist;
          this.truckX += nx * (minDist - dist);
          this.truckZ += nz * (minDist - dist);
          contactX = c.x;
          contactZ = c.z;

          const vn = this.velX * nx + this.velZ * nz;
          if (vn < 0) {
            applyImpulse(nx, nz, arm, 1.24, 0.14);
            const impactNorm = Math.min(1.2, Math.abs(vn) / 9.5);
            if (c.kind === 'tree' && typeof c.targetIndex === 'number') {
              const tree = this.town.interactiveTrees[c.targetIndex];
              if (tree) {
                tree.velZ += nx * impactNorm * 4.2;
                tree.velX -= nz * impactNorm * 4.2;
                this.sound.playPropHit('snow', impactNorm);
                for (let s = 0; s < 8; s++) {
                  this.spawnParticle(
                    'snow',
                    c.x + (Math.random() - 0.5) * 1.8,
                    2.6 + Math.random() * 2.1,
                    c.z + (Math.random() - 0.5) * 1.8,
                    (Math.random() - 0.5) * 3.4,
                    0.6 + Math.random() * 1.5,
                    (Math.random() - 0.5) * 3.4,
                    0.65 + Math.random() * 0.4,
                    0.7
                  );
                }
              }
            } else if (c.kind === 'lamp' && typeof c.targetIndex === 'number') {
              const lamp = this.town.interactiveLamps[c.targetIndex];
              if (lamp) {
                lamp.velZ += nx * impactNorm * 5.6;
                lamp.velX -= nz * impactNorm * 5.6;
                this.sound.playPropHit('metal', impactNorm);
                for (let s = 0; s < 7; s++) {
                  this.spawnParticle(
                    'spark',
                    c.x,
                    3.2,
                    c.z,
                    (Math.random() - 0.5) * 5.2,
                    1.6 + Math.random() * 2.2,
                    (Math.random() - 0.5) * 5.2,
                    0.4,
                    0.44
                  );
                }
              }
            } else if (c.kind === 'monument') {
              for (const sm of this.town.snowmenGroups) {
                sm.scale.set(1.24, 0.76, 1.24);
              }
              this.sound.playPropHit('snow', impactNorm);
            } else {
              hitHeavyWall = true;
            }
          }
        }
      }
    }

    if (collided && (speed > 3.2 || maxImpactNorm > 0.25)) {
      this.truck.triggerImpact(
        THREE.MathUtils.clamp(pitchKick, -0.55, 0.55),
        THREE.MathUtils.clamp(rollKick, -0.45, 0.45)
      );
      if (hitHeavyWall) {
        const count = maxImpactNorm > 0.6 ? 8 : 4;
        for (let k = 0; k < count; k++) {
          this.spawnParticle(
            k % 2 === 0 ? 'spark' : 'snow',
            contactX,
            0.75,
            contactZ,
            (Math.random() - 0.5) * 5.8,
            2.2 + Math.random() * 2.6,
            (Math.random() - 0.5) * 5.8,
            0.44,
            0.45
          );
        }
      }
      if (speed > 6.2 || maxImpactNorm > 0.45) {
        this.cameraShake = Math.max(this.cameraShake, Math.min(0.42, 0.18 + maxImpactNorm * 0.25));
        this.hitstopTimer = maxImpactNorm > 0.75 ? 0.038 : 0.02;
        this.sound.playBump(Math.min(1, Math.max(speed / 19, maxImpactNorm)));
      }
    }
  }

  private updateFollowCamera(dt: number): void {
    const leadX = this.velX * 0.3;
    const leadZ = this.velZ * 0.3;
    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, this.truckX + leadX, 6.8, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, this.truckZ + leadZ, 6.8, dt);

    const spd = Math.hypot(this.velX, this.velZ);
    const targetDynZoom = 1 + Math.min(0.08, spd * 0.0025) + (this.boostActive ? 0.045 : 0);
    this.dynamicSpeedZoom = THREE.MathUtils.damp(this.dynamicSpeedZoom, targetDynZoom, 4.2, dt);
    const totalZoom = this.zoomLevel * this.dynamicSpeedZoom;
    if (Math.abs(totalZoom - this.lastProjectedZoom) > 0.002) {
      this.lastProjectedZoom = totalZoom;
      this.updateCameraProjection();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0.005) {
      shakeX = (Math.random() - 0.5) * this.cameraShake * 1.2;
      shakeY = (Math.random() - 0.5) * this.cameraShake * 1.2;
      this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 14, dt);
    } else {
      this.cameraShake = 0;
    }

    if (this.cameraMode === 'cab') {
      const pose = this.truck.getCockpitCameraPose();
      const sinY = Math.sin(this.truckYaw);
      const cosY = Math.cos(this.truckYaw);
      const [ex, ey, ez] = pose.eyeLocal;
      const [lx, ly, lz] = pose.lookLocal;

      const worldEyeX = this.truckX + ex * cosY + ez * sinY + shakeX * 0.08;
      const worldEyeZ = this.truckZ - ex * sinY + ez * cosY;
      const worldLookX = this.truckX + lx * cosY + lz * sinY;
      const worldLookZ = this.truckZ - lx * sinY + lz * cosY;

      this.perspCamera.position.set(worldEyeX, ey + shakeY * 0.08 + this.truck.bodyTiltGroup.position.y, worldEyeZ);
      _chaseLook.set(worldLookX, ly, worldLookZ);
      this.perspCamera.lookAt(_chaseLook);
    } else if (this.cameraMode === 'chase') {
      const fwdX = Math.sin(this.truckYaw);
      const fwdZ = Math.cos(this.truckYaw);
      const backDist = 11.4 * this.zoomLevel + Math.min(2.4, spd * 0.12);
      const height = 5.9 * this.zoomLevel;
      _chaseTarget.set(
        this.truckX - fwdX * backDist + shakeX * 0.35,
        height + shakeY * 0.35,
        this.truckZ - fwdZ * backDist
      );
      const camLerp = 1 - Math.exp(-9.5 * dt);
      this.perspCamera.position.lerp(_chaseTarget, camLerp);
      _chaseLook.set(this.truckX + fwdX * 4.8, 1.45, this.truckZ + fwdZ * 4.8);
      this.perspCamera.lookAt(_chaseLook);
    } else {
      this.camera.position.set(
        this.camTargetX + 38 + shakeX,
        39 + shakeY,
        this.camTargetZ + 38
      );
      this.camera.lookAt(this.camTargetX, 0.8, this.camTargetZ);
    }

    this.sunLight.position.set(this.truckX + 36, 56, this.truckZ + 28);
    this.sunLight.target.position.set(this.truckX, 0, this.truckZ);
    this.sunLight.target.updateMatrixWorld();
  }

  private updateSnowfallAndSmoke(dt: number): void {
    const posAttr = this.snowFallPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const flurry = SHIFTS[this.shiftIndex]?.flurryRate ?? 0;
    const fallSpeed = 2.6 + flurry * 260;

    for (let i = 0; i < this.snowFallCount; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(this.elapsed * 0.8 + i) * dt * 0.65;
      arr[idx + 1] -= fallSpeed * dt;
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 26 + Math.random() * 4;
        arr[idx] = this.camTargetX + (Math.random() - 0.5) * 95;
        arr[idx + 2] = this.camTargetZ + (Math.random() - 0.5) * 95;
      }
    }
    posAttr.needsUpdate = true;

    this.chimneyEmitAccum += dt;
    if (this.chimneyEmitAccum >= 0.28) {
      this.chimneyEmitAccum = 0;
      const chim = this.town.chimneys[Math.floor(Math.random() * this.town.chimneys.length)];
      if (chim) {
        this.spawnParticle(
          'smoke',
          chim.x + (Math.random() - 0.5) * 0.2,
          chim.y,
          chim.z + (Math.random() - 0.5) * 0.2,
          0.35 + (Math.random() - 0.5) * 0.3,
          1.35 + Math.random() * 0.45,
          -0.25 + (Math.random() - 0.5) * 0.3,
          0.95,
          2.2
        );
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _pos.set(0, -50, 0);
        _scale.set(0, 0, 0);
        _quat.identity();
        _mat4.compose(_pos, _quat, _scale);
        this.particleInst.setMatrixAt(i, _mat4);
        continue;
      }

      if (p.kind === 'snow' || p.kind === 'spark') {
        p.vy -= 12.5 * dt;
      } else {
        p.vx *= Math.exp(-0.5 * dt);
        p.vz *= Math.exp(-0.5 * dt);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.05 && p.kind === 'snow') {
        p.y = 0.05;
        p.vy = 0;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }

      const t = p.life / p.maxLife;
      const curScale =
        p.kind === 'smoke'
          ? p.scale * (0.6 + t * 1.1) * (1 - t * 0.7)
          : p.scale * (1 - t * 0.85);

      _pos.set(p.x, p.y, p.z);
      _euler.set(p.life * 3, p.life * 2, 0);
      _quat.setFromEuler(_euler);
      _scale.setScalar(Math.max(0.01, curScale));
      _mat4.compose(_pos, _quat, _scale);
      this.particleInst.setMatrixAt(i, _mat4);
    }

    if (anyActive) {
      this.particleInst.instanceMatrix.needsUpdate = true;
    }
  }

  private emitHud(): void {
    const shift = SHIFTS[this.shiftIndex];
    const speedKmh = Math.round(Math.hypot(this.velX, this.velZ) * 2.1);
    const maxTimer = 1.65 + (this.upgrades.tires - 1) * 0.25;
    const tierIdx = MAP_EXPANSION_TIERS.findIndex((t) => t.tier === this.currentExpansionTier.tier);
    const nextTier =
      tierIdx >= 0 && tierIdx + 1 < MAP_EXPANSION_TIERS.length
        ? MAP_EXPANSION_TIERS[tierIdx + 1]
        : null;
    const expansionProgressRatio = nextTier
      ? Math.max(
          0,
          Math.min(
            1,
            (this.lifetimeCoins - this.currentExpansionTier.minCoins) /
              Math.max(1, nextTier.minCoins - this.currentExpansionTier.minCoins)
          )
        )
      : 1;

    const bx = this.currentExpansionTier.boundX - 1.2;
    const bz = this.currentExpansionTier.boundZ - 1.2;
    const activeJerrycans: { x: number; z: number }[] = [];
    for (let i = 0; i < this.jerrycans.length; i++) {
      const c = this.jerrycans[i];
      if (c.respawnTimer <= 0 && Math.abs(c.x) <= bx && Math.abs(c.z) <= bz) {
        activeJerrycans.push({ x: c.x, z: c.z });
      }
    }
    const activeTips: { x: number; z: number }[] = [];
    for (let i = 0; i < this.tips.length; i++) {
      const t = this.tips[i];
      if (!t.collected && Math.abs(t.x) <= bx && Math.abs(t.z) <= bz) {
        activeTips.push({ x: t.x, z: t.z });
      }
    }

    const station = RADIO_STATIONS[this.radioIndex] ?? RADIO_STATIONS[0];

    this.callbacks.onHudUpdate({
      clearedPercent: this.snowField.getClearedPercent(),
      targetPercent: shift.targetPercent,
      speedKmh,
      rpmRatio: this.rpmRatio,
      gearLabel: this.gearLabel,
      snowLoadRatio: this.snowLoadRatio,
      fuelRatio: this.fuelRatio,
      isRefueling: this.isRefueling,
      cameraMode: this.cameraMode,
      radioIndex: this.radioIndex,
      radioTitle: station.name,
      isDrifting: this.isDrifting,
      driftCombo: this.driftCombo,
      driftPointsPending: Math.round(this.driftPendingPoints),
      driftTimerRatio: this.isDrifting
        ? 1
        : Math.max(0, Math.min(1, this.driftComboTimer / maxTimer)),
      boostCharge: this.boostCharge,
      boostActive: this.boostActive,
      shiftTimeSeconds: this.shiftTimeSeconds,
      coinsEarnedThisShift: this.coinsEarnedThisShift,
      tipsCollected: this.tipsCollected,
      totalTips: this.totalTips,
      expansionTier: this.currentExpansionTier.tier,
      expansionMaxTier: MAP_EXPANSION_TIERS.length,
      expansionName: this.currentExpansionTier.name,
      nextExpansionCoins: nextTier ? Math.max(0, nextTier.minCoins - this.lifetimeCoins) : null,
      expansionProgressRatio,
      boundX: this.currentExpansionTier.boundX,
      boundZ: this.currentExpansionTier.boundZ,
      lifetimeCoins: this.lifetimeCoins,
      truckX: this.truckX,
      truckZ: this.truckZ,
      truckYaw: this.truckYaw,
      fuelStation: { x: this.town.fuelStation.bayX, z: this.town.fuelStation.bayZ },
      jerrycans: activeJerrycans,
      tipsMap: activeTips,
      pedestriansMap: this.townLife.getRadarBlips(
        this.currentExpansionTier.boundX,
        this.currentExpansionTier.boundZ
      ),
      bannerText: this.bannerText,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.borderHazardTex?.dispose();
    this.sound.dispose();

    this.scene.traverse((obj) => {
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

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
