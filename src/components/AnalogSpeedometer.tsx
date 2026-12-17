import React from 'react';

interface AnalogSpeedometerProps {
  speedKmh: number;
  rpmRatio: number;
  gearLabel: 'R' | 'N' | '1' | '2' | '3' | '4' | '5';
  boostCharge: number;
  boostActive: boolean;
  isDrifting: boolean;
  snowLoadRatio: number;
  compact?: boolean;
}

const MAX_DIAL_KMH = 100;
const START_ANGLE = -132;
const SWEEP_ANGLE = 264;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';
  const sweepFlag = endAngle >= startAngle ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${end.x} ${end.y}`;
}

export const AnalogSpeedometer: React.FC<AnalogSpeedometerProps> = ({
  speedKmh,
  rpmRatio,
  gearLabel,
  boostCharge,
  boostActive,
  isDrifting,
  snowLoadRatio,
  compact = false,
}) => {
  const clampedSpeed = Math.max(0, Math.min(MAX_DIAL_KMH, speedKmh));
  const speedRatio = clampedSpeed / MAX_DIAL_KMH;
  const needleAngle = START_ANGLE + speedRatio * SWEEP_ANGLE;
  const clampedRpm = Math.max(0, Math.min(1, rpmRatio));
  const rpmEndAngle = START_ANGLE + clampedRpm * SWEEP_ANGLE;

  const clampedBoost = Math.max(0, Math.min(1, boostCharge));
  const clampedLoad = Math.max(0, Math.min(1, snowLoadRatio));

  const sizeClass = compact
    ? 'w-[78px] h-[78px] sm:w-[96px] sm:h-[96px]'
    : 'w-[78px] h-[78px] sm:w-[102px] sm:h-[102px]';
  const cx = 80;
  const cy = 80;

  const majorMarks = [0, 20, 40, 60, 80, 100];
  const minorMarks = [10, 30, 50, 70, 90];

  // Integrated lower-left Salt Boost arc (140 deg -> 172 deg) & lower-right Load arc (220 deg -> 188 deg)
  const boostArcEnd = 142 + clampedBoost * 28;
  const loadArcEnd = 218 - clampedLoad * 28;

  return (
    <div
      className={`relative ${sizeClass} rounded-full select-none pointer-events-none shrink-0`}
      style={{
        boxShadow: boostActive
          ? '0 0 22px rgba(249, 115, 22, 0.45), 0 8px 20px rgba(4, 10, 20, 0.72)'
          : '0 8px 22px rgba(4, 10, 20, 0.68)',
      }}
      aria-label={`Speed ${Math.round(speedKmh)} km/h, Gear ${gearLabel}`}
    >
      <svg viewBox="0 0 160 160" className="w-full h-full block" aria-hidden="true">
        <defs>
          <radialGradient id="gtaDialFace" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#162033" />
            <stop offset="72%" stopColor="#0b1220" />
            <stop offset="100%" stopColor="#050912" />
          </radialGradient>
          <linearGradient id="gtaBezelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(226, 232, 240, 0.45)" />
            <stop offset="50%" stopColor="rgba(71, 85, 105, 0.4)" />
            <stop offset="100%" stopColor="rgba(148, 163, 184, 0.25)" />
          </linearGradient>
          <linearGradient id="gtaRpmGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="65%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
          <linearGradient id="gtaNeedleGrad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#fff7ed" />
          </linearGradient>
        </defs>

        {/* Pure Circular Razor-Rim Racing Gauge */}
        <circle
          cx={cx}
          cy={cy}
          r="78.8"
          fill="url(#gtaDialFace)"
          stroke="url(#gtaBezelGrad)"
          strokeWidth="1.4"
        />
        <circle
          cx={cx}
          cy={cy}
          r="74"
          fill="none"
          stroke="rgba(255, 255, 255, 0.06)"
          strokeWidth="0.7"
        />

        {/* Main RPM Track & Redline */}
        <path
          d={describeArc(cx, cy, 63, START_ANGLE, START_ANGLE + SWEEP_ANGLE)}
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d={describeArc(cx, cy, 63, START_ANGLE + SWEEP_ANGLE * 0.77, START_ANGLE + SWEEP_ANGLE)}
          fill="none"
          stroke="rgba(239, 68, 68, 0.48)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />

        {/* Live RPM Arc */}
        {clampedRpm > 0.02 && (
          <path
            d={describeArc(cx, cy, 63, START_ANGLE, rpmEndAngle)}
            fill="none"
            stroke={boostActive ? '#fb923c' : 'url(#gtaRpmGrad)'}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        )}

        {/* Integrated Lower-Rim Arcs (Nitro Boost Left, Plow Load Right) */}
        <path
          d={describeArc(cx, cy, 66, 142, 170)}
          fill="none"
          stroke="rgba(56, 189, 248, 0.18)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {clampedBoost > 0.03 && (
          <path
            d={describeArc(cx, cy, 66, 142, boostArcEnd)}
            fill="none"
            stroke={boostActive ? '#fb923c' : '#38bdf8'}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        <path
          d={describeArc(cx, cy, 66, 190, 218)}
          fill="none"
          stroke="rgba(251, 191, 36, 0.16)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {clampedLoad > 0.03 && (
          <path
            d={describeArc(cx, cy, 66, loadArcEnd, 218)}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        {/* Minor Ticks */}
        {minorMarks.map((val) => {
          const ang = START_ANGLE + (val / MAX_DIAL_KMH) * SWEEP_ANGLE;
          const p1 = polarToCartesian(cx, cy, 55, ang);
          const p2 = polarToCartesian(cx, cy, 49, ang);
          return (
            <line
              key={val}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="rgba(203, 213, 225, 0.52)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          );
        })}

        {/* Major Ticks & Numerals */}
        {majorMarks.map((val) => {
          const ang = START_ANGLE + (val / MAX_DIAL_KMH) * SWEEP_ANGLE;
          const p1 = polarToCartesian(cx, cy, 56, ang);
          const p2 = polarToCartesian(cx, cy, 46, ang);
          const labelPos = polarToCartesian(cx, cy, 36.5, ang);
          const isRed = val >= 80;
          return (
            <g key={val}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isRed ? '#f87171' : '#f8fafc'}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <text
                x={labelPos.x}
                y={labelPos.y + 3.5}
                textAnchor="middle"
                fill={isRed ? '#fca5a5' : '#cbd5e1'}
                fontSize="10.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Micro Status Indicators inside Dial */}
        <text
          x="59"
          y="60"
          textAnchor="middle"
          fill={isDrifting ? '#fbbf24' : 'rgba(148, 163, 184, 0.25)'}
          fontSize="8.5"
          fontWeight="800"
          letterSpacing="0.5"
        >
          DRIFT
        </text>
        <text
          x="101"
          y="60"
          textAnchor="middle"
          fill={boostActive ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)'}
          fontSize="8.5"
          fontWeight="800"
          letterSpacing="0.5"
        >
          NITRO
        </text>

        {/* Compact Digital Speed & Gear inside Lower Dial */}
        <text
          x="80"
          y="117"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="20"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {Math.round(speedKmh)}
        </text>
        <text
          x="80"
          y="128"
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="0.8"
        >
          KM/H
        </text>

        {/* Circular Gear Badge seated at bottom bezel */}
        <circle
          cx="80"
          cy="145"
          r="10"
          fill={gearLabel === 'R' ? '#e11d48' : boostActive ? '#0284c7' : '#1e293b'}
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.3"
        />
        <text
          x="80"
          y="148.8"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="10.5"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          {gearLabel}
        </text>

        {/* Sweeping Analog Needle */}
        <g transform={`rotate(${needleAngle} ${cx} ${cy})`}>
          <polygon points="77.4,86 82.6,86 80.8,24 79.2,24" fill="url(#gtaNeedleGrad)" />
          <circle cx={cx} cy={cy} r="7.5" fill="#e2e8f0" stroke="#0b1220" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="3" fill="#f97316" />
        </g>
      </svg>
    </div>
  );
};
