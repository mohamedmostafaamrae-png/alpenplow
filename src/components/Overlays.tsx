import React from 'react';
import {
  Clock,
  Coins,
  Home,
  Map,
  Play,
  RotateCcw,
  Settings,
  Snowflake,
  Trophy,
  Wrench,
} from 'lucide-react';
import { ShiftConfig, SHIFTS } from '../game/types';

interface PauseModalProps {
  shift: ShiftConfig;
  onResume: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onRestartShift: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  shift,
  onResume,
  onOpenShop,
  onOpenSettings,
  onRestartShift,
  onQuitToTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060c17]/65">
      <div className="w-full max-w-xs glass-panel rounded-3xl p-5 max-h-[92dvh] overflow-y-auto no-scrollbar">
        <div className="text-[11px] font-medium text-amber-300 mb-0.5 truncate">
          Stage {shift.id} · {shift.mapName}
        </div>
        <h2 className="font-display font-bold text-2xl text-white mb-4">Paused</h2>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2 px-4 rounded-2xl glass-cta text-white font-bold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2 px-4 rounded-2xl glass-btn text-white font-semibold text-sm cursor-pointer"
          >
            <Wrench className="w-4 h-4 text-amber-300" />
            <span>Garage</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2 px-4 rounded-2xl glass-btn text-white font-semibold text-sm cursor-pointer"
          >
            <Settings className="w-4 h-4 text-sky-300" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={onRestartShift}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2 px-4 rounded-2xl glass-btn text-slate-200 font-medium text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full min-h-[42px] flex items-center justify-center gap-2 py-2 px-4 rounded-2xl text-slate-300 hover:bg-white/10 font-medium text-sm transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ShiftCompleteModalProps {
  summary: {
    shift: ShiftConfig;
    clearedPercent: number;
    timeSeconds: number;
    coinsEarned: number;
    bonusReward: number;
  };
  onOpenShop: () => void;
  onNextShift: () => void;
}

export const ShiftCompleteModal: React.FC<ShiftCompleteModalProps> = ({
  summary,
  onOpenShop,
  onNextShift,
}) => {
  const mins = Math.floor(summary.timeSeconds / 60);
  const secs = Math.floor(summary.timeSeconds % 60);
  const timeText = `${mins}:${secs.toString().padStart(2, '0')}`;
  const nextShift = SHIFTS[summary.shift.id % SHIFTS.length];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060c17]/68">
      <div className="w-full max-w-sm glass-panel border-amber-300/45 rounded-3xl p-5 max-h-[92dvh] overflow-y-auto no-scrollbar">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300 mb-0.5 truncate">
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            Stage {summary.shift.id} · {summary.shift.mapName}
          </span>
        </div>
        <h2 className="font-display font-bold text-2xl text-white mb-4">
          Stage Cleared
        </h2>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <div className="p-3 rounded-2xl glass-card">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <Snowflake className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>Cleared</span>
            </div>
            <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
              {summary.clearedPercent.toFixed(1)}%
            </div>
          </div>

          <div className="p-3 rounded-2xl glass-card">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span>Time</span>
            </div>
            <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
              {timeText}
            </div>
          </div>

          <div className="p-3 rounded-2xl glass-card">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <Coins className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Earned</span>
            </div>
            <div className="font-mono-tabular text-base font-bold text-emerald-300 mt-0.5">
              +${summary.coinsEarned.toLocaleString()}
            </div>
          </div>

          <div className="p-3 rounded-2xl glass-card">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Bonus</span>
            </div>
            <div className="font-mono-tabular text-base font-bold text-amber-300 mt-0.5">
              +${summary.bonusReward.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-2xl border border-emerald-300/30 bg-emerald-400/10 px-3 py-2 text-xs font-bold">
          <span className="text-slate-200">Paid into your wallet</span>
          <span className="font-mono-tabular text-emerald-300">
            +${(summary.coinsEarned + summary.bonusReward).toLocaleString()}
          </span>
        </div>

        <div className="p-3 rounded-2xl bg-white/5 border border-white/12 flex items-center gap-2.5 mb-4">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0">
            <Map className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-amber-300">
              Next · Stage {nextShift.id}
            </div>
            <div className="text-xs font-bold text-white truncate">
              {nextShift.mapName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex-1 min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl glass-btn text-white font-semibold text-sm cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-4 h-4 text-amber-300" />
            <span>Garage</span>
          </button>
          <button
            type="button"
            onClick={onNextShift}
            className="flex-1 min-h-[46px] py-2.5 px-4 rounded-2xl glass-cta text-white font-display font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            Next Stage
          </button>
        </div>
      </div>
    </div>
  );
};
