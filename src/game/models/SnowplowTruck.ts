import * as THREE from 'three';
import {
  createContactShadowTexture,
  createHazardStripeTexture,
  createSoftParticleTexture,
} from '../textures';
import { PaintId, PAINT_OPTIONS, UpgradeKey, VehicleId, VEHICLES, WheelStyleId } from '../types';

function currentStyleIsTrack(style: WheelStyleId): boolean {
  return style === 'tracks';
}

export interface WheelBuildMaterials {
  tire: THREE.Material;
  rim: THREE.Material;
  accent: THREE.Material;
  steel: THREE.Material;
  chrome: THREE.Material;
  chassis: THREE.Material;
  caliper: THREE.Material;
}

export function buildSculptedWheelMesh(
  radius: number,
  width: number,
  style: WheelStyleId,
  materials: WheelBuildMaterials
): THREE.Group {
  const wGroup = new THREE.Group();
  const effRadius = style === 'monster' ? radius * 1.18 : radius;
  const effWidth = style === 'monster' ? width * 1.42 : width;
  const halfW = effWidth * 0.5;
  const rimR = effRadius * 0.56;

  // 1. Sculpted LatheGeometry rubber tire profile (curved radial sidewalls + bead seat + crown groove)
  const tirePts = [
    new THREE.Vector2(rimR * 0.94, -halfW * 0.8),
    new THREE.Vector2(effRadius * 0.8, -halfW * 0.98),
    new THREE.Vector2(effRadius * 0.95, -halfW * 0.94),
    new THREE.Vector2(effRadius * 0.995, -halfW * 0.65),
    new THREE.Vector2(effRadius, -halfW * 0.14),
    new THREE.Vector2(effRadius * 0.975, 0),
    new THREE.Vector2(effRadius, halfW * 0.14),
    new THREE.Vector2(effRadius * 0.995, halfW * 0.65),
    new THREE.Vector2(effRadius * 0.95, halfW * 0.94),
    new THREE.Vector2(effRadius * 0.8, halfW * 0.98),
    new THREE.Vector2(rimR * 0.94, halfW * 0.8),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 32);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, materials.tire);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wGroup.add(tire);

  // Subtle molded sidewall rib rings
  [-halfW * 0.91, halfW * 0.91].forEach((sx) => {
    const sideRib = new THREE.Mesh(
      new THREE.TorusGeometry(effRadius * 0.78, 0.015, 6, 28),
      materials.tire
    );
    sideRib.rotation.y = Math.PI / 2;
    sideRib.position.x = sx;
    wGroup.add(sideRib);
  });

  // Flush angled chevron shoulder tread blocks around circumference
  const lugCount = style === 'monster' ? 16 : 20;
  const lugH = style === 'monster' ? 0.038 : 0.022;
  const lugLen = style === 'monster' ? 0.095 : 0.065;
  const lugGeo = new THREE.BoxGeometry(effWidth * 0.36, lugH, lugLen);
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    [-1, 1].forEach((side) => {
      const tread = new THREE.Mesh(lugGeo, materials.tire);
      const aOff = a + (side > 0 ? 0.08 : 0);
      tread.position.set(
        side * effWidth * 0.25,
        Math.sin(aOff) * effRadius * 0.995,
        Math.cos(aOff) * effRadius * 0.995
      );
      tread.rotation.x = -aOff;
      tread.rotation.y = side * 0.28;
      wGroup.add(tread);
    });
  }

  // 2. Concave Stepped Alloy Wheel Barrel (LatheGeometry stepped inner dish & lip!)
  const barrelPts = [
    new THREE.Vector2(rimR * 0.96, -halfW * 0.82),
    new THREE.Vector2(rimR * 0.82, -halfW * 0.56),
    new THREE.Vector2(rimR * 0.72, -halfW * 0.12),
    new THREE.Vector2(rimR * 0.72, halfW * 0.24),
    new THREE.Vector2(rimR * 0.84, halfW * 0.62),
    new THREE.Vector2(rimR * 0.98, halfW * 0.82),
    new THREE.Vector2(rimR * 0.96, halfW * 0.86),
    new THREE.Vector2(rimR * 0.78, halfW * 0.55),
    new THREE.Vector2(rimR * 0.68, halfW * 0.22),
    new THREE.Vector2(rimR * 0.68, -halfW * 0.22),
    new THREE.Vector2(rimR * 0.78, -halfW * 0.55),
    new THREE.Vector2(rimR * 0.96, -halfW * 0.86),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelPts, 28);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(
    barrelGeo,
    style === 'monster' ? materials.steel : materials.chrome
  );
  wGroup.add(barrel);

  // Outer & Inner Polished Rim Lip Rings
  [-halfW * 0.83, halfW * 0.83].forEach((rx) => {
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(rimR * 0.96, 0.024, 8, 26),
      style === 'monster' ? materials.accent : materials.chrome
    );
    lip.rotation.y = Math.PI / 2;
    lip.position.x = rx;
    wGroup.add(lip);
  });

  // 3. Ventilated Brake Rotor + Multi-Piston Red Caliper inside barrel
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.68, rimR * 0.68, effWidth * 0.14, 22),
    materials.steel
  );
  rotor.rotation.z = Math.PI / 2;
  wGroup.add(rotor);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(effWidth * 0.24, rimR * 0.34, rimR * 0.24),
    materials.caliper
  );
  caliper.position.set(0, rimR * 0.38, -rimR * 0.28);
  wGroup.add(caliper);

  // 4. Sculpted Tapered Forged Twin-Spokes on Outer & Inner Faces (NOT protruding boxes!)
  const spokeShape = new THREE.Shape();
  spokeShape.moveTo(-rimR * 0.11, rimR * 0.24);
  spokeShape.lineTo(rimR * 0.11, rimR * 0.24);
  spokeShape.lineTo(rimR * 0.068, rimR * 0.88);
  spokeShape.lineTo(-rimR * 0.068, rimR * 0.88);
  spokeShape.closePath();
  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, {
    depth: effWidth * 0.14,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  spokeGeo.center();
  spokeGeo.rotateY(Math.PI / 2);

  const spokeMat = style === 'monster' ? materials.accent : materials.chrome;
  const spokeCount = 6;
  [-halfW * 0.56, halfW * 0.56].forEach((faceX) => {
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.position.set(faceX, Math.sin(a) * rimR * 0.54, Math.cos(a) * rimR * 0.54);
      spoke.rotation.x = -a + Math.PI / 2;
      wGroup.add(spoke);
    }
  });

  // 5. Machined Center Hub + 6 Hex Lug Nuts on Both Sides
  const centerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.34, rimR * 0.34, effWidth * 0.72, 16),
    style === 'studded' || style === 'monster' ? materials.accent : materials.chassis
  );
  centerHub.rotation.z = Math.PI / 2;
  wGroup.add(centerHub);

  const capDome = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.21, rimR * 0.24, effWidth * 0.86, 14),
    materials.chrome
  );
  capDome.rotation.z = Math.PI / 2;
  wGroup.add(capDome);

  const lugNutGeo = new THREE.CylinderGeometry(0.02, 0.02, effWidth * 0.78, 6);
  lugNutGeo.rotateZ(Math.PI / 2);
  for (let l = 0; l < 6; l++) {
    const la = (l / 6) * Math.PI * 2 + 0.3;
    const nut = new THREE.Mesh(lugNutGeo, materials.chrome);
    nut.position.set(0, Math.sin(la) * rimR * 0.27, Math.cos(la) * rimR * 0.27);
    wGroup.add(nut);
  }

  if (style === 'studded') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI;
      const chain = new THREE.Mesh(
        new THREE.TorusGeometry(effRadius * 1.005, 0.022, 6, 22),
        materials.chrome
      );
      chain.rotation.y = a;
      chain.scale.set(1, 1, effWidth / (effRadius * 2));
      wGroup.add(chain);
    }
  } else if (style === 'monster') {
    const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, effWidth * 0.88, 6);
    boltGeo.rotateZ(Math.PI / 2);
    for (let b = 0; b < 12; b++) {
      const ba = (b / 12) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, materials.chrome);
      bolt.position.set(0, Math.sin(ba) * rimR * 0.94, Math.cos(ba) * rimR * 0.94);
      wGroup.add(bolt);
    }
  }

  return wGroup;
}

export function buildTrackPodMesh(
  length: number,
  height: number,
  width: number,
  isLongTankTrack: boolean,
  materials: WheelBuildMaterials,
  rollersOut?: THREE.Object3D[]
): THREE.Group {
  const pod = new THREE.Group();
  const halfL = length * 0.5;
  const r = height * 0.45;
  const beltShape = new THREE.Shape();

  if (isLongTankTrack) {
    beltShape.moveTo(-halfL + r, -height * 0.47);
    beltShape.lineTo(halfL - r, -height * 0.47);
    beltShape.quadraticCurveTo(halfL + 0.1, 0, halfL - r * 0.72, height * 0.47);
    beltShape.lineTo(-halfL + r * 0.72, height * 0.47);
    beltShape.quadraticCurveTo(-halfL - 0.1, 0, -halfL + r, -height * 0.47);
  } else {
    beltShape.moveTo(-halfL + 0.14, -height * 0.47);
    beltShape.lineTo(halfL - 0.14, -height * 0.47);
    beltShape.lineTo(0.24, height * 0.47);
    beltShape.lineTo(-0.24, height * 0.47);
    beltShape.closePath();
  }

  const beltGeo = new THREE.ExtrudeGeometry(beltShape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  beltGeo.center();
  beltGeo.rotateY(Math.PI / 2);

  const beltMesh = new THREE.Mesh(beltGeo, materials.tire);
  beltMesh.castShadow = true;
  beltMesh.receiveShadow = true;
  pod.add(beltMesh);

  // Heavy Rocker Undercarriage Frame + Tension Piston
  const rockerShape = new THREE.Shape();
  rockerShape.moveTo(-length * 0.37, -height * 0.14);
  rockerShape.lineTo(length * 0.37, -height * 0.14);
  rockerShape.lineTo(length * 0.25, height * 0.12);
  rockerShape.lineTo(-length * 0.25, height * 0.12);
  rockerShape.closePath();
  const rockerGeo = new THREE.ExtrudeGeometry(rockerShape, {
    depth: width * 0.46,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  rockerGeo.center();
  rockerGeo.rotateY(Math.PI / 2);
  const frameBeam = new THREE.Mesh(rockerGeo, materials.accent);
  frameBeam.position.set(0, -height * 0.06, 0);
  pod.add(frameBeam);

  // Drive Sprocket with Toothed Gear Teeth
  const buildSprocket = (rad: number, sy: number, sz: number) => {
    const sg = new THREE.Group();
    sg.position.set(0, sy, sz);
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad, width + 0.09, 16),
      materials.steel
    );
    drum.rotation.z = Math.PI / 2;
    sg.add(drum);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.45, rad * 0.45, width + 0.14, 10),
      materials.chrome
    );
    hub.rotation.z = Math.PI / 2;
    sg.add(hub);
    for (let t = 0; t < 10; t++) {
      const a = (t / 10) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.06, 0.06, 0.06),
        materials.chrome
      );
      tooth.position.set(0, Math.sin(a) * rad * 1.03, Math.cos(a) * rad * 1.03);
      tooth.rotation.x = -a;
      sg.add(tooth);
    }
    pod.add(sg);
    rollersOut?.push(sg);
  };

  if (!isLongTankTrack) {
    buildSprocket(height * 0.28, height * 0.23, 0);
  } else {
    buildSprocket(height * 0.34, 0.02, -length * 0.38);
    buildSprocket(height * 0.34, 0.02, length * 0.38);
  }

  const bogieCount = isLongTankTrack ? 4 : 3;
  const bogieR = isLongTankTrack ? height * 0.28 : height * 0.2;
  for (let i = 0; i < bogieCount; i++) {
    const span = isLongTankTrack ? 0.52 : 0.72;
    const z = -length * (span * 0.5) + (i / (bogieCount - 1)) * (length * span);
    const roller = new THREE.Mesh(
      new THREE.CylinderGeometry(bogieR, bogieR, width + 0.08, 14),
      i === 0 || i === bogieCount - 1 ? materials.chrome : materials.steel
    );
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, -height * 0.17, z);
    pod.add(roller);
    rollersOut?.push(roller);
  }

  // Steel Grouser Cleats across bottom & top track runs
  const cleatCount = isLongTankTrack ? 10 : 6;
  for (let c = 0; c < cleatCount; c++) {
    const cz = -length * 0.4 + (c / (cleatCount - 1)) * (length * 0.8);
    const cleat = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.06, 0.045, 0.075),
      materials.steel
    );
    cleat.position.set(0, -height * 0.49, cz);
    pod.add(cleat);

    if (isLongTankTrack) {
      const topCleat = cleat.clone();
      topCleat.position.y = height * 0.49;
      pod.add(topCleat);
    }
  }

  return pod;
}

