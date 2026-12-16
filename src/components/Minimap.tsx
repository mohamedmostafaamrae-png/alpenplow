import React, { useEffect, useRef } from 'react';
import { Fuel } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface MinimapProps {
  hud: HudSnapshot;
  renderSnowLayer?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  compact?: boolean;
}

export const Minimap: React.FC<MinimapProps> = ({ hud, renderSnowLayer, compact = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const width = compact ? 122 : 168;
  const height = compact ? 76 : 104;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = width;
    const h = height;
    const bx = Math.max(10, hud.boundX);
    const bz = Math.max(10, hud.boundZ);
    const spanX = bx * 2;
    const spanZ = bz * 2;

    const toPxX = (wx: number) => ((wx + bx) / spanX) * w;
    const toPxY = (wz: number) => ((wz + bz) / spanZ) * h;

    // 1. Real-time snow vs cleared dark asphalt radar terrain
    if (renderSnowLayer) {
      renderSnowLayer(ctx, w, h);
    } else {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(0, 0, w, h);
    }

    // 2. GTA 6 subtle Vice-City tactical grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const px = toPxX(hud.truckX);
    const py = toPxY(hud.truckZ);
    const fx = toPxX(hud.fuelStation.x);
    const fy = toPxY(hud.fuelStation.z);

    // 3. GTA-style glowing GPS route line to Alpine Fuel when fuel < 38%
    if (hud.fuelRatio < 0.38) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = hud.fuelRatio < 0.2 ? '#fb7185' : '#e879f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(fx, py);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Pedestrian & Animal Radar Blips (GTA style crisp dots)
    for (let i = 0; i < hud.pedestriansMap.length; i++) {
      const ped = hud.pedestriansMap[i];
      const pedX = toPxX(ped.x);
      const pedY = toPxY(ped.z);
      ctx.fillStyle =
        ped.kind === 'child' ? '#f472b6' : ped.kind === 'animal' ? '#fb923c' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(pedX, pedY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Collectibles (gold coins)
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < hud.tipsMap.length; i++) {
      const t = hud.tipsMap[i];
      const tx = toPxX(t.x);
      const ty = toPxY(t.z);
      ctx.beginPath();
      ctx.arc(tx, ty, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Active Fuel Jerrycans
    for (let i = 0; i < hud.jerrycans.length; i++) {
      const c = hud.jerrycans[i];
      const cx = toPxX(c.x);
      const cy = toPxY(c.z);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(cx - 2, cy - 2, 4, 4);
    }

    // 7. Alpine Fuel Gas Station Marker
    ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
    ctx.beginPath();
    ctx.arc(fx, fy, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(fx - 4, fy - 4, 8, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F', fx, fy + 0.4);

    // 8. GTA 6 Player Directional Chevron & FOV Beam
    const angle = Math.atan2(Math.sin(hud.truckYaw), Math.cos(hud.truckYaw));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-angle + Math.PI);

    const beamGrad = ctx.createLinearGradient(0, 0, 0, -14);
    beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0.46)');
    beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(-5.8, -14);
    ctx.lineTo(5.8, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hud.fuelRatio < 0.22 ? '#fb7185' : '#22d3ee';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -5.6);
    ctx.lineTo(4.2, 4.2);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.2, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [
    width,
    height,
    hud.boundX,
    hud.boundZ,
    hud.truckX,
    hud.truckZ,
    hud.truckYaw,
    hud.fuelStation.x,
    hud.fuelStation.z,
    hud.fuelRatio,
    hud.jerrycans,
    hud.tipsMap,
    hud.pedestriansMap,
    renderSnowLayer,
  ]);

  const lowFuel = hud.fuelRatio < 0.24;

  return (
    <div className="relative rounded-md overflow-hidden border border-cyan-300/45 bg-[#080f1d] shadow-[0_6px_18px_rgba(4,9,20,0.75)] select-none pointer-events-none shrink-0">
      {/* Vice-Neon Razor Top Accent Hairline */}
      <div className="h-[1.5px] w-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300" />

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="block"
          style={{ width, height }}
        />

        {/* North Compass Pip */}
        <span className="absolute top-1 left-1 px-1 rounded-sm bg-slate-950/75 text-[7.5px] font-bold tracking-wider text-cyan-300">
          N
        </span>

        {/* Stage / Expansion Tier Pip */}
        <span className="absolute top-1 right-1 px-1 rounded-sm bg-slate-950/75 font-mono-tabular text-[7.5px] font-bold text-slate-200">
          T{hud.expansionTier}
        </span>

        {/* Low Fuel / Refuel Overlay Badge */}
        {(lowFuel || hud.isRefueling) && (
          <span
            className={`absolute bottom-1 left-1 inline-flex items-center gap-0.5 px-1 rounded-sm text-[7.5px] font-bold ${
              hud.isRefueling ? 'bg-emerald-600/90 text-white' : 'bg-rose-600/90 text-white'
            }`}
          >
            <Fuel className="w-2 h-2" />
            <span>{hud.isRefueling ? 'FILL' : `${Math.round(hud.fuelRatio * 100)}%`}</span>
          </span>
        )}
      </div>

      {/* GTA-Style Flush Dual Micro Bars (Fuel + Nitro) */}
      <div className="grid grid-cols-2 gap-[2px] bg-slate-950/95 p-[2px]">
        <div className="h-[3.5px] bg-slate-800/90 overflow-hidden rounded-[1px]">
          <div
            className={`h-full origin-left ${
              hud.isRefueling
                ? 'bg-emerald-400'
                : lowFuel
                  ? 'bg-rose-500'
                  : 'bg-emerald-400'
            }`}
            style={{ transform: `scaleX(${Math.max(0.02, hud.fuelRatio)})` }}
          />
        </div>
        <div className="h-[3.5px] bg-slate-800/90 overflow-hidden rounded-[1px]">
          <div
            className={`h-full origin-left ${
              hud.boostActive ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ transform: `scaleX(${Math.max(0.02, hud.boostCharge)})` }}
          />
        </div>
      </div>
    </div>
  );
};
