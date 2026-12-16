import * as THREE from 'three';
import { MapId } from './types';

export interface RoadRect {
  x: number;
  z: number;
  w: number;
  h: number;
  kind: 'asphalt' | 'cobble' | 'driveway' | 'bridge';
}

export interface MapLayoutConfig {
  id: MapId;
  roads: RoadRect[];
  riverBand?: { z: number; h: number };
  spawn: [number, number, number]; // x, z, yaw
  fuelStation: { x: number; z: number; rotY: number };
  jerrycans: [number, number][];
  tips: [number, number][];
  drifts: [number, number][];
}

export const WORLD_SIZE = 156;
export const SNOW_GRID_RES = 192;

export const MAP_LAYOUTS: Record<MapId, MapLayoutConfig> = {
  village: {
    id: 'village',
    spawn: [0, 24, Math.PI / 2],
    fuelStation: { x: -26, z: 17.5, rotY: 0 },
    jerrycans: [
      [28, 24],
      [-34, -14],
      [34, -20],
      [18, 0],
      [54, 0],
      [-54, 0],
    ],
    roads: [
      // Core town plaza & inner avenues
      { x: 0, z: -24, w: 92, h: 10.5, kind: 'asphalt' },
      { x: 0, z: 24, w: 92, h: 10.5, kind: 'asphalt' },
      { x: 0, z: 0, w: 92, h: 11.5, kind: 'asphalt' },
      { x: -34, z: 0, w: 10.5, h: 74, kind: 'asphalt' },
      { x: 0, z: 0, w: 11.5, h: 74, kind: 'asphalt' },
      { x: 34, z: 0, w: 10.5, h: 74, kind: 'asphalt' },
      { x: 0, z: 0, w: 28, h: 26, kind: 'cobble' },
      { x: -17, z: -14.5, w: 8, h: 9, kind: 'driveway' },
      { x: 17, z: -14.5, w: 8, h: 9, kind: 'driveway' },
      { x: -17, z: 14.5, w: 8, h: 9, kind: 'driveway' },
      { x: 17, z: 14.5, w: 8, h: 9, kind: 'driveway' },
      { x: -17, z: -34, w: 8, h: 9, kind: 'driveway' },
      { x: 17, z: 34, w: 8, h: 9, kind: 'driveway' },
      // Outer Expansion Perimeter Ring (revealed as borders expand)
      { x: 0, z: -52, w: 132, h: 10.5, kind: 'asphalt' },
      { x: 0, z: 52, w: 132, h: 10.5, kind: 'asphalt' },
      { x: -60, z: 0, w: 10.5, h: 114, kind: 'asphalt' },
      { x: 60, z: 0, w: 10.5, h: 114, kind: 'asphalt' },
      { x: -47, z: 0, w: 16, h: 10.5, kind: 'asphalt' },
      { x: 47, z: 0, w: 16, h: 10.5, kind: 'asphalt' },
      { x: 0, z: -42, w: 10.5, h: 16, kind: 'asphalt' },
      { x: 0, z: 42, w: 10.5, h: 16, kind: 'asphalt' },
    ],
    tips: [
      [24, 24],
      [34, 8],
      [34, -14],
      [22, -24],
      [-22, -24],
      [-34, -8],
      [-34, 14],
      [-22, 24],
      [0, -14],
      [0, 14],
      [17, -14.5],
      [-17, -14.5],
      [17, 14.5],
      [-17, 14.5],
      // Outer Expansion Coins
      [48, 0],
      [-48, 0],
      [0, 48],
      [0, -52],
      [60, 26],
      [60, -26],
      [-60, 26],
      [-60, -26],
      [32, 52],
      [-32, -52],
    ],
    drifts: [
      [12, 24],
      [-14, 24],
      [34, 0],
      [-34, 0],
      [15, -24],
      [-15, -24],
      [0, -28],
      [0, 28],
      // Outer Snowdrifts
      [60, 0],
      [-60, 0],
      [28, 52],
      [-28, -52],
    ],
  },
  resort: {
    id: 'resort',
    spawn: [-18, 26, Math.PI / 2],
    fuelStation: { x: 28, z: 18, rotY: 0 },
    jerrycans: [
      [-28, 26],
      [36, -18],
      [-36, -16],
      [0, -26],
      [56, 0],
      [-56, 0],
    ],
    roads: [
      { x: 0, z: -26, w: 86, h: 12, kind: 'asphalt' },
      { x: 0, z: 26, w: 86, h: 12, kind: 'asphalt' },
      { x: -36, z: 0, w: 12, h: 66, kind: 'asphalt' },
      { x: 36, z: 0, w: 12, h: 66, kind: 'asphalt' },
      { x: 0, z: 0, w: 80, h: 12, kind: 'asphalt' },
      { x: 0, z: 0, w: 34, h: 28, kind: 'cobble' },
      { x: -18, z: -15, w: 10, h: 9, kind: 'driveway' },
      { x: 18, z: -15, w: 10, h: 9, kind: 'driveway' },
      { x: -18, z: 15, w: 10, h: 9, kind: 'driveway' },
      { x: 18, z: 15, w: 10, h: 9, kind: 'driveway' },
      // Outer Alpine Gondola Loop
      { x: 0, z: -52, w: 132, h: 11, kind: 'asphalt' },
      { x: 0, z: 52, w: 132, h: 11, kind: 'asphalt' },
      { x: -61, z: 0, w: 11, h: 114, kind: 'asphalt' },
      { x: 61, z: 0, w: 11, h: 114, kind: 'asphalt' },
      { x: -49, z: 0, w: 16, h: 11, kind: 'asphalt' },
      { x: 49, z: 0, w: 16, h: 11, kind: 'asphalt' },
      { x: 0, z: 39, w: 11, h: 22, kind: 'asphalt' },
      { x: 0, z: -39, w: 11, h: 22, kind: 'asphalt' },
    ],
    tips: [
      [0, 26],
      [28, 26],
      [36, 12],
      [36, -12],
      [26, -26],
      [0, -26],
      [-26, -26],
      [-36, -10],
      [-36, 12],
      [-22, 0],
      [22, 0],
      [0, -10],
      [0, 10],
      [18, 15],
      // Outer Expansion Coins
      [61, 24],
      [61, -24],
      [-61, 24],
      [-61, -24],
      [0, 52],
      [0, -52],
      [35, -52],
      [-35, 52],
    ],
    drifts: [
      [12, 26],
      [-36, 0],
      [36, 0],
      [-12, -26],
      [14, -26],
      [18, 0],
      [-18, 0],
      [0, 26],
      [61, 0],
      [-61, 0],
      [0, 52],
      [0, -52],
    ],
  },
  harbor: {
    id: 'harbor',
    spawn: [-20, 22, Math.PI / 2],
    fuelStation: { x: -26, z: 29.5, rotY: Math.PI },
    jerrycans: [
      [28, 22],
      [-34, -18],
      [34, -18],
      [0, 22],
      [58, 22],
      [-58, -22],
    ],
    riverBand: { z: 0, h: 14 },
    roads: [
      { x: 0, z: -22, w: 94, h: 12, kind: 'asphalt' },
      { x: 0, z: 22, w: 94, h: 12, kind: 'asphalt' },
      { x: -34, z: 0, w: 11, h: 58, kind: 'bridge' },
      { x: 0, z: 0, w: 13, h: 58, kind: 'bridge' },
      { x: 34, z: 0, w: 11, h: 58, kind: 'bridge' },
      { x: 0, z: -22, w: 24, h: 16, kind: 'cobble' },
      { x: 0, z: 22, w: 24, h: 16, kind: 'cobble' },
      { x: -17, z: -31, w: 9, h: 8, kind: 'driveway' },
      { x: 17, z: -31, w: 9, h: 8, kind: 'driveway' },
      { x: -17, z: 31, w: 9, h: 8, kind: 'driveway' },
      { x: 17, z: 31, w: 9, h: 8, kind: 'driveway' },
      // Outer Harbor Causeways & Twin Outer Bridges
      { x: 0, z: -50, w: 132, h: 11, kind: 'asphalt' },
      { x: 0, z: 50, w: 132, h: 11, kind: 'asphalt' },
      { x: -60, z: 0, w: 11, h: 110, kind: 'bridge' },
      { x: 60, z: 0, w: 11, h: 110, kind: 'bridge' },
      { x: -49, z: 22, w: 18, h: 11, kind: 'asphalt' },
      { x: 49, z: 22, w: 18, h: 11, kind: 'asphalt' },
      { x: -49, z: -22, w: 18, h: 11, kind: 'asphalt' },
      { x: 49, z: -22, w: 18, h: 11, kind: 'asphalt' },
    ],
    tips: [
      [0, 22],
      [24, 22],
      [34, 6],
      [34, -8],
      [22, -22],
      [0, -22],
      [-22, -22],
      [-34, -8],
      [-34, 8],
      [0, 6],
      [0, -6],
      [-17, 22],
      [17, -22],
      [-38, 22],
      // Outer Harbor Coins
      [60, 0],
      [-60, 0],
      [60, 32],
      [-60, -32],
      [26, 50],
      [-26, 50],
      [26, -50],
      [-26, -50],
    ],
    drifts: [
      [0, 0],
      [34, 0],
      [-34, 0],
      [-14, 22],
      [14, 22],
      [-14, -22],
      [14, -22],
      [40, -22],
      [60, 18],
      [-60, -18],
      [0, 50],
      [0, -50],
    ],
  },
  summit: {
    id: 'summit',
    spawn: [0, 28, Math.PI / 2],
    fuelStation: { x: -28, z: 19.5, rotY: 0 },
    jerrycans: [
      [28, 28],
      [-38, -16],
      [38, -16],
      [0, -28],
      [58, 0],
      [-58, 0],
    ],
    roads: [
      { x: 0, z: -28, w: 92, h: 11, kind: 'asphalt' },
      { x: 0, z: 28, w: 92, h: 11, kind: 'asphalt' },
      { x: -38, z: 0, w: 11, h: 68, kind: 'asphalt' },
      { x: 38, z: 0, w: 11, h: 68, kind: 'asphalt' },
      { x: 0, z: 0, w: 90, h: 11, kind: 'asphalt' },
      { x: 0, z: 0, w: 11, h: 68, kind: 'asphalt' },
      { x: 0, z: 0, w: 26, h: 24, kind: 'cobble' },
      { x: -19, z: -15, w: 9, h: 9, kind: 'driveway' },
      { x: 19, z: -15, w: 9, h: 9, kind: 'driveway' },
      { x: -19, z: 15, w: 9, h: 9, kind: 'driveway' },
      { x: 19, z: 15, w: 9, h: 9, kind: 'driveway' },
      // Outer Summit Ring Highway
      { x: 0, z: -53, w: 134, h: 11, kind: 'asphalt' },
      { x: 0, z: 53, w: 134, h: 11, kind: 'asphalt' },
      { x: -61, z: 0, w: 11, h: 116, kind: 'asphalt' },
      { x: 61, z: 0, w: 11, h: 116, kind: 'asphalt' },
      { x: -50, z: 0, w: 18, h: 11, kind: 'asphalt' },
      { x: 50, z: 0, w: 18, h: 11, kind: 'asphalt' },
      { x: 0, z: -41, w: 11, h: 18, kind: 'asphalt' },
      { x: 0, z: 41, w: 11, h: 18, kind: 'asphalt' },
    ],
    tips: [
      [22, 28],
      [38, 14],
      [38, -14],
      [22, -28],
      [-22, -28],
      [-38, -14],
      [-38, 14],
      [-22, 28],
      [0, -16],
      [0, 16],
      [20, 0],
      [-20, 0],
      [-19, -15],
      [19, 15],
      // Outer Summit Coins
      [61, 24],
      [-61, 24],
      [61, -24],
      [-61, -24],
      [32, 53],
      [-32, -53],
      [0, 53],
      [0, -53],
    ],
    drifts: [
      [12, 28],
      [-14, 28],
      [38, 0],
      [-38, 0],
      [14, -28],
      [-14, -28],
      [0, -14],
      [0, 14],
      [61, 0],
      [-61, 0],
      [28, 53],
      [-28, -53],
    ],
  },
};

