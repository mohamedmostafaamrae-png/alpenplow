import React from 'react';
import {
  Coins,
  MapPin,
  Music,
  Play,
  Plus,
  Settings,
  Star,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  coins: number;
  starsEarned: number;
  starsTotal: number;
  shiftNumber: number;
  mapName: string;
  vehicleName: string;
  muted: boolean;
  musicEnabled: boolean;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenStages: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  coins,
  starsEarned,
  starsTotal,
  shiftNumber,
  mapName,
  vehicleName,
  muted,
  musicEnabled,
  onStart,
  onOpenShop,
  onOpenStages,
  onOpenSettings,
  onToggleMute,
  onToggleMusic,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 md:p-8 pt-safe pb-safe px-safe overflow-y-auto no-scrollbar">
      {/* Subtle Left Vignette for Crisp Menu Contrast while Keeping 3D Snowplow & Village Wide Open */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(100deg, rgba(6, 12, 24, 0.84) 0%, rgba(7, 14, 28, 0.56) 36%, rgba(8, 15, 28, 0.14) 64%, rgba(8, 15, 28, 0.0) 100%)',
        }}
      />

      {/* Top-Right Telemetry & Audio Bar */}
      <div className="relative z-10 flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenShop}
          className="pointer-events-auto min-h-[40px] rounded-xl glass-btn pl-3.5 pr-1.5 flex items-center gap-2 cursor-pointer"
          title="Open Garage"
        >
          <Coins className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-mono-tabular font-extrabold text-xs sm:text-sm text-white">
            {coins.toLocaleString()}
          </span>
          <span className="w-6 h-6 rounded-lg bg-emerald-500/90 text-slate-950 flex items-center justify-center shadow-sm">
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenStages}
          className="pointer-events-auto min-h-[40px] rounded-xl glass-btn px-3.5 flex items-center gap-1.5 cursor-pointer"
          title="Level Select"
        >
          <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
          <span className="font-mono-tabular font-extrabold text-xs sm:text-sm text-white">
            {starsEarned}/{starsTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={musicEnabled ? 'Disable Music' : 'Enable Music'}
          className="pointer-events-auto min-h-[40px] w-10 rounded-xl glass-btn flex items-center justify-center cursor-pointer"
        >
          <Music className={`w-4 h-4 ${musicEnabled ? 'text-emerald-300' : 'text-slate-400'}`} />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="pointer-events-auto min-h-[40px] w-10 rounded-xl glass-btn flex items-center justify-center cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-slate-300" />
          ) : (
            <Volume2 className="w-4 h-4 text-amber-300" />
          )}
        </button>
      </div>

      {/* Left-Aligned Glass Menu Stack (Leaves 3D Truck Clear on Center-Right) */}
      <div className="relative z-10 w-full max-w-[300px] sm:max-w-[345px] my-auto py-2 flex flex-col gap-3">
        {/* Alpine Emblem + Bold Italic Title + Amber Subtitle Ribbon */}
        <div className="pointer-events-none select-none mb-1">
          <svg
            viewBox="0 0 360 116"
            className="w-full max-w-[325px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label="Alpenplow Snow Plow Simulator"
          >
            <defs>
              <linearGradient id="crestPeak" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
              <linearGradient id="titleMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
              <linearGradient id="ribbonAmber" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
            </defs>

            {/* Jagged Alpine Peaks Crest + Snowflake */}
            <g transform="translate(88, 2)">
              <polygon points="10,36 42,8 62,24 88,2 114,22 134,11 164,36" fill="url(#crestPeak)" opacity="0.92" />
              <polygon points="42,8 50,20 35,24" fill="#38bdf8" opacity="0.55" />
              <polygon points="88,2 98,17 77,19" fill="#f59e0b" opacity="0.7" />
              {/* Crisp Snowflake Stamp */}
              <g transform="translate(174, 14)" stroke="#e0f2fe" strokeWidth="2.1" strokeLinecap="round">
                <line x1="-9" y1="0" x2="9" y2="0" />
                <line x1="0" y1="-9" x2="0" y2="9" />
                <line x1="-6.5" y1="-6.5" x2="6.5" y2="6.5" />
                <line x1="-6.5" y1="6.5" x2="6.5" y2="-6.5" />
              </g>
            </g>

            {/* Bold Italic Title */}
            <text
              x="16"
              y="72"
              fill="url(#titleMetal)"
              stroke="#08101e"
              strokeWidth="4"
              paintOrder="stroke"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="48"
              letterSpacing="-1.2"
            >
              ALPENPLOW
            </text>

            {/* Glass Subtitle Badge */}
            <g transform="translate(18, 82)">
              <rect x="0" y="0" width="246" height="24" rx="6" fill="rgba(15, 23, 42, 0.85)" stroke="#f59e0b" strokeWidth="1.2" />
              <text
                x="12"
                y="16.5"
                fill="url(#ribbonAmber)"
                fontFamily="Bricolage Grotesque, sans-serif"
                fontWeight="800"
                fontSize="13"
                letterSpacing="1.1"
              >
                SNOW PLOW SIMULATOR
              </text>
              <circle cx="222" cy="12" r="3" fill="#f59e0b" />
              <circle cx="232" cy="12" r="3" fill="#fbbf24" />
            </g>
          </svg>
        </div>

        {/* Hero Glass CTA PLAY Button */}
        <button
          type="button"
          onClick={onStart}
          className="pointer-events-auto group w-full min-h-[54px] rounded-2xl glass-cta px-5 flex items-center justify-between gap-3 cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Play className="w-6 h-6 fill-white text-white shrink-0" />
            <span className="font-display font-black italic text-xl sm:text-2xl tracking-wider text-white uppercase">
              PLAY
            </span>
          </span>
          <span className="font-mono-tabular text-[11px] font-bold text-white/90 truncate max-w-[130px] bg-black/20 px-2.5 py-1 rounded-lg">
            #{shiftNumber} · {mapName}
          </span>
        </button>

        {/* Stacked Frosted Glass Menu Buttons */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenShop}
            className="pointer-events-auto group w-full min-h-[44px] rounded-xl glass-btn px-4 flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Wrench className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-display font-bold text-xs sm:text-sm tracking-wider uppercase text-white group-hover:text-amber-200">
                GARAGE
              </span>
            </span>
            <span className="text-[11px] font-medium text-slate-300 truncate max-w-[130px]">
              {vehicleName}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenStages}
            className="pointer-events-auto group w-full min-h-[44px] rounded-xl glass-btn px-4 flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="font-display font-bold text-xs sm:text-sm tracking-wider uppercase text-white group-hover:text-amber-200">
                LEVELS
              </span>
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-amber-300">
              ★ {starsEarned}/{starsTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="pointer-events-auto group w-full min-h-[44px] rounded-xl glass-btn px-4 flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Settings className="w-4 h-4 text-slate-200 shrink-0" />
              <span className="font-display font-bold text-xs sm:text-sm tracking-wider uppercase text-white group-hover:text-amber-200">
                SETTINGS
              </span>
            </span>
          </button>

          <PWAInstallButton variant="skewed" />
        </div>
      </div>

      {/* Bottom-Right Frosted Glass Motto Card */}
      <div className="relative z-10 flex items-end justify-end shrink-0">
        <div className="hidden sm:flex items-center rounded-2xl glass-panel overflow-hidden">
          <div className="px-5 py-2.5 text-right">
            <div className="font-display font-extrabold italic text-xs tracking-wider text-white uppercase">
              CLEAR THE SNOW...
            </div>
            <div className="font-display font-extrabold italic text-xs tracking-wider text-amber-300 uppercase">
              KEEP THE ROADS SAFE
            </div>
          </div>
          <div className="w-2 self-stretch bg-gradient-to-b from-amber-300 to-orange-500" />
        </div>
      </div>
    </div>
  );
};