export function buildUpgradeShowcaseMesh(
  key: UpgradeKey,
  materials: WheelBuildMaterials & {
    blade: THREE.Material;
    hazard: THREE.Material;
    copper: THREE.Material;
    glowCyan: THREE.Material;
    glowAmber: THREE.Material;
    hopper: THREE.Material;
  }
): THREE.Group {
  const g = new THREE.Group();

  if (key === 'blade') {
    const curveShape = new THREE.Shape();
    curveShape.moveTo(0, 0);
    curveShape.quadraticCurveTo(-0.42, 0.48, 0.06, 0.96);
    curveShape.lineTo(0.24, 0.96);
    curveShape.quadraticCurveTo(-0.18, 0.48, 0.18, 0);
    curveShape.closePath();
    const geo = new THREE.ExtrudeGeometry(curveShape, {
      depth: 2.3,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    geo.center();
    geo.rotateY(Math.PI / 2);
    const blade = new THREE.Mesh(geo, materials.blade);
    blade.position.y = 0.05;
    g.add(blade);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.14), materials.hazard);
    lip.position.set(0, 0.56, 0.1);
    g.add(lip);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.1, 0.15), materials.chrome);
    edge.position.set(0, -0.44, 0.16);
    g.add(edge);

    [-1.18, 1.18].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.55), materials.chassis);
      wing.position.set(wx, 0.06, 0.25);
      wing.rotation.y = wx > 0 ? -0.18 : 0.18;
      g.add(wing);
    });
  } else if (key === 'engine') {
    // V8 Twin-Turbo Engine Block + Intercooler + Chrome Stacks
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.1), materials.chassis);
    g.add(block);
    [-0.28, 0.28].forEach((cx) => {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.05), materials.steel);
      head.position.set(cx, 0.34, 0);
      head.rotation.z = cx > 0 ? -0.45 : 0.45;
      g.add(head);

      const turbo = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.075, 10, 18), materials.chrome);
      turbo.position.set(cx * 1.45, 0.42, 0.34);
      g.add(turbo);

      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.95, 10),
        materials.chrome
      );
      pipe.position.set(cx * 1.6, 0.72, -0.25);
      g.add(pipe);
    });
    const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.9), materials.accent);
    plenum.position.set(0, 0.58, 0);
    g.add(plenum);
  } else if (key === 'tires') {
    const wheel = buildSculptedWheelMesh(0.54, 0.42, 'monster', materials);
    wheel.position.set(-0.22, -0.08, 0);
    g.add(wheel);

    // Piggyback Coilover Shock Absorber alongside wheel
    const shockX = 0.42;
    const damper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.12, 10),
      materials.chrome
    );
    damper.position.set(shockX, 0.05, 0.12);
    damper.rotation.z = -0.14;
    g.add(damper);
    for (let c = -3; c <= 3; c++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16), materials.caliper);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(shockX - c * 0.015, 0.05 + c * 0.09, 0.12);
      g.add(coil);
    }
    const res = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.46, 10),
      materials.accent
    );
    res.position.set(shockX + 0.18, 0.25, 0.12);
    g.add(res);
  } else if (key === 'spreader') {
    const hopper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.36, 0.72, 8),
      materials.hopper
    );
    hopper.position.y = 0.28;
    g.add(hopper);
    const chute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10),
      materials.steel
    );
    chute.position.y = -0.2;
    g.add(chute);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.06, 20),
      materials.accent
    );
    disc.position.y = -0.36;
    g.add(disc);
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.04), materials.chrome);
      fin.position.y = -0.31;
      fin.rotation.y = (f * Math.PI) / 4;
      g.add(fin);
    }
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 22), materials.glowAmber);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = -0.18;
    g.add(coil);
  } else {
    // Copper-Coil Electromagnetic Coin Collector Array
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.52, 0.14, 16),
      materials.chassis
    );
    base.position.y = -0.45;
    g.add(base);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.85, 16),
      materials.steel
    );
    g.add(core);
    for (let w = -2; w <= 2; w++) {
      const winding = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.06, 8, 20),
        materials.copper
      );
      winding.rotation.x = Math.PI / 2;
      winding.position.y = w * 0.13;
      g.add(winding);
    }
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 24), materials.glowCyan);
    ring1.rotation.x = 0.55;
    g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 8, 24), materials.glowAmber);
    ring2.rotation.y = 0.6;
    ring2.rotation.x = -0.45;
    g.add(ring2);
  }

  return g;
}

export class SnowplowTruck {
  public readonly group = new THREE.Group();
  public readonly bodyTiltGroup = new THREE.Group();
  private readonly chassisRoot = new THREE.Group();
  private readonly suspensionLiftGroup = new THREE.Group();
  public readonly bladeArmPivot = new THREE.Group();
  public readonly bladeGroup = new THREE.Group();

  private beaconGroups: THREE.Group[] = [];
  private spreaderDisc = new THREE.Group();
  private spreaderAssembly = new THREE.Group();
  private magnetArrayGroup = new THREE.Group();
  private magnetRingGroup = new THREE.Group();
  private shockReservoirs: THREE.Object3D[] = [];
  private bladeFloodlights: THREE.Object3D[] = [];
  private bladeDeflector: THREE.Object3D | null = null;
  private frontWheelSteerL = new THREE.Group();
  private frontWheelSteerR = new THREE.Group();
  private wheelPodLFront: THREE.Group | null = null;
  private wheelPodRFront: THREE.Group | null = null;
  private wheelPodLRear: THREE.Group | null = null;
  private wheelPodRRear: THREE.Group | null = null;
  private baseWheelTrackX = 1.08;
  private steeringWheelGroup: THREE.Group | null = null;
  private driverHeadGroup: THREE.Group | null = null;
  private cockpitHideTargets: THREE.Object3D[] = [];
  private isCockpitMode = false;
  private currentLiftY = 0;
  private wheelSpinMeshes: THREE.Object3D[] = [];
  private trackRollers: THREE.Object3D[] = [];
  private turboPipesGroup = new THREE.Group();
  private turboScoopMesh: THREE.Mesh | null = null;
  private bladeWingsGroup = new THREE.Group();
  private headlightPoolMesh: THREE.Mesh;

  private readonly paintMat: THREE.MeshPhysicalMaterial;
  private readonly accentMat: THREE.MeshStandardMaterial;
  private readonly bladeMat: THREE.MeshStandardMaterial;
  private readonly hazardMat: THREE.MeshStandardMaterial;
  private readonly chassisMat: THREE.MeshStandardMaterial;
  private readonly trimMat: THREE.MeshStandardMaterial;
  private readonly steelMat: THREE.MeshStandardMaterial;
  private readonly chromeMat: THREE.MeshStandardMaterial;
  private readonly glassMat: THREE.MeshPhysicalMaterial;
  private readonly interiorMat: THREE.MeshStandardMaterial;
  private readonly seatMat: THREE.MeshStandardMaterial;
  private readonly dashGlowMat: THREE.MeshStandardMaterial;
  private readonly hiVisMat: THREE.MeshStandardMaterial;
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly tireMat: THREE.MeshStandardMaterial;
  private readonly hopperMat: THREE.MeshStandardMaterial;
  private readonly caliperMat: THREE.MeshStandardMaterial;
  private readonly copperMat: THREE.MeshStandardMaterial;
  private readonly beaconGlowMat: THREE.MeshStandardMaterial;
  private readonly amberMarkerMat: THREE.MeshStandardMaterial;
  private readonly taillightMat: THREE.MeshStandardMaterial;
  private readonly reverseLightMat: THREE.MeshStandardMaterial;
  private readonly headlightMat: THREE.MeshStandardMaterial;
  private readonly markerOrangeMat: THREE.MeshStandardMaterial;
  private readonly plateMat: THREE.MeshStandardMaterial;

  private currentVehicle: VehicleId = 'pickup';
  private currentWheelStyle: WheelStyleId = 'standard';
  private bladeBaseWidth = 3.7;
  private bouncePhase = 0;
  private impactPitchVel = 0;
  private impactRollVel = 0;
  private currentSpreaderLevel = 1;
  private currentMagnetLevel = 1;

  constructor(maxAnisotropy: number) {
    const shadowTex = createContactShadowTexture();
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 8.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, 0.025, 0.25);
    this.group.add(shadowMesh);