export function isPointOnRoad(wx: number, wz: number, mapId: MapId = 'village'): boolean {
  const layout = MAP_LAYOUTS[mapId] ?? MAP_LAYOUTS.village;
  for (let i = 0; i < layout.roads.length; i++) {
    const r = layout.roads[i];
    if (
      wx >= r.x - r.w * 0.5 &&
      wx <= r.x + r.w * 0.5 &&
      wz >= r.z - r.h * 0.5 &&
      wz <= r.z + r.h * 0.5
    ) {
      return true;
    }
  }
  return false;
}

export function createTownGroundTexture(
  maxAnisotropy: number,
  mapId: MapId = 'village'
): THREE.CanvasTexture {
  const layout = MAP_LAYOUTS[mapId] ?? MAP_LAYOUTS.village;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich alpine earth / moss base under snowfield
  ctx.fillStyle = '#4e5d54';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5000; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(20,32,26,0.09)';
    ctx.fillRect(px, py, 3, 3);
  }

  const worldToPx = (v: number) => ((v + WORLD_SIZE * 0.5) / WORLD_SIZE) * size;
  const scalePx = (v: number) => (v / WORLD_SIZE) * size;

  // Optional Frozen Alpine River for Harbor map
  if (layout.riverBand) {
    const rz = worldToPx(layout.riverBand.z);
    const rh = scalePx(layout.riverBand.h);
    // Stone embankments
    ctx.fillStyle = '#68707c';
    ctx.fillRect(0, rz - rh * 0.5 - 10, size, rh + 20);
    // Ice gradient water
    const iceGrad = ctx.createLinearGradient(0, rz - rh * 0.5, 0, rz + rh * 0.5);
    iceGrad.addColorStop(0, '#4c7596');
    iceGrad.addColorStop(0.5, '#72a7cc');
    iceGrad.addColorStop(1, '#4c7596');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(0, rz - rh * 0.5, size, rh);
    // Ice crack lines
    ctx.strokeStyle = 'rgba(225, 245, 255, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 20; x < size; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, rz - rh * 0.35);
      ctx.lineTo(x + 28, rz + (Math.random() - 0.5) * rh * 0.4);
      ctx.lineTo(x + 54, rz + rh * 0.3);
      ctx.stroke();
    }
  }

  // Sidewalks & Granite Curbstones around roads
  for (const r of layout.roads) {
    const cx = worldToPx(r.x);
    const cz = worldToPx(r.z);
    const pw = scalePx(r.w);
    const ph = scalePx(r.h);
    ctx.fillStyle = '#8a94a0';
    ctx.fillRect(cx - pw * 0.5 - 8, cz - ph * 0.5 - 8, pw + 16, ph + 16);
    ctx.strokeStyle = '#5f6874';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - pw * 0.5 - 8, cz - ph * 0.5 - 8, pw + 16, ph + 16);
  }

  // Asphalt, Bridges, Cobble & Driveways
  for (const r of layout.roads) {
    const cx = worldToPx(r.x);
    const cz = worldToPx(r.z);
    const pw = scalePx(r.w);
    const ph = scalePx(r.h);

    if (r.kind === 'asphalt') {
      ctx.fillStyle = '#2d3541';
      ctx.fillRect(cx - pw * 0.5, cz - ph * 0.5, pw, ph);

      // Subtle darker dual tire wear lanes
      ctx.fillStyle = 'rgba(15, 20, 28, 0.28)';
      if (r.w > r.h) {
        ctx.fillRect(cx - pw * 0.5, cz - ph * 0.25, pw, ph * 0.14);
        ctx.fillRect(cx - pw * 0.5, cz + ph * 0.11, pw, ph * 0.14);
      } else {
        ctx.fillRect(cx - pw * 0.25, cz - ph * 0.5, pw * 0.14, ph);
        ctx.fillRect(cx + pw * 0.11, cz - ph * 0.5, pw * 0.14, ph);
      }

      // Asphalt mineral speckle
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      for (let s = 0; s < 360; s++) {
        ctx.fillRect(
          cx - pw * 0.5 + Math.random() * pw,
          cz - ph * 0.5 + Math.random() * ph,
          2,
          2
        );
      }
    } else if (r.kind === 'bridge') {
      ctx.fillStyle = '#3b434f';
      ctx.fillRect(cx - pw * 0.5, cz - ph * 0.5, pw, ph);
      // Stone bridge deck joints
      ctx.strokeStyle = 'rgba(200, 212, 224, 0.18)';
      ctx.lineWidth = 2;
      for (let y = cz - ph * 0.5 + 16; y < cz + ph * 0.5 - 12; y += 22) {
        ctx.beginPath();
        ctx.moveTo(cx - pw * 0.5, y);
        ctx.lineTo(cx + pw * 0.5, y);
        ctx.stroke();
      }
      // Side stone parapets
      ctx.fillStyle = '#9aa3af';
      ctx.fillRect(cx - pw * 0.5 - 3, cz - ph * 0.5, 6, ph);
      ctx.fillRect(cx + pw * 0.5 - 3, cz - ph * 0.5, 6, ph);
    } else if (r.kind === 'cobble') {
      ctx.fillStyle = '#535b68';
      ctx.fillRect(cx - pw * 0.5, cz - ph * 0.5, pw, ph);
      const step = 11;
      for (let y = cz - ph * 0.5 + 3; y < cz + ph * 0.5 - 3; y += step) {
        const offset = ((Math.floor(y / step) % 2) * step) / 2;
        for (let x = cx - pw * 0.5 + 3; x < cx + pw * 0.5 - 6; x += step) {
          const tone = 98 + Math.floor(Math.random() * 28);
          ctx.fillStyle = `rgb(${tone}, ${tone - 3}, ${tone + 7})`;
          ctx.fillRect(x + (offset % 6), y, step - 3, step - 3);
        }
      }
      ctx.strokeStyle = '#d6a461';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cz, scalePx(6.2), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#4c5462';
      ctx.fillRect(cx - pw * 0.5, cz - ph * 0.5, pw, ph);
    }
  }

  // Center Dashed Road Lines
  ctx.strokeStyle = 'rgba(245, 200, 92, 0.78)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 12]);
  for (const r of layout.roads) {
    if (r.kind !== 'asphalt' && r.kind !== 'bridge') continue;
    const cx = worldToPx(r.x);
    const cz = worldToPx(r.z);
    const pw = scalePx(r.w);
    const ph = scalePx(r.h);
    ctx.beginPath();
    if (r.w > r.h) {
      ctx.moveTo(cx - pw * 0.46, cz);
      ctx.lineTo(cx + pw * 0.46, cz);
    } else {
      ctx.moveTo(cx, cz - ph * 0.46);
      ctx.lineTo(cx, cz + ph * 0.46);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Crisp White Zebra Crosswalks near Plazas & Major Intersections
  const drawCrosswalk = (wx: number, wz: number, horizontal: boolean) => {
    const cx = worldToPx(wx);
    const cz = worldToPx(wz);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
    if (horizontal) {
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(cx + i * 9 - 2, cz - 14, 5, 28);
      }
    } else {
      for (let i = -3; i <= 3; i++) {
        ctx.fillRect(cx - 14, cz + i * 9 - 2, 28, 5);
      }
    }
  };
  if (mapId === 'village' || mapId === 'summit') {
    drawCrosswalk(-16, 0, true);
    drawCrosswalk(16, 0, true);
    drawCrosswalk(0, -15, false);
    drawCrosswalk(0, 15, false);
  } else if (mapId === 'resort') {
    drawCrosswalk(-19, 0, true);
    drawCrosswalk(19, 0, true);
  } else if (mapId === 'harbor') {
    drawCrosswalk(0, -12, false);
    drawCrosswalk(0, 12, false);
  }

  // Cast-iron Manhole Covers along avenues
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  for (const [mx, mz] of [
    [-24, 24],
    [24, 24],
    [-24, -24],
    [24, -24],
  ]) {
    const px = worldToPx(mx);
    const pz = worldToPx(mz);
    ctx.beginPath();
    ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Alpine Fuel Service Station Apron & Striped Refueling Bay
  {
    const fs = layout.fuelStation;
    const fx = worldToPx(fs.x);
    const fz = worldToPx(fs.z);
    const dirZ = Math.cos(fs.rotY); // +1 faces +Z, -1 faces -Z
    const bayZ = worldToPx(fs.z + dirZ * 1.4);
    const apronW = scalePx(10.6);
    const apronH = scalePx(9.2);
    ctx.save();
    ctx.fillStyle = '#4f5866';
    ctx.fillRect(fx - apronW * 0.5, bayZ - apronH * 0.5, apronW, apronH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(fx - apronW * 0.5, bayZ - apronH * 0.5, apronW, apronH);

    // Emerald & Amber Refueling Lane Box
    const laneZ = worldToPx(fs.z + dirZ * 2.55);
    const laneW = scalePx(7.4);
    const laneH = scalePx(3.6);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fillRect(fx - laneW * 0.5, laneZ - laneH * 0.5, laneW, laneH);
    ctx.strokeStyle = '#34d399';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx - laneW * 0.5, laneZ - laneH * 0.5, laneW, laneH);
    ctx.setLineDash([]);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createHazardStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1c2129';
  for (let x = -64; x < 320; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x - 16, 64);
    ctx.lineTo(x - 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTimberTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b5e42';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? '#784f36' : '#96674a';
    ctx.fillRect(0, y, 256, 21);
    ctx.fillStyle = 'rgba(40, 20, 10, 0.12)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(Math.random() * 140, y + 4 + g * 3, 90, 1);
    }
    ctx.fillStyle = 'rgba(20,10,5,0.34)';
    ctx.fillRect(0, y + 21, 256, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStoneWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#5c626d';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 24;
    let x = -offset;
    while (x < 256) {
      const w = 36 + Math.floor(Math.random() * 24);
      const shade = 92 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      ctx.fillRect(x + 2, r * rowH + 2, w - 4, rowH - 4);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createShopSignTexture(label: string, bgHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f5d08a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(10, 18, 34, 0.72)');
  grad.addColorStop(0.55, 'rgba(12, 22, 40, 0.34)');
  grad.addColorStop(1, 'rgba(12, 22, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.5, 'rgba(240, 248, 255, 0.75)');
  grad.addColorStop(1, 'rgba(240, 248, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
