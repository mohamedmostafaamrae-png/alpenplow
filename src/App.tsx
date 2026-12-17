import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { MobileControls } from './components/MobileControls';
import { PauseModal, ShiftCompleteModal } from './components/Overlays';
import { menuMusic } from './game/menuMusic';
import { TitleScreen } from './components/TitleScreen';
import { WorkspaceTabId, WorkspaceTabsView } from './components/WorkspaceTabsView';
import { GameEngine, TouchInputState } from './game/GameEngine';
import {
  CameraMode,
  ControlHandLayout,
  GamePhase,
  getUpgradeCost,
  GraphicsQuality,
  HudSnapshot,
  MAP_EXPANSION_TIERS,
  PAINT_OPTIONS,
  PaintId,
  RADIO_STATIONS,
  SaveData,
  ShiftConfig,
  SHIFTS,
  SteeringMode,
  TouchControlMode,
  UPGRADE_SPECS,
  UpgradeKey,
  VehicleId,
  VEHICLES,
  WHEEL_OPTIONS,
  WheelStyleId,
} from './game/types';

const STORAGE_KEY = 'alpenplow_save_v2';

const DEFAULT_SAVE: SaveData = {
  coins: 0,
  lifetimeCoins: 0,
  upgrades: {
    blade: 1,
    engine: 1,
    tires: 1,
    spreader: 1,
    magnet: 1,
  },
  ownedVehicles: ['pickup'],
  activeVehicle: 'pickup',
  ownedWheels: ['standard'],
  activeWheel: 'standard',
  ownedPaints: ['rescue'],
  activePaint: 'rescue',
  shiftIndex: 0,
  unlockedStageMax: 0,
  completedStages: [],
  totalSnowClearedAllTime: 0,
  bestCombo: 1,
  muted: false,
  volume: 80,
  musicEnabled: true,
  musicVolume: 65,
  radioStation: 0,
  quality: 'balanced',
  cameraZoom: 1.0,
  cameraMode: 'chase',
  touchMode: 'auto',
  controlLayout: 'left-steer',
  steeringMode: 'camera',
  invertSteering: false,
};

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('alpenplow_save_v1');
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const coins = typeof parsed.coins === 'number' ? parsed.coins : 0;
    const lifetimeCoins =
      typeof parsed.lifetimeCoins === 'number' ? Math.max(coins, parsed.lifetimeCoins) : coins;
    const rawCam = parsed.cameraMode as string;
    const safeCameraMode: CameraMode =
      rawCam === 'cab' || rawCam === 'iso' || rawCam === 'chase' ? rawCam : 'chase';
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      cameraMode: safeCameraMode,
      coins,
      lifetimeCoins,
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      upgrades: {
        ...DEFAULT_SAVE.upgrades,
        ...(parsed.upgrades ?? {}),
      },
      ownedVehicles:
        Array.isArray(parsed.ownedVehicles) && parsed.ownedVehicles.length > 0
          ? parsed.ownedVehicles
          : ['pickup'],
      ownedWheels:
        Array.isArray(parsed.ownedWheels) && parsed.ownedWheels.length > 0
          ? parsed.ownedWheels
          : ['standard'],
      ownedPaints:
        Array.isArray(parsed.ownedPaints) && parsed.ownedPaints.length > 0
          ? parsed.ownedPaints
          : ['rescue'],
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

