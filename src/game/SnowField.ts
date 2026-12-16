import * as THREE from 'three';
import { isPointOnRoad, SNOW_GRID_RES, WORLD_SIZE } from './textures';
import { MapId } from './types';

export interface PlowSweepResult {
  newlyClearedCells: number;
  snowVolumePushed: number;
}

export class SnowField {
  public readonly res = SNOW_GRID_RES;
  public readonly worldSize = WORLD_SIZE;
  public readonly data = new Uint8Array(SNOW_GRID_RES * SNOW_GRID_RES * 4);
  public readonly texture: THREE.DataTexture;
  public readonly mesh: THREE.Mesh;

  private readonly roadMask = new Uint8Array(SNOW_GRID_RES * SNOW_GRID_RES);
  private readonly snowFloat = new Float32Array(SNOW_GRID_RES * SNOW_GRID_RES);
  private totalRoadCells = 0;
  private clearedRoadCells = 0;
  private baseDepth = 1.0;
  private activeBoundX = 38;
  private activeBoundZ = 32;

  private readonly snowUniforms = {
    uSnowMap: { value: null as THREE.DataTexture | null },
    uTexelSize: { value: 1 / SNOW_GRID_RES },
    uTime: { value: 0 },
  };

  constructor() {
    this.setMapLayout('village', 38, 32);

    this.texture = new THREE.DataTexture(
      this.data,
      this.res,
      this.res,
      THREE.RGBAFormat,
      THREE.UnsignedByteType
    );
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.snowUniforms.uSnowMap.value = this.texture;

    const geo = new THREE.PlaneGeometry(this.worldSize, this.worldSize, 176, 176);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: '#f4f9ff',
      roughness: 0.78,
      metalness: 0.02,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowMap = this.snowUniforms.uSnowMap;
      shader.uniforms.uTexelSize = this.snowUniforms.uTexelSize;
      shader.uniforms.uTime = this.snowUniforms.uTime;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uSnowMap;
          uniform float uTexelSize;
          varying float vSnowHeight;
          varying vec3 vSnowWorld;`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          float sC = texture2D(uSnowMap, uv).r * 1.58;
          float sL = texture2D(uSnowMap, uv - vec2(uTexelSize, 0.0)).r * 1.58;
          float sR = texture2D(uSnowMap, uv + vec2(uTexelSize, 0.0)).r * 1.58;
          float sD = texture2D(uSnowMap, uv - vec2(0.0, uTexelSize)).r * 1.58;
          float sU = texture2D(uSnowMap, uv + vec2(0.0, uTexelSize)).r * 1.58;
          float hC = smoothstep(0.04, 0.28, sC) * 0.44 + max(0.0, sC - 0.96) * 0.56;
          float hL = smoothstep(0.04, 0.28, sL) * 0.44 + max(0.0, sL - 0.96) * 0.56;
          float hR = smoothstep(0.04, 0.28, sR) * 0.44 + max(0.0, sR - 0.96) * 0.56;
          float hD = smoothstep(0.04, 0.28, sD) * 0.44 + max(0.0, sD - 0.96) * 0.56;
          float hU = smoothstep(0.04, 0.28, sU) * 0.44 + max(0.0, sU - 0.96) * 0.56;
          objectNormal = normalize(vec3((hL - hR) * 2.1, 1.0, (hU - hD) * 2.1));`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float snowSample = texture2D(uSnowMap, uv).r * 1.58;
          vSnowHeight = snowSample;
          if (snowSample <= 0.045) {
            transformed.y -= 0.1;
          } else {
            float windRipple = sin(transformed.x * 1.45 + transformed.z * 0.85) * 0.022 * smoothstep(0.25, 0.9, snowSample);
            transformed.y += smoothstep(0.04, 0.28, snowSample) * 0.44 + max(0.0, snowSample - 0.96) * 0.56 + windRipple;
          }
          vSnowWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          varying float vSnowHeight;
          varying vec3 vSnowWorld;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (vSnowHeight < 0.048) discard;
          float glint = pow(max(0.0, sin(vSnowWorld.x * 19.3 + uTime * 0.65) * cos(vSnowWorld.z * 21.7 - uTime * 0.42)), 14.0);
          float microGrain = sin(vSnowWorld.x * 9.5) * cos(vSnowWorld.z * 9.5) * 0.02;
          vec3 slushEdge = vec3(0.58, 0.68, 0.78);
          vec3 shadowTint = vec3(0.79, 0.88, 0.98);
          vec3 pureSnow = vec3(0.985, 0.992, 1.0);
          float slushMix = smoothstep(0.048, 0.22, vSnowHeight);
          float bermBoost = clamp((vSnowHeight - 1.0) * 1.45, 0.0, 1.0);
          vec3 deepColor = mix(shadowTint, pureSnow, clamp(vSnowHeight * 0.72 + 0.3 + microGrain, 0.32, 1.0));
          diffuseColor.rgb = mix(slushEdge, deepColor, slushMix);
          diffuseColor.rgb += vec3(0.14, 0.16, 0.2) * glint + vec3(0.035, 0.045, 0.06) * bermBoost;`
        );
    };

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.y = 0.015;
    this.mesh.receiveShadow = true;

    this.reset(1.0);
  }

  public setMapLayout(mapId: MapId, boundX = 74, boundZ = 64): void {
    this.activeBoundX = boundX;
    this.activeBoundZ = boundZ;
    const half = this.worldSize * 0.5;
    const cellSize = this.worldSize / this.res;
    this.totalRoadCells = 0;

    for (let gz = 0; gz < this.res; gz++) {
      const wz = half - (gz + 0.5) * cellSize;
      for (let gx = 0; gx < this.res; gx++) {
        const wx = -half + (gx + 0.5) * cellSize;
        const idx = gz * this.res + gx;
        if (
          Math.abs(wx) <= this.activeBoundX &&
          Math.abs(wz) <= this.activeBoundZ &&
          isPointOnRoad(wx, wz, mapId)
        ) {
          this.roadMask[idx] = 1;
          this.totalRoadCells++;
        } else {
          this.roadMask[idx] = 0;
        }
      }
    }
  }

  public expandActiveBounds(mapId: MapId, boundX: number, boundZ: number): void {
    this.activeBoundX = boundX;
    this.activeBoundZ = boundZ;
    const half = this.worldSize * 0.5;
    const cellSize = this.worldSize / this.res;
    this.totalRoadCells = 0;
    this.clearedRoadCells = 0;

    for (let gz = 0; gz < this.res; gz++) {
      const wz = half - (gz + 0.5) * cellSize;
      for (let gx = 0; gx < this.res; gx++) {
        const wx = -half + (gx + 0.5) * cellSize;
        const idx = gz * this.res + gx;
        if (
          Math.abs(wx) <= this.activeBoundX &&
          Math.abs(wz) <= this.activeBoundZ &&
          isPointOnRoad(wx, wz, mapId)
        ) {
          this.roadMask[idx] = 1;
          this.totalRoadCells++;
          if (this.snowFloat[idx] < 0.14) {
            this.clearedRoadCells++;
          }
        } else {
          this.roadMask[idx] = 0;
        }
      }
    }
  }

  public reset(snowDepth: number): void {
    this.baseDepth = snowDepth;
    this.clearedRoadCells = 0;

    for (let gz = 0; gz < this.res; gz++) {
      for (let gx = 0; gx < this.res; gx++) {
        const idx = gz * this.res + gx;
        const driftNoise =
          Math.sin(gx * 0.14) * Math.cos(gz * 0.13) * 0.16 +
          Math.sin((gx + gz) * 0.07) * 0.08;
        const depth = Math.max(0.55, Math.min(1.45, snowDepth + driftNoise));
        this.snowFloat[idx] = depth;
        this.syncCellToBytes(idx, depth);
      }
    }

    this.texture.needsUpdate = true;
  }

  private syncCellToBytes(idx: number, val: number): void {
    const byte = Math.max(0, Math.min(255, Math.round((val / 1.58) * 255)));
    const p = idx * 4;
    this.data[p] = byte;
    this.data[p + 1] = byte;
    this.data[p + 2] = byte;
    this.data[p + 3] = 255;
  }

  public sampleDepthAt(wx: number, wz: number): number {
    const half = this.worldSize * 0.5;
    const gx = Math.floor(((wx + half) / this.worldSize) * this.res);
    const gz = Math.floor(((half - wz) / this.worldSize) * this.res);
    if (gx < 0 || gx >= this.res || gz < 0 || gz >= this.res) return 0.9;
    return this.snowFloat[gz * this.res + gx];
  }

  /**
   * Sweeps the snowplow blade across the snow grid with realistic angled-moldboard
   * discharge windrow berms, subtle slush edges, and automatic sub-stepping.
   */
  public sweepPlow(
    prevBladeX: number,
    prevBladeZ: number,
    bladeCenterX: number,
    bladeCenterZ: number,
    rightX: number,
    rightZ: number,
    fwdX: number,
    fwdZ: number,
    bladeWidth: number,
    spreaderX: number,
    spreaderZ: number,
    spreaderLevel: number,
    isVBlade = false
  ): PlowSweepResult {
    const half = this.worldSize * 0.5;
    const cellSize = this.worldSize / this.res;
    const halfW = bladeWidth * 0.5 + 0.22;
    const reachF = 1.24;
    const reachB = 1.42;
    const bermPad = 1.15;

    const moveDist = Math.hypot(bladeCenterX - prevBladeX, bladeCenterZ - prevBladeZ);
    const subSteps = Math.max(1, Math.min(8, Math.ceil(moveDist / 0.45)));

    let newlyClearedCells = 0;
    let snowVolumePushed = 0;
    let dirty = false;

    for (let step = 0; step < subSteps; step++) {
      const t = subSteps === 1 ? 1 : (step + 1) / subSteps;
      const bx = prevBladeX + (bladeCenterX - prevBladeX) * t;
      const bz = prevBladeZ + (bladeCenterZ - prevBladeZ) * t;

      const boundR = halfW + bermPad + 1.35;
      const minGx = Math.max(0, Math.floor(((bx - boundR + half) / this.worldSize) * this.res));
      const maxGx = Math.min(
        this.res - 1,
        Math.ceil(((bx + boundR + half) / this.worldSize) * this.res)
      );
      const minGz = Math.max(0, Math.floor(((half - (bz + boundR)) / this.worldSize) * this.res));
      const maxGz = Math.min(
        this.res - 1,
        Math.ceil(((half - (bz - boundR)) / this.worldSize) * this.res)
      );

      for (let gz = minGz; gz <= maxGz; gz++) {
        const wz = half - (gz + 0.5) * cellSize;
        const dz = wz - bz;
        for (let gx = minGx; gx <= maxGx; gx++) {
          const wx = -half + (gx + 0.5) * cellSize;
          const dx = wx - bx;

          const localR = dx * rightX + dz * rightZ;
          const localF = dx * fwdX + dz * fwdZ;

          const idx = gz * this.res + gx;
          const prev = this.snowFloat[idx];

          // Angled moldboard lead along blade width (V-plow pushes both ways, angled blade pushes slightly left/right)
          const bladeSweepShift = isVBlade ? -Math.abs(localR) * 0.22 : localR * 0.16;
          if (Math.abs(localR) <= halfW && localF >= -reachB && localF <= reachF + bladeSweepShift) {
            if (prev > 0.03) {
              snowVolumePushed += prev;
              // Leave crisp clean cut in center; subtle ultra-thin slush trace only on extreme outermost edge
              const edgeFrac = Math.abs(localR) / halfW;
              const residual = edgeFrac > 0.94 ? Math.min(prev, 0.075) : 0.0;
              if (this.roadMask[idx] === 1 && prev >= 0.14 && residual < 0.14) {
                this.clearedRoadCells++;
                newlyClearedCells++;
              }
              this.snowFloat[idx] = residual;
              this.syncCellToBytes(idx, residual);
              dirty = true;
            }
          } else if (
            step === subSteps - 1 &&
            Math.abs(localR) > halfW &&
            Math.abs(localR) <= halfW + bermPad &&
            localF >= -0.75 &&
            localF <= 0.85 &&
            prev >= 0.16 &&
            prev < 1.54
          ) {
            // Realistic snow windrow berm piled on the discharge side (+R side or both sides on V-plow)
            const onDischargeSide = isVBlade || localR > 0;
            const addAmt =
              (onDischargeSide ? 0.068 : 0.022) *
              (1 - (Math.abs(localR) - halfW) / bermPad);
            if (addAmt > 0.004 && (this.roadMask[idx] === 0 || onDischargeSide)) {
              const cap = this.roadMask[idx] === 1 ? 1.32 : 1.56;
              const next = Math.min(cap, prev + addAmt);
              if (next > prev) {
                this.snowFloat[idx] = next;
                this.syncCellToBytes(idx, next);
                dirty = true;
              }
            }
          }
        }
      }
    }

    // Rear Heated Salt Spreader (Lv 2+)
    if (spreaderLevel >= 2) {
      const spreadRadius = 1.95 + (spreaderLevel - 2) * 0.65;
      const sMinGx = Math.max(0, Math.floor(((spreaderX - spreadRadius + half) / this.worldSize) * this.res));
      const sMaxGx = Math.min(this.res - 1, Math.ceil(((spreaderX + spreadRadius + half) / this.worldSize) * this.res));
      const sMinGz = Math.max(0, Math.floor(((half - (spreaderZ + spreadRadius)) / this.worldSize) * this.res));
      const sMaxGz = Math.min(this.res - 1, Math.ceil(((half - (spreaderZ - spreadRadius)) / this.worldSize) * this.res));
      const rSq = spreadRadius * spreadRadius;

      for (let gz = sMinGz; gz <= sMaxGz; gz++) {
        const wz = half - (gz + 0.5) * cellSize;
        const dz = wz - spreaderZ;
        for (let gx = sMinGx; gx <= sMaxGx; gx++) {
          const wx = -half + (gx + 0.5) * cellSize;
          const dx = wx - spreaderX;
          if (dx * dx + dz * dz <= rSq) {
            const idx = gz * this.res + gx;
            const prev = this.snowFloat[idx];
            if (prev > 0.03) {
              snowVolumePushed += prev * 0.45;
              if (this.roadMask[idx] === 1 && prev >= 0.14) {
                this.clearedRoadCells++;
                newlyClearedCells++;
              }
              this.snowFloat[idx] = 0.0;
              this.syncCellToBytes(idx, 0.0);
              dirty = true;
            }
          }
        }
      }
    }

    if (dirty) {
      this.texture.needsUpdate = true;
    }

    return { newlyClearedCells, snowVolumePushed };
  }

  public tickFlurry(dt: number, flurryRate: number, elapsed: number): void {
    this.snowUniforms.uTime.value = elapsed;
    if (flurryRate <= 0) return;

    const updates = Math.ceil(flurryRate * dt * 2600);
    let dirty = false;
    for (let i = 0; i < updates; i++) {
      const idx = Math.floor(Math.random() * (this.res * this.res));
      const cur = this.snowFloat[idx];
      if (cur > 0.08 && cur < this.baseDepth * 1.1) {
        const next = Math.min(this.baseDepth * 1.1, cur + 0.04);
        if (this.roadMask[idx] === 1 && cur < 0.14 && next >= 0.14) {
          this.clearedRoadCells = Math.max(0, this.clearedRoadCells - 1);
        }
        this.snowFloat[idx] = next;
        this.syncCellToBytes(idx, next);
        dirty = true;
      }
    }
    if (dirty) this.texture.needsUpdate = true;
  }

  public getClearedPercent(): number {
    if (this.totalRoadCells === 0) return 0;
    return Math.min(100, (this.clearedRoadCells / this.totalRoadCells) * 100);
  }

  public drawMinimapCoverage(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    boundX: number,
    boundZ: number
  ): void {
    // GTA 6 Dark Charcoal Terrain Base
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(0, 0, width, height);

    const half = this.worldSize * 0.5;
    const cellSize = this.worldSize / this.res;
    const spanX = boundX * 2;
    const spanZ = boundZ * 2;

    const minGx = Math.max(0, Math.floor(((-boundX + half) / this.worldSize) * this.res));
    const maxGx = Math.min(this.res - 1, Math.ceil(((boundX + half) / this.worldSize) * this.res));
    const minGz = Math.max(0, Math.floor(((half - boundZ) / this.worldSize) * this.res));
    const maxGz = Math.min(this.res - 1, Math.ceil(((half + boundZ) / this.worldSize) * this.res));

    const pw = Math.ceil(((cellSize * 2) / spanX) * width) + 0.8;
    const ph = Math.ceil(((cellSize * 2) / spanZ) * height) + 0.8;

    for (let gz = minGz; gz <= maxGz; gz += 2) {
      const wz = half - (gz + 0.5) * cellSize;
      const py = ((wz + boundZ) / spanZ) * height;
      for (let gx = minGx; gx <= maxGx; gx += 2) {
        const idx = gz * this.res + gx;
        if (this.roadMask[idx] !== 1) continue;

        const wx = -half + (gx + 0.5) * cellSize;
        const px = ((wx + boundX) / spanX) * width;
        const depth = this.snowFloat[idx];
        ctx.fillStyle = depth < 0.14 ? '#334155' : '#dbeafe';
        ctx.fillRect(px - pw * 0.5, py - ph * 0.5, pw, ph);
      }
    }
  }
}
