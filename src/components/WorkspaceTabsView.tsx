import SnowBackdrop from './SnowBackdrop';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  Database,
  Gamepad2,
  Keyboard,
  Lock,
  MapPin,
  Maximize2,
  Monitor,
  Music,
  Paintbrush,
  Radio,
  RotateCcw,
  Sliders,
  Sparkles,
  Star,
  Truck,
  Volume2,
  VolumeX,
  Wrench,
  ZoomIn,
} from 'lucide-react';
import {
  CameraMode,
  ControlHandLayout,
  getExpansionTierForCoins,
  getUpgradeCost,
  GraphicsQuality,
  MAP_EXPANSION_TIERS,
  PAINT_OPTIONS,
  PaintId,
  RADIO_STATIONS,
  SHIFTS,
  SteeringMode,
  TouchControlMode,
  UPGRADE_SPECS,
  UpgradeKey,
  UpgradeLevels,
  VehicleId,
  VEHICLES,
  WHEEL_OPTIONS,
  WheelStyleId,
} from '../game/types';
import { StageWeatherIcon, UpgradePhoto, VehicleIllustration, WheelPhoto } from './Icons';
import { GarageFocusPart, VehiclePreviewCanvas } from './VehiclePreviewCanvas';

export type WorkspaceTabId = 'mods' | 'stages' | 'settings';
type GarageCategoryId = 'trucks' | 'wheels' | 'colors' | 'upgrades';

interface WorkspaceTabsViewProps {
  activeTab: WorkspaceTabId;
  onChangeTab: (tab: WorkspaceTabId) => void;
  onClose: () => void;

  // Economy & Garage
  coins: number;
  lifetimeCoins: number;
  upgrades: UpgradeLevels;
  ownedVehicles: VehicleId[];
  activeVehicle: VehicleId;
  ownedWheels: WheelStyleId[];
  activeWheel: WheelStyleId;
  ownedPaints: PaintId[];
  activePaint: PaintId;
  currentShiftIndex: number;
  unlockedStageMax: number;
  completedStages: number[];
  onBuyOrSelectVehicle: (vehicleId: VehicleId) => void;
  onBuyOrSelectWheel: (wheelId: WheelStyleId) => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectOrBuyPaint: (paintId: PaintId) => void;
  onSelectStage: (shiftIdx: number) => void;

  // Settings
  muted: boolean;
  volume: number;
  musicEnabled: boolean;
  musicVolume: number;
  radioStation: number;
  quality: GraphicsQuality;
  cameraZoom: number;
  cameraMode: CameraMode;
  touchMode: TouchControlMode;
  controlLayout: ControlHandLayout;
  steeringMode: SteeringMode;
  invertSteering: boolean;
  onToggleMute: () => void;
  onChangeVolume: (val: number) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (val: number) => void;
  onChangeRadioStation: (idx: number) => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onChangeZoom: (z: number) => void;
  onChangeCameraMode: (m: CameraMode) => void;
  onChangeTouchMode: (m: TouchControlMode) => void;
  onChangeControlLayout: (l: ControlHandLayout) => void;
  onChangeSteeringMode: (s: SteeringMode) => void;
  onToggleInvertSteering: () => void;
  onResetSave: () => void;
}

const SEGMENTS = 8;

