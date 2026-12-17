export type GamePhase = 'title' | 'playing' | 'paused' | 'shop' | 'shiftComplete';

export type MapId = 'village' | 'resort' | 'harbor' | 'summit';

export type PaintId = 'rescue' | 'pine' | 'glacier' | 'cocoa' | 'gold';

export interface PaintOption {
  id: PaintId;
  name: string;
  hex: string;
  accentHex: string;
  cost: number;
}

export const PAINT_OPTIONS: PaintOption[] = [
  { id: 'rescue', name: 'Rescue Orange', hex: '#e85d26', accentHex: '#f6b93b', cost: 0 },
  { id: 'pine', name: 'Alpine Pine', hex: '#2e6f56', accentHex: '#e9c46a', cost: 180 },
  { id: 'glacier', name: 'Glacier Blue', hex: '#2c7da0', accentHex: '#a9d6e5', cost: 270 },
  { id: 'cocoa', name: 'Timber Cocoa', hex: '#7c4d3a', accentHex: '#f4a261', cost: 360 },
  { id: 'gold', name: 'Summit Gold', hex: '#d99b26', accentHex: '#fff3b0', cost: 600 },
];

export type WheelStyleId = 'standard' | 'studded' | 'monster' | 'tracks';

export interface WheelStyleSpec {
  id: WheelStyleId;
  name: string;
  tagline: string;
  cost: number;
  gripBonus: number;
  torqueBonus: number;
  speedBonus: number;
}

export const WHEEL_OPTIONS: WheelStyleSpec[] = [
  {
    id: 'standard',
    name: 'Alpine Winter Tires',
    tagline: 'Balanced grooved snow tires with alloy rims for smooth street driving.',
    cost: 0,
    gripBonus: 0,
    torqueBonus: 0,
    speedBonus: 0,
  },
  {
    id: 'studded',
    name: 'Steel Chain Tires',
    tagline: 'Wrapped steel snow chains that bite into ice for sharp drift control.',
    cost: 220,
    gripBonus: 0.22,
    torqueBonus: 0.12,
    speedBonus: 0.4,
  },
  {
    id: 'monster',
    name: 'Wide Snow Balloons',
    tagline: 'Deep-lugged wide flotation tires with beadlock rims for fast plowing.',
    cost: 480,
    gripBonus: 0.18,
    torqueBonus: 0.25,
    speedBonus: 1.8,
  },
  {
    id: 'tracks',
    name: 'Excavator Tank Tracks',
    tagline: 'Heavy caterpillar tread tracks with bogies & grousers—zero snow bog-down.',
    cost: 810,
    gripBonus: 0.45,
    torqueBonus: 0.55,
    speedBonus: 0.9,
  },
];

export type VehicleId = 'pickup' | 'unimog' | 'bulldozer';

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  tagline: string;
  cost: number;
  baseBladeWidth: number;
  speedBonus: number;
  torqueBonus: number;
  payoutMult: number;
  driftGrip: number;
}

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'pickup',
    name: 'Ranger 4x4 Plow',
    tagline: 'Nimble village pickup with curved steel blade and snappy drift handling.',
    cost: 0,
    baseBladeWidth: 3.7,
    speedBonus: 0,
    torqueBonus: 1.0,
    payoutMult: 1.0,
    driftGrip: 1.0,
  },
  {
    id: 'unimog',
    name: 'Alpine Unimog Snowcat',
    tagline: 'Cab-over mountain hauler with V-plow wings, floodlights, and dual axles.',
    cost: 720,
    baseBladeWidth: 4.5,
    speedBonus: 2.2,
    torqueBonus: 1.35,
    payoutMult: 1.25,
    driftGrip: 1.12,
  },
  {
    id: 'bulldozer',
    name: 'Titan Heavy Dozer',
    tagline: 'Armored snow crawler with ROPS cage, giant scoop blade, and dual beacons.',
    cost: 1720,
    baseBladeWidth: 5.4,
    speedBonus: 1.6,
    torqueBonus: 1.85,
    payoutMult: 1.6,
    driftGrip: 1.25,
  },
];

export type UpgradeKey = 'blade' | 'engine' | 'tires' | 'spreader' | 'magnet';

