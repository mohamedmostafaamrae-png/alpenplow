import React, { useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import { TouchInputState } from '../game/GameEngine';
import { ControlHandLayout } from '../game/types';

interface MobileControlsProps {
  mode: 'joystick' | 'buttons';
  controlLayout: ControlHandLayout;
  boostCharge: number;
  boostActive: boolean;
  isDrifting: boolean;
  onChangeTouch: (partial: Partial<TouchInputState>) => void;
  onHorn: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  mode,
  controlLayout,
  boostCharge,
  boostActive,
  isDrifting,
  onChangeTouch,
  onHorn,
}) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [wheelOffset, setWheelOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [reverseHeld, setReverseHeld] = useState(false);

  const steerState = useRef({ left: false, right: false });
  const throttleState = useRef({ gas: false, rev: false });
  const [activeBtns, setActiveBtns] = useState({
    left: false,
    right: false,
    gas: false,
    rev: false,
    horn: false,
  });

  const maxRadius = 42;

  const updateWheel = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setWheelOffset({ x: dx, y: dy });
    onChangeTouch({
      joyX: dx / maxRadius,
      joyY: dy / maxRadius,
      manualSteer: 0,
      manualThrottle: 0,
    });
  };

  const resetWheel = () => {
    activePointerId.current = null;
    setWheelOffset({ x: 0, y: 0 });
    onChangeTouch({ joyX: 0, joyY: 0 });
  };

  const setSteerBtn = (dir: 'left' | 'right', pressed: boolean) => {
    steerState.current[dir] = pressed;
    setActiveBtns((prev) => ({ ...prev, [dir]: pressed }));
    const val = (steerState.current.left ? 1 : 0) - (steerState.current.right ? 1 : 0);
    onChangeTouch({ manualSteer: val, joyX: 0, joyY: 0 });
  };

  const setThrottleBtn = (dir: 'gas' | 'rev', pressed: boolean) => {
    throttleState.current[dir] = pressed;
    setActiveBtns((prev) => ({ ...prev, [dir]: pressed }));
    const val = (throttleState.current.gas ? 1 : 0) - (throttleState.current.rev ? 1 : 0);
    onChangeTouch({ manualThrottle: val, reverse: false, joyX: 0, joyY: 0 });
  };

  const steerNorm = wheelOffset.x / maxRadius;
  const wheelAngleDeg = steerNorm * 72;
  const wheelActive = Math.hypot(wheelOffset.x, wheelOffset.y) > 4;
  const throttleNorm = Math.max(-1, Math.min(1, -wheelOffset.y / maxRadius));
  const boostPct = Math.round(Math.max(0, Math.min(1, boostCharge)) * 100);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between [--edge:0.5rem] desk:[--edge:1.25rem] pb-safe px-safe ${
        controlLayout === 'right-steer' ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Steering Zone: Sculpted Leather Steering Wheel OR Carbon Rocker Paddles */}
      {mode === 'joystick' ? (
        <div
          ref={wheelRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerId.current = e.pointerId;
            updateWheel(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId.current !== e.pointerId) return;
            updateWheel(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerId.current === e.pointerId) resetWheel();
          }}
          onPointerCancel={(e) => {
            if (activePointerId.current === e.pointerId) resetWheel();
          }}
          style={{ touchAction: 'none' }}
          aria-label="Steering wheel"
          className="pointer-events-auto relative w-[112px] h-[112px] sm:w-[132px] sm:h-[132px] rounded-full flex items-center justify-center select-none"
        >
          {/* Carbon Steering Column Base & Dynamic Throttle/Steer Arc */}
          <svg viewBox="0 0 120 120" className="w-full h-full pointer-events-none drop-shadow-[0_10px_18px_rgba(2,6,15,0.75)]">
            <defs>
              <radialGradient id="colBase" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="rgba(30,41,59,0.75)" />
                <stop offset="100%" stopColor="rgba(8,14,26,0.88)" />
              </radialGradient>
            </defs>
            <circle
              cx="60"
              cy="60"
              r="57"
              fill="url(#colBase)"
              stroke={wheelActive ? 'rgba(56,189,248,0.55)' : 'rgba(148,163,184,0.22)'}
              strokeWidth="1.5"
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="2"
              strokeDasharray="3 5"
            />
            {wheelActive && (
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={throttleNorm < -0.25 ? '#fb7185' : '#38bdf8'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="110 220"
                transform={`rotate(${-140 + steerNorm * 52} 60 60)`}
              />
            )}
          </svg>

          {/* Sculpted Stitched Leather Motorsport Wheel */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{
              transform: `translate(${wheelOffset.x * 0.22}px, ${wheelOffset.y * 0.22}px) rotate(${wheelAngleDeg}deg)`,
            }}
          >
            <svg viewBox="0 0 120 120" className="w-[88%] h-[88%] drop-shadow-[0_8px_14px_rgba(0,0,0,0.72)]">
              <defs>
                <linearGradient id="leatherRim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3f4b5e" />
                  <stop offset="35%" stopColor="#141c2b" />
                  <stop offset="70%" stopColor="#090e18" />
                  <stop offset="100%" stopColor="#2c374b" />
                </linearGradient>
                <linearGradient id="aluSpoke" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e2e8f0" />
                  <stop offset="50%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                <radialGradient id="hubCap" cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="100%" stopColor="#090d16" />
                </radialGradient>
              </defs>

              {/* Outer Leather Rim + Specular Edge */}
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#leatherRim)" strokeWidth="13" />
              <circle
                cx="60"
                cy="60"
                r="49.5"
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
              />
              <circle
                cx="60"
                cy="60"
                r="38.5"
                fill="none"
                stroke={wheelActive ? 'rgba(56,189,248,0.62)' : 'rgba(245,158,11,0.34)'}
                strokeWidth="1.1"
                strokeDasharray="2.5 2.5"
              />

              {/* Ergonomic Thumb Bolsters (9 & 3 o'clock) */}
              <path d="M13 46 Q18 60 13 74" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <path d="M107 46 Q102 60 107 74" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />

              {/* 12-o'clock Racing Centering Band */}
              <rect x="56" y="9.5" width="8" height="13" rx="2" fill="#f97316" stroke="#fed7aa" strokeWidth="0.7" />

              {/* 3 Brushed Aluminum Spokes with Hex Rivets */}
              <path d="M18 56 L47 55 L47 65 L18 64 Z" fill="url(#aluSpoke)" />
              <path d="M102 56 L73 55 L73 65 L102 64 Z" fill="url(#aluSpoke)" />
              <path d="M54 73 L66 73 L64 103 L56 103 Z" fill="url(#aluSpoke)" />
              <circle cx="48" cy="54" r="1.4" fill="#cbd5e1" />
              <circle cx="72" cy="54" r="1.4" fill="#cbd5e1" />
              <circle cx="60" cy="74" r="1.4" fill="#cbd5e1" />

              {/* Center Hub Emblem */}
              <circle cx="60" cy="60" r="15.5" fill="url(#hubCap)" stroke="#94a3b8" strokeWidth="1.8" />
              <circle cx="60" cy="60" r="11" fill="none" stroke="rgba(251,191,36,0.45)" strokeWidth="1" />
              <polygon points="60,52 66,64 54,64" fill="#f59e0b" />
            </svg>
          </div>
        </div>
      ) : (
        /* Dual Carbon-Fiber Machined Rocker Steering Paddles */
        <div
          className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 select-none"
          style={{ touchAction: 'none' }}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setSteerBtn('left', true);
            }}
            onPointerUp={() => setSteerBtn('left', false)}
            onPointerCancel={() => setSteerBtn('left', false)}
            aria-label="Steer Left"
            className={`relative w-[54px] h-[64px] sm:w-[64px] sm:h-[74px] rounded-xl border flex flex-col items-center justify-between py-2 transition-transform ${
              activeBtns.left
                ? 'translate-y-0.5 bg-gradient-to-b from-sky-900/95 to-slate-950 border-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.5)]'
                : 'bg-gradient-to-b from-slate-700/90 via-slate-800/95 to-slate-950 border-slate-400/35 shadow-[0_8px_16px_rgba(2,6,15,0.65)]'
            }`}
          >
            <div
              className={`w-7 h-1 rounded-full ${
                activeBtns.left ? 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]' : 'bg-slate-500/60'
              }`}
            />
            <svg viewBox="0 0 32 24" className="w-7 h-5" aria-hidden="true">
              <path
                d="M21 3 L9 12 L21 21 L24 18 L15 12 L24 6 Z"
                fill={activeBtns.left ? '#67e8f9' : '#e2e8f0'}
              />
            </svg>
            <span className="text-[8.5px] font-mono-tabular font-bold tracking-widest text-slate-300">
              LEFT
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setSteerBtn('right', true);
            }}
            onPointerUp={() => setSteerBtn('right', false)}
            onPointerCancel={() => setSteerBtn('right', false)}
            aria-label="Steer Right"
            className={`relative w-[54px] h-[64px] sm:w-[64px] sm:h-[74px] rounded-xl border flex flex-col items-center justify-between py-2 transition-transform ${
              activeBtns.right
                ? 'translate-y-0.5 bg-gradient-to-b from-sky-900/95 to-slate-950 border-sky-300 shadow-[0_0_18px_rgba(56,189,248,0.5)]'
                : 'bg-gradient-to-b from-slate-700/90 via-slate-800/95 to-slate-950 border-slate-400/35 shadow-[0_8px_16px_rgba(2,6,15,0.65)]'
            }`}
          >
            <div
              className={`w-7 h-1 rounded-full ${
                activeBtns.right ? 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]' : 'bg-slate-500/60'
              }`}
            />
            <svg viewBox="0 0 32 24" className="w-7 h-5" aria-hidden="true">
              <path
                d="M11 3 L23 12 L11 21 L8 18 L17 12 L8 6 Z"
                fill={activeBtns.right ? '#67e8f9' : '#e2e8f0'}
              />
            </svg>
            <span className="text-[8.5px] font-mono-tabular font-bold tracking-widest text-slate-300">
              RIGHT
            </span>
          </button>
        </div>
      )}

      {/* Right Control Cluster: Compact 2-Column Hardware Pedals, Drift Lever, Nitro & Chrome Horn */}
      <div
        className="pointer-events-auto flex items-end gap-1.5 sm:gap-2 select-none"
        style={{ touchAction: 'none' }}
      >
        {/* Inner Column: Chrome Air Horn + Heavy Ribbed Steel Brake/Reverse Pedal */}
        <div className="flex flex-col gap-1.5 sm:gap-2 items-center w-[52px] sm:w-[60px]">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setActiveBtns((prev) => ({ ...prev, horn: true }));
              onHorn();
            }}
            onPointerUp={() => setActiveBtns((prev) => ({ ...prev, horn: false }))}
            onPointerCancel={() => setActiveBtns((prev) => ({ ...prev, horn: false }))}
            aria-label="Air Horn"
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center transition-transform ${
              activeBtns.horn
                ? 'scale-95 bg-amber-500/35 border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                : 'bg-gradient-to-b from-slate-700 to-slate-950 border-amber-300/45 shadow-lg'
            }`}
          >
            {/* Chrome Truck Horn Grille */}
            <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="none" stroke="#fbbf24" strokeWidth="1.6" />
              <circle cx="16" cy="16" r="8.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.2" />
              <circle cx="16" cy="16" r="3.5" fill="#f59e0b" />
            </svg>
          </button>

          {mode === 'joystick' ? (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setReverseHeld(true);
                onChangeTouch({ reverse: true });
              }}
              onPointerUp={() => {
                setReverseHeld(false);
                onChangeTouch({ reverse: false });
              }}
              onPointerCancel={() => {
                setReverseHeld(false);
                onChangeTouch({ reverse: false });
              }}
              aria-label="Brake and Reverse Pedal"
              className={`w-full h-[58px] sm:h-[66px] rounded-t-lg rounded-b-md border flex flex-col items-center justify-between py-1.5 transition-transform ${
                reverseHeld
                  ? 'translate-y-0.5 bg-gradient-to-b from-rose-700 to-rose-950 border-rose-300 text-white shadow-[0_0_16px_rgba(244,63,94,0.48)]'
                  : 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-slate-400/40 text-rose-200 shadow-[0_6px_14px_rgba(2,6,15,0.65)]'
              }`}
            >
              <div
                className={`w-8 h-1 rounded-full ${
                  reverseHeld ? 'bg-rose-300 shadow-[0_0_8px_#fda4af]' : 'bg-rose-500/80'
                }`}
              />
              <div className="w-9 space-y-1 opacity-75">
                <div className="h-[2.5px] bg-slate-950 border-b border-white/20 rounded-full" />
                <div className="h-[2.5px] bg-slate-950 border-b border-white/20 rounded-full" />
                <div className="h-[2.5px] bg-slate-950 border-b border-white/20 rounded-full" />
              </div>
              <span className="text-[8.5px] font-mono-tabular font-extrabold tracking-widest">
                REV
              </span>
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setThrottleBtn('rev', true);
              }}
              onPointerUp={() => setThrottleBtn('rev', false)}
              onPointerCancel={() => setThrottleBtn('rev', false)}
              aria-label="Brake and Reverse Pedal"
              className={`w-full h-[64px] sm:h-[74px] rounded-t-lg rounded-b-md border flex flex-col items-center justify-between py-2 transition-transform ${
                activeBtns.rev
                  ? 'translate-y-0.5 bg-gradient-to-b from-rose-700 to-rose-950 border-rose-300 text-white shadow-[0_0_16px_rgba(244,63,94,0.48)]'
                  : 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-950 border-slate-400/40 text-rose-200 shadow-[0_6px_14px_rgba(2,6,15,0.65)]'
              }`}
            >
              <div
                className={`w-8 h-1 rounded-full ${
                  activeBtns.rev ? 'bg-rose-300 shadow-[0_0_8px_#fda4af]' : 'bg-rose-500/80'
                }`}
              />
              <div className="w-9 space-y-1.5 opacity-80">
                <div className="h-[3px] bg-slate-950 border-b border-white/20 rounded-full" />
                <div className="h-[3px] bg-slate-950 border-b border-white/20 rounded-full" />
                <div className="h-[3px] bg-slate-950 border-b border-white/20 rounded-full" />
              </div>
              <span className="text-[8.5px] font-mono-tabular font-extrabold tracking-widest">
                BRAKE
              </span>
            </button>
          )}
        </div>

        {/* Outer Column: Pressurized Nitro Switch + Rally Drift Lever + Tall Aluminum Gas Pedal */}
        <div className="flex flex-col gap-1.5 sm:gap-2 items-end w-[58px] sm:w-[64px]">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onChangeTouch({ boost: true });
            }}
            onPointerUp={() => onChangeTouch({ boost: false })}
            onPointerCancel={() => onChangeTouch({ boost: false })}
            aria-label="Salt Nitro Boost"
            className={`relative w-full h-10 sm:h-11 rounded-xl border overflow-hidden flex items-center justify-center gap-1 transition-transform ${
              boostActive
                ? 'scale-95 bg-sky-600/80 border-cyan-200 text-white shadow-[0_0_18px_rgba(34,211,238,0.55)]'
                : 'bg-gradient-to-b from-slate-800 to-slate-950 border-cyan-300/45 text-cyan-200 shadow-lg'
            }`}
          >
            <div
              className="absolute inset-x-0 bottom-0 h-1 bg-cyan-400 origin-left"
              style={{ transform: `scaleX(${Math.max(0.05, boostCharge)})` }}
            />
            <Flame className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span className="text-[10px] font-mono-tabular font-extrabold">{boostPct}%</span>
          </button>

          {/* Hydraulic Rally Handbrake Trigger (stacked cleanly in both modes so total width stays <=120px) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              onChangeTouch({ drift: true });
            }}
            onPointerUp={() => onChangeTouch({ drift: false })}
            onPointerCancel={() => onChangeTouch({ drift: false })}
            aria-label="Handbrake Drift"
            className={`w-full h-10 sm:h-11 rounded-xl border flex items-center justify-center gap-1 transition-transform ${
              isDrifting
                ? 'translate-y-0.5 bg-gradient-to-b from-amber-500 to-orange-700 border-amber-200 text-white shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                : 'bg-gradient-to-b from-slate-700 to-slate-900 border-amber-300/45 text-amber-300 shadow-md'
            }`}
          >
            <span className="w-1.5 h-3.5 rounded-full bg-current opacity-85" />
            <span className="text-[9.5px] font-display font-extrabold tracking-wider">DRIFT</span>
          </button>

          {/* Tall Machined Brushed-Aluminum Floor Gas Pedal (arrows mode) */}
          {mode === 'buttons' && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setThrottleBtn('gas', true);
              }}
              onPointerUp={() => setThrottleBtn('gas', false)}
              onPointerCancel={() => setThrottleBtn('gas', false)}
              aria-label="Gas Pedal"
              className={`w-full h-[78px] sm:h-[90px] rounded-t-2xl rounded-b-md border flex flex-col items-center justify-between py-2 transition-transform ${
                activeBtns.gas
                  ? 'translate-y-1 bg-gradient-to-b from-emerald-600/90 to-emerald-950 border-emerald-200 text-white shadow-[0_0_20px_rgba(16,185,129,0.55)]'
                  : 'bg-gradient-to-b from-slate-500/85 via-slate-700/95 to-slate-950 border-emerald-300/50 text-emerald-100 shadow-[0_8px_16px_rgba(2,6,15,0.7)]'
              }`}
            >
              <div
                className={`w-8 h-1 rounded-full ${
                  activeBtns.gas ? 'bg-emerald-300 shadow-[0_0_8px_#6ee7b7]' : 'bg-emerald-400/85'
                }`}
              />
              {/* Machined Aluminum Grip Holes & Treads */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-950/80 border border-white/25" />
                  <span className="w-2 h-2 rounded-full bg-slate-950/80 border border-white/25" />
                </div>
                <div className="w-8 h-[2.5px] bg-slate-950/80 border-b border-white/25 rounded-full" />
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-950/80 border border-white/25" />
                  <span className="w-2 h-2 rounded-full bg-slate-950/80 border border-white/25" />
                </div>
              </div>
              <span className="text-[9.5px] font-display font-extrabold tracking-widest">GAS</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
