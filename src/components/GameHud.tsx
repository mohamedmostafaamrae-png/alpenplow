import React, { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Clock,
  Coins,
  Gamepad2,
  Maximize2,
  Pause,
  Radio,
  RotateCcw,
  Settings,
  Snowflake,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CameraMode, HudSnapshot, ShiftConfig } from '../game/types';
import { AnalogSpeedometer } from './AnalogSpeedometer';
import { Minimap } from './Minimap';

interface GameHudProps {
  shift: ShiftConfig;
  coins: number;
  hud: HudSnapshot;
  muted: boolean;
  musicEnabled: boolean;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetTruck: () => void;
  onCycleCameraMode: () => void;
  onCycleRadioStation: () => void;
  renderSnowLayer?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
}

const CAMERA_SHORT_LABELS: Record<CameraMode, string> = {
  chase: 'Chase',
  cab: 'Cockpit',
  iso: 'Overview',
};

export const GameHud: React.FC<GameHudProps> = ({
  shift,
  coins,
  hud,
  muted,
  musicEnabled,
  showTouchControls,
  onToggleTouchControls,
  onOpenShop,
  onOpenSettings,
  onPause,
  onToggleMute,
  onResetTruck,
  onCycleCameraMode,
  onCycleRadioStation,
  renderSnowLayer,
}) => {
  const [menuExpanded, setMenuExpanded] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 || window.innerHeight < 480 : false
  );

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 640 || window.innerHeight < 480);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const progressRatio = Math.min(1, Math.max(0, hud.clearedPercent / Math.max(1, hud.targetPercent)));
  const mins = Math.floor(hud.shiftTimeSeconds / 60);
  const secs = Math.floor(hud.shiftTimeSeconds % 60);
  const timeText = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between [--edge:0.5rem] desk:[--edge:0.75rem] pt-safe pb-safe px-safe">
      {/* Top Row: Fixed Left Action/Telemetry Strip + Minimap | Fixed Right Collapsible Dock */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Showcase-Inspired Quick Chips + Fixed GTA 6 Minimap */}
        <div className="flex flex-col items-start gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap max-w-[74vw]">
            <button
              type="button"
              onClick={onPause}
              title="Pause (Esc)"
              aria-label="Pause Game"
              className="pointer-events-auto h-9 w-9 sm:h-10 sm:w-10 rounded-xl glass-hud hover:border-amber-400/60 flex items-center justify-center text-white cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCycleCameraMode}
              title="Switch Camera (V)"
              aria-label="Switch Camera"
              className="pointer-events-auto h-9 sm:h-10 px-2.5 rounded-xl glass-hud hover:border-sky-300/60 flex items-center gap-1.5 text-sky-200 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="hidden sm:inline font-display font-bold text-[11px] uppercase tracking-wider">
                {CAMERA_SHORT_LABELS[hud.cameraMode]}
              </span>
            </button>

            {/* Telemetry Chip: Timer · Snow% / Target% · Coins · Zone Tier */}
            <div className="glass-hud rounded-xl px-2.5 py-1.5 flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-xs font-mono-tabular whitespace-nowrap">
              <span className="hidden sm:inline-flex items-center gap-1 text-slate-200">
                <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                {timeText}
              </span>

              <span className="inline-flex items-center gap-1 font-bold text-white">
                <Snowflake
                  className={`w-3.5 h-3.5 shrink-0 ${
                    progressRatio >= 0.85 ? 'text-emerald-300' : 'text-sky-300'
                  }`}
                />
                <span>{Math.round(hud.clearedPercent)}%</span>
                <span className="text-slate-300">/</span>
                <span className="text-amber-300">{hud.targetPercent}%</span>
              </span>

              <span
                title="Paid out when the stage is completed"
                className="inline-flex items-center gap-1 font-bold text-amber-300"
              >
                <Coins className="w-3.5 h-3.5 shrink-0" />
                +${coins.toLocaleString()}
              </span>

              <span className="hidden md:inline-flex items-center gap-0.5 text-[10px] font-semibold text-sky-300">
                <Maximize2 className="w-3 h-3 shrink-0" />
                {shift.id}·T{hud.expansionTier}
              </span>
            </div>
          </div>

          {/* Minimap — ALWAYS fixed at Top-Left in every control state */}
          <Minimap hud={hud} renderSnowLayer={renderSnowLayer} compact={isCompactViewport} />
        </div>

        {/* Top-Right: Collapsible Quick-Action Dock */}
        <div className="pointer-events-auto relative flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 glass-hud rounded-xl p-0.5">
            <button
              type="button"
              onClick={onOpenShop}
              title="Garage (Tab)"
              className="h-9 sm:h-10 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg glass-btn-amber text-slate-950 text-[11px] sm:text-xs font-display font-extrabold uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>Garage</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuExpanded((prev) => !prev)}
              aria-expanded={menuExpanded}
              aria-label={menuExpanded ? 'Collapse Quick Menu' : 'Expand Quick Menu'}
              title={menuExpanded ? 'Fold Menu' : 'More Actions'}
              className={`h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                menuExpanded ? 'bg-sky-400/25 text-sky-200' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  menuExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Foldable Drawer (Opens smoothly underneath without blocking center canvas or minimap) */}
          {menuExpanded && (
            <div className="glass-hud rounded-2xl p-1.5 grid grid-cols-2 gap-1 w-[176px] sm:w-[196px] shadow-2xl">
              <button
                type="button"
                onClick={onCycleCameraMode}
                title="Switch Camera (V)"
                className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-sky-200 hover:bg-white/12 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>{CAMERA_SHORT_LABELS[hud.cameraMode]}</span>
              </button>

              <button
                type="button"
                onClick={onCycleRadioStation}
                title={`Radio: ${hud.radioTitle} (N)`}
                className={`min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 hover:bg-white/12 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  musicEnabled && !muted ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                <Radio className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="truncate">Radio</span>
              </button>

              <button
                type="button"
                onClick={onToggleTouchControls}
                title="Toggle Touch Controls"
                className={`min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  showTouchControls
                    ? 'bg-sky-400/20 text-sky-200'
                    : 'text-slate-200 hover:bg-white/12'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                <span>Controls</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title="Mute (M)"
                className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-slate-200 hover:bg-white/12 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                )}
                <span>{muted ? 'Muted' : 'Sound'}</span>
              </button>

              <button
                type="button"
                onClick={onResetTruck}
                title="Reset Rig (R)"
                className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-slate-200 hover:bg-white/12 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuExpanded(false);
                  onOpenSettings();
                }}
                title="Settings"
                className="min-h-[38px] px-2.5 rounded-xl flex items-center gap-1.5 text-slate-200 hover:bg-white/12 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Settings</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Floating Drift Combo & Event Alert Banner anchored above fixed speedometer */}
      <div className="fixed bottom-[88px] sm:bottom-[120px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 pointer-events-none w-max max-w-[84vw]">
        {(hud.isDrifting || hud.driftPointsPending > 0) && (
          <div className="px-3.5 py-1 rounded-full bg-slate-950/80 border border-amber-300/45 text-center">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-display font-extrabold text-sm sm:text-base text-amber-300 tabular-nums">
                x{hud.driftCombo} DRIFT
              </span>
              <span className="font-mono-tabular text-xs font-bold text-white">
                +{hud.driftPointsPending}
              </span>
            </div>
            <div className="w-24 h-1 rounded-full bg-slate-800 overflow-hidden mt-0.5 mx-auto">
              <div
                className="h-full bg-amber-400 origin-left"
                style={{ transform: `scaleX(${hud.driftTimerRatio})` }}
              />
            </div>
          </div>
        )}

        {hud.bannerText && (
          <div
            className={`px-3 py-1 rounded-full bg-slate-950/85 border text-[11px] sm:text-xs font-semibold text-center ${
              hud.bannerText.includes('-$')
                ? 'border-rose-400/60 text-rose-200'
                : 'border-sky-300/35 text-amber-200'
            }`}
          >
            {hud.bannerText}
          </div>
        )}
      </div>

      {/* Speedometer — ALWAYS fixed at Bottom-Center across all control modes */}
      <div className="fixed left-1/2 -translate-x-1/2 bottom-2 sm:bottom-3.5 z-10 pointer-events-none pb-safe land:scale-[0.7] land:origin-bottom">
        <AnalogSpeedometer
          speedKmh={hud.speedKmh}
          rpmRatio={hud.rpmRatio}
          gearLabel={hud.gearLabel}
          boostCharge={hud.boostCharge}
          boostActive={hud.boostActive}
          isDrifting={hud.isDrifting}
          snowLoadRatio={hud.snowLoadRatio}
        />
      </div>
    </div>
  );
};