export interface UpgradeSpec {
  key: UpgradeKey;
  name: string;
  shortDesc: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  effectLabel: (level: number, vehicle: VehicleSpec) => string;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    key: 'blade',
    name: 'Wide Plow & Wing Kit',
    shortDesc: 'Expands moldboard span and adds reinforced side snow wings.',
    maxLevel: 5,
    baseCost: 120,
    costMultiplier: 1.65,
    effectLabel: (lvl, v) => `${(v.baseBladeWidth + (lvl - 1) * 0.65).toFixed(1)}m span`,
  },
  {
    key: 'engine',
    name: 'Turbo Diesel Engine',
    shortDesc: 'Increases top speed, climb torque, and deep-drift push power.',
    maxLevel: 5,
    baseCost: 135,
    costMultiplier: 1.65,
    effectLabel: (lvl, v) => `${Math.round((16.5 + v.speedBonus + (lvl - 1) * 2.8) * 2.1)} km/h`,
  },
  {
    key: 'tires',
    name: 'Traction & Drift Tuning',
    shortDesc: 'Sharpens cornering control and raises drift combo coin payout.',
    maxLevel: 5,
    baseCost: 110,
    costMultiplier: 1.6,
    effectLabel: (lvl) => `+${(lvl - 1) * 25}% combo`,
  },
  {
    key: 'spreader',
    name: 'Heated Salt Spreader',
    shortDesc: 'Spreads warm brine behind the machine to melt bonus snow trails.',
    maxLevel: 5,
    baseCost: 160,
    costMultiplier: 1.7,
    effectLabel: (lvl) => (lvl === 1 ? 'Standby' : `Lv ${lvl - 1} trail`),
  },
  {
    key: 'magnet',
    name: 'Tip Jar & Magnet',
    shortDesc: 'Pulls nearby villager tips and boosts coins earned per cleared meter.',
    maxLevel: 5,
    baseCost: 145,
    costMultiplier: 1.65,
    effectLabel: (lvl, v) => `${((1 + (lvl - 1) * 0.25) * v.payoutMult).toFixed(2)}x pay`,
  },
];

export interface UpgradeLevels {
  blade: number;
  engine: number;
  tires: number;
  spreader: number;
  magnet: number;
}

export type GraphicsQuality = 'high' | 'balanced' | 'eco';
export type TouchControlMode = 'auto' | 'joystick' | 'buttons' | 'off';
export type ControlHandLayout = 'left-steer' | 'right-steer';
export type SteeringMode = 'camera' | 'vehicle';
export type CameraMode = 'chase' | 'cab' | 'iso';

export interface RadioStation {
  id: number;
  name: string;
  genre: string;
  bpm: number;
}

export const RADIO_STATIONS: RadioStation[] = [
  { id: 0, name: 'Frostvale Noel FM', genre: 'Holiday Brass & Bells', bpm: 120 },
  { id: 1, name: 'Alpine Acoustic', genre: 'Folk Guitar & Accordion', bpm: 108 },
  { id: 2, name: 'Midnight Snowwave', genre: 'Synthwave Night Drive', bpm: 118 },
  { id: 3, name: 'Diesel Haul Rock', genre: 'Trucker Country Rock', bpm: 126 },
];

export interface MapExpansionTier {
  tier: number;
  name: string;
  minCoins: number;
  boundX: number;
  boundZ: number;
}

export const MAP_EXPANSION_TIERS: MapExpansionTier[] = [
  { tier: 1, name: 'Town Square', minCoins: 0, boundX: 38, boundZ: 32 },
  { tier: 2, name: 'Village Avenues', minCoins: 120, boundX: 48, boundZ: 40 },
  { tier: 3, name: 'Outer District', minCoins: 320, boundX: 58, boundZ: 48 },
  { tier: 4, name: 'Perimeter Highway', minCoins: 650, boundX: 66, boundZ: 56 },
  { tier: 5, name: 'Full Alpine Valley', minCoins: 1100, boundX: 74, boundZ: 64 },
];

export function getExpansionTierForCoins(lifetimeCoins: number): MapExpansionTier {
  let current = MAP_EXPANSION_TIERS[0];
  for (let i = 0; i < MAP_EXPANSION_TIERS.length; i++) {
    if (lifetimeCoins >= MAP_EXPANSION_TIERS[i].minCoins) {
      current = MAP_EXPANSION_TIERS[i];
    }
  }
  return current;
}

export interface SaveData {
  coins: number;
  lifetimeCoins: number;
  upgrades: UpgradeLevels;
  ownedVehicles: VehicleId[];
  activeVehicle: VehicleId;
  ownedWheels: WheelStyleId[];
  activeWheel: WheelStyleId;
  ownedPaints: PaintId[];
  activePaint: PaintId;
  shiftIndex: number;
  unlockedStageMax: number;
  completedStages: number[];
  totalSnowClearedAllTime: number;
  bestCombo: number;
  muted: boolean;
  volume: number; // 0..100
  musicEnabled: boolean;
  musicVolume: number; // 0..100
  radioStation: number;
  quality: GraphicsQuality;
  cameraZoom: number; // 0.72..1.4
  cameraMode: CameraMode;
  touchMode: TouchControlMode;
  controlLayout: ControlHandLayout;
  steeringMode: SteeringMode;
  invertSteering: boolean;
}