    const beamTex = createSoftParticleTexture();
    this.headlightPoolMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 8.5),
      new THREE.MeshBasicMaterial({
        map: beamTex,
        color: '#fff3c4',
        transparent: true,
        depthWrite: false,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
      })
    );
    this.headlightPoolMesh.rotation.x = -Math.PI / 2;
    this.headlightPoolMesh.position.set(0, 0.04, 6.5);
    this.group.add(this.headlightPoolMesh);

    this.group.add(this.bodyTiltGroup);
    this.bodyTiltGroup.add(this.chassisRoot);
    this.chassisRoot.add(this.suspensionLiftGroup);

    this.paintMat = new THREE.MeshPhysicalMaterial({
      color: '#e85d26',
      roughness: 0.18,
      metalness: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    this.accentMat = new THREE.MeshStandardMaterial({
      color: '#f6b93b',
      roughness: 0.3,
      metalness: 0.45,
    });
    this.bladeMat = new THREE.MeshStandardMaterial({
      color: '#f2b705',
      roughness: 0.26,
      metalness: 0.58,
    });
    this.hazardMat = new THREE.MeshStandardMaterial({
      map: createHazardStripeTexture(maxAnisotropy),
      roughness: 0.4,
      metalness: 0.32,
    });
    this.chassisMat = new THREE.MeshStandardMaterial({
      color: '#191f28',
      roughness: 0.78,
      metalness: 0.48,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: '#202631',
      roughness: 0.62,
      metalness: 0.22,
    });
    this.steelMat = new THREE.MeshStandardMaterial({
      color: '#525c6a',
      roughness: 0.32,
      metalness: 0.85,
    });
    this.chromeMat = new THREE.MeshStandardMaterial({
      color: '#e6edf5',
      roughness: 0.09,
      metalness: 0.96,
    });
    this.glassMat = new THREE.MeshPhysicalMaterial({
      color: '#17324a',
      roughness: 0.04,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.interiorMat = new THREE.MeshStandardMaterial({
      color: '#171b22',
      roughness: 0.85,
      metalness: 0.12,
    });
    this.seatMat = new THREE.MeshStandardMaterial({
      color: '#2c333f',
      roughness: 0.88,
      metalness: 0.05,
    });
    this.dashGlowMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });
    this.hiVisMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      roughness: 0.65,
      metalness: 0.05,
    });
    this.skinMat = new THREE.MeshStandardMaterial({
      color: '#f0c6ab',
      roughness: 0.7,
    });
    this.tireMat = new THREE.MeshStandardMaterial({
      color: '#16181e',
      roughness: 0.9,
      metalness: 0.06,
    });
    this.hopperMat = new THREE.MeshStandardMaterial({
      color: '#d4dce6',
      roughness: 0.4,
      metalness: 0.62,
    });
    this.caliperMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      roughness: 0.35,
      metalness: 0.45,
    });
    this.copperMat = new THREE.MeshStandardMaterial({
      color: '#d97736',
      roughness: 0.24,
      metalness: 0.88,
    });
    this.beaconGlowMat = new THREE.MeshStandardMaterial({
      color: '#ff9f1c',
      emissive: '#ff8c00',
      emissiveIntensity: 1.75,
      roughness: 0.14,
    });
    this.amberMarkerMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    this.taillightMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0.65,
      roughness: 0.22,
    });
    this.reverseLightMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: '#ffffff',
      emissiveIntensity: 0.05,
      roughness: 0.2,
    });
    this.headlightMat = new THREE.MeshStandardMaterial({
      color: '#fff9e6',
      emissive: '#ffdf88',
      emissiveIntensity: 2.0,
      roughness: 0.14,
    });
    this.markerOrangeMat = new THREE.MeshStandardMaterial({
      color: '#ff6b1a',
      emissive: '#ea580c',
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    this.plateMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.42,
      metalness: 0.1,
    });

    this.rebuildVehicleGeometry('pickup', 'standard');
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private createTube(points: THREE.Vector3[], radius: number, mat: THREE.Material, segs = 16): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, segs, radius, 8, false);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }

  private addWheelArchFlare(x: number, y: number, z: number, radius: number, width: number): void {
    const archPts: THREE.Vector3[] = [];
    const r = radius + 0.14;
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      archPts.push(new THREE.Vector3(0, Math.sin(a) * r, Math.cos(a) * r));
    }
    const flare = this.createTube(archPts, width * 0.42, this.trimMat, 14);
    flare.position.set(x, y, z);
    this.suspensionLiftGroup.add(flare);

    const wellLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.11, radius + 0.11, width * 0.9, 14, 1, false, 0, Math.PI),
      this.interiorMat
    );
    wellLiner.rotation.z = Math.PI / 2;
    wellLiner.position.set(x * 0.88, y, z);
    this.suspensionLiftGroup.add(wellLiner);
  }

  private addCabInterior(
    seatY: number,
    cabZ: number,
    driverX: number,
    isDualSeat: boolean
  ): void {
    const interior = new THREE.Group();
    interior.position.set(0, seatY, cabZ);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 1.35), this.interiorMat);
    interior.add(floor);

    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.15), this.interiorMat);
    consoleBox.position.set(0, 0.18, 0.05);
    interior.add(consoleBox);

    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), this.chromeMat);
    shifter.position.set(0.04, 0.44, 0.14);
    shifter.rotation.x = 0.18;
    interior.add(shifter);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), this.trimMat);
    knob.position.set(0.04, 0.57, 0.19);
    interior.add(knob);

    const seatXs = isDualSeat ? [-0.46, 0.46] : [0];
    seatXs.forEach((sx) => {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.48), this.seatMat);
      cushion.position.set(sx, 0.18, -0.18);
      interior.add(cushion);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.14), this.seatMat);
      backrest.position.set(sx, 0.48, -0.38);
      backrest.rotation.x = -0.14;
      interior.add(backrest);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.11), this.seatMat);
      headrest.position.set(sx, 0.81, -0.43);
      interior.add(headrest);
    });

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.3, 0.36), this.interiorMat);
    dash.position.set(0, 0.44, 0.52);
    interior.add(dash);

    // Sculpted Dash Cowl & Dual Illuminated Racing Gauges in front of driver
    const binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.14), this.trimMat);
    binnacle.position.set(driverX, 0.6, 0.38);
    interior.add(binnacle);

    [-0.13, 0.13].forEach((gx, idx) => {
      const dialFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18),
        this.interiorMat
      );
      dialFace.rotation.x = Math.PI / 2 - 0.18;
      dialFace.position.set(driverX + gx, 0.59, 0.31);
      interior.add(dialFace);

      const dialRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.011, 8, 20),
        idx === 0 ? this.dashGlowMat : this.amberMarkerMat
      );
      dialRing.rotation.x = -0.18;
      dialRing.position.set(driverX + gx, 0.59, 0.295);
      interior.add(dialRing);
    });

    // Center Dash GPS Navigation Display Screen
    const gpsBezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.05), this.trimMat);
    gpsBezel.position.set(isDualSeat ? 0 : 0.26, 0.57, 0.35);
    gpsBezel.rotation.x = -0.22;
    interior.add(gpsBezel);

    const gpsScreen = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.02), this.dashGlowMat);
    gpsScreen.position.set(isDualSeat ? 0 : 0.26, 0.57, 0.33);
    gpsScreen.rotation.x = -0.22;
    interior.add(gpsScreen);

    const gpsRouteLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.1, 0.024),
      this.amberMarkerMat
    );
    gpsRouteLine.position.set(isDualSeat ? 0.02 : 0.28, 0.57, 0.326);
    gpsRouteLine.rotation.x = -0.22;
    gpsRouteLine.rotation.z = -0.25;
    interior.add(gpsRouteLine);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.38, 10), this.trimMat);
    col.position.set(driverX, 0.52, 0.33);
    col.rotation.x = 0.88;
    interior.add(col);

    const swGroup = new THREE.Group();
    swGroup.position.set(driverX, 0.62, 0.17);
    swGroup.rotation.x = -0.58;
    const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 18), this.trimMat);
    swGroup.add(swRim);
    const swSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.025), this.steelMat);
    swGroup.add(swSpoke);
    const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), this.accentMat);
    swHub.rotation.x = Math.PI / 2;
    swGroup.add(swHub);
    interior.add(swGroup);
    this.steeringWheelGroup = swGroup;

    const driver = new THREE.Group();
    driver.position.set(driverX, 0.24, -0.18);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.44, 10), this.hiVisMat);
    torso.position.y = 0.25;
    driver.add(torso);

    const safetyStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.21, 0.08, 10), this.accentMat);
    safetyStripe.position.y = 0.22;
    driver.add(safetyStripe);

    [-0.18, 0.18].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 4, 6), this.hiVisMat);
      arm.position.set(ax, 0.34, 0.15);
      arm.rotation.x = 1.05;
      arm.rotation.z = ax > 0 ? 0.2 : -0.2;
      driver.add(arm);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.02);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this.skinMat);
    headGroup.add(head);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      this.trimMat
    );
    cap.position.y = 0.02;
    headGroup.add(cap);
    driver.add(headGroup);
    this.driverHeadGroup = headGroup;

    interior.add(driver);
    this.cockpitHideTargets.push(driver);
    this.suspensionLiftGroup.add(interior);
  }

  private mountSuspensionAndAxles(
    frontZ: number,
    rearZ: number,
    trackX: number,
    axleY: number,
    topMountY: number,
    isTrack: boolean
  ): void {
    const driveshaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, Math.abs(frontZ - rearZ) + 0.2, 10),
      this.steelMat
    );
    driveshaft.rotation.x = Math.PI / 2;
    driveshaft.position.set(0, axleY + 0.08, (frontZ + rearZ) * 0.5);
    this.chassisRoot.add(driveshaft);

    const tCase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.54), this.chassisMat);
    tCase.position.set(0, axleY + 0.1, (frontZ + rearZ) * 0.5);
    this.chassisRoot.add(tCase);

    [frontZ, rearZ].forEach((az) => {
      const axleTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, trackX * 1.9, 10),
        this.chassisMat
      );
      axleTube.rotation.z = Math.PI / 2;
      axleTube.position.set(0, axleY, az);
      this.chassisRoot.add(axleTube);

      const diff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), this.steelMat);
      diff.position.set(0, axleY, az);
      this.chassisRoot.add(diff);

      if (!isTrack) {
        [-trackX * 0.66, trackX * 0.66].forEach((sx) => {
          const strutH = Math.max(0.32, topMountY - axleY);
          const midY = (axleY + topMountY) * 0.5;
          const damper = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, strutH, 8),
            this.chromeMat
          );
          damper.position.set(sx, midY, az);
          damper.rotation.z = sx > 0 ? 0.12 : -0.12;
          this.chassisRoot.add(damper);

          for (let c = -1; c <= 1; c++) {
            const coil = new THREE.Mesh(
              new THREE.TorusGeometry(0.08, 0.022, 6, 12),
              this.accentMat
            );
            coil.rotation.x = Math.PI / 2;
            coil.position.set(sx, midY + c * 0.08, az);
            this.chassisRoot.add(coil);
          }

          // Performance Piggyback Shock Reservoir (visible when Tires/Suspension upgraded Lv 2+!)
          const res = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.052, 0.28, 10),
            this.caliperMat
          );
          res.position.set(sx + (sx > 0 ? 0.13 : -0.13), midY + 0.06, az - 0.08);
          res.visible = false;
          this.chassisRoot.add(res);
          this.shockReservoirs.push(res);
        });
      }
    });
  }

  private buildWheel(radius: number, width: number, style: WheelStyleId): THREE.Group {
    return buildSculptedWheelMesh(radius, width, style, {
      tire: this.tireMat,
      rim: this.chromeMat,
      accent: this.accentMat,
      steel: this.steelMat,
      chrome: this.chromeMat,
      chassis: this.chassisMat,
      caliper: this.caliperMat,
    });
  }

  private buildTrackPod(
    length: number,
    height: number,
    width: number,
    isLongTankTrack: boolean
  ): THREE.Group {
    return buildTrackPodMesh(
      length,
      height,
      width,
      isLongTankTrack,
      {
        tire: this.tireMat,
        rim: this.chromeMat,
        accent: this.accentMat,
        steel: this.steelMat,
        chrome: this.chromeMat,
        chassis: this.chassisMat,
        caliper: this.caliperMat,
      },
      this.trackRollers
    );
  }

  private buildBeacon(x: number, y: number, z: number): void {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 14), this.trimMat);
    base.position.set(x, y - 0.09, z);
    this.suspensionLiftGroup.add(base);

    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.17, 0.18, 14),
      this.beaconGlowMat
    );
    dome.position.set(x, y, z);
    this.suspensionLiftGroup.add(dome);

    const rotGroup = new THREE.Group();
    rotGroup.position.set(x, y, z);
    const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.09), this.beaconGlowMat);
    rotGroup.add(reflector);
    this.suspensionLiftGroup.add(rotGroup);
    this.beaconGroups.push(rotGroup);
  }

  private buildMagnetArray(x: number, y: number, z: number): void {
    this.clearGroup(this.magnetArrayGroup);
    this.clearGroup(this.magnetRingGroup);
    this.magnetArrayGroup.position.set(x, y, z);

    const mountBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.1, 12),
      this.trimMat
    );
    this.magnetArrayGroup.add(mountBase);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.44, 12),
      this.steelMat
    );
    core.position.y = 0.25;
    this.magnetArrayGroup.add(core);

    for (let w = 0; w < 3; w++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.036, 8, 16),
        this.copperMat
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.y = 0.14 + w * 0.11;
      this.magnetArrayGroup.add(coil);
    }

    this.magnetRingGroup.position.y = 0.28;
    const fieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.025, 8, 22),
      this.dashGlowMat
    );
    fieldRing.rotation.x = 0.45;
    this.magnetRingGroup.add(fieldRing);

    const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.amberMarkerMat);
    tipOrb.position.y = 0.24;
    this.magnetRingGroup.add(tipOrb);

    this.magnetArrayGroup.add(this.magnetRingGroup);
    this.magnetArrayGroup.visible = false;
    this.suspensionLiftGroup.add(this.magnetArrayGroup);
  }

  private buildBlade(width: number, height: number, isVBlade: boolean, isDozerScoop: boolean): void {
    this.clearGroup(this.bladeGroup);
    this.clearGroup(this.bladeWingsGroup);
    this.bladeFloodlights = [];
    this.bladeDeflector = null;
    this.bladeBaseWidth = width;

    const addCornerMarkers = (halfW: number, zPos: number) => {
      [-halfW, halfW].forEach((mx) => {
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.03, 0.65, 6),
          this.markerOrangeMat
        );
        stick.position.set(mx, height + 0.34, zPos);
        this.bladeGroup.add(stick);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), this.amberMarkerMat);
        tip.position.set(mx, height + 0.68, zPos);
        this.bladeGroup.add(tip);
      });
    };

    // Auxiliary Top Rubber Snow Deflector Shield (appears at Blade Lv 2+)
    const deflector = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.16, 0.18, 0.28),
      this.tireMat
    );
    deflector.position.set(0, height + 0.16, 0.22);
    deflector.rotation.x = -0.35;
    deflector.visible = false;
    this.bladeDeflector = deflector;
    this.bladeGroup.add(deflector);

    // Twin Blade-Mounted LED Plow Floodlights (appear at Blade Lv 3+)
    [-width * 0.32, width * 0.32].forEach((fx) => {
      const podGroup = new THREE.Group();
      podGroup.position.set(fx, height + 0.22, 0.02);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), this.trimMat);
      podGroup.add(housing);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.04), this.headlightMat);
      lens.position.z = 0.07;
      podGroup.add(lens);
      podGroup.visible = false;
      this.bladeGroup.add(podGroup);
      this.bladeFloodlights.push(podGroup);
    });

    if (isVBlade) {
      const wingLen = width * 0.54;
      [-1, 1].forEach((side) => {
        const wingShape = new THREE.Shape();
        wingShape.moveTo(0, 0);
        wingShape.quadraticCurveTo(-0.38, height * 0.52, 0.06, height);
        wingShape.lineTo(0.24, height);
        wingShape.quadraticCurveTo(-0.14, height * 0.5, 0.18, 0);
        wingShape.closePath();
        const geo = new THREE.ExtrudeGeometry(wingShape, {
          depth: wingLen,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 2,
        });
        geo.center();
        geo.rotateY(Math.PI / 2);

        const wingMesh = new THREE.Mesh(geo, this.bladeMat);
        wingMesh.position.set(side * (wingLen * 0.45), height * 0.52, -0.08);
        wingMesh.rotation.y = side * -0.28;
        wingMesh.castShadow = true;
        wingMesh.receiveShadow = true;
        this.bladeGroup.add(wingMesh);

        const topLip = new THREE.Mesh(
          new THREE.BoxGeometry(wingLen + 0.05, 0.16, 0.14),
          this.hazardMat
        );
        topLip.position.set(side * (wingLen * 0.45), height + 0.05, -0.02);
        topLip.rotation.y = side * -0.28;
        this.bladeGroup.add(topLip);

        const tripSpring = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8),
          this.steelMat
        );
        tripSpring.position.set(side * (wingLen * 0.45), height * 0.35, -0.28);
        tripSpring.rotation.x = 0.25;
        this.bladeGroup.add(tripSpring);
      });
      const nose = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, height + 0.08, 6),
        this.chromeMat
      );
      nose.position.set(0, height * 0.52, 0.22);
      this.bladeGroup.add(nose);
      addCornerMarkers(width * 0.48, -0.2);
    } else {
      const curveDepth = isDozerScoop ? -0.56 : -0.38;
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0);
      bladeShape.quadraticCurveTo(curveDepth, height * 0.5, 0.08, height);
      bladeShape.lineTo(0.26, height);
      bladeShape.quadraticCurveTo(curveDepth + 0.18, height * 0.5, 0.18, 0);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: width,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      bladeGeo.center();
      bladeGeo.rotateY(Math.PI / 2);

      const moldboard = new THREE.Mesh(bladeGeo, this.bladeMat);
      moldboard.position.set(0, height * 0.54, 0.08);
      moldboard.castShadow = true;
      moldboard.receiveShadow = true;
      this.bladeGroup.add(moldboard);

      const topLip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.17, 0.15), this.hazardMat);
      topLip.position.set(0, height + 0.06, 0.14);
      topLip.castShadow = true;
      this.bladeGroup.add(topLip);

      const scrapeEdge = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.14, 0.11, 0.16),
        this.chromeMat
      );
      scrapeEdge.position.set(0, 0.07, 0.2);
      this.bladeGroup.add(scrapeEdge);

      for (let rx = -width * 0.34; rx <= width * 0.35; rx += width * 0.34) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, height * 0.82, 0.2),
          this.chassisMat
        );
        rib.position.set(rx, height * 0.5, -0.08);
        this.bladeGroup.add(rib);
      }

      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.lineTo(isDozerScoop ? 0.72 : 0.52, 0.08);
      wingShape.quadraticCurveTo(isDozerScoop ? 0.6 : 0.42, height * 0.85, 0.08, height);
      wingShape.lineTo(-0.08, height);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 1,
      });
      wingGeo.center();
      wingGeo.rotateY(-Math.PI / 2);

      [-1, 1].forEach((dir) => {
        const wing = new THREE.Mesh(wingGeo, this.trimMat);
        wing.position.set(dir * (width * 0.5 + 0.05), height * 0.52, 0.26);
        wing.rotation.y = dir * -0.18;
        wing.castShadow = true;
        this.bladeWingsGroup.add(wing);
      });
      this.bladeGroup.add(this.bladeWingsGroup);
      addCornerMarkers(width * 0.5, 0.14);
    }
  }

  private rebuildVehicleGeometry(vehicleId: VehicleId, wheelStyle: WheelStyleId): void {
    this.currentVehicle = vehicleId;
    this.currentWheelStyle = wheelStyle;
    this.clearGroup(this.chassisRoot);
    this.clearGroup(this.suspensionLiftGroup);
    this.chassisRoot.add(this.suspensionLiftGroup);
    this.clearGroup(this.bladeArmPivot);
    this.beaconGroups = [];
    this.shockReservoirs = [];
    this.wheelSpinMeshes = [];
    this.trackRollers = [];
    this.frontWheelSteerL = new THREE.Group();
    this.frontWheelSteerR = new THREE.Group();
    this.wheelPodLFront = null;
    this.wheelPodRFront = null;
    this.wheelPodLRear = null;
    this.wheelPodRRear = null;
    this.steeringWheelGroup = null;
    this.driverHeadGroup = null;
    this.cockpitHideTargets = [];
    this.turboPipesGroup = new THREE.Group();
    this.spreaderDisc = new THREE.Group();
    this.spreaderAssembly = new THREE.Group();
    this.magnetArrayGroup = new THREE.Group();
    this.magnetRingGroup = new THREE.Group();
    this.turboScoopMesh = null;

    const spec = VEHICLES.find((v) => v.id === vehicleId) ?? VEHICLES[0];

    // Tubular Steel Ladder Frame Rails + Crossmembers (stays anchored with axles)
    [-0.68, 0.68].forEach((fx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 4.5), this.chassisMat);
      rail.position.set(fx, 0.62, -0.05);
      rail.castShadow = true;
      this.chassisRoot.add(rail);
    });
    [-1.85, -0.5, 0.9, 1.85].forEach((cz) => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.18), this.steelMat);
      cross.position.set(0, 0.62, cz);
      this.chassisRoot.add(cross);
    });

    // Sculpted Rear Bumper + Tow Hooks + Rear License Plate
    const rearBumper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.26, 12),
      this.chromeMat
    );
    rearBumper.rotation.z = Math.PI / 2;
    rearBumper.position.set(0, 0.56, -2.32);
    rearBumper.castShadow = true;
    this.suspensionLiftGroup.add(rearBumper);

    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.04), this.plateMat);
    rearPlate.position.set(0, 0.64, -2.42);
    this.suspensionLiftGroup.add(rearPlate);

    [-0.56, 0.56].forEach((tx) => {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 8, 14), this.accentMat);
      hook.position.set(tx, 0.56, -2.44);
      this.suspensionLiftGroup.add(hook);
    });

    // Side running steps & rubber mudflaps
    [-1.08, 1.08].forEach((sx) => {
      const stepTube = this.createTube(
        [
          new THREE.Vector3(sx * 0.95, 0.52, 1.05),
          new THREE.Vector3(sx * 1.05, 0.52, 0.9),
          new THREE.Vector3(sx * 1.05, 0.52, -0.25),
          new THREE.Vector3(sx * 0.95, 0.52, -0.4),
        ],
        0.048,
        this.steelMat
      );
      this.suspensionLiftGroup.add(stepTube);

      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.05), this.tireMat);
      flap.position.set(sx * 0.96, 0.42, -1.94);
      flap.rotation.x = 0.12;
      this.suspensionLiftGroup.add(flap);
    });

    // Rear Heated Salt Spreader Assembly (Rack visible at Lv1, full heated rotary assembly active Lv2+)
    const spreaderRack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.36), this.chassisMat);
    spreaderRack.position.set(0, 0.8, -2.34);
    this.spreaderAssembly.add(spreaderRack);

    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.38, 12), this.steelMat);
    chute.position.set(0, 0.72, -2.42);
    this.spreaderAssembly.add(chute);

    const heaterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.035, 8, 18),
      this.markerOrangeMat
    );
    heaterRing.rotation.x = Math.PI / 2;
    heaterRing.position.set(0, 0.64, -2.42);
    this.spreaderAssembly.add(heaterRing);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.055, 18), this.accentMat);
    this.spreaderDisc.position.set(0, 0, -2.42);
    disc.position.set(0, 0.5, 0);
    this.spreaderDisc.add(disc);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 0.04), this.chromeMat);
      fin.position.set(0, 0.54, 0);
      fin.rotation.y = (i * Math.PI) / 4;
      this.spreaderDisc.add(fin);
    }
    this.spreaderAssembly.add(this.spreaderDisc);
    this.spreaderAssembly.visible = false;
    this.suspensionLiftGroup.add(this.spreaderAssembly);

    if (vehicleId === 'pickup') {
      // 1. RANGER 4X4 PICKUP — Contoured Automotive Body with Sculpted Wheel Wells, Crowned Roof & Beveled Bed
      const lowerHoodShape = new THREE.Shape();
      lowerHoodShape.moveTo(-0.48, 0);
      lowerHoodShape.lineTo(1.12, 0);
      lowerHoodShape.quadraticCurveTo(1.38, 0.18, 1.32, 0.62);
      lowerHoodShape.quadraticCurveTo(1.06, 0.96, 0.45, 0.98);
      lowerHoodShape.lineTo(-0.56, 0.98);
      lowerHoodShape.closePath();

      const lowerGeo = new THREE.ExtrudeGeometry(lowerHoodShape, {
        depth: 1.88,
        bevelEnabled: true,
        bevelThickness: 0.11,
        bevelSize: 0.08,
        bevelSegments: 3,
      });
      lowerGeo.center();
      lowerGeo.rotateY(-Math.PI / 2);

      const lowerCab = new THREE.Mesh(lowerGeo, this.paintMat);
      lowerCab.position.set(0, 1.16, 0.96);
      lowerCab.castShadow = true;
      lowerCab.receiveShadow = true;
      this.suspensionLiftGroup.add(lowerCab);

      // Sculpted Hood Power-Bulge Contour
      const hoodBulgeShape = new THREE.Shape();
      hoodBulgeShape.moveTo(-0.34, 0);
      hoodBulgeShape.lineTo(0.45, 0);
      hoodBulgeShape.quadraticCurveTo(0.42, 0.11, -0.3, 0.12);
      hoodBulgeShape.closePath();
      const hoodBulgeGeo = new THREE.ExtrudeGeometry(hoodBulgeShape, {
        depth: 1.16,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      hoodBulgeGeo.center();
      hoodBulgeGeo.rotateY(-Math.PI / 2);
      const hoodBulge = new THREE.Mesh(hoodBulgeGeo, this.paintMat);
      hoodBulge.position.set(0, 1.66, 1.56);
      this.suspensionLiftGroup.add(hoodBulge);

      // Visible Interior (Driver, Steering Wheel, Dashboard, Seats)
      this.addCabInterior(1.48, 0.68, 0.44, true);

      // Contoured Crowned Roof Profile (ExtrudeGeometry instead of flat Box!)
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-0.56, 0);
      roofShape.lineTo(0.54, 0);
      roofShape.quadraticCurveTo(0.46, 0.16, 0.02, 0.17);
      roofShape.quadraticCurveTo(-0.48, 0.16, -0.56, 0);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
        depth: 1.68,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      roofGeo.center();
      roofGeo.rotateY(-Math.PI / 2);
      const roofPanel = new THREE.Mesh(roofGeo, this.paintMat);
      roofPanel.position.set(0, 2.26, 0.52);
      roofPanel.castShadow = true;
      this.suspensionLiftGroup.add(roofPanel);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.72, 0.16), this.paintMat);
      backWall.position.set(0, 1.88, 0.04);
      backWall.castShadow = true;
      this.suspensionLiftGroup.add(backWall);

      [-0.86, 0.86].forEach((px) => {
        const aPillar = this.createTube(
          [
            new THREE.Vector3(px, 1.62, 1.46),
            new THREE.Vector3(px * 0.94, 2.22, 1.0),
          ],
          0.055,
          this.paintMat,
          6
        );
        this.suspensionLiftGroup.add(aPillar);

        const cPillar = this.createTube(
          [
            new THREE.Vector3(px, 1.62, 0.06),
            new THREE.Vector3(px * 0.94, 2.22, 0.06),
          ],
          0.055,
          this.paintMat,
          6
        );
        this.suspensionLiftGroup.add(cPillar);

        const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.16), this.trimMat);
        bPillar.position.set(px, 1.88, 0.52);
        this.suspensionLiftGroup.add(bPillar);
      });

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.66, 0.05), this.glassMat);
      windshield.position.set(0, 1.9, 1.24);
      windshield.rotation.x = -0.62;
      windshield.renderOrder = 2;
      this.suspensionLiftGroup.add(windshield);
      this.cockpitHideTargets.push(windshield);

      [-0.88, 0.88].forEach((sx) => {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.86), this.glassMat);
        sWin.position.set(sx, 1.9, 0.68);
        sWin.renderOrder = 2;
        this.suspensionLiftGroup.add(sWin);
        this.cockpitHideTargets.push(sWin);
      });

      [-0.36, 0.36].forEach((wx) => {
        const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), this.trimMat);
        wiper.position.set(wx, 1.66, 1.44);
        wiper.rotation.z = 0.24;
        this.suspensionLiftGroup.add(wiper);
      });

      // Turbo Hood Intercooler Scoop
      const scoopShape = new THREE.Shape();
      scoopShape.moveTo(-0.34, 0);
      scoopShape.lineTo(0.32, 0);
      scoopShape.lineTo(0.24, 0.18);
      scoopShape.lineTo(-0.22, 0.18);
      scoopShape.closePath();
      const scoopGeo = new THREE.ExtrudeGeometry(scoopShape, {
        depth: 0.58,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      scoopGeo.center();
      scoopGeo.rotateY(Math.PI / 2);
      this.turboScoopMesh = new THREE.Mesh(scoopGeo, this.steelMat);
      this.turboScoopMesh.position.set(0, 1.72, 1.66);
      this.turboScoopMesh.visible = false;
      this.suspensionLiftGroup.add(this.turboScoopMesh);

      // Multi-slat Horizontal Radiator Grille + Chrome Surround + Dual Projector LED Headlights
      const radBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.44, 0.06), this.interiorMat);
      radBack.position.set(0, 1.08, 2.2);
      this.suspensionLiftGroup.add(radBack);
      const grilleSurround = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 0.12), this.chromeMat);
      grilleSurround.position.set(0, 1.08, 2.23);
      this.suspensionLiftGroup.add(grilleSurround);
      for (let g = -1; g <= 1; g++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.065, 0.15), this.trimMat);
        slat.position.set(0, 1.08 + g * 0.12, 2.25);
        this.suspensionLiftGroup.add(slat);
      }

      const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.05), this.plateMat);
      frontPlate.position.set(0, 0.74, 2.28);
      this.suspensionLiftGroup.add(frontPlate);

      [-0.78, 0.78].forEach((hx) => {
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.12), this.trimMat);
        bezel.position.set(hx, 1.1, 2.21);
        this.suspensionLiftGroup.add(bezel);
        const reflector = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 12), this.chromeMat);
        reflector.rotation.x = Math.PI / 2;
        reflector.position.set(hx, 1.1, 2.23);
        this.suspensionLiftGroup.add(reflector);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 12), this.headlightMat);
        lamp.rotation.x = Math.PI / 2;
        lamp.position.set(hx, 1.1, 2.25);
        this.suspensionLiftGroup.add(lamp);
        const amberDrl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.13), this.amberMarkerMat);
        amberDrl.position.set(hx, 0.96, 2.24);
        this.suspensionLiftGroup.add(amberDrl);
      });

      // Contoured Beveled Pickup Cargo Bed Flanks + Ribbed Bedliner + Contoured Tailgate
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 2.02), this.trimMat);
      bedFloor.position.set(0, 0.84, -1.24);
      bedFloor.castShadow = true;
      bedFloor.receiveShadow = true;
      this.suspensionLiftGroup.add(bedFloor);

      const bedWallShape = new THREE.Shape();
      bedWallShape.moveTo(-1.0, 0);
      bedWallShape.lineTo(1.0, 0);
      bedWallShape.lineTo(1.0, 0.58);
      bedWallShape.lineTo(-0.96, 0.58);
      bedWallShape.closePath();
      const bedWallGeo = new THREE.ExtrudeGeometry(bedWallShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      bedWallGeo.center();
      bedWallGeo.rotateY(Math.PI / 2);

      [-0.95, 0.95].forEach((bx) => {
        const sideWall = new THREE.Mesh(bedWallGeo, this.paintMat);
        sideWall.position.set(bx, 1.16, -1.24);
        sideWall.castShadow = true;
        sideWall.receiveShadow = true;
        this.suspensionLiftGroup.add(sideWall);

        const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 2.04), this.trimMat);
        topCap.position.set(bx, 1.47, -1.24);
        this.suspensionLiftGroup.add(topCap);

        const tieRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 6), this.chromeMat);
        tieRail.rotation.x = Math.PI / 2;
        tieRail.position.set(bx, 1.53, -1.24);
        this.suspensionLiftGroup.add(tieRail);
      });

      const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 0.16), this.paintMat);
      tailgate.position.set(0, 1.15, -2.2);
      tailgate.castShadow = true;
      this.suspensionLiftGroup.add(tailgate);
      const tgLatch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.06), this.trimMat);
      tgLatch.position.set(0, 1.32, -2.29);
      this.suspensionLiftGroup.add(tgLatch);

      // Tubular Roll Bar + Magnet Collector Mount
      const rollBar = this.createTube(
        [
          new THREE.Vector3(-0.88, 1.44, -0.35),
          new THREE.Vector3(-0.82, 2.28, -0.25),
          new THREE.Vector3(0.82, 2.28, -0.25),
          new THREE.Vector3(0.88, 1.44, -0.35),
        ],
        0.065,
        this.trimMat,
        18
      );
      this.suspensionLiftGroup.add(rollBar);

      const hopperGeo = new THREE.CylinderGeometry(0.76, 0.42, 0.62, 6);
      hopperGeo.rotateY(Math.PI / 6);
      const hopper = new THREE.Mesh(hopperGeo, this.hopperMat);
      hopper.position.set(0, 1.24, -1.22);
      hopper.scale.set(1.08, 1, 1.32);
      hopper.castShadow = true;
      this.suspensionLiftGroup.add(hopper);

      this.buildMagnetArray(0, 2.32, -0.25);

      [-1.06, 1.06].forEach((mx) => {
        const mirrorArm = this.createTube(
          [
            new THREE.Vector3(mx * 0.9, 1.66, 1.14),
            new THREE.Vector3(mx * 1.12, 1.7, 1.1),
          ],
          0.032,
          this.trimMat,
          6
        );
        this.suspensionLiftGroup.add(mirrorArm);
        const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.1), this.trimMat);
        mirrorHead.position.set(mx * 1.14, 1.74, 1.08);
        this.suspensionLiftGroup.add(mirrorHead);

        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.22), this.chromeMat);
        handle.position.set(mx * 0.96, 1.42, 0.62);
        this.suspensionLiftGroup.add(handle);
      });

      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.34), this.trimMat);
      rack.position.set(0, 2.38, 0.65);
      this.suspensionLiftGroup.add(rack);
      [-0.5, 0, 0.5].forEach((cx) => {
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), this.amberMarkerMat);
        marker.position.set(cx, 2.36, 0.98);
        this.suspensionLiftGroup.add(marker);
      });
      this.buildBeacon(0, 2.52, 0.65);

      [-0.86, 0.86].forEach((x) => {
        const pipe = this.createTube(
          [
            new THREE.Vector3(x * 0.88, 1.05, -0.38),
            new THREE.Vector3(x, 1.65, -0.38),
            new THREE.Vector3(x, 2.35, -0.44),
            new THREE.Vector3(x * 1.08, 2.52, -0.58),
          ],
          0.068,
          this.chromeMat,
          14
        );
        this.turboPipesGroup.add(pipe);
      });
      this.suspensionLiftGroup.add(this.turboPipesGroup);

      [-1.02, 1.02].forEach((ax) => {
        this.addWheelArchFlare(ax, 0.56, 1.24, 0.54, 0.3);
        this.addWheelArchFlare(ax, 0.56, -1.26, 0.54, 0.3);
      });

      this.baseWheelTrackX = 1.08;
      this.mountSuspensionAndAxles(1.24, -1.26, 1.08, 0.49, 0.92, wheelStyle === 'tracks');
      this.mountUndercarriage(wheelStyle, 0.49, 0.38, 1.08, 1.24, -1.26);
      this.buildBlade(spec.baseBladeWidth, 0.98, false, false);
    } else if (vehicleId === 'unimog') {
      // 2. ALPINE UNIMOG SNOWCAT
      const lowerCabShape = new THREE.Shape();
      lowerCabShape.moveTo(-0.88, 0);
      lowerCabShape.lineTo(1.12, 0);
      lowerCabShape.quadraticCurveTo(1.28, 0.28, 1.18, 0.96);
      lowerCabShape.lineTo(-0.88, 0.96);
      lowerCabShape.closePath();

      const lowerCabGeo = new THREE.ExtrudeGeometry(lowerCabShape, {
        depth: 2.08,
        bevelEnabled: true,
        bevelThickness: 0.09,
        bevelSize: 0.07,
        bevelSegments: 3,
      });
      lowerCabGeo.center();
      lowerCabGeo.rotateY(-Math.PI / 2);

      const lowerCab = new THREE.Mesh(lowerCabGeo, this.paintMat);
      lowerCab.position.set(0, 1.28, 1.02);
      lowerCab.castShadow = true;
      lowerCab.receiveShadow = true;
      this.suspensionLiftGroup.add(lowerCab);

      this.addCabInterior(1.66, 0.96, 0.48, true);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.14, 1.66), this.paintMat);
      roof.position.set(0, 2.52, 0.86);
      roof.castShadow = true;
      this.suspensionLiftGroup.add(roof);

      const cabBack = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.84, 0.16), this.paintMat);
      cabBack.position.set(0, 2.1, 0.1);
      cabBack.castShadow = true;
      this.suspensionLiftGroup.add(cabBack);

      [-0.96, 0.96].forEach((px) => {
        const aPil = this.createTube(
          [
            new THREE.Vector3(px, 1.72, 2.04),
            new THREE.Vector3(px, 2.48, 1.64),
          ],
          0.06,
          this.paintMat,
          6
        );
        this.suspensionLiftGroup.add(aPil);

        const bPil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.18), this.trimMat);
        bPil.position.set(px, 2.1, 0.78);
        this.suspensionLiftGroup.add(bPil);

        const grab = this.createTube(
          [
            new THREE.Vector3(px * 1.08, 1.45, 1.45),
            new THREE.Vector3(px * 1.14, 1.75, 1.45),
            new THREE.Vector3(px * 1.08, 2.05, 1.45),
          ],
          0.028,
          this.chromeMat,
          8
        );
        this.suspensionLiftGroup.add(grab);

        const mirrorArm = this.createTube(
          [
            new THREE.Vector3(px * 1.02, 2.28, 1.6),
            new THREE.Vector3(px * 1.24, 2.22, 1.56),
            new THREE.Vector3(px * 1.24, 1.9, 1.56),
            new THREE.Vector3(px * 1.04, 1.85, 1.58),
          ],
          0.025,
          this.trimMat,
          8
        );
        this.suspensionLiftGroup.add(mirrorArm);
        const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.08), this.trimMat);
        mirrorGlass.position.set(px * 1.24, 2.06, 1.56);
        this.suspensionLiftGroup.add(mirrorGlass);
      });

      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.74, 0.06), this.glassMat);
      ws.position.set(0, 2.12, 1.84);
      ws.rotation.x = -0.45;
      ws.renderOrder = 2;
      this.suspensionLiftGroup.add(ws);
      this.cockpitHideTargets.push(ws);

      [-1.0, 1.0].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 1.26), this.glassMat);
        sw.position.set(sx, 2.1, 1.0);
        sw.renderOrder = 2;
        this.suspensionLiftGroup.add(sw);
        this.cockpitHideTargets.push(sw);
      });

      const scoop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.38, 0.22, 6),
        this.steelMat
      );
      scoop.position.set(0, 2.66, 0.58);
      scoop.visible = false;
      this.turboScoopMesh = scoop;
      this.suspensionLiftGroup.add(scoop);

      const snorkel = this.createTube(
        [
          new THREE.Vector3(1.12, 1.3, 1.65),
          new THREE.Vector3(1.18, 2.1, 1.48),
          new THREE.Vector3(1.16, 2.68, 1.38),
        ],
        0.075,
        this.trimMat,
        12
      );
      this.suspensionLiftGroup.add(snorkel);
      const snorkelCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.11, 0.14, 12),
        this.trimMat
      );
      snorkelCap.position.set(1.16, 2.74, 1.38);
      this.suspensionLiftGroup.add(snorkelCap);

      const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.42, 0.12), this.trimMat);
      frontGrille.position.set(0, 1.34, 2.14);
      this.suspensionLiftGroup.add(frontGrille);
      for (let s = -1; s <= 1; s++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.14), this.steelMat);
        bar.position.set(0, 1.34 + s * 0.11, 2.15);
        this.suspensionLiftGroup.add(bar);
      }

      const bullbar = this.createTube(
        [
          new THREE.Vector3(-0.98, 0.85, 2.25),
          new THREE.Vector3(-0.88, 1.44, 2.3),
          new THREE.Vector3(0.88, 1.44, 2.3),
          new THREE.Vector3(0.98, 0.85, 2.25),
        ],
        0.065,
        this.trimMat,
        14
      );
      this.suspensionLiftGroup.add(bullbar);

      [-0.78, 0.78].forEach((x) => {
        const housing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.16, 14),
          this.trimMat
        );
        housing.rotation.x = Math.PI / 2;
        housing.position.set(x, 1.24, 2.14);
        this.suspensionLiftGroup.add(housing);
        const hl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.17, 14),
          this.headlightMat
        );
        hl.rotation.x = Math.PI / 2;
        hl.position.set(x, 1.24, 2.15);
        this.suspensionLiftGroup.add(hl);
      });

      const lightBar = this.createTube(
        [
          new THREE.Vector3(-0.9, 2.6, 1.46),
          new THREE.Vector3(0.9, 2.6, 1.46),
        ],
        0.045,
        this.trimMat,
        6
      );
      this.suspensionLiftGroup.add(lightBar);
      [-0.56, -0.19, 0.19, 0.56].forEach((lx) => {
        const spot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12),
          this.headlightMat
        );
        spot.rotation.x = Math.PI / 2;
        spot.position.set(lx, 2.7, 1.54);
        this.suspensionLiftGroup.add(spot);
      });
      this.buildBeacon(-0.76, 2.72, 0.75);
      this.buildBeacon(0.76, 2.72, 0.75);
      this.buildMagnetArray(0, 2.62, 1.05);

      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 2.25), this.chassisMat);
      bed.position.set(0, 0.9, -1.2);
      bed.castShadow = true;
      this.suspensionLiftGroup.add(bed);

      const tankPts = [
        new THREE.Vector2(0.01, -1.02),
        new THREE.Vector2(0.68, -0.94),
        new THREE.Vector2(0.86, -0.74),
        new THREE.Vector2(0.86, 0.74),
        new THREE.Vector2(0.68, 0.94),
        new THREE.Vector2(0.01, 1.02),
      ];
      const tankGeo = new THREE.LatheGeometry(tankPts, 20);
      tankGeo.rotateX(Math.PI / 2);
      const tank = new THREE.Mesh(tankGeo, this.hopperMat);
      tank.position.set(0, 1.54, -1.2);
      tank.castShadow = true;
      this.suspensionLiftGroup.add(tank);

      const tankHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.14, 12), this.trimMat);
      tankHatch.position.set(0, 2.4, -1.2);
      this.suspensionLiftGroup.add(tankHatch);

      [-0.65, 0.65].forEach((sz) => {
        const strap = new THREE.Mesh(
          new THREE.TorusGeometry(0.87, 0.045, 8, 22),
          this.trimMat
        );
        strap.position.set(0, 1.54, -1.2 + sz);
        this.suspensionLiftGroup.add(strap);
      });

      [-1.06, 1.06].forEach((x) => {
        const pipe = this.createTube(
          [
            new THREE.Vector3(x * 0.9, 1.15, -0.05),
            new THREE.Vector3(x, 1.85, -0.08),
            new THREE.Vector3(x, 2.65, -0.14),
            new THREE.Vector3(x * 1.06, 2.82, -0.26),
          ],
          0.075,
          this.chromeMat,
          14
        );
        this.turboPipesGroup.add(pipe);
      });
      this.suspensionLiftGroup.add(this.turboPipesGroup);

      [-1.08, 1.08].forEach((ax) => {
        this.addWheelArchFlare(ax, 0.6, 1.28, 0.6, 0.34);
        this.addWheelArchFlare(ax, 0.6, -1.25, 0.6, 0.34);
      });

      this.baseWheelTrackX = 1.14;
      this.mountSuspensionAndAxles(1.28, -1.25, 1.14, 0.56, 1.04, wheelStyle === 'tracks');
      this.mountUndercarriage(wheelStyle, 0.56, 0.46, 1.14, 1.28, -1.25);
      this.buildBlade(spec.baseBladeWidth, 1.15, true, false);
    } else {
      // 3. TITAN HEAVY DOZER
      const hoodShape = new THREE.Shape();
      hoodShape.moveTo(-0.35, 0);
      hoodShape.lineTo(1.45, 0);
      hoodShape.lineTo(1.52, 0.72);
      hoodShape.lineTo(1.28, 0.96);
      hoodShape.lineTo(-0.35, 1.12);
      hoodShape.closePath();

      const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
        depth: 1.56,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 2,
      });
      hoodGeo.center();
      hoodGeo.rotateY(-Math.PI / 2);

      const hood = new THREE.Mesh(hoodGeo, this.paintMat);
      hood.position.set(0, 1.38, 0.88);
      hood.castShadow = true;
      hood.receiveShadow = true;
      this.suspensionLiftGroup.add(hood);

      [-0.84, 0.84].forEach((lx) => {
        for (let i = 0; i < 4; i++) {
          const louver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.14), this.trimMat);
          louver.position.set(lx, 1.36, 0.42 + i * 0.28);
          this.suspensionLiftGroup.add(louver);
        }
      });

      const scoopGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.28, 6);
      this.turboScoopMesh = new THREE.Mesh(scoopGeo, this.steelMat);
      this.turboScoopMesh.position.set(0, 2.02, 0.85);
      this.turboScoopMesh.visible = false;
      this.suspensionLiftGroup.add(this.turboScoopMesh);

      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.74, 0.12), this.trimMat);
      grille.position.set(0, 1.3, 1.82);
      this.suspensionLiftGroup.add(grille);
      for (let g = -2; g <= 2; g++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.14), this.steelMat);
        bar.position.set(0, 1.3 + g * 0.13, 1.84);
        this.suspensionLiftGroup.add(bar);
      }

      [-0.9, 0.9].forEach((x) => {
        const pod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.22, 12),
          this.trimMat
        );
        pod.rotation.x = Math.PI / 2;
        pod.position.set(x, 1.72, 1.56);
        this.suspensionLiftGroup.add(pod);
        const hl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.23, 12),
          this.headlightMat
        );
        hl.rotation.x = Math.PI / 2;
        hl.position.set(x, 1.72, 1.57);
        this.suspensionLiftGroup.add(hl);
      });

      const cabDeck = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.38, 1.62), this.chassisMat);
      cabDeck.position.set(0, 1.28, -0.68);
      this.suspensionLiftGroup.add(cabDeck);
      this.addCabInterior(1.48, -0.68, 0, false);

      const cabGlassShape = new THREE.Shape();
      cabGlassShape.moveTo(-0.78, 0);
      cabGlassShape.lineTo(0.84, 0);
      cabGlassShape.lineTo(0.68, 1.24);
      cabGlassShape.lineTo(-0.68, 1.24);
      cabGlassShape.closePath();
      const cabGlassGeo = new THREE.ExtrudeGeometry(cabGlassShape, {
        depth: 1.72,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      cabGlassGeo.center();
      cabGlassGeo.rotateY(-Math.PI / 2);
      const cabin = new THREE.Mesh(cabGlassGeo, this.glassMat);
      cabin.position.set(0, 2.08, -0.68);
      cabin.renderOrder = 2;
      this.suspensionLiftGroup.add(cabin);
      this.cockpitHideTargets.push(cabin);

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-0.88, 0);
      roofShape.lineTo(0.96, 0);
      roofShape.lineTo(0.82, 0.16);
      roofShape.lineTo(-0.8, 0.16);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
        depth: 1.98,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      roofGeo.center();
      roofGeo.rotateY(-Math.PI / 2);
      const roof = new THREE.Mesh(roofGeo, this.paintMat);
      roof.position.set(0, 2.78, -0.66);
      roof.castShadow = true;
      this.suspensionLiftGroup.add(roof);

      [-0.94, 0.94].forEach((rx) => {
        const arch = this.createTube(
          [
            new THREE.Vector3(rx, 1.42, -1.46),
            new THREE.Vector3(rx, 2.8, -1.36),
            new THREE.Vector3(rx, 2.8, 0.02),
            new THREE.Vector3(rx, 1.42, 0.14),
          ],
          0.068,
          this.trimMat,
          14
        );
        this.suspensionLiftGroup.add(arch);
      });

      const counterWeight = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.15, 0.65, 6),
        this.paintMat
      );
      counterWeight.scale.set(1.05, 1, 0.58);
      counterWeight.position.set(0, 1.05, -1.92);
      counterWeight.castShadow = true;
      this.suspensionLiftGroup.add(counterWeight);

      const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 14), this.steelMat);
      winch.rotation.z = Math.PI / 2;
      winch.position.set(0, 1.15, -2.18);
      this.suspensionLiftGroup.add(winch);

      this.buildBeacon(-0.72, 2.94, -0.66);
      this.buildBeacon(0.72, 2.94, -0.66);
      this.buildMagnetArray(0, 2.88, -0.66);

      [-0.64, 0.64].forEach((x) => {
        const pipe = this.createTube(
          [
            new THREE.Vector3(x * 0.9, 1.75, 0.85),
            new THREE.Vector3(x, 2.55, 0.82),
            new THREE.Vector3(x * 1.08, 2.78, 0.66),
          ],
          0.088,
          this.chromeMat,
          12
        );
        this.turboPipesGroup.add(pipe);
      });
      this.suspensionLiftGroup.add(this.turboPipesGroup);

      this.baseWheelTrackX = 1.22;
      if (wheelStyle === 'tracks') {
        const tl = this.buildTrackPod(3.84, 1.04, 0.68, true);
        tl.position.set(-1.24, 0.54, 0);
        this.chassisRoot.add(tl);
        this.wheelPodLFront = tl;

        const tr = this.buildTrackPod(3.84, 1.04, 0.68, true);
        tr.position.set(1.24, 0.54, 0);
        this.chassisRoot.add(tr);
        this.wheelPodRFront = tr;

        this.mountSuspensionAndAxles(1.22, -1.22, 1.2, 0.54, 1.05, true);
      } else {
        this.mountSuspensionAndAxles(1.22, -1.22, 1.2, 0.62, 1.18, false);
        this.mountUndercarriage(wheelStyle, 0.62, 0.52, 1.2, 1.22, -1.22);
      }

      this.buildBlade(spec.baseBladeWidth, 1.28, false, true);
    }

    // Articulated Hydraulic Push Arm Pivot + Flexible Hydraulic Hoses
    this.bladeArmPivot.position.set(0, 0.56, 1.78);
    this.chassisRoot.add(this.bladeArmPivot);

    [-0.62, 0.62].forEach((x) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.1), this.steelMat);
      arm.position.set(x, 0.0, 0.52);
      arm.castShadow = true;
      this.bladeArmPivot.add(arm);

      const cylOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.56, 10),
        this.trimMat
      );
      cylOuter.rotation.x = Math.PI / 2 - 0.35;
      cylOuter.position.set(x * 0.72, 0.34, 0.25);
      this.bladeArmPivot.add(cylOuter);

      const piston = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.55, 10),
        this.chromeMat
      );
      piston.rotation.x = Math.PI / 2 - 0.35;
      piston.position.set(x * 0.72, 0.22, 0.58);
      this.bladeArmPivot.add(piston);

      const hose = this.createTube(
        [
          new THREE.Vector3(x * 0.55, 0.42, -0.05),
          new THREE.Vector3(x * 0.64, 0.6, 0.22),
          new THREE.Vector3(x * 0.72, 0.42, 0.36),
        ],
        0.022,
        this.tireMat,
        10
      );
      this.bladeArmPivot.add(hose);
    });

    this.bladeGroup.position.set(0, -0.5, 0.98);
    this.bladeGroup.rotation.y = vehicleId === 'unimog' ? 0.0 : 0.12;
    this.bladeArmPivot.add(this.bladeGroup);

    [-0.86, 0.86].forEach((x) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), this.taillightMat);
      tl.position.set(x, 0.84, -2.26);
      this.suspensionLiftGroup.add(tl);

      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), this.reverseLightMat);
      rev.position.set(x * 0.72, 0.84, -2.26);
      this.suspensionLiftGroup.add(rev);
    });
  }

  private mountUndercarriage(
    wheelStyle: WheelStyleId,
    radius: number,
    width: number,
    trackX: number,
    frontZ: number,
    rearZ: number
  ): void {
    if (wheelStyle === 'tracks') {
      const fl = this.buildTrackPod(1.72, 0.88, width + 0.14, false);
      this.frontWheelSteerL.position.set(-trackX - 0.08, 0.45, frontZ);
      this.frontWheelSteerL.add(fl);
      this.chassisRoot.add(this.frontWheelSteerL);
      this.wheelPodLFront = this.frontWheelSteerL;

      const fr = this.buildTrackPod(1.72, 0.88, width + 0.14, false);
      this.frontWheelSteerR.position.set(trackX + 0.08, 0.45, frontZ);
      this.frontWheelSteerR.add(fr);
      this.chassisRoot.add(this.frontWheelSteerR);
      this.wheelPodRFront = this.frontWheelSteerR;

      const rl = this.buildTrackPod(1.82, 0.88, width + 0.16, false);
      rl.position.set(-trackX - 0.08, 0.45, rearZ);
      this.chassisRoot.add(rl);
      this.wheelPodLRear = rl;

      const rr = this.buildTrackPod(1.82, 0.88, width + 0.16, false);
      rr.position.set(trackX + 0.08, 0.45, rearZ);
      this.chassisRoot.add(rr);
      this.wheelPodRRear = rr;
      return;
    }

    const effY = wheelStyle === 'monster' ? radius * 1.18 : radius;
    const xOff = wheelStyle === 'monster' ? trackX + 0.1 : trackX;
    this.baseWheelTrackX = xOff;

    const fl = this.buildWheel(radius, width, wheelStyle);
    this.frontWheelSteerL.position.set(-xOff, effY, frontZ);
    this.frontWheelSteerL.add(fl);
    this.chassisRoot.add(this.frontWheelSteerL);
    this.wheelSpinMeshes.push(fl);
    this.wheelPodLFront = this.frontWheelSteerL;

    const fr = this.buildWheel(radius, width, wheelStyle);
    this.frontWheelSteerR.position.set(xOff, effY, frontZ);
    this.frontWheelSteerR.add(fr);
    this.chassisRoot.add(this.frontWheelSteerR);
    this.wheelSpinMeshes.push(fr);
    this.wheelPodRFront = this.frontWheelSteerR;

    const rl = this.buildWheel(radius, width, wheelStyle);
    rl.position.set(-xOff, effY, rearZ);
    this.chassisRoot.add(rl);
    this.wheelSpinMeshes.push(rl);
    this.wheelPodLRear = rl;

    const rr = this.buildWheel(radius, width, wheelStyle);
    rr.position.set(xOff, effY, rearZ);
    this.chassisRoot.add(rr);
    this.wheelSpinMeshes.push(rr);
    this.wheelPodRRear = rr;
  }

  private readonly pivotCache = new WeakMap<THREE.Object3D, THREE.Box3>();

  /** Bounding box of a group's meshes expressed in the group's own (unscaled) frame. */
  private localBounds(group: THREE.Object3D): THREE.Box3 {
    const cached = this.pivotCache.get(group);
    if (cached) return cached;
    group.updateWorldMatrix(true, true);
    const inv = group.matrixWorld.clone().invert();
    const box = new THREE.Box3();
    group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      const b = mesh.geometry.boundingBox!.clone();
      b.applyMatrix4(inv.clone().multiply(mesh.matrixWorld));
      box.union(b);
    });
    if (box.isEmpty()) box.set(new THREE.Vector3(), new THREE.Vector3());
    this.pivotCache.set(group, box);
    return box;
  }

  /**
   * Scale an add-on group around an anchor point on the truck (its mounting point) instead of the
   * truck origin, so the part grows in place and never drifts away from where it is bolted on.
   * Assumes the group itself sits at the origin of its parent.
   */
  private scaleAnchored(
    group: THREE.Object3D,
    anchor: 'base' | 'rear-mount',
    sx: number,
    sy: number,
    sz: number
  ): void {
    const b = this.localBounds(group);
    const c = b.getCenter(new THREE.Vector3());
    const px = c.x;
    const py = b.min.y;
    // The rear spreader is bolted on at its truck-facing (front, +z) side.
    const pz = anchor === 'rear-mount' ? b.max.z : c.z;
    group.scale.set(sx, sy, sz);
    group.position.set(px * (1 - sx), py * (1 - sy), pz * (1 - sz));
  }

  public applyUpgrades(
    vehicleId: VehicleId,
    bladeLevel: number,
    engineLevel: number,
    spreaderLevel: number,
    paintId: PaintId,
    wheelStyle: WheelStyleId = 'standard',
    tiresLevel = 1,
    magnetLevel = 1
  ): void {
    if (vehicleId !== this.currentVehicle || wheelStyle !== this.currentWheelStyle) {
      this.rebuildVehicleGeometry(vehicleId, wheelStyle);
    }

    const paint = PAINT_OPTIONS.find((p) => p.id === paintId) ?? PAINT_OPTIONS[0];
    this.paintMat.color.set(paint.hex);
    this.accentMat.color.set(paint.accentHex);

    // 1. Blade Width, Deflector & Plow Floodlights
    const spec = VEHICLES.find((v) => v.id === vehicleId) ?? VEHICLES[0];
    const targetWidth = spec.baseBladeWidth + (bladeLevel - 1) * 0.65;
    const widthScale = targetWidth / this.bladeBaseWidth;
    // Only the width changes (the blade grows sideways about the centre line); height stays
    // matched to the push-arm frame so the moldboard never detaches or sinks into the ground.
    this.bladeGroup.scale.set(widthScale, 1 + (bladeLevel - 1) * 0.03, 1);
    this.bladeWingsGroup.scale.set(1, 1, 1 + (bladeLevel - 1) * 0.08);
    if (this.bladeDeflector) {
      this.bladeDeflector.visible = bladeLevel >= 2;
    }
    this.bladeFloodlights.forEach((f) => {
      f.visible = bladeLevel >= 3;
    });

    // 2. Engine Twin-Turbo Stacks & Hood Intercooler Scoop
    this.scaleAnchored(
      this.turboPipesGroup,
      'base',
      1 + (engineLevel - 1) * 0.06,
      0.92 + engineLevel * 0.08,
      1 + (engineLevel - 1) * 0.06
    );
    if (this.turboScoopMesh) {
      this.turboScoopMesh.visible = engineLevel >= 2;
      this.turboScoopMesh.scale.setScalar(0.88 + (engineLevel - 1) * 0.12);
    }

    // 3. Tires & Suspension: the body, frame and fenders are fixed together, so the upgrade is shown
    // with taller tyres (same width, same axle line) plus the piggyback shock reservoirs. Lifting the
    // body or widening only the wheels used to pull the wheels away from the fenders and axles.
    this.currentLiftY = 0;
    this.suspensionLiftGroup.position.y = 0;
    const tireScale = 1 + (tiresLevel - 1) * 0.015;
    [this.wheelPodLFront, this.wheelPodRFront, this.wheelPodLRear, this.wheelPodRRear].forEach(
      (pod) => {
        if (!pod) return;
        if (currentStyleIsTrack(this.currentWheelStyle)) {
          pod.scale.set(1, 1, 1);
        } else {
          pod.scale.set(1, tireScale, tireScale);
        }
      }
    );
    this.shockReservoirs.forEach((r) => {
      r.visible = tiresLevel >= 2;
      r.scale.setScalar(0.9 + (tiresLevel - 1) * 0.08);
    });

    // 4. Heated Salt Spreader
    this.currentSpreaderLevel = spreaderLevel;
    this.spreaderAssembly.visible = spreaderLevel >= 2;
    this.spreaderDisc.visible = spreaderLevel >= 2;
    {
      const k = 0.94 + Math.max(0, spreaderLevel - 2) * 0.05;
      this.scaleAnchored(this.spreaderAssembly, 'rear-mount', k, k, k);
    }

    // 5. Electromagnetic Coin Magnet Collector Array
    this.currentMagnetLevel = magnetLevel;
    this.magnetArrayGroup.visible = magnetLevel >= 2;
    this.magnetArrayGroup.scale.setScalar(0.85 + Math.max(0, magnetLevel - 2) * 0.14);

    // Ensure cockpit visibility flags remain accurate after geometry rebuild
    this.setCockpitMode(this.isCockpitMode);
  }

  public setCockpitMode(enabled: boolean): void {
    this.isCockpitMode = enabled;
    for (let i = 0; i < this.cockpitHideTargets.length; i++) {
      this.cockpitHideTargets[i].visible = !enabled;
    }
  }

  public getCockpitCameraPose(): { eyeLocal: [number, number, number]; lookLocal: [number, number, number] } {
    if (this.currentVehicle === 'unimog') {
      return {
        eyeLocal: [0.48, 2.31 + this.currentLiftY, 0.9],
        lookLocal: [0.34, 1.95 + this.currentLiftY, 10.5],
      };
    }
    if (this.currentVehicle === 'bulldozer') {
      return {
        eyeLocal: [0, 2.26 + this.currentLiftY, -0.62],
        lookLocal: [0, 1.78 + this.currentLiftY, 9.5],
      };
    }
    return {
      eyeLocal: [0.44, 2.13 + this.currentLiftY, 0.62],
      lookLocal: [0.3, 1.74 + this.currentLiftY, 9.8],
    };
  }

  public setLightingLevel(lanternGlow: number): void {
    const beamMat = this.headlightPoolMesh.material as THREE.MeshBasicMaterial;
    beamMat.opacity = THREE.MathUtils.clamp(0.1 + lanternGlow * 0.18, 0.12, 0.45);
  }

  public triggerImpact(pitchImpulse: number, rollImpulse: number): void {
    this.impactPitchVel = THREE.MathUtils.clamp(this.impactPitchVel + pitchImpulse, -0.8, 0.8);
    this.impactRollVel = THREE.MathUtils.clamp(this.impactRollVel + rollImpulse, -0.8, 0.8);
  }

  public updateVisuals(
    dt: number,
    speed: number,
    steerInput: number,
    isBraking: boolean,
    isBoosting: boolean,
    elapsed: number,
    accelInput = 0,
    snowLoadRatio = 0
  ): void {
    const wheelDelta = (speed / 0.5) * dt;
    for (let i = 0; i < this.wheelSpinMeshes.length; i++) {
      this.wheelSpinMeshes[i].rotation.x += wheelDelta;
    }
    for (let i = 0; i < this.trackRollers.length; i++) {
      this.trackRollers[i].rotation.x += wheelDelta * 1.15;
    }

    const targetSteer = -steerInput * 0.44;
    this.frontWheelSteerL.rotation.y = THREE.MathUtils.damp(
      this.frontWheelSteerL.rotation.y,
      targetSteer,
      14,
      dt
    );
    this.frontWheelSteerR.rotation.y = this.frontWheelSteerL.rotation.y;

    if (this.steeringWheelGroup) {
      this.steeringWheelGroup.rotation.z = THREE.MathUtils.damp(
        this.steeringWheelGroup.rotation.z,
        steerInput * 1.35,
        12,
        dt
      );
    }
    if (this.driverHeadGroup) {
      this.driverHeadGroup.rotation.y = THREE.MathUtils.damp(
        this.driverHeadGroup.rotation.y,
        steerInput * 0.28,
        8,
        dt
      );
      this.driverHeadGroup.rotation.z = THREE.MathUtils.damp(
        this.driverHeadGroup.rotation.z,
        steerInput * 0.14,
        8,
        dt
      );
    }

    this.impactPitchVel = THREE.MathUtils.damp(this.impactPitchVel, 0, 14, dt);
    this.impactRollVel = THREE.MathUtils.damp(this.impactRollVel, 0, 14, dt);

    const speedFactor = Math.min(1, Math.abs(speed) / 14);
    this.bouncePhase += dt * (4 + speedFactor * 16);
    const rollTarget = steerInput * speedFactor * 0.095 + this.impactRollVel * 0.18;
    const pitchTarget =
      (isBoosting
        ? -0.062
        : isBraking
          ? 0.052
          : -accelInput * 0.03 + snowLoadRatio * 0.022) +
      this.impactPitchVel * 0.22;

    this.bodyTiltGroup.rotation.z = THREE.MathUtils.damp(
      this.bodyTiltGroup.rotation.z,
      rollTarget,
      10,
      dt
    );
    this.bodyTiltGroup.rotation.x = THREE.MathUtils.damp(
      this.bodyTiltGroup.rotation.x,
      pitchTarget,
      9,
      dt
    );
    const roadChatter =
      (0.008 + snowLoadRatio * 0.018 * speedFactor) * Math.sin(this.bouncePhase) +
      (isBoosting ? 0.014 * Math.sin(elapsed * 32) : 0);
    this.bodyTiltGroup.position.y = roadChatter;

    const targetArmPitch = speed < -0.5 ? -0.24 : snowLoadRatio * 0.04;
    this.bladeArmPivot.rotation.x = THREE.MathUtils.damp(
      this.bladeArmPivot.rotation.x,
      targetArmPitch,
      12,
      dt
    );

    for (let i = 0; i < this.beaconGroups.length; i++) {
      this.beaconGroups[i].rotation.y += dt * (isBoosting ? 12.5 : 8.2);
    }
    this.beaconGlowMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 12) * 0.6;
    this.taillightMat.emissiveIntensity = isBraking && speed >= 0 ? 2.6 : 0.6;
    this.reverseLightMat.emissiveIntensity = speed < -0.45 ? 2.5 : 0.05;

    if (this.spreaderDisc.visible) {
      this.spreaderDisc.rotation.y += dt * (11 + speedFactor * 9 + this.currentSpreaderLevel * 2);
    }
    if (this.magnetArrayGroup.visible) {
      this.magnetRingGroup.rotation.y += dt * (4.5 + this.currentMagnetLevel * 1.4);
      this.dashGlowMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 8) * 0.45;
    }
  }
}