const SegmentedStatBar: React.FC<{
  label: string;
  valueText: string;
  fillCount: number; // 1..8
}> = ({ label, valueText, fillCount }) => {
  const clamped = Math.max(1, Math.min(SEGMENTS, Math.round(fillCount)));
  return (
    <div className="space-y-1 min-w-0">
      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-display font-bold tracking-wider uppercase whitespace-nowrap">
        <span className="text-slate-200 truncate">{label}</span>
        <span className="font-mono-tabular text-amber-300 shrink-0">{valueText}</span>
      </div>
      <div className="grid grid-cols-8 gap-0.5 sm:gap-1">
        {Array.from({ length: SEGMENTS }).map((_, i) => {
          const filled = i < clamped;
          return (
            <div
              key={i}
              className={`h-2 sm:h-2.5 -skew-x-12 border ${
                filled
                  ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-200/70 shadow-[0_0_8px_rgba(245,158,11,0.45)]'
                  : 'bg-slate-800/80 border-white/10'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};

// Stage node coordinates in 1000x440 SVG viewBox along winding alpine road
const STAGE_NODE_COORDS: { x: number; y: number }[] = [
  { x: 115, y: 225 },
  { x: 270, y: 175 },
  { x: 430, y: 278 },
  { x: 595, y: 255 },
  { x: 750, y: 185 },
  { x: 890, y: 120 },
];

export const WorkspaceTabsView: React.FC<WorkspaceTabsViewProps> = ({
  activeTab,
  onChangeTab,
  onClose,
  coins,
  lifetimeCoins,
  upgrades,
  ownedVehicles,
  activeVehicle,
  ownedWheels,
  activeWheel,
  ownedPaints,
  activePaint,
  currentShiftIndex,
  unlockedStageMax,
  completedStages,
  onBuyOrSelectVehicle,
  onBuyOrSelectWheel,
  onBuyUpgrade,
  onSelectOrBuyPaint,
  onSelectStage,
  muted,
  volume,
  musicEnabled,
  musicVolume,
  radioStation,
  quality,
  cameraZoom,
  cameraMode,
  touchMode,
  controlLayout,
  steeringMode,
  invertSteering,
  onToggleMute,
  onChangeVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onChangeRadioStation,
  onChangeQuality,
  onChangeZoom,
  onChangeCameraMode,
  onChangeTouchMode,
  onChangeControlLayout,
  onChangeSteeringMode,
  onToggleInvertSteering,
  onResetSave,
}) => {
  const [garageCat, setGarageCat] = useState<GarageCategoryId>('trucks');
  const [previewVehicle, setPreviewVehicle] = useState<VehicleId>(activeVehicle);
  const [previewWheel, setPreviewWheel] = useState<WheelStyleId>(activeWheel);
  const [previewPaint, setPreviewPaint] = useState<PaintId>(activePaint);
  const [selectedUpgradeKey, setSelectedUpgradeKey] = useState<UpgradeKey>('blade');
  const [previewNextUpgrade, setPreviewNextUpgrade] = useState(false);
  const [focusPart, setFocusPart] = useState<GarageFocusPart>('overview');
  const [focusNonce, setFocusNonce] = useState(0);
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(currentShiftIndex);
  const [confirmReset, setConfirmReset] = useState(false);
  const [setTab, setSetTab] = useState<'controls' | 'audio' | 'graphics'>('controls');
  useEffect(() => {
    const sync = (el: HTMLInputElement) => {
      const min = Number(el.min || 0), max = Number(el.max || 100);
      el.style.setProperty('--fill', `${((Number(el.value) - min) / (max - min || 1)) * 100}%`);
    };
    const all = () => document.querySelectorAll<HTMLInputElement>('.settings-frame input[type="range"]').forEach(sync);
    all();
    const onInput = (e: Event) => { if ((e.target as HTMLElement)?.matches?.('.settings-frame input[type="range"]')) sync(e.target as HTMLInputElement); };
    document.addEventListener('input', onInput);
    return () => document.removeEventListener('input', onInput);
  });
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const focusCameraOn = (part: GarageFocusPart) => {
    setFocusPart(part);
    setFocusNonce((n) => n + 1);
  };

  useEffect(() => {
    setPreviewVehicle(activeVehicle);
  }, [activeVehicle]);

  useEffect(() => {
    setPreviewWheel(activeWheel);
  }, [activeWheel]);

  useEffect(() => {
    setPreviewPaint(activePaint);
  }, [activePaint]);

  useEffect(() => {
    setSelectedStageIdx(currentShiftIndex);
  }, [currentShiftIndex]);

  useEffect(() => {
    carouselRef.current?.scrollTo({ left: 0, behavior: 'auto' });
  }, [garageCat]);

  const effectivePreviewUpgrades: UpgradeLevels = useMemo(() => {
    if (garageCat !== 'upgrades' || !previewNextUpgrade) return upgrades;
    const spec = UPGRADE_SPECS.find((s) => s.key === selectedUpgradeKey);
    const maxLvl = spec?.maxLevel ?? 5;
    return {
      ...upgrades,
      [selectedUpgradeKey]: Math.min(maxLvl, upgrades[selectedUpgradeKey] + 1),
    };
  }, [upgrades, garageCat, previewNextUpgrade, selectedUpgradeKey]);

  const previewVehicleSpec = VEHICLES.find((v) => v.id === previewVehicle) ?? VEHICLES[0];
  const previewWheelSpec = WHEEL_OPTIONS.find((w) => w.id === previewWheel) ?? WHEEL_OPTIONS[0];
  const previewPaintOpt = PAINT_OPTIONS.find((p) => p.id === previewPaint) ?? PAINT_OPTIONS[0];
  const selectedUpgradeSpec = UPGRADE_SPECS.find((s) => s.key === selectedUpgradeKey) ?? UPGRADE_SPECS[0];
  const selectedUpgradeLevel = upgrades[selectedUpgradeSpec.key];
  const currentBorderTier = getExpansionTierForCoins(lifetimeCoins);

  const starsEarned = completedStages.length * 3;
  const starsTotal = SHIFTS.length * 3;

  const isPreviewModified =
    previewVehicle !== activeVehicle ||
    previewWheel !== activeWheel ||
    previewPaint !== activePaint ||
    (garageCat === 'upgrades' && previewNextUpgrade);

  const resetPreviewToEquipped = () => {
    setPreviewVehicle(activeVehicle);
    setPreviewWheel(activeWheel);
    setPreviewPaint(activePaint);
    setPreviewNextUpgrade(false);
    focusCameraOn('overview');
  };

  const statBlade = previewVehicleSpec.baseBladeWidth + (effectivePreviewUpgrades.blade - 1) * 0.65;
  const statTorque = previewVehicleSpec.torqueBonus + previewWheelSpec.torqueBonus;
  const statSpeedKmh = Math.round(
    (16.5 +
      previewVehicleSpec.speedBonus +
      previewWheelSpec.speedBonus +
      (effectivePreviewUpgrades.engine - 1) * 2.8) *
      2.1
  );
  const statGrip = previewVehicleSpec.driftGrip + previewWheelSpec.gripBonus + (effectivePreviewUpgrades.tires - 1) * 0.12;

  const engineSegments = Math.min(8, Math.max(2, Math.round((statTorque / 2.4) * 8)));
  const speedSegments = Math.min(8, Math.max(2, Math.round((statSpeedKmh / 68) * 8)));
  const bladeSegments = Math.min(8, Math.max(2, Math.round((statBlade / 8.0) * 8)));
  const gripSegments = Math.min(8, Math.max(2, Math.round((statGrip / 2.2) * 8)));

  // Primary Bottom-Right Garage CTA Logic
  const primaryCta = useMemo(() => {
    if (garageCat === 'trucks') {
      const owned = ownedVehicles.includes(previewVehicle);
      const equipped = activeVehicle === previewVehicle;
      const canAfford = coins >= previewVehicleSpec.cost;
      if (equipped) {
        return {
          label: 'EQUIPPED',
          disabled: true,
          tone: 'equipped' as const,
          onClick: () => {},
        };
      }
      if (owned) {
        return {
          label: 'EQUIP TRUCK',
          disabled: false,
          tone: 'amber' as const,
          onClick: () => onBuyOrSelectVehicle(previewVehicle),
        };
      }
      return {
        label: `BUY · $${previewVehicleSpec.cost.toLocaleString()}`,
        disabled: !canAfford,
        tone: canAfford ? ('amber' as const) : ('locked' as const),
        onClick: () => onBuyOrSelectVehicle(previewVehicle),
      };
    }
    if (garageCat === 'wheels') {
      const owned = ownedWheels.includes(previewWheel);
      const equipped = activeWheel === previewWheel;
      const canAfford = coins >= previewWheelSpec.cost;
      if (equipped) {
        return { label: 'EQUIPPED', disabled: true, tone: 'equipped' as const, onClick: () => {} };
      }
      if (owned) {
        return {
          label: 'EQUIP TIRES',
          disabled: false,
          tone: 'amber' as const,
          onClick: () => onBuyOrSelectWheel(previewWheel),
        };
      }
      return {
        label: `BUY · $${previewWheelSpec.cost}`,
        disabled: !canAfford,
        tone: canAfford ? ('amber' as const) : ('locked' as const),
        onClick: () => onBuyOrSelectWheel(previewWheel),
      };
    }
    if (garageCat === 'colors') {
      const owned = ownedPaints.includes(previewPaint);
      const equipped = activePaint === previewPaint;
      const canAfford = coins >= previewPaintOpt.cost;
      if (equipped) {
        return { label: 'EQUIPPED', disabled: true, tone: 'equipped' as const, onClick: () => {} };
      }
      if (owned) {
        return {
          label: 'APPLY PAINT',
          disabled: false,
          tone: 'amber' as const,
          onClick: () => onSelectOrBuyPaint(previewPaint),
        };
      }
      return {
        label: `BUY · $${previewPaintOpt.cost}`,
        disabled: !canAfford,
        tone: canAfford ? ('amber' as const) : ('locked' as const),
        onClick: () => onSelectOrBuyPaint(previewPaint),
      };
    }

    const spec = UPGRADE_SPECS.find((s) => s.key === selectedUpgradeKey) ?? UPGRADE_SPECS[0];
    const lvl = upgrades[spec.key];
    const isMax = lvl >= spec.maxLevel;
    const cost = getUpgradeCost(spec, lvl);
    const canAfford = coins >= cost;
    if (isMax) {
      return { label: 'MAX LEVEL', disabled: true, tone: 'equipped' as const, onClick: () => {} };
    }
    return {
      label: `UPGRADE · $${cost}`,
      disabled: !canAfford,
      tone: canAfford ? ('amber' as const) : ('locked' as const),
      onClick: () => {
        onBuyUpgrade(spec.key);
        setPreviewNextUpgrade(false);
        focusCameraOn(spec.key);
      },
    };
  }, [
    garageCat,
    ownedVehicles,
    previewVehicle,
    activeVehicle,
    coins,
    previewVehicleSpec,
    ownedWheels,
    previewWheel,
    activeWheel,
    previewWheelSpec,
    ownedPaints,
    previewPaint,
    activePaint,
    previewPaintOpt,
    selectedUpgradeKey,
    upgrades,
    onBuyOrSelectVehicle,
    onBuyOrSelectWheel,
    onSelectOrBuyPaint,
    onBuyUpgrade,
  ]);

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 210, behavior: 'smooth' });
  };

  const selectedStage = SHIFTS[selectedStageIdx] ?? SHIFTS[0];
  const selectedStageUnlocked = selectedStageIdx <= unlockedStageMax;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#08101c] pt-safe pb-safe">
      {/* Top Glass Workspace Header */}
      <header className="w-full border-b border-white/12 bg-slate-950/88 backdrop-blur-md shrink-0 px-safe">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 land:py-1! flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] rounded-xl glass-btn px-3.5 flex items-center gap-1.5 text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-xs font-display font-bold uppercase tracking-wider">Drive</span>
            </button>

            <div className="hidden lg:flex items-center gap-2 text-white font-display font-extrabold italic text-base tracking-wide uppercase">
              {activeTab === 'mods' ? (
                <>
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <span>GARAGE</span>
                </>
              ) : activeTab === 'stages' ? (
                <>
                  <MapPin className="w-4 h-4 text-amber-400" />
                  <span>LEVEL SELECT</span>
                </>
              ) : (
                <>
                  <Sliders className="w-4 h-4 text-sky-400" />
                  <span>SETTINGS</span>
                </>
              )}
            </div>
          </div>

          <nav
            aria-label="Garage and Settings Navigation"
            className="flex items-center gap-1.5"
          >
            {(
              [
                { id: 'mods', label: 'Garage', Icon: Wrench },
                { id: 'stages', label: 'Levels', Icon: MapPin },
                { id: 'settings', label: 'Settings', Icon: Sliders },
              ] as { id: WorkspaceTabId; label: string; Icon: typeof Wrench }[]
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`min-h-[38px] rounded-xl px-3.5 sm:px-4 flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                    active ? 'glass-btn-amber text-slate-950' : 'glass-btn text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="min-h-[36px] rounded-xl glass-card px-3 flex items-center gap-1.5 font-mono-tabular text-xs font-extrabold text-white">
              <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>${coins.toLocaleString()}</span>
            </div>
            <div className="hidden sm:flex min-h-[36px] rounded-xl glass-card px-3 items-center gap-1 font-mono-tabular text-xs font-bold text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
              <span>{starsEarned}/{starsTotal}</span>
            </div>
          </div>
        </div>
      </header>

      {/* TAB 1: GARAGE HANGAR SHOWROOM */}
      {activeTab === 'mods' && (
        <main className="flex-1 min-h-0 flex flex-col overflow-y-auto desk:overflow-hidden land:overflow-hidden no-scrollbar">
          {/* Responsive Stage + Floating Hangar Sidebars (md+ floating, mobile stacked cleanly without shrinking) */}
          <div className="relative shrink-0 desk:flex-1 desk:min-h-0 flex flex-col desk:block land:flex-1 land:min-h-0 land:grid land:grid-cols-[136px_minmax(0,1fr)_216px] land:grid-rows-1">
            {/* Dedicated 3D Hangar Viewport */}
            <div className="relative w-full h-[260px] sm:h-[310px] desk:h-full land:h-full! land:col-start-2 land:row-start-1 land:min-h-0 shrink-0 overflow-hidden bg-[#0a1220]">
              <VehiclePreviewCanvas
                vehicleId={previewVehicle}
                wheelStyle={previewWheel}
                paintId={previewPaint}
                bladeLevel={effectivePreviewUpgrades.blade}
                engineLevel={effectivePreviewUpgrades.engine}
                spreaderLevel={effectivePreviewUpgrades.spreader}
                tiresLevel={effectivePreviewUpgrades.tires}
                magnetLevel={effectivePreviewUpgrades.magnet}
                focusPart={focusPart}
                focusNonce={focusNonce}
              />

              {/* Top Rig Badge & 360 Reset Controls (centered cleanly between floating hangar rails) */}
              <div className="absolute top-3 left-3 right-3 desk:left-[168px] desk:right-[252px] lg:left-[188px] lg:right-[282px] z-10 flex items-start justify-between gap-2 pointer-events-none">
                <div className="min-w-0 max-w-full px-3.5 py-1.5 rounded-xl glass-panel">
                  <div className="font-display font-extrabold italic text-sm sm:text-base text-white leading-tight truncate">
                    {previewVehicleSpec.name}
                  </div>
                  <div className="text-[11px] text-amber-300 font-medium truncate">
                    {previewWheelSpec.name} · {previewPaintOpt.name}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
                  {focusPart !== 'overview' && (
                    <button
                      type="button"
                      onClick={() => focusCameraOn('overview')}
                      className="min-h-[36px] px-3 rounded-xl glass-btn text-[11px] font-bold text-sky-200 whitespace-nowrap cursor-pointer"
                    >
                      360° View
                    </button>
                  )}
                  {isPreviewModified && (
                    <button
                      type="button"
                      onClick={resetPreviewToEquipped}
                      className="min-h-[36px] px-3 rounded-xl glass-btn text-[11px] font-bold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Left Frosted Glass Category Rail (md+ Overlay, Stacked Strip on <md) */}
            <aside className="land:col-start-1 land:row-start-1 land:self-center land:p-0! land:pl-2 land:bg-transparent! land:border-0! desk:absolute desk:left-3 lg:left-4 desk:top-1/2 desk:-translate-y-1/2 desk:w-[144px] lg:w-[162px] desk:z-10 px-3 pt-2.5 pb-1.5 desk:p-0 bg-slate-950/90 desk:bg-transparent border-t desk:border-0 border-white/10 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-4 desk:grid-cols-1 land:grid-cols-1! land:gap-1.5! gap-2">
                {(
                  [
                    { id: 'trucks', label: 'TRUCKS', Icon: Truck, img: 'vehicles', focus: 'overview' as GarageFocusPart },
                    { id: 'upgrades', label: 'UPGRADES', Icon: Wrench, img: 'engine-upgrade', focus: selectedUpgradeKey },
                    { id: 'wheels', label: 'TIRES', Icon: Compass, img: 'snow-tires', focus: 'wheels' as GarageFocusPart },
                    { id: 'colors', label: 'COLORS', Icon: Paintbrush, img: 'snow-mode', focus: 'paint' as GarageFocusPart },
                  ] as {
                    id: GarageCategoryId;
                    label: string;
                    Icon: typeof Truck;
                    img: string;
                    focus: GarageFocusPart;
                  }[]
                ).map(({ id, label, img, focus }) => {
                  const active = garageCat === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setGarageCat(id);
                        setPreviewNextUpgrade(id === 'upgrades');
                        focusCameraOn(focus);
                      }}
                      className="tile cursor-pointer min-h-[44px] land:min-h-[40px]! px-2 land:ml-2 flex items-center justify-start gap-2 font-display font-extrabold text-xs tracking-wide text-white" data-active={active}
                    >
                      <img src={`${import.meta.env.BASE_URL}assets/branding/icons/${img}.png`} alt="" className="w-8 h-8 land:w-7 land:h-7 object-contain shrink-0" draggable={false} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Segmented Amber Stat Panel + Selected Part Readout + Glass CTA */}
            <aside className="land:col-start-3 land:row-start-1 land:self-center land:p-0! land:pr-2 land:max-h-full land:min-h-0 desk:absolute desk:right-3 lg:right-4 desk:top-1/2 desk:-translate-y-1/2 desk:w-[228px] lg:w-[254px] desk:max-h-[calc(100%-20px)] desk:overflow-y-auto no-scrollbar desk:z-10 px-3 pb-3 pt-1 desk:p-0 shrink-0">
              <div className="rounded-2xl panel-frame p-3 space-y-2.5 land:p-2! land:space-y-1.5!">
                <div className="grid grid-cols-2 desk:grid-cols-1 land:grid-cols-2! gap-x-3.5 gap-y-2 land:gap-x-2! land:gap-y-1!">
                  <SegmentedStatBar label="ENGINE" valueText={`${statTorque.toFixed(2)}x`} fillCount={engineSegments} />
                  <SegmentedStatBar label="SPEED" valueText={`${statSpeedKmh} km/h`} fillCount={speedSegments} />
                  <SegmentedStatBar label="BLADE" valueText={`${statBlade.toFixed(1)}m`} fillCount={bladeSegments} />
                  <SegmentedStatBar label="GRIP" valueText={`${statGrip.toFixed(2)}x`} fillCount={gripSegments} />
                </div>

                {/* Selected Item Context Readout */}
                <div className="pt-2 border-t border-white/12 space-y-1">
                  {garageCat === 'trucks' && (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-white truncate">{previewVehicleSpec.name}</span>
                        <span className="font-mono-tabular text-[11px] font-bold text-emerald-300 shrink-0">
                          {previewVehicleSpec.payoutMult.toFixed(2)}x Pay
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-1">
                        {previewVehicleSpec.tagline}
                      </p>
                    </>
                  )}
                  {garageCat === 'upgrades' && (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-white truncate">{selectedUpgradeSpec.name}</span>
                        <span className="font-mono-tabular text-[11px] font-bold text-amber-300 shrink-0">
                          Lv {selectedUpgradeLevel}/{selectedUpgradeSpec.maxLevel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug font-mono-tabular truncate">
                        {selectedUpgradeLevel >= selectedUpgradeSpec.maxLevel
                          ? `Maxed: ${selectedUpgradeSpec.effectLabel(selectedUpgradeLevel, previewVehicleSpec)}`
                          : `${selectedUpgradeSpec.effectLabel(selectedUpgradeLevel, previewVehicleSpec)} -> ${selectedUpgradeSpec.effectLabel(selectedUpgradeLevel + 1, previewVehicleSpec)}`}
                      </p>
                    </>
                  )}
                  {garageCat === 'wheels' && (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-white truncate">{previewWheelSpec.name}</span>
                        <span className="font-mono-tabular text-[11px] font-bold text-sky-300 shrink-0">
                          +{Math.round(previewWheelSpec.gripBonus * 100)}% Grip
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug font-mono-tabular truncate">
                        Torque +{Math.round(previewWheelSpec.torqueBonus * 100)}% · Speed +{previewWheelSpec.speedBonus.toFixed(1)}
                      </p>
                    </>
                  )}
                  {garageCat === 'colors' && (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded border border-white/40 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${previewPaintOpt.hex} 0%, ${previewPaintOpt.accentHex} 100%)`,
                          }}
                        />
                        <span className="font-display font-bold text-white truncate">{previewPaintOpt.name}</span>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-bold text-amber-300 shrink-0">
                        {ownedPaints.includes(previewPaint) ? 'Ready' : `$${previewPaintOpt.cost}`}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    disabled={primaryCta.disabled}
                    onClick={primaryCta.onClick}
                    className={`w-full min-h-[42px] land:min-h-[36px]! rounded-xl flex items-center justify-center gap-2 px-4 font-display font-black italic text-sm tracking-wider uppercase whitespace-nowrap ${
                      primaryCta.tone === 'amber'
                        ? 'btn-go text-white cursor-pointer'
                        : primaryCta.tone === 'equipped'
                          ? 'glass-btn-emerald text-emerald-200 cursor-default'
                          : 'bg-white/5 border border-white/12 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{primaryCta.label}</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {/* Bottom Horizontal Showroom Carousel (Glass Cards + 16:10 3D Framing) */}
          <div className="relative z-20 shrink-0 bg-slate-950/92 backdrop-blur-md border-t border-white/14 px-2 sm:px-5 py-2.5 land:py-1.5!">
            <div className="max-w-5xl mx-auto flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll Left"
                className="w-9 self-stretch rounded-xl glass-btn text-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div
                ref={carouselRef}
                className="flex-1 overflow-x-auto no-scrollbar py-0.5"
              >
                <div className="mx-auto flex items-stretch gap-2.5 w-max">
                  {garageCat === 'trucks' &&
                    VEHICLES.map((v) => {
                      const owned = ownedVehicles.includes(v.id);
                      const equipped = activeVehicle === v.id;
                      const selected = previewVehicle === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setPreviewVehicle(v.id);
                            focusCameraOn('overview');
                          }}
                          className={`w-[172px] sm:w-[196px] land:w-[150px]! shrink-0 p-2 land:p-1.5! land:gap-1! rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            selected
                              ? 'bg-amber-400/16 border-amber-300/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_20px_rgba(245,158,11,0.3)]'
                              : 'glass-card hover:border-white/35'
                          }`}
                        >
                          <div className="w-full aspect-[16/10] land:aspect-[16/6]! shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-inner">
                            <VehicleIllustration
                              vehicleId={v.id}
                              colorHex={previewPaintOpt.hex}
                              paintId={previewPaint}
                              wheelStyle={previewWheel}
                              compact
                            />
                          </div>
                          <div className="space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1.5 min-h-[18px]">
                              <span className="font-display font-bold text-xs text-white truncate">
                                {v.name}
                              </span>
                              {equipped ? (
                                <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                              ) : owned ? (
                                <span className="text-[10px] font-display font-bold text-sky-300 uppercase shrink-0">
                                  OWNED
                                </span>
                              ) : (
                                <span className="font-mono-tabular text-[11px] font-bold text-amber-300 shrink-0">
                                  ${v.cost}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                              <span>{v.baseBladeWidth.toFixed(1)}m blade</span>
                              <span className="text-emerald-300 font-semibold">{v.payoutMult.toFixed(2)}x pay</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}

                  {garageCat === 'upgrades' &&
                    UPGRADE_SPECS.map((spec) => {
                      const lvl = upgrades[spec.key];
                      const isMax = lvl >= spec.maxLevel;
                      const cost = getUpgradeCost(spec, lvl);
                      const selected = selectedUpgradeKey === spec.key;
                      return (
                        <button
                          key={spec.key}
                          type="button"
                          onClick={() => {
                            setSelectedUpgradeKey(spec.key);
                            setPreviewNextUpgrade(true);
                            focusCameraOn(spec.key);
                          }}
                          className={`w-[172px] sm:w-[196px] land:w-[150px]! shrink-0 p-2 land:p-1.5! land:gap-1! rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            selected
                              ? 'bg-amber-400/16 border-amber-300/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_20px_rgba(245,158,11,0.3)]'
                              : 'glass-card hover:border-white/35'
                          }`}
                        >
                          <div className="w-full aspect-[16/10] land:aspect-[16/6]! shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-inner">
                            <UpgradePhoto upgradeKey={spec.key} title={spec.name} />
                          </div>
                          <div className="space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1.5 min-h-[18px]">
                              <span className="font-display font-bold text-xs text-white truncate">
                                {spec.name}
                              </span>
                              <span className="font-mono-tabular text-[10px] font-bold text-amber-300 shrink-0 whitespace-nowrap">
                                {isMax ? 'MAX' : `$${cost}`}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                              <span>Lv {lvl}/{spec.maxLevel}</span>
                              <span className="text-sky-300 truncate">{spec.effectLabel(lvl, previewVehicleSpec)}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}

                  {garageCat === 'wheels' &&
                    WHEEL_OPTIONS.map((w) => {
                      const owned = ownedWheels.includes(w.id);
                      const equipped = activeWheel === w.id;
                      const selected = previewWheel === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => {
                            setPreviewWheel(w.id);
                            focusCameraOn('wheels');
                          }}
                          className={`w-[172px] sm:w-[196px] land:w-[150px]! shrink-0 p-2 land:p-1.5! land:gap-1! rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            selected
                              ? 'bg-amber-400/16 border-amber-300/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_20px_rgba(245,158,11,0.3)]'
                              : 'glass-card hover:border-white/35'
                          }`}
                        >
                          <div className="w-full aspect-[16/10] land:aspect-[16/6]! shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-inner">
                            <WheelPhoto wheelId={w.id} title={w.name} />
                          </div>
                          <div className="space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1.5 min-h-[18px]">
                              <span className="font-display font-bold text-xs text-white truncate">
                                {w.name}
                              </span>
                              {equipped ? (
                                <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                              ) : owned ? (
                                <span className="text-[10px] font-display font-bold text-sky-300 uppercase shrink-0">
                                  OWNED
                                </span>
                              ) : (
                                <span className="font-mono-tabular text-[11px] font-bold text-amber-300 shrink-0">
                                  ${w.cost}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                              <span>+{Math.round(w.gripBonus * 100)}% grip</span>
                              <span className="text-sky-300">+{Math.round(w.torqueBonus * 100)}% trq</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}

                  {garageCat === 'colors' &&
                    PAINT_OPTIONS.map((p) => {
                      const owned = ownedPaints.includes(p.id);
                      const equipped = activePaint === p.id;
                      const selected = previewPaint === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPreviewPaint(p.id);
                            focusCameraOn('paint');
                          }}
                          className={`w-[172px] sm:w-[196px] land:w-[150px]! shrink-0 p-2 land:p-1.5! land:gap-1! rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            selected
                              ? 'bg-amber-400/16 border-amber-300/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_20px_rgba(245,158,11,0.3)]'
                              : 'glass-card hover:border-white/35'
                          }`}
                        >
                          <div
                            className="w-full aspect-[16/10] land:aspect-[16/6]! shrink-0 rounded-xl border border-white/25 relative overflow-hidden"
                            style={{
                              background: `linear-gradient(135deg, ${p.hex} 0%, ${p.accentHex} 100%)`,
                            }}
                          >
                            <div
                              className="absolute inset-0 opacity-35 pointer-events-none"
                              style={{
                                background:
                                  'linear-gradient(125deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.28) 100%)',
                              }}
                            />
                          </div>
                          <div className="space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1.5 min-h-[18px]">
                              <span className="font-display font-bold text-xs text-white truncate">
                                {p.name}
                              </span>
                              {equipped ? (
                                <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                              ) : owned ? (
                                <span className="text-[10px] font-display font-bold text-sky-300 uppercase shrink-0">
                                  OWNED
                                </span>
                              ) : (
                                <span className="font-mono-tabular text-[11px] font-bold text-amber-300 shrink-0">
                                  ${p.cost}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">
                              Cab &amp; plow finish
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll Right"
                className="w-9 self-stretch rounded-xl glass-btn text-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </main>
      )}

      {/* TAB 2: SCENIC ALPINE LEVEL SELECT MAP (Panel 4 Showcase Layout) */}
      {activeTab === 'stages' && (
        <main className="flex-1 min-h-0 overflow-y-auto land:overflow-hidden no-scrollbar flex flex-col justify-between p-3 sm:p-5 land:p-2! gap-4 land:gap-2! max-w-6xl mx-auto w-full">
          {/* Winding Scenic Alpine Mountain Highway Map */}
          <div className="relative rounded-2xl border border-white/15 bg-gradient-to-b from-[#13263e] via-[#1c3554] to-[#0e1b2d] overflow-hidden shadow-2xl min-h-[300px] sm:min-h-[360px] land:min-h-0! land:flex-1 flex flex-col justify-between">
            {/* Illustrated Alpine Peaks, Frozen Lake, Pine Forests & Winding Road SVG */}
            <svg
              viewBox="0 0 1000 440"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="alpineSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1b3352" />
                  <stop offset="55%" stopColor="#4f7aa6" />
                  <stop offset="100%" stopColor="#c7ddf0" />
                </linearGradient>
                <linearGradient id="frozenLake" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1f4c73" />
                  <stop offset="50%" stopColor="#326c9a" />
                  <stop offset="100%" stopColor="#1c4061" />
                </linearGradient>
                <linearGradient id="snowSlope" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f1f7fd" />
                  <stop offset="100%" stopColor="#9ab8d4" />
                </linearGradient>
              </defs>

              <rect width="1000" height="440" fill="url(#alpineSky)" />

              {/* Distant Alpine Mountain Range */}
              <polygon points="-20,210 110,70 230,185 370,45 500,175 640,38 780,160 915,48 1040,175 1040,260 -20,260" fill="#dbeafe" opacity="0.88" />
              <polygon points="110,70 140,115 95,125" fill="#7fa2c7" opacity="0.55" />
              <polygon points="370,45 415,108 352,120" fill="#7fa2c7" opacity="0.55" />
              <polygon points="640,38 690,104 615,112" fill="#7fa2c7" opacity="0.55" />
              <polygon points="915,48 960,115 885,124" fill="#7fa2c7" opacity="0.55" />

              {/* Mid-ground Snowy Valley & Frozen Alpine Lake */}
              <path d="M0 190 Q240 148 480 205 T1000 185 L1000 440 L0 440 Z" fill="url(#snowSlope)" />
              <ellipse cx="485" cy="275" rx="225" ry="72" fill="url(#frozenLake)" opacity="0.86" />
              <path d="M510 342 Q615 322 710 345 L702 360 Q610 340 518 356 Z" fill="#475569" />

              {/* Stylized Alpine Pine Clusters */}
              {[
                [55, 165], [85, 290], [185, 340], [225, 145], [340, 128],
                [355, 355], [530, 140], [670, 350], [725, 130], [835, 295], [945, 235],
              ].map(([tx, ty], i) => (
                <g key={i} transform={`translate(${tx}, ${ty})`} opacity="0.88">
                  <polygon points="0,-28 -14,0 14,0" fill="#1e3a2f" />
                  <polygon points="0,-18 -17,12 17,12" fill="#173026" />
                </g>
              ))}

              {/* Winding Alpine Snowplow Highway */}
              <path
                d="M 45 250 C 125 225, 200 170, 270 175 C 345 182, 375 275, 430 278 C 495 282, 540 265, 595 255 C 665 242, 700 195, 750 185 C 815 172, 845 135, 920 112"
                fill="none"
                stroke="#0f172a"
                strokeWidth="22"
                strokeLinecap="round"
                opacity="0.72"
              />
              <path
                d="M 45 250 C 125 225, 200 170, 270 175 C 345 182, 375 275, 430 278 C 495 282, 540 265, 595 255 C 665 242, 700 195, 750 185 C 815 172, 845 135, 920 112"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="3"
                strokeDasharray="10 10"
                strokeLinecap="round"
                opacity="0.92"
              />
            </svg>

            {/* Top Overlay Strip inside Map */}
            <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-slate-950/75 to-transparent">
              <div className="flex items-center gap-2 text-white font-display font-extrabold italic text-sm sm:text-base uppercase tracking-wider">
                <MapPin className="w-4 h-4 text-amber-400" />
                <span>Alpine Valley Route</span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-amber-300 bg-slate-950/80 border border-amber-400/35 px-2.5 py-1 rounded-md">
                ★ {starsEarned}/{starsTotal} Stars
              </span>
            </div>

            {/* Interactive Stage Nodes Overlaid Along the Winding Highway */}
            <div className="relative z-10 flex-1 min-h-[210px] land:min-h-0!">
              {SHIFTS.map((st, idx) => {
                const pos = STAGE_NODE_COORDS[idx] ?? { x: 120 + idx * 140, y: 200 };
                const unlocked = idx <= unlockedStageMax;
                const completed = completedStages.includes(idx);
                const selected = idx === selectedStageIdx;

                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setSelectedStageIdx(idx)}
                    style={{
                      left: `${(pos.x / 1000) * 100}%`,
                      top: `${(pos.y / 440) * 100}%`,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 transition-transform ${
                      unlocked ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed opacity-75'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full border-2 flex items-center justify-center font-display font-black text-base sm:text-lg shadow-xl transition-all ${
                        selected
                          ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-white text-slate-950 scale-110 shadow-[0_0_24px_rgba(245,158,11,0.85)]'
                          : unlocked
                            ? 'bg-slate-950/90 border-amber-400/70 text-white'
                            : 'bg-slate-950/92 border-slate-500/50 text-slate-400'
                      }`}
                    >
                      {unlocked ? st.id : <Lock className="w-4 h-4" />}
                    </div>

                    {/* 3 Gold Stars */}
                    <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/10">
                      {[0, 1, 2].map((starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                            completed
                              ? 'text-amber-400 fill-amber-400'
                              : unlocked
                                ? 'text-amber-400/35'
                                : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>

                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-slate-950/92 text-[10px] font-bold text-slate-100 whitespace-nowrap shadow">
                      {st.mapName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Map Action Bar: <- BACK | Selected Info | DEPLOY >> */}
            <div className="relative z-10 px-3 sm:px-4 py-3 land:py-1.5! bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] land:min-h-[36px]! rounded-xl glass-btn px-4 flex items-center gap-1.5 font-display font-bold text-xs uppercase text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
                <span>BACK</span>
              </button>

              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl glass-card">
                <StageWeatherIcon stageId={selectedStage.id} />
                <div className="min-w-0">
                  <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                    #{selectedStage.id} · {selectedStage.title}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-300">
                    {selectedStage.mapName} · Goal {selectedStage.targetPercent}% ·{' '}
                    <span className="text-emerald-300 font-bold">+${selectedStage.bonusReward}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedStageUnlocked}
                onClick={() => onSelectStage(selectedStageIdx)}
                className={`min-h-[44px] land:min-h-[36px]! rounded-xl px-6 flex items-center gap-1.5 font-display font-black italic text-sm uppercase tracking-wider ${
                  selectedStageUnlocked
                    ? 'glass-cta text-white cursor-pointer'
                    : 'bg-white/5 border border-white/10 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>{selectedStageIdx === currentShiftIndex ? 'RESUME >>' : 'DEPLOY >>'}</span>
              </button>
            </div>
          </div>

          {/* Map Expansion Tiers Strip (Shows Coin-Unlocked Map Border Growth) */}
          <div className="glass-card rounded-2xl p-3.5 sm:p-4 land:p-1.5! space-y-2.5 land:space-y-1! shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 land:hidden">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-sky-300 shrink-0" />
                <h2 className="font-display font-bold text-xs sm:text-sm text-white uppercase tracking-wider">
                  Map Expansion · Tier {currentBorderTier.tier}/5
                </h2>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-emerald-300">
                ${lifetimeCoins.toLocaleString()} Total Earned
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 land:grid-cols-5! gap-2 land:gap-1!">
              {MAP_EXPANSION_TIERS.map((tier) => {
                const unlocked = lifetimeCoins >= tier.minCoins;
                const active = currentBorderTier.tier === tier.tier;
                return (
                  <div
                    key={tier.tier}
                    className={`p-2.5 land:p-1! rounded-xl border flex flex-col justify-between gap-0.5 ${
                      active
                        ? 'bg-amber-400/18 border-amber-300/70'
                        : unlocked
                          ? 'bg-emerald-400/10 border-emerald-300/35'
                          : 'bg-white/5 border-white/10 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-white truncate">
                        T{tier.tier} · {tier.name}
                      </span>
                      {unlocked ? (
                        <Check className="w-3 h-3 text-emerald-300 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                      <span>±{tier.boundX}×{tier.boundZ}m</span>
                      <span className={unlocked ? 'text-emerald-300' : 'text-amber-300'}>
                        ${tier.minCoins}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      )}

      {/* TAB 3: SETTINGS */}
      {activeTab === 'settings' && (
        <main className="flex-1 min-h-0 overflow-hidden px-2 pb-2 pt-1 desk:px-4 desk:pb-4">
          <div className="settings-frame relative mx-auto w-full max-w-5xl h-full flex flex-col">
            <SnowBackdrop />
            <div className="settings-head shrink-0 relative z-10">
              <img src={`${import.meta.env.BASE_URL}assets/branding/icons/settings.png`} alt="" className="w-9 h-9 land:w-8 land:h-8 object-contain" draggable={false} />
              <span className="font-display font-black italic text-xl land:text-lg tracking-wide text-white">SETTINGS</span>
            </div>
            <div className="flex-1 min-h-0 flex gap-2.5 land:gap-2 px-3 sm:px-4 pt-2.5 pb-2 relative z-10">
              <nav className="shrink-0 w-[112px] sm:w-[150px] flex flex-col gap-2 land:gap-1.5" aria-label="Settings sections">
                {([['controls','Controls','start'],['audio','Audio','radio'],['graphics','Graphics','camera']] as const).map(([id,label,ic]) => (
                  <button key={id} type="button" onClick={() => setSetTab(id)} aria-pressed={setTab===id}
                    className="tile cursor-pointer min-h-[44px] land:min-h-[40px]! px-2 flex items-center gap-2 font-display font-extrabold text-xs text-white"
                    data-active={setTab===id}>
                    <img src={`${import.meta.env.BASE_URL}assets/branding/icons/${ic}.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
              <div className="flex-1 min-w-0 overflow-y-auto no-scrollbar">
          <div className="space-y-3 land:space-y-2!">
            <div className="grid grid-cols-1 lg:grid-cols-2 land:grid-cols-2! gap-4 land:gap-2! items-stretch">
              <div className={`${setTab==='controls'?'':'hidden'} p-4 sm:p-5 rounded-2xl glass-card flex flex-col justify-between gap-4`}>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                    <img src={`${import.meta.env.BASE_URL}assets/branding/icons/settings.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                    <span>Touch Controls</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'joystick', label: 'Wheel' },
                        { id: 'buttons', label: 'Pedals' },
                        { id: 'off', label: 'Off' },
                      ] as { id: TouchControlMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTouchMode(opt.id)}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                          touchMode === opt.id
                            ? 'opt-on'
                            : 'opt-off'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-3.5 border-t border-white/10">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                    <img src={`${import.meta.env.BASE_URL}assets/branding/icons/start.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                    <span>Hand Layout</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onChangeControlLayout('left-steer')}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        controlLayout === 'left-steer'
                          ? 'opt-on'
                          : 'opt-off'
                      }`}
                    >
                      Left Steer
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeControlLayout('right-steer')}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        controlLayout === 'right-steer'
                          ? 'opt-on'
                          : 'opt-off'
                      }`}
                    >
                      Right Steer
                    </button>
                  </div>
                </div>
              </div>

              <div className={`${setTab==='controls'?'':'hidden'} p-4 sm:p-5 rounded-2xl glass-card flex flex-col justify-between gap-4`}>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                    <img src={`${import.meta.env.BASE_URL}assets/branding/icons/map.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                    <span>Steering Mode</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onChangeSteeringMode('camera')}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        steeringMode === 'camera'
                          ? 'opt-on'
                          : 'opt-off'
                      }`}
                    >
                      360° Smart
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeSteeringMode('vehicle')}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        steeringMode === 'vehicle'
                          ? 'opt-on'
                          : 'opt-off'
                      }`}
                    >
                      Classic Cab
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-white/10">
                  <span className="text-sm font-bold text-white">Invert Steering</span>
                  <button
                    type="button"
                    onClick={onToggleInvertSteering}
                    className={`min-h-[40px] min-w-[92px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                      invertSteering
                        ? 'opt-on'
                        : 'opt-off'
                    }`}
                  >
                    {invertSteering ? 'Inverted' : 'Normal'}
                  </button>
                </div>
              </div>

              <div className={`${setTab==='audio'?'':'hidden'} land:col-span-2! p-4 sm:p-5 rounded-2xl glass-card flex flex-col justify-between gap-4`}>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                      {muted ? (
                        <VolumeX className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
                      )}
                      <span>Master Audio</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={`min-h-[38px] min-w-[82px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                        muted
                          ? 'opt-off'
                          : 'opt-on'
                      }`}
                    >
                      {muted ? 'Muted' : 'On'}
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (muted && v > 0) onToggleMute();
                        onChangeVolume(v);
                      }}
                      aria-label="Master Volume"
                      className="flex-1 accent-amber-400 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-xs font-bold text-white w-11 text-right">
                      {muted ? 'Mute' : `${volume}%`}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3.5 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                      <img src={`${import.meta.env.BASE_URL}assets/branding/icons/radio.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                      <span>Music</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleMusic}
                      className={`min-h-[38px] min-w-[82px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                        musicEnabled && !muted
                          ? 'bg-emerald-400/25 border border-emerald-300/50 text-emerald-200'
                          : 'opt-off'
                      }`}
                    >
                      {musicEnabled ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={musicEnabled ? musicVolume : 0}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!musicEnabled && v > 0) onToggleMusic();
                        onChangeMusicVolume(v);
                      }}
                      aria-label="Music Volume"
                      className="flex-1 accent-amber-400 cursor-pointer"
                    />
                    <span className="font-mono-tabular text-xs font-bold text-white w-11 text-right">
                      {musicEnabled ? `${musicVolume}%` : 'Off'}
                    </span>
                  </div>

                  <div className="pt-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-2">
                      <Radio className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>FM Radio Station</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {RADIO_STATIONS.map((st, idx) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onChangeRadioStation(idx)}
                          className={`px-2.5 py-2 rounded-xl text-left border cursor-pointer ${
                            radioStation === idx
                              ? 'opt-on'
                              : 'opt-off'
                          }`}
                        >
                          <div className="text-[11px] font-bold truncate">{st.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{st.genre}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className={`${setTab==='graphics'?'':'hidden'} land:col-span-2! p-4 sm:p-5 rounded-2xl glass-card flex flex-col justify-between gap-4`}>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold text-white">
                    <img src={`${import.meta.env.BASE_URL}assets/branding/icons/camera.png`} alt="" className="w-7 h-7 object-contain shrink-0" draggable={false} />
                    <span>Graphics</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'high', label: 'High' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'eco', label: 'Eco' },
                      ] as { id: GraphicsQuality; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeQuality(opt.id)}
                        className={`min-h-[40px] px-2 rounded-xl text-xs font-bold cursor-pointer ${
                          quality === opt.id
                            ? 'opt-on'
                            : 'opt-off'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                    <Camera className="w-4 h-4 text-sky-300" />
                    <span>Camera View</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'chase', label: 'Chase 3D' },
                        { id: 'cab', label: 'Cockpit' },
                        { id: 'iso', label: 'Overview' },
                      ] as { id: CameraMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeCameraMode(opt.id)}
                        className={`min-h-[38px] px-2 rounded-xl text-xs font-bold cursor-pointer ${
                          cameraMode === opt.id
                            ? 'opt-on'
                            : 'opt-off'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-slate-300 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <ZoomIn className="w-3.5 h-3.5 text-emerald-300" />
                      Zoom
                    </span>
                    <span className="font-mono-tabular text-xs">
                      {Math.round(cameraZoom * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={140}
                    value={Math.round(cameraZoom * 100)}
                    onChange={(e) => onChangeZoom(Number(e.target.value) / 100)}
                    aria-label="Camera Distance"
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Database className="w-4 h-4 text-rose-300 shrink-0" />
                    Save Data
                  </span>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-200 text-xs font-bold cursor-pointer"
                    >
                      Reset
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetSave();
                          setConfirmReset(false);
                        }}
                        className="min-h-[38px] px-3.5 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[38px] px-3 rounded-xl bg-white/10 text-slate-200 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

              </div>
            </div>

            <div className={`${setTab==='controls'?'':'hidden'} p-4 rounded-2xl glass-card flex flex-wrap items-center justify-between gap-3 text-xs`}>
              <span className="inline-flex items-center gap-1.5 font-display font-bold text-white">
                <Keyboard className="w-4 h-4 text-amber-300" />
                Controls
              </span>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-slate-300">
                <span><strong className="text-amber-300">WASD</strong> Drive</span>
                <span><strong className="text-amber-300">Space</strong> Drift</span>
                <span><strong className="text-amber-300">Shift</strong> Nitro</span>
                <span><strong className="text-amber-300">V</strong> Camera</span>
                <span><strong className="text-amber-300">N</strong> Radio</span>
                <span><strong className="text-amber-300">B</strong> Horn</span>
                <span><strong className="text-amber-300">R</strong> Reset</span>
                <span><strong className="text-amber-300">Tab</strong> Garage</span>
              </div>
            </div>
          </div>
          </div>
          </div>
          </div>
        </main>
      )}
    </div>
  );
};