export interface ShiftConfig {
  id: number;
  mapId: MapId;
  mapName: string;
  title: string;
  subtitle: string;
  targetPercent: number;
  snowDepth: number;
  flurryRate: number;
  skyColor: string;
  fogColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  lanternGlow: number;
  bonusReward: number;
}

export const SHIFTS: ShiftConfig[] = [
  {
    id: 1,
    mapId: 'village',
    mapName: 'Frostvale Plaza',
    title: 'Morning Powder',
    subtitle: 'Crisp dawn light across Frostvale Village square',
    targetPercent: 72,
    snowDepth: 0.9,
    flurryRate: 0.0,
    skyColor: '#c9dff2',
    fogColor: '#cfe2f2',
    sunColor: '#ffe6b8',
    sunIntensity: 2.2,
    hemiSky: '#a8d1f5',
    hemiGround: '#54647c',
    hemiIntensity: 1.05,
    lanternGlow: 0.65,
    bonusReward: 200,
  },
  {
    id: 2,
    mapId: 'resort',
    mapName: 'Alpine Ski Resort',
    title: 'Lodge Loop Rush',
    subtitle: 'Clear the wide ski resort turnaround & gondola bays',
    targetPercent: 76,
    snowDepth: 1.02,
    flurryRate: 0.002,
    skyColor: '#bfd8ee',
    fogColor: '#c5dced',
    sunColor: '#fff0d0',
    sunIntensity: 2.05,
    hemiSky: '#9fc9ed',
    hemiGround: '#4d5d76',
    hemiIntensity: 1.1,
    lanternGlow: 0.8,
    bonusReward: 280,
  },
  {
    id: 3,
    mapId: 'harbor',
    mapName: 'Frozen River Bridges',
    title: 'Bridgeway Flurry',
    subtitle: 'Plow the twin river avenues and three stone crossings',
    targetPercent: 80,
    snowDepth: 1.12,
    flurryRate: 0.0038,
    skyColor: '#b0c9df',
    fogColor: '#b7cde0',
    sunColor: '#ffedd2',
    sunIntensity: 1.9,
    hemiSky: '#95bce0',
    hemiGround: '#495870',
    hemiIntensity: 1.15,
    lanternGlow: 0.95,
    bonusReward: 360,
  },
  {
    id: 4,
    mapId: 'summit',
    mapName: 'Summit Ring Highway',
    title: 'Golden Alpenglow',
    subtitle: 'Clear the outer mountain ring road & crossroads at sunset',
    targetPercent: 84,
    snowDepth: 1.2,
    flurryRate: 0.0045,
    skyColor: '#d9b9a8',
    fogColor: '#d9bda9',
    sunColor: '#ffb570',
    sunIntensity: 2.3,
    hemiSky: '#b7a9cf',
    hemiGround: '#504b63',
    hemiIntensity: 1.0,
    lanternGlow: 1.35,
    bonusReward: 460,
  },
  {
    id: 5,
    mapId: 'harbor',
    mapName: 'Lantern Riverfront',
    title: 'Lantern Nightfall',
    subtitle: 'Cozy evening shift along lit bridges & riverside chalets',
    targetPercent: 87,
    snowDepth: 1.26,
    flurryRate: 0.0052,
    skyColor: '#1f2e47',
    fogColor: '#24344f',
    sunColor: '#b7d4ff',
    sunIntensity: 1.35,
    hemiSky: '#5878a8',
    hemiGround: '#243044',
    hemiIntensity: 1.15,
    lanternGlow: 2.0,
    bonusReward: 600,
  },
  {
    id: 6,
    mapId: 'summit',
    mapName: 'Glacier Peak Pass',
    title: 'Summit Blizzard',
    subtitle: 'Deep-powder storm test built for heavy tracked dozers',
    targetPercent: 90,
    snowDepth: 1.36,
    flurryRate: 0.0068,
    skyColor: '#2a3d59',
    fogColor: '#304361',
    sunColor: '#d2e6ff',
    sunIntensity: 1.5,
    hemiSky: '#6a8cb8',
    hemiGround: '#2e3c52',
    hemiIntensity: 1.2,
    lanternGlow: 2.15,
    bonusReward: 820,
  },
  {
    id: 7,
    mapId: 'village',
    mapName: 'Frostvale Plaza',
    title: 'Midnight Whiteout',
    subtitle: 'Night storm buries the square. Near-total clearing, almost no visibility',
    targetPercent: 93,
    snowDepth: 1.45,
    flurryRate: 0.0082,
    skyColor: '#17233a',
    fogColor: '#1c2a44',
    sunColor: '#9db8e0',
    sunIntensity: 1.1,
    hemiSky: '#4d6c9c',
    hemiGround: '#222d42',
    hemiIntensity: 1.15,
    lanternGlow: 2.4,
    bonusReward: 1000,
  },
  {
    id: 8,
    mapId: 'resort',
    mapName: 'Alpine Ski Resort',
    title: 'Gondola Gridlock',
    subtitle: 'Packed lodge lots under a heavy squall. Every bay has to be open',
    targetPercent: 94,
    snowDepth: 1.5,
    flurryRate: 0.0088,
    skyColor: '#26364f',
    fogColor: '#2c3d58',
    sunColor: '#c3d8f5',
    sunIntensity: 1.25,
    hemiSky: '#5d80b0',
    hemiGround: '#2a374d',
    hemiIntensity: 1.18,
    lanternGlow: 2.2,
    bonusReward: 1250,
  },
  {
    id: 9,
    mapId: 'harbor',
    mapName: 'Frozen River Bridges',
    title: 'Ice Bridge Run',
    subtitle: 'Narrow bridges, deep drifts and a white sky',
    targetPercent: 96,
    snowDepth: 1.58,
    flurryRate: 0.0095,
    skyColor: '#34465f',
    fogColor: '#3b4e69',
    sunColor: '#cfe2ff',
    sunIntensity: 1.2,
    hemiSky: '#6a8cb8',
    hemiGround: '#2e3c52',
    hemiIntensity: 1.2,
    lanternGlow: 2.0,
    bonusReward: 1550,
  },
  {
    id: 10,
    mapId: 'summit',
    mapName: 'Glacier Peak Pass',
    title: 'Whiteout Summit',
    subtitle: 'The final storm. Full clearance in the deepest powder on the mountain',
    targetPercent: 98,
    snowDepth: 1.7,
    flurryRate: 0.011,
    skyColor: '#1b2b45',
    fogColor: '#22334f',
    sunColor: '#bcd4f7',
    sunIntensity: 1.0,
    hemiSky: '#5878a8',
    hemiGround: '#25324a',
    hemiIntensity: 1.2,
    lanternGlow: 2.6,
    bonusReward: 2100,
  },
];