const INITIAL_HUD: HudSnapshot = {
  clearedPercent: 0,
  targetPercent: SHIFTS[0].targetPercent,
  speedKmh: 0,
  rpmRatio: 0.14,
  gearLabel: 'N',
  snowLoadRatio: 0,
  fuelRatio: 1.0,
  isRefueling: false,
  cameraMode: 'chase',
  radioIndex: 0,
  radioTitle: RADIO_STATIONS[0].name,
  isDrifting: false,
  driftCombo: 1,
  driftPointsPending: 0,
  driftTimerRatio: 0,
  boostCharge: 0.65,
  boostActive: false,
  shiftTimeSeconds: 0,
  coinsEarnedThisShift: 0,
  tipsCollected: 0,
  totalTips: 14,
  expansionTier: MAP_EXPANSION_TIERS[0].tier,
  expansionMaxTier: MAP_EXPANSION_TIERS.length,
  expansionName: MAP_EXPANSION_TIERS[0].name,
  nextExpansionCoins: MAP_EXPANSION_TIERS[1].minCoins,
  expansionProgressRatio: 0,
  boundX: MAP_EXPANSION_TIERS[0].boundX,
  boundZ: MAP_EXPANSION_TIERS[0].boundZ,
  lifetimeCoins: 0,
  truckX: 0,
  truckZ: 24,
  truckYaw: Math.PI / 2,
  fuelStation: { x: -26, z: 17.5 },
  jerrycans: [],
  tipsMap: [],
  pedestriansMap: [],
  bannerText: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [phase, setPhase] = useState<GamePhase>('title');
  const [workspaceReturnPhase, setWorkspaceReturnPhase] = useState<GamePhase>('playing');
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTabId | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth < 900
    );
  });
  const [shiftSummary, setShiftSummary] = useState<{
    shift: ShiftConfig;
    clearedPercent: number;
    timeSeconds: number;
    coinsEarned: number;
    bonusReward: number;
  } | null>(null);

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const workspaceReturnPhaseRef = useRef<GamePhase>(workspaceReturnPhase);
  workspaceReturnPhaseRef.current = workspaceReturnPhase;

  useEffect(() => {
    const checkViewport = () => {
      setIsTouchDevice(
        window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          window.innerWidth < 900
      );
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage errors
    }
    engineRef.current?.syncSaveState(
      save.activeVehicle,
      save.activeWheel,
      save.upgrades,
      save.activePaint,
      save.shiftIndex,
      save.muted,
      save.volume,
      save.quality,
      save.cameraZoom,
      save.steeringMode,
      save.invertSteering,
      save.musicEnabled,
      save.musicVolume,
      save.lifetimeCoins,
      save.cameraMode,
      save.radioStation
    );
  }, [save]);

  useEffect(() => {
    const onTitle = phase === 'title' && workspaceTab === null;
    const audible = onTitle && !save.muted && save.musicEnabled;
    menuMusic.update(audible, (save.volume / 100) * (save.musicVolume / 100));
  }, [phase, workspaceTab, save.muted, save.musicEnabled, save.volume, save.musicVolume]);

  useEffect(() => {
    const effectivePhase: GamePhase = workspaceTab !== null ? 'shop' : phase;
    engineRef.current?.setPhase(effectivePhase);
  }, [phase, workspaceTab]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      // Coins are pending during a stage and only banked in onShiftComplete below.
      onCoinsEarned: (_amount, newCombo) => {
        if (!newCombo) return;
        setSave((prev) => (newCombo > prev.bestCombo ? { ...prev, bestCombo: newCombo } : prev));
      },
      onShiftComplete: (summary) => {
        setSave((prev) => {
          const nextUnlocked = Math.min(
            SHIFTS.length - 1,
            Math.max(prev.unlockedStageMax, prev.shiftIndex + 1)
          );
          const completed = prev.completedStages.includes(prev.shiftIndex)
            ? prev.completedStages
            : [...prev.completedStages, prev.shiftIndex];
          return {
            ...prev,
            coins: prev.coins + summary.coinsEarned + summary.bonusReward,
            lifetimeCoins: prev.lifetimeCoins + summary.coinsEarned + summary.bonusReward,
            unlockedStageMax: nextUnlocked,
            completedStages: completed,
          };
        });
        setShiftSummary(summary);
        setPhase('shiftComplete');
      },
      onRequestToggleShop: () => {
        setWorkspaceTab((curTab) => {
          if (curTab !== null) {
            setPhase(workspaceReturnPhaseRef.current);
            return null;
          }
          const curPhase = phaseRef.current;
          if (curPhase === 'playing' || curPhase === 'paused' || curPhase === 'shiftComplete') {
            setWorkspaceReturnPhase(curPhase);
            setPhase('shop');
            return 'mods';
          }
          return null;
        });
      },
      onRequestTogglePause: () => {
        setWorkspaceTab((curTab) => {
          if (curTab !== null) {
            setPhase(workspaceReturnPhaseRef.current);
            return null;
          }
          setPhase((cur) => {
            if (cur === 'playing') return 'paused';
            if (cur === 'paused') return 'playing';
            return cur;
          });
          return null;
        });
      },
      onRequestStartFromTitle: () => {
        setWorkspaceTab(null);
        setPhase('playing');
      },
      onToggleMute: () => {
        setSave((prev) => ({ ...prev, muted: !prev.muted }));
      },
      onZoomChange: (zoom) => {
        setSave((prev) => ({ ...prev, cameraZoom: Number(zoom.toFixed(2)) }));
      },
      onCameraModeChange: (cameraMode) => {
        setSave((prev) => ({ ...prev, cameraMode }));
      },
      onRadioChange: (radioStation) => {
        setSave((prev) => ({ ...prev, radioStation }));
      },
    });

    engine.syncSaveState(
      saveRef.current.activeVehicle,
      saveRef.current.activeWheel,
      saveRef.current.upgrades,
      saveRef.current.activePaint,
      saveRef.current.shiftIndex,
      saveRef.current.muted,
      saveRef.current.volume,
      saveRef.current.quality,
      saveRef.current.cameraZoom,
      saveRef.current.steeringMode,
      saveRef.current.invertSteering,
      saveRef.current.musicEnabled,
      saveRef.current.musicVolume,
      saveRef.current.lifetimeCoins,
      saveRef.current.cameraMode,
      saveRef.current.radioStation
    );
    engine.loadShift(saveRef.current.shiftIndex, true);
    engine.setPhase('title');

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartGame = useCallback(() => {
    engineRef.current?.sound.unlock();
    setWorkspaceTab(null);
    setPhase('playing');
  }, []);

  // Start a fresh career but keep the player's audio / display / control settings.
  const handleNewGame = useCallback(() => {
    engineRef.current?.sound.unlock();
    setSave((prev) => ({
      ...DEFAULT_SAVE,
      muted: prev.muted,
      volume: prev.volume,
      musicEnabled: prev.musicEnabled,
      musicVolume: prev.musicVolume,
      radioStation: prev.radioStation,
      quality: prev.quality,
      cameraZoom: prev.cameraZoom,
      cameraMode: prev.cameraMode,
      touchMode: prev.touchMode,
      controlLayout: prev.controlLayout,
      steeringMode: prev.steeringMode,
      invertSteering: prev.invertSteering,
    }));
    engineRef.current?.loadShift(0, true);
    setShiftSummary(null);
    setWorkspaceTab(null);
    setPhase('playing');
  }, []);

  const handleOpenWorkspace = useCallback((tab: WorkspaceTabId, returnTo: GamePhase) => {
    engineRef.current?.sound.unlock();
    setWorkspaceReturnPhase(returnTo);
    setWorkspaceTab(tab);
    setPhase('shop');
  }, []);

  const handleCloseWorkspace = useCallback(() => {
    setWorkspaceTab(null);
    setPhase(workspaceReturnPhaseRef.current);
  }, []);

  const handleBuyOrSelectVehicle = useCallback((vehicleId: VehicleId) => {
    const spec = VEHICLES.find((v) => v.id === vehicleId);
    if (!spec) return;
    setSave((prev) => {
      if (prev.ownedVehicles.includes(vehicleId)) {
        engineRef.current?.sound.playCoinTick(3);
        return { ...prev, activeVehicle: vehicleId };
      }
      if (prev.coins < spec.cost) return prev;
      engineRef.current?.sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins - spec.cost,
        ownedVehicles: [...prev.ownedVehicles, vehicleId],
        activeVehicle: vehicleId,
      };
    });
  }, []);

  const handleBuyOrSelectWheel = useCallback((wheelId: WheelStyleId) => {
    const spec = WHEEL_OPTIONS.find((w) => w.id === wheelId);
    if (!spec) return;
    setSave((prev) => {
      if (prev.ownedWheels.includes(wheelId)) {
        engineRef.current?.sound.playCoinTick(3);
        return { ...prev, activeWheel: wheelId };
      }
      if (prev.coins < spec.cost) return prev;
      engineRef.current?.sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins - spec.cost,
        ownedWheels: [...prev.ownedWheels, wheelId],
        activeWheel: wheelId,
      };
    });
  }, []);

  const handleBuyUpgrade = useCallback((key: UpgradeKey) => {
    const spec = UPGRADE_SPECS.find((s) => s.key === key);
    if (!spec) return;
    setSave((prev) => {
      const curLvl = prev.upgrades[key];
      if (curLvl >= spec.maxLevel) return prev;
      const cost = getUpgradeCost(spec, curLvl);
      if (prev.coins < cost) return prev;

      engineRef.current?.sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: curLvl + 1,
        },
      };
    });
  }, []);

  const handleSelectOrBuyPaint = useCallback((paintId: PaintId) => {
    const paint = PAINT_OPTIONS.find((p) => p.id === paintId);
    if (!paint) return;
    setSave((prev) => {
      if (prev.ownedPaints.includes(paintId)) {
        engineRef.current?.sound.playCoinTick(2);
        return { ...prev, activePaint: paintId };
      }
      if (prev.coins < paint.cost) return prev;
      engineRef.current?.sound.playUpgrade();
      return {
        ...prev,
        coins: prev.coins - paint.cost,
        ownedPaints: [...prev.ownedPaints, paintId],
        activePaint: paintId,
      };
    });
  }, []);

  const handleSelectStage = useCallback((shiftIdx: number) => {
    setSave((prev) => ({ ...prev, shiftIndex: shiftIdx }));
    engineRef.current?.loadShift(shiftIdx, true);
    setShiftSummary(null);
    setWorkspaceTab(null);
    setPhase('playing');
  }, []);

  const handleNextShift = useCallback(() => {
    const nextIdx = (saveRef.current.shiftIndex + 1) % SHIFTS.length;
    setSave((prev) => ({ ...prev, shiftIndex: nextIdx }));
    engineRef.current?.loadShift(nextIdx, true);
    setShiftSummary(null);
    setWorkspaceTab(null);
    setPhase('playing');
  }, []);

  const handleRestartShift = useCallback(() => {
    engineRef.current?.loadShift(saveRef.current.shiftIndex, true);
    setPhase('playing');
  }, []);

  const handleTouchChange = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleCycleTouchControls = useCallback(() => {
    setSave((prev) => {
      let next: TouchControlMode;
      if (prev.touchMode === 'off') next = 'joystick';
      else if (prev.touchMode === 'joystick') next = 'buttons';
      else if (prev.touchMode === 'buttons') next = 'off';
      else next = isTouchDevice ? 'off' : 'joystick';
      return { ...prev, touchMode: next };
    });
  }, [isTouchDevice]);

  const handleResetSave = useCallback(() => {
    setSave(DEFAULT_SAVE);
    engineRef.current?.loadShift(0, true);
    setWorkspaceTab(null);
    setPhase('title');
  }, []);

  const hasProgress =
    save.completedStages.length > 0 ||
    save.lifetimeCoins > 0 ||
    save.ownedVehicles.length > 1 ||
    save.ownedWheels.length > 1 ||
    save.ownedPaints.length > 1 ||
    Object.values(save.upgrades).some((lvl) => lvl > 1);

  const effectiveTouchMode: 'joystick' | 'buttons' | null =
    save.touchMode === 'off'
      ? null
      : save.touchMode === 'joystick'
        ? 'joystick'
        : save.touchMode === 'buttons'
          ? 'buttons'
          : isTouchDevice
            ? 'joystick'
            : null;

  const activeShift = SHIFTS[save.shiftIndex % SHIFTS.length];
  const activeVehicleSpec = VEHICLES.find((v) => v.id === save.activeVehicle) ?? VEHICLES[0];

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0f1724] select-none">
      <div ref={canvasMountRef} className="w-full h-full" />

      {phase === 'title' && workspaceTab === null && (
        <TitleScreen
          coins={save.coins}
          starsEarned={save.completedStages.length * 3}
          starsTotal={SHIFTS.length * 3}
          shiftNumber={activeShift.id}
          mapName={activeShift.mapName}
          vehicleName={activeVehicleSpec.name}
          muted={save.muted}
          musicEnabled={save.musicEnabled}
          hasProgress={hasProgress}
          onStart={handleStartGame}
          onNewGame={handleNewGame}
          onOpenShop={() => handleOpenWorkspace('mods', 'title')}
          onOpenStages={() => handleOpenWorkspace('stages', 'title')}
          onOpenSettings={() => handleOpenWorkspace('settings', 'title')}
          onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
          onToggleMusic={() =>
            setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
          }
        />
      )}

      {phase === 'playing' && workspaceTab === null && (
        <>
          <GameHud
            shift={activeShift}
            coins={hud.coinsEarnedThisShift}
            hud={hud}
            muted={save.muted}
            musicEnabled={save.musicEnabled}
            showTouchControls={effectiveTouchMode !== null}
            onToggleTouchControls={handleCycleTouchControls}
            onOpenShop={() => handleOpenWorkspace('mods', 'playing')}
            onOpenSettings={() => handleOpenWorkspace('settings', 'playing')}
            onPause={() => setPhase('paused')}
            onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
            onToggleMusic={() =>
              setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
            }
            onZoomIn={() => engineRef.current?.adjustZoom(-0.1)}
            onZoomOut={() => engineRef.current?.adjustZoom(0.1)}
            onResetTruck={() => engineRef.current?.resetTruckPosition()}
            onCycleCameraMode={() => {
              const next = engineRef.current?.cycleCameraMode();
              if (next) setSave((prev) => ({ ...prev, cameraMode: next }));
            }}
            onCycleRadioStation={() => {
              const next = engineRef.current?.cycleRadioStation();
              if (typeof next === 'number') setSave((prev) => ({ ...prev, radioStation: next }));
            }}
            renderSnowLayer={(ctx, w, h) => engineRef.current?.renderMinimapSnow(ctx, w, h)}
          />
          {effectiveTouchMode && (
            <MobileControls
              mode={effectiveTouchMode}
              controlLayout={save.controlLayout}
              boostCharge={hud.boostCharge}
              boostActive={hud.boostActive}
              isDrifting={hud.isDrifting}
              onChangeTouch={handleTouchChange}
              onHorn={() => engineRef.current?.triggerHorn()}
            />
          )}
        </>
      )}

      {phase === 'paused' && workspaceTab === null && (
        <PauseModal
          shift={activeShift}
          onResume={() => setPhase('playing')}
          onOpenShop={() => handleOpenWorkspace('mods', 'paused')}
          onOpenSettings={() => handleOpenWorkspace('settings', 'paused')}
          onRestartShift={handleRestartShift}
          onQuitToTitle={() => setPhase('title')}
        />
      )}

      {phase === 'shiftComplete' && shiftSummary && workspaceTab === null && (
        <ShiftCompleteModal
          summary={shiftSummary}
          onOpenShop={() => handleOpenWorkspace('mods', 'shiftComplete')}
          onNextShift={handleNextShift}
        />
      )}

      {workspaceTab !== null && (
        <WorkspaceTabsView
          activeTab={workspaceTab}
          onChangeTab={setWorkspaceTab}
          onClose={handleCloseWorkspace}
          coins={save.coins}
          lifetimeCoins={save.lifetimeCoins}
          upgrades={save.upgrades}
          ownedVehicles={save.ownedVehicles}
          activeVehicle={save.activeVehicle}
          ownedWheels={save.ownedWheels}
          activeWheel={save.activeWheel}
          ownedPaints={save.ownedPaints}
          activePaint={save.activePaint}
          currentShiftIndex={save.shiftIndex}
          unlockedStageMax={save.unlockedStageMax}
          completedStages={save.completedStages}
          onBuyOrSelectVehicle={handleBuyOrSelectVehicle}
          onBuyOrSelectWheel={handleBuyOrSelectWheel}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyPaint={handleSelectOrBuyPaint}
          onSelectStage={handleSelectStage}
          muted={save.muted}
          volume={save.volume}
          musicEnabled={save.musicEnabled}
          musicVolume={save.musicVolume}
          radioStation={save.radioStation}
          quality={save.quality}
          cameraZoom={save.cameraZoom}
          cameraMode={save.cameraMode}
          touchMode={save.touchMode}
          controlLayout={save.controlLayout}
          steeringMode={save.steeringMode}
          invertSteering={save.invertSteering}
          onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
          onChangeVolume={(val) => setSave((prev) => ({ ...prev, volume: val }))}
          onToggleMusic={() =>
            setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
          }
          onChangeMusicVolume={(val) => setSave((prev) => ({ ...prev, musicVolume: val }))}
          onChangeRadioStation={(idx) => setSave((prev) => ({ ...prev, radioStation: idx }))}
          onChangeQuality={(q: GraphicsQuality) => setSave((prev) => ({ ...prev, quality: q }))}
          onChangeZoom={(z) => setSave((prev) => ({ ...prev, cameraZoom: z }))}
          onChangeCameraMode={(m: CameraMode) => setSave((prev) => ({ ...prev, cameraMode: m }))}
          onChangeTouchMode={(m: TouchControlMode) => setSave((prev) => ({ ...prev, touchMode: m }))}
          onChangeControlLayout={(l: ControlHandLayout) =>
            setSave((prev) => ({ ...prev, controlLayout: l }))
          }
          onChangeSteeringMode={(s: SteeringMode) =>
            setSave((prev) => ({ ...prev, steeringMode: s }))
          }
          onToggleInvertSteering={() =>
            setSave((prev) => ({ ...prev, invertSteering: !prev.invertSteering }))
          }
          onResetSave={handleResetSave}
        />
      )}
    </div>
  );
}