export interface HudSnapshot {
  clearedPercent: number;
  targetPercent: number;
  speedKmh: number;
  rpmRatio: number;
  gearLabel: 'R' | 'N' | '1' | '2' | '3' | '4' | '5';
  snowLoadRatio: number;
  fuelRatio: number;
  isRefueling: boolean;
  cameraMode: CameraMode;
  radioIndex: number;
  radioTitle: string;
  isDrifting: boolean;
  driftCombo: number;
  driftPointsPending: number;
  driftTimerRatio: number;
  boostCharge: number;
  boostActive: boolean;
  shiftTimeSeconds: number;
  coinsEarnedThisShift: number;
  tipsCollected: number;
  totalTips: number;
  expansionTier: number;
  expansionMaxTier: number;
  expansionName: string;
  nextExpansionCoins: number | null;
  expansionProgressRatio: number;
  boundX: number;
  boundZ: number;
  lifetimeCoins: number;
  truckX: number;
  truckZ: number;
  truckYaw: number;
  fuelStation: { x: number; z: number };
  jerrycans: { x: number; z: number }[];
  tipsMap: { x: number; z: number }[];
  pedestriansMap: { x: number; z: number; kind: 'walker' | 'child' | 'animal' }[];
  bannerText: string | null;
}

export function getUpgradeCost(spec: UpgradeSpec, currentLevel: number): number {
  return Math.round(spec.baseCost * Math.pow(spec.costMultiplier, currentLevel - 1));
}

/**
 * Economy tuning. Coins are only banked when a stage is completed (see GameEngine /
 * App.onShiftComplete); everything earned while driving is pending and is lost if the
 * player quits or restarts the stage.
 */
export const ECONOMY = {
  perClearedCell: 0.17,
  villagerTip: 7,
  snowdriftBust: 9,
  driftBankRatio: 0.3,
  stageBonusScale: 0.45,
} as const;
