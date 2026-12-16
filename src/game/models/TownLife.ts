import * as THREE from 'three';
import { MapId } from '../types';

interface WalkerActor {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  waypoints: [number, number][];
  targetIdx: number;
  speed: number;
  yaw: number;
  pauseTimer: number;
  evadeTimer: number;
  phase: number;
  waveTimer: number;
  hopY: number;
  hopVel: number;
  hitCooldown: number;
  knockTimer: number;
  kvx: number;
  kvy: number;
  kvz: number;
  krx: number;
  krz: number;
}

interface PlayingChild {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  armR: THREE.Group;
  armL: THREE.Group;
  elbowR: THREE.Group;
  baseX: number;
  baseZ: number;
  x: number;
  z: number;
  faceAngle: number;
  yaw: number;
  phase: number;
  throwAnim: number;
  cheerTimer: number;
  hitCooldown: number;
  knockTimer: number;
  ky: number;
  kvx: number;
  kvy: number;
  kvz: number;
  krx: number;
  krz: number;
}

interface AnimalActor {
  group: THREE.Group;
  legFL: THREE.Object3D;
  legFR: THREE.Object3D;
  legBL: THREE.Object3D;
  legBR: THREE.Object3D;
  tail: THREE.Object3D;
  head: THREE.Object3D;
  kind: 'dog' | 'deer';
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  pauseTimer: number;
  phase: number;
  hopY: number;
  hopVel: number;
  hitCooldown: number;
  knockTimer: number;
  kvx: number;
  kvy: number;
  kvz: number;
  krx: number;
  krz: number;
}

interface SnowballArc {
  mesh: THREE.Mesh;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  t: number;
  duration: number;
}

export interface PedestrianHitResult {
  penaltyCoins: number;
  hitLabel: string;
  hitX: number;
  hitZ: number;
  kind: 'walker' | 'child' | 'animal';
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class TownLife {
  public readonly group = new THREE.Group();
  private readonly walkers: WalkerActor[] = [];
  private readonly children: PlayingChild[] = [];
  private readonly animals: AnimalActor[] = [];
  private readonly snowballs: SnowballArc[] = [];
  private snowballTimer = 0;

  constructor(mapId: MapId = 'village') {
    const skinMat = new THREE.MeshStandardMaterial({ color: '#f3cfb6', roughness: 0.7 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.85 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.9 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.3 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: '#f48f8f', roughness: 0.75 });
    const snowBallMat = new THREE.MeshStandardMaterial({ color: '#f4f9ff', roughness: 0.68 });
    const beltMat = new THREE.MeshStandardMaterial({ color: '#221c18', roughness: 0.7 });

    const buildHuman = (
      scale: number,
      coatHex: string,
      hatHex: string,
      scarfHex: string,
      withBackpack = false
    ) => {
      const g = new THREE.Group();
      const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 });
      const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.85 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: scarfHex, roughness: 0.88 });

      // Articulated Upper Torso Group (pivots at hip waist y = 0.72 for realistic lean & twist)
      const torso = new THREE.Group();
      torso.position.y = 0.72;
      g.add(torso);

      const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.34, 4, 10), coatMat);
      chest.position.y = 0.24;
      chest.castShadow = true;
      torso.add(chest);

      const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.285, 0.34, 12), coatMat);
      coatSkirt.position.y = -0.02;
      coatSkirt.castShadow = true;
      torso.add(coatSkirt);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.055, 12), beltMat);
      belt.position.y = 0.1;
      torso.add(belt);

      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.056, 8, 14), scarfMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.5;
      torso.add(scarf);

      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.04), scarfMat);
      scarfTail.position.set(0.075, 0.35, 0.185);
      scarfTail.rotation.x = -0.15;
      scarfTail.rotation.z = -0.12;
      torso.add(scarfTail);

      if (withBackpack) {
        const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.2, 4, 8), hatMat);
        pack.position.set(0, 0.24, -0.215);
        pack.castShadow = true;
        torso.add(pack);
      }

      // Articulated Head Pivot (allows natural glances left/right & looking at traffic)
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.54;
      torso.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skinMat);
      head.position.y = 0.14;
      head.castShadow = true;
      headGroup.add(head);

      [-0.062, 0.062].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 6, 6), eyeMat);
        eye.position.set(ex, 0.16, 0.162);
        headGroup.add(eye);
      });
      [-0.09, 0.09].forEach((cx) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), cheekMat);
        cheek.position.set(cx, 0.11, 0.148);
        cheek.scale.set(1, 0.7, 0.5);
        headGroup.add(cheek);
      });
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), cheekMat);
      nose.position.set(0, 0.13, 0.185);
      headGroup.add(nose);

      const beanie = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hatMat
      );
      beanie.position.y = 0.18;
      headGroup.add(beanie);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), hatMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = 0.19;
      headGroup.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), snowBallMat);
      pom.position.y = 0.39;
      headGroup.add(pom);

      // Articulated Hip + Knee + Winter Boot
      const makeLeg = (lx: number) => {
        const hip = new THREE.Group();
        hip.position.set(lx, 0.55, 0);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.16, 4, 8), soleMat);
        thigh.position.y = -0.12;
        hip.add(thigh);

        const knee = new THREE.Group();
        knee.position.y = -0.25;
        hip.add(knee);

        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.22, 8), bootMat);
        shin.position.y = -0.13;
        knee.add(shin);

        const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.085, 4, 8), bootMat);
        bootFoot.rotation.x = Math.PI / 2;
        bootFoot.position.set(0, -0.25, 0.055);
        knee.add(bootFoot);

        g.add(hip);
        return { hip, knee };
      };
      const leftLeg = makeLeg(-0.11);
      const rightLeg = makeLeg(0.11);

      // Articulated Shoulder + Elbow + Mitten
      const makeArm = (ax: number) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(ax, 0.43, 0);

        const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 4, 8), coatMat);
        upperArm.position.y = -0.11;
        shoulder.add(upperArm);

        const elbow = new THREE.Group();
        elbow.position.y = -0.2;
        shoulder.add(elbow);

        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.13, 4, 8), coatMat);
        forearm.position.y = -0.09;
        elbow.add(forearm);

        const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), scarfMat);
        mitten.position.y = -0.19;
        elbow.add(mitten);

        torso.add(shoulder);
        return { shoulder, elbow };
      };
      const leftArm = makeArm(-0.255);
      const rightArm = makeArm(0.255);

      g.scale.setScalar(scale);
      return {
        g,
        torso,
        head: headGroup,
        legL: leftLeg.hip,
        legR: rightLeg.hip,
        kneeL: leftLeg.knee,
        kneeR: rightLeg.knee,
        armL: leftArm.shoulder,
        armR: rightArm.shoulder,
        elbowL: leftArm.elbow,
        elbowR: rightArm.elbow,
      };
    };

    const walkerRoutes: {
      waypoints: [number, number][];
      coat: string;
      hat: string;
      scarf: string;
    }[] = mapId === 'harbor'
      ? [
          { waypoints: [[-26, -16], [-8, -16], [-8, -28], [-26, -28]], coat: '#2d5c4c', hat: '#d9483b', scarf: '#f6b93b' },
          { waypoints: [[26, -16], [8, -16], [8, -28], [26, -28]], coat: '#34597a', hat: '#f4a261', scarf: '#e9ecef' },
          { waypoints: [[-26, 16], [-8, 16], [-8, 28], [-26, 28]], coat: '#8b3e33', hat: '#e9c46a', scarf: '#264653' },
          { waypoints: [[26, 16], [8, 16], [8, 28], [26, 28]], coat: '#5c4b7d', hat: '#e76f51', scarf: '#f4f1de' },
        ]
      : [
          { waypoints: [[-10, -10], [10, -10], [10, 10], [-10, 10]], coat: '#2d5c4c', hat: '#d9483b', scarf: '#f6b93b' },
          { waypoints: [[10, 10], [-10, 10], [-10, -10], [10, -10]], coat: '#34597a', hat: '#f4a261', scarf: '#e9ecef' },
          { waypoints: [[-28, -17], [-6, -17], [-6, -30], [-28, -30]], coat: '#8b3e33', hat: '#e9c46a', scarf: '#264653' },
          { waypoints: [[28, -17], [6, -17], [6, -30], [28, -30]], coat: '#5c4b7d', hat: '#e76f51', scarf: '#f4f1de' },
          { waypoints: [[-28, 17], [-6, 17], [-6, 30], [-28, 30]], coat: '#496a5b', hat: '#e63946', scarf: '#f1faee' },
          { waypoints: [[28, 17], [6, 17], [6, 30], [28, 30]], coat: '#b5651d', hat: '#2a9d8f', scarf: '#e9c46a' },
        ];

    walkerRoutes.forEach((wr, idx) => {
      const h = buildHuman(1.0, wr.coat, wr.hat, wr.scarf, idx % 2 === 0);
      h.g.position.set(wr.waypoints[0][0], 0, wr.waypoints[0][1]);
      const initYaw = Math.atan2(
        wr.waypoints[1][0] - wr.waypoints[0][0],
        wr.waypoints[1][1] - wr.waypoints[0][1]
      );
      h.g.rotation.y = initYaw;
      this.group.add(h.g);
      this.walkers.push({
        group: h.g,
        torso: h.torso,
        head: h.head,
        legL: h.legL,
        legR: h.legR,
        kneeL: h.kneeL,
        kneeR: h.kneeR,
        armL: h.armL,
        armR: h.armR,
        elbowL: h.elbowL,
        elbowR: h.elbowR,
        waypoints: wr.waypoints,
        targetIdx: 1,
        speed: 1.75 + (idx % 3) * 0.22,
        yaw: initYaw,
        pauseTimer: idx % 2 === 0 ? 0.6 : 0,
        evadeTimer: 0,
        phase: idx * 1.1,
        waveTimer: 0,
        hopY: 0,
        hopVel: 0,
        hitCooldown: 0,
        knockTimer: 0,
        kvx: 0,
        kvy: 0,
        kvz: 0,
        krx: 0,
        krz: 0,
      });
    });

    const kidPairs: [number, number, number, string, string][] =
      mapId === 'harbor'
        ? [
            [-9, -15, 0.78, '#e63946', '#4cc9f0'],
            [-6, -17, -2.35, '#4361ee', '#ffd166'],
            [9, 15, -2.35, '#f77f00', '#06d6a0'],
            [6, 17, 0.78, '#7209b7', '#ffbe0b'],
          ]
        : [
            [-6.5, -5.5, 0.78, '#e63946', '#4cc9f0'],
            [-3.5, -7.2, -2.35, '#4361ee', '#ffd166'],
            [6.5, 5.5, -2.35, '#f77f00', '#06d6a0'],
            [3.5, 7.2, 0.78, '#7209b7', '#ffbe0b'],
            [-21, -7.5, 0.3, '#ef476f', '#118ab2'],
            [-21, -4.5, 2.8, '#06d6a0', '#ffd166'],
          ];

    kidPairs.forEach(([kx, kz, ang, coat, hat], idx) => {
      const kid = buildHuman(0.68, coat, hat, '#ffffff', true);
      kid.g.position.set(kx, 0, kz);
      kid.g.rotation.y = ang;
      this.group.add(kid.g);
      this.children.push({
        group: kid.g,
        torso: kid.torso,
        head: kid.head,
        legL: kid.legL,
        legR: kid.legR,
        kneeL: kid.kneeL,
        kneeR: kid.kneeR,
        armR: kid.armR,
        armL: kid.armL,
        elbowR: kid.elbowR,
        baseX: kx,
        baseZ: kz,
        x: kx,
        z: kz,
        faceAngle: ang,
        yaw: ang,
        phase: idx * 1.3,
        throwAnim: 0,
        cheerTimer: 0,
        hitCooldown: 0,
        knockTimer: 0,
        ky: 0,
        kvx: 0,
        kvy: 0,
        kvz: 0,
        krx: 0,
        krz: 0,
      });
    });

    // 3. Sculpted Organic Mountain Dogs & Alpine Deer
    const buildQuadruped = (kind: 'dog' | 'deer', coatHex: string) => {
      const g = new THREE.Group();
      const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.82 });
      const bellyMat = new THREE.MeshStandardMaterial({
        color: kind === 'deer' ? '#eadbc8' : '#e6d5c3',
        roughness: 0.85,
      });
      const darkMat = new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.45 });

      const bodyLen = kind === 'deer' ? 0.68 : 0.46;
      const bodyR = kind === 'deer' ? 0.21 : 0.175;
      const bodyH = kind === 'deer' ? 0.84 : 0.46;

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(bodyR, bodyLen, 6, 12), coatMat);
      body.rotation.x = Math.PI / 2;
      body.position.y = bodyH;
      body.castShadow = true;
      g.add(body);

      const belly = new THREE.Mesh(
        new THREE.CapsuleGeometry(bodyR * 0.78, bodyLen * 0.75, 4, 10),
        bellyMat
      );
      belly.rotation.x = Math.PI / 2;
      belly.position.set(0, bodyH - bodyR * 0.25, 0.04);
      g.add(belly);

      const neckH = kind === 'deer' ? 0.46 : 0.22;
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(bodyR * 0.46, bodyR * 0.72, neckH, 10),
        coatMat
      );
      neck.position.set(0, bodyH + neckH * 0.48, bodyLen * 0.56);
      neck.rotation.x = 0.34;
      neck.castShadow = true;
      g.add(neck);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, bodyH + (kind === 'deer' ? 0.52 : 0.25), bodyLen * 0.68);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), coatMat);
      cranium.castShadow = true;
      headGroup.add(cranium);

      const snout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.098, kind === 'deer' ? 0.2 : 0.16, 10),
        kind === 'dog' ? bellyMat : coatMat
      );
      snout.rotation.x = Math.PI / 2 + 0.12;
      snout.position.set(0, -0.03, kind === 'deer' ? 0.15 : 0.13);
      headGroup.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), darkMat);
      nose.position.set(0, -0.03, kind === 'deer' ? 0.25 : 0.21);
      headGroup.add(nose);

      [-0.072, 0.072].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
        eye.position.set(ex, 0.035, 0.11);
        headGroup.add(eye);
      });

      if (kind === 'dog') {
        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(0.13, 0.032, 6, 12),
          new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.45 })
        );
        collar.position.set(0, -0.11, -0.06);
        collar.rotation.x = Math.PI / 2 + 0.28;
        headGroup.add(collar);

        [-0.12, 0.12].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.1, 4, 6), darkMat);
          ear.position.set(ex, -0.01, -0.01);
          ear.rotation.z = ex > 0 ? -0.35 : 0.35;
          ear.rotation.x = 0.15;
          headGroup.add(ear);
        });
      } else {
        [-0.11, 0.11].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.15, 6), coatMat);
          ear.position.set(ex, 0.09, -0.04);
          ear.rotation.z = ex > 0 ? -0.78 : 0.78;
          ear.rotation.x = -0.25;
          headGroup.add(ear);
        });

        const antlerMat = new THREE.MeshStandardMaterial({ color: '#dcc8aa', roughness: 0.65 });
        [-0.06, 0.06].forEach((ax) => {
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.38, 6), antlerMat);
          beam.position.set(ax * 1.4, 0.26, -0.03);
          beam.rotation.z = ax > 0 ? -0.38 : 0.38;
          beam.rotation.x = -0.2;
          headGroup.add(beam);

          const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.16, 6), antlerMat);
          tine.position.set(ax * 2.1, 0.28, 0.05);
          tine.rotation.x = 0.65;
          headGroup.add(tine);
        });
      }
      g.add(headGroup);

      const tail = new THREE.Group();
      tail.position.set(0, bodyH + 0.06, -bodyLen * 0.56);
      const tailMesh = new THREE.Mesh(
        new THREE.CapsuleGeometry(kind === 'dog' ? 0.04 : 0.048, kind === 'dog' ? 0.22 : 0.08, 4, 8),
        kind === 'deer' ? snowBallMat : coatMat
      );
      tailMesh.position.set(0, 0.08, -0.08);
      tailMesh.rotation.x = -0.75;
      tail.add(tailMesh);
      g.add(tail);

      const legH = kind === 'deer' ? 0.72 : 0.36;
      const legR = kind === 'deer' ? 0.036 : 0.044;

      const mkLeg = (lx: number, lz: number) => {
        const lg = new THREE.Group();
        lg.position.set(lx, legH, lz);
        const shaft = new THREE.Mesh(new THREE.CapsuleGeometry(legR, legH * 0.76, 4, 8), coatMat);
        shaft.position.y = -legH * 0.45;
        shaft.castShadow = true;
        lg.add(shaft);
        const paw = new THREE.Mesh(
          new THREE.SphereGeometry(legR * 1.25, 6, 6),
          kind === 'deer' ? darkMat : bellyMat
        );
        paw.position.set(0, -legH * 0.92, 0.02);
        lg.add(paw);
        g.add(lg);
        return lg;
      };

      const legFL = mkLeg(-0.11, bodyLen * 0.36);
      const legFR = mkLeg(0.11, bodyLen * 0.36);
      const legBL = mkLeg(-0.11, -bodyLen * 0.36);
      const legBR = mkLeg(0.11, -bodyLen * 0.36);

      return { g, legFL, legFR, legBL, legBR, tail, head: headGroup };
    };

    const animalSpecs: { kind: 'dog' | 'deer'; x: number; z: number; color: string }[] = [
      { kind: 'dog', x: 7.5, z: -6.5, color: '#b87a4b' },
      { kind: 'dog', x: -8.5, z: 7.2, color: '#6b4f3b' },
      { kind: 'dog', x: 22, z: -15, color: '#d8b48a' },
      { kind: 'deer', x: -24, z: -16, color: '#8f6240' },
      { kind: 'deer', x: 25, z: -34, color: '#9c6e49' },
      { kind: 'deer', x: -25, z: 34, color: '#7d5536' },
    ];

    animalSpecs.forEach((as, i) => {
      const m = buildQuadruped(as.kind, as.color);
      m.g.position.set(as.x, 0, as.z);
      this.group.add(m.g);
      this.animals.push({
        group: m.g,
        legFL: m.legFL,
        legFR: m.legFR,
        legBL: m.legBL,
        legBR: m.legBR,
        tail: m.tail,
        head: m.head,
        kind: as.kind,
        homeX: as.x,
        homeZ: as.z,
        x: as.x,
        z: as.z,
        targetX: as.x + (Math.random() - 0.5) * 6,
        targetZ: as.z + (Math.random() - 0.5) * 6,
        yaw: i * 1.1,
        pauseTimer: i * 0.4,
        phase: i * 1.2,
        hopY: 0,
        hopVel: 0,
        hitCooldown: 0,
        knockTimer: 0,
        kvx: 0,
        kvy: 0,
        kvz: 0,
        krx: 0,
        krz: 0,
      });
    });
  }

  public triggerCheerWave(truckX?: number, truckZ?: number): void {
    for (const w of this.walkers) {
      w.waveTimer = 1.6;
      w.pauseTimer = 0;
      if (typeof truckX === 'number' && typeof truckZ === 'number') {
        const d = Math.hypot(w.group.position.x - truckX, w.group.position.z - truckZ);
        if (d < 12) {
          w.evadeTimer = 1.65;
        }
      }
    }
    for (const c of this.children) {
      c.cheerTimer = 1.6;
    }
    for (const a of this.animals) {
      if (a.hopY <= 0.01 && a.knockTimer <= 0) a.hopVel = 2.8;
    }
  }

  public checkVehicleHits(
    truckX: number,
    truckZ: number,
    bladeX: number,
    bladeZ: number,
    velX: number,
    velZ: number,
    speed: number,
    boundX: number,
    boundZ: number
  ): PedestrianHitResult | null {
    if (speed < 2.1) return null;

    const testHit = (ax: number, az: number, actorR: number): { nx: number; nz: number } | null => {
      if (Math.abs(ax) > boundX - 0.5 || Math.abs(az) > boundZ - 0.5) return null;
      const bdx = ax - bladeX;
      const bdz = az - bladeZ;
      const bDistSq = bdx * bdx + bdz * bdz;
      const bMin = 1.68 + actorR;
      if (bDistSq < bMin * bMin) {
        const d = Math.sqrt(bDistSq) || 0.01;
        return { nx: bdx / d, nz: bdz / d };
      }
      const tdx = ax - truckX;
      const tdz = az - truckZ;
      const tDistSq = tdx * tdx + tdz * tdz;
      const tMin = 1.38 + actorR;
      if (tDistSq < tMin * tMin) {
        const d = Math.sqrt(tDistSq) || 0.01;
        return { nx: tdx / d, nz: tdz / d };
      }
      return null;
    };

    const launchMag = Math.min(13, 4.2 + speed * 0.55);

    for (const w of this.walkers) {
      if (w.hitCooldown > 0) continue;
      const hit = testHit(w.group.position.x, w.group.position.z, 0.42);
      if (hit) {
        w.hitCooldown = 3.4;
        w.knockTimer = 1.95;
        w.kvx = velX * 0.52 + hit.nx * launchMag;
        w.kvz = velZ * 0.52 + hit.nz * launchMag;
        w.kvy = Math.min(8.2, 4.0 + speed * 0.28);
        w.hopY = 0.08;
        w.krx = (Math.random() > 0.5 ? 1 : -1) * 1.45;
        w.krz = (Math.random() - 0.5) * 1.1;
        return {
          penaltyCoins: 25,
          hitLabel: 'Watch Out! Villager Hit -$25',
          hitX: w.group.position.x,
          hitZ: w.group.position.z,
          kind: 'walker',
        };
      }
    }

    for (const c of this.children) {
      if (c.hitCooldown > 0) continue;
      const hit = testHit(c.x, c.z, 0.36);
      if (hit) {
        c.hitCooldown = 3.6;
        c.knockTimer = 1.85;
        c.kvx = velX * 0.5 + hit.nx * launchMag * 1.05;
        c.kvz = velZ * 0.5 + hit.nz * launchMag * 1.05;
        c.kvy = Math.min(8.5, 4.4 + speed * 0.28);
        c.ky = 0.08;
        c.krx = (Math.random() > 0.5 ? 1 : -1) * 1.45;
        c.krz = (Math.random() - 0.5) * 1.2;
        return {
          penaltyCoins: 40,
          hitLabel: 'Careful! Kid Crosswalk -$40',
          hitX: c.x,
          hitZ: c.z,
          kind: 'child',
        };
      }
    }

    for (const a of this.animals) {
      if (a.hitCooldown > 0) continue;
      const hit = testHit(a.x, a.z, 0.38);
      if (hit) {
        a.hitCooldown = 3.4;
        a.knockTimer = 1.75;
        a.kvx = velX * 0.55 + hit.nx * launchMag;
        a.kvz = velZ * 0.55 + hit.nz * launchMag;
        a.kvy = Math.min(7.8, 3.8 + speed * 0.26);
        a.hopY = 0.08;
        a.krx = (Math.random() > 0.5 ? 1 : -1) * 1.2;
        a.krz = (Math.random() - 0.5) * 0.9;
        return {
          penaltyCoins: 15,
          hitLabel: 'Watch Out! Animal Hit -$15',
          hitX: a.x,
          hitZ: a.z,
          kind: 'animal',
        };
      }
    }

    return null;
  }

  public getRadarBlips(boundX: number, boundZ: number): { x: number; z: number; kind: 'walker' | 'child' | 'animal' }[] {
    const out: { x: number; z: number; kind: 'walker' | 'child' | 'animal' }[] = [];
    for (const w of this.walkers) {
      const wx = w.group.position.x;
      const wz = w.group.position.z;
      if (Math.abs(wx) <= boundX && Math.abs(wz) <= boundZ) {
        out.push({ x: wx, z: wz, kind: 'walker' });
      }
    }
    for (const c of this.children) {
      if (Math.abs(c.x) <= boundX && Math.abs(c.z) <= boundZ) {
        out.push({ x: c.x, z: c.z, kind: 'child' });
      }
    }
    for (const a of this.animals) {
      if (Math.abs(a.x) <= boundX && Math.abs(a.z) <= boundZ) {
        out.push({ x: a.x, z: a.z, kind: 'animal' });
      }
    }
    return out;
  }

  public update(dt: number, elapsed: number, truckX: number, truckZ: number): void {
    // 1. Lifelike Articulated Walking Villagers (knee bend, elbow swing, torso twist, corner glancing, natural jogging evasion)
    for (const w of this.walkers) {
      if (w.hitCooldown > 0) w.hitCooldown = Math.max(0, w.hitCooldown - dt);
      if (w.evadeTimer > 0) w.evadeTimer = Math.max(0, w.evadeTimer - dt);

      if (w.knockTimer > 0) {
        w.knockTimer = Math.max(0, w.knockTimer - dt);
        w.kvy -= 21 * dt;
        w.group.position.x += w.kvx * dt;
        w.group.position.z += w.kvz * dt;
        w.hopY += w.kvy * dt;
        if (w.hopY <= 0) {
          w.hopY = 0;
          w.kvy = w.kvy < -2.2 ? -w.kvy * 0.32 : 0;
          const fric = Math.exp(-6.5 * dt);
          w.kvx *= fric;
          w.kvz *= fric;
        }
        w.group.position.y = w.hopY + (w.knockTimer > 0.35 ? 0.25 : 0);
        const standBlend = w.knockTimer < 0.4 ? w.knockTimer / 0.4 : 1;
        w.group.rotation.x = w.krx * standBlend;
        w.group.rotation.z = w.krz * standBlend;
        w.armL.rotation.z = 2.0 * standBlend;
        w.armR.rotation.z = -2.0 * standBlend;
        w.kneeL.rotation.x = 0.45 * standBlend;
        w.kneeR.rotation.x = 0.45 * standBlend;
        continue;
      }

      w.group.rotation.x = THREE.MathUtils.damp(w.group.rotation.x, 0, 12, dt);
      w.group.rotation.z = THREE.MathUtils.damp(w.group.rotation.z, 0, 12, dt);

      const target = w.waypoints[w.targetIdx];
      const dx = target[0] - w.group.position.x;
      const dz = target[1] - w.group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.75) {
        w.targetIdx = (w.targetIdx + 1) % w.waypoints.length;
        if (Math.random() < 0.35 && w.evadeTimer <= 0) {
          w.pauseTimer = 1.2 + Math.random() * 1.8;
        }
      }

      const tdx = w.group.position.x - truckX;
      const tdz = w.group.position.z - truckZ;
      const tDist = Math.hypot(tdx, tdz);
      const isAvoiding = (tDist < 7.2 && tDist > 0.05) || w.evadeTimer > 0;
      if (isAvoiding) w.pauseTimer = 0;

      // Natural Idle Pause (looks left & right, breathes calmly, relaxes knees)
      if (w.pauseTimer > 0) {
        w.pauseTimer -= dt;
        w.legL.rotation.x = THREE.MathUtils.damp(w.legL.rotation.x, 0, 8, dt);
        w.legR.rotation.x = THREE.MathUtils.damp(w.legR.rotation.x, 0, 8, dt);
        w.kneeL.rotation.x = THREE.MathUtils.damp(w.kneeL.rotation.x, 0.04, 8, dt);
        w.kneeR.rotation.x = THREE.MathUtils.damp(w.kneeR.rotation.x, 0.04, 8, dt);
        w.armL.rotation.x = THREE.MathUtils.damp(w.armL.rotation.x, 0, 8, dt);
        w.armR.rotation.x = THREE.MathUtils.damp(w.armR.rotation.x, 0, 8, dt);
        w.elbowL.rotation.x = THREE.MathUtils.damp(w.elbowL.rotation.x, -0.22, 8, dt);
        w.elbowR.rotation.x = THREE.MathUtils.damp(w.elbowR.rotation.x, -0.22, 8, dt);
        w.torso.rotation.x = THREE.MathUtils.damp(w.torso.rotation.x, 0.02 + Math.sin(elapsed * 2.1 + w.phase) * 0.015, 6, dt);
        w.torso.rotation.y = THREE.MathUtils.damp(w.torso.rotation.y, 0, 6, dt);
        w.torso.rotation.z = THREE.MathUtils.damp(w.torso.rotation.z, 0, 6, dt);
        w.head.rotation.y = Math.sin(elapsed * 1.4 + w.phase) * 0.42;
        w.group.position.y = THREE.MathUtils.damp(w.group.position.y, 0, 10, dt);
        continue;
      }

      let moveX = dist > 0.01 ? dx / dist : 0;
      let moveZ = dist > 0.01 ? dz / dist : 0;

      if (tDist < 7.2 && tDist > 0.01) {
        const urgency = (7.2 - tDist) / 7.2;
        moveX += (tdx / tDist) * urgency * 3.1;
        moveZ += (tdz / tDist) * urgency * 3.1;
        if (tDist < 5.5) w.waveTimer = Math.max(w.waveTimer, 0.55);
      }

      const len = Math.hypot(moveX, moveZ) || 1;
      moveX /= len;
      moveZ /= len;

      const jogging = isAvoiding && tDist < 6.4;
      const stepSpeed = jogging ? w.speed * 1.95 : w.speed;
      w.group.position.x += moveX * stepSpeed * dt;
      w.group.position.z += moveZ * stepSpeed * dt;

      // Smooth human turning (never snaps abruptly)
      const desiredYaw = Math.atan2(moveX, moveZ);
      w.yaw = dampAngle(w.yaw, desiredYaw, jogging ? 10 : 6.5, dt);
      w.group.rotation.y = w.yaw;

      // Realistic Bipedal Gait Cycle: Hip Swing + Knee Bend + Stride Bounce + Torso Twist + Elbow Flex
      w.phase += dt * stepSpeed * (jogging ? 4.4 : 3.5);
      const strideAmp = jogging ? 0.72 : 0.54;
      const swing = Math.sin(w.phase) * strideAmp;
      w.legL.rotation.x = swing;
      w.legR.rotation.x = -swing;

      // Knee bends cleanly when leg sweeps forward/recovery
      w.kneeL.rotation.x = Math.max(0, -Math.sin(w.phase)) * (jogging ? 0.95 : 0.65);
      w.kneeR.rotation.x = Math.max(0, Math.sin(w.phase)) * (jogging ? 0.95 : 0.65);

      // Natural pelvis vertical bounce at 2x step frequency
      w.group.position.y = Math.abs(Math.sin(w.phase)) * (jogging ? 0.075 : 0.042);

      // Subtle forward torso lean, counter-shoulder twist, and lateral weight shift
      w.torso.rotation.x = jogging ? 0.14 : 0.05;
      w.torso.rotation.y = -Math.sin(w.phase) * 0.11;
      w.torso.rotation.z = Math.cos(w.phase) * 0.04;

      // Glance naturally toward oncoming snowplow when nearby, otherwise slight stride scan
      if (tDist < 9.5) {
        const angleToTruck = Math.atan2(-tdx, -tdz) - w.yaw;
        let rel = ((angleToTruck + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (rel < -Math.PI) rel += Math.PI * 2;
        w.head.rotation.y = THREE.MathUtils.damp(w.head.rotation.y, THREE.MathUtils.clamp(rel, -0.75, 0.75), 7, dt);
      } else {
        w.head.rotation.y = THREE.MathUtils.damp(w.head.rotation.y, Math.sin(elapsed * 0.8 + w.phase * 0.1) * 0.14, 4, dt);
      }

      if (w.waveTimer > 0) {
        w.waveTimer -= dt;
        w.armR.rotation.z = -2.25 + Math.sin(elapsed * 12) * 0.28;
        w.armR.rotation.x = 0;
        w.elbowR.rotation.x = -0.35;
        w.armL.rotation.x = swing * 0.55;
        w.elbowL.rotation.x = -0.35;
      } else {
        w.armR.rotation.z = 0.06;
        w.armL.rotation.z = -0.06;
        w.armR.rotation.x = -swing * 0.68;
        w.armL.rotation.x = swing * 0.68;
        w.elbowR.rotation.x = (jogging ? -0.95 : -0.32) - Math.max(0, -swing) * 0.3;
        w.elbowL.rotation.x = (jogging ? -0.95 : -0.32) - Math.max(0, swing) * 0.3;
      }
    }

    // 2. Playing Children + Snowball Fight + Articulated Dodge & Throw
    this.snowballTimer += dt;
    if (this.snowballTimer >= 2.2) {
      this.snowballTimer = 0;
      const pairs: [number, number][] = [
        [0, 1],
        [2, 3],
        [4, 5],
      ];
      const pair = pairs[Math.floor(Math.random() * pairs.length)];
      const thrower = this.children[pair[Math.random() > 0.5 ? 0 : 1]];
      const receiver = this.children[pair[thrower === this.children[pair[0]] ? 1 : 0]];
      if (thrower && receiver && thrower.knockTimer <= 0 && receiver.knockTimer <= 0) {
        thrower.throwAnim = 0.55;
        const sb = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          new THREE.MeshStandardMaterial({ color: '#f6fbff', roughness: 0.7 })
        );
        sb.position.set(thrower.x, 1.0, thrower.z);
        this.group.add(sb);
        this.snowballs.push({
          mesh: sb,
          startX: thrower.x,
          startZ: thrower.z,
          endX: receiver.x,
          endZ: receiver.z,
          t: 0,
          duration: 0.85,
        });
      }
    }

    for (const c of this.children) {
      if (c.hitCooldown > 0) c.hitCooldown = Math.max(0, c.hitCooldown - dt);
      if (c.throwAnim > 0) c.throwAnim = Math.max(0, c.throwAnim - dt);

      if (c.knockTimer > 0) {
        c.knockTimer = Math.max(0, c.knockTimer - dt);
        c.kvy -= 21 * dt;
        c.x += c.kvx * dt;
        c.z += c.kvz * dt;
        c.ky += c.kvy * dt;
        if (c.ky <= 0) {
          c.ky = 0;
          c.kvy = c.kvy < -2.2 ? -c.kvy * 0.32 : 0;
          const fric = Math.exp(-6.5 * dt);
          c.kvx *= fric;
          c.kvz *= fric;
        }
        c.group.position.set(c.x, c.ky + (c.knockTimer > 0.35 ? 0.18 : 0), c.z);
        const standBlend = c.knockTimer < 0.4 ? c.knockTimer / 0.4 : 1;
        c.group.rotation.x = c.krx * standBlend;
        c.group.rotation.z = c.krz * standBlend;
        continue;
      }

      c.group.rotation.x = THREE.MathUtils.damp(c.group.rotation.x, 0, 12, dt);
      c.group.rotation.z = THREE.MathUtils.damp(c.group.rotation.z, 0, 12, dt);

      const tdx = c.x - truckX;
      const tdz = c.z - truckZ;
      const tDist = Math.hypot(tdx, tdz);

      // Step briskly back toward yard if plow approaches, otherwise dance/shift feet near base spot
      let targetX = c.baseX;
      let targetZ = c.baseZ;
      if (tDist < 5.5 && tDist > 0.05) {
        const push = (5.5 - tDist) * 0.52;
        targetX += (tdx / tDist) * push;
        targetZ += (tdz / tDist) * push;
        c.cheerTimer = Math.max(c.cheerTimer, 0.5);
      }

      const moveDx = targetX - c.x;
      const moveDz = targetZ - c.z;
      const moveDist = Math.hypot(moveDx, moveDz);
      c.x += moveDx * Math.min(1, dt * 3.8);
      c.z += moveDz * Math.min(1, dt * 3.8);

      const desiredYaw = tDist < 7.0 ? Math.atan2(-tdx, -tdz) : c.faceAngle;
      c.yaw = dampAngle(c.yaw, desiredYaw, 8, dt);
      c.group.rotation.y = c.yaw;

      c.phase += dt * (moveDist > 0.15 ? 7.5 : 4.2);
      const stepOsc = Math.sin(c.phase);
      const bounce = Math.abs(stepOsc) * (c.cheerTimer > 0 ? 0.11 : 0.05);
      c.group.position.set(c.x, bounce, c.z);

      c.legL.rotation.x = stepOsc * (moveDist > 0.15 ? 0.55 : 0.22);
      c.legR.rotation.x = -stepOsc * (moveDist > 0.15 ? 0.55 : 0.22);
      c.kneeL.rotation.x = Math.max(0, -stepOsc) * 0.55;
      c.kneeR.rotation.x = Math.max(0, stepOsc) * 0.55;
      c.torso.rotation.x = 0.06;

      if (c.throwAnim > 0) {
        const p = c.throwAnim / 0.55;
        c.armR.rotation.x = -1.9 * Math.sin(p * Math.PI);
        c.elbowR.rotation.x = -0.6;
        c.torso.rotation.y = 0.35 * Math.sin(p * Math.PI);
      } else if (c.cheerTimer > 0) {
        c.cheerTimer -= dt;
        c.armL.rotation.z = 2.15 + Math.sin(elapsed * 14) * 0.25;
        c.armR.rotation.z = -2.15 - Math.sin(elapsed * 14) * 0.25;
        c.armR.rotation.x = 0;
        c.torso.rotation.y = 0;
      } else {
        c.armL.rotation.z = -0.18;
        c.armR.rotation.z = 0.18;
        c.armR.rotation.x = Math.sin(c.phase * 0.8) * 0.45;
        c.elbowR.rotation.x = -0.35;
        c.torso.rotation.y = Math.sin(c.phase * 0.5) * 0.1;
      }
    }

    // Update flying snowballs
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      sb.t += dt / sb.duration;
      if (sb.t >= 1) {
        this.group.remove(sb.mesh);
        sb.mesh.geometry.dispose();
        (sb.mesh.material as THREE.Material).dispose();
        this.snowballs.splice(i, 1);
        continue;
      }
      const x = THREE.MathUtils.lerp(sb.startX, sb.endX, sb.t);
      const z = THREE.MathUtils.lerp(sb.startZ, sb.endZ, sb.t);
      const arcY = 0.95 + Math.sin(sb.t * Math.PI) * 1.85;
      sb.mesh.position.set(x, arcY, z);
    }

    // 3. Dogs & Deer (smooth turning, realistic gallop & sniffing pauses)
    for (const a of this.animals) {
      if (a.hitCooldown > 0) a.hitCooldown = Math.max(0, a.hitCooldown - dt);
      if (a.knockTimer > 0) {
        a.knockTimer = Math.max(0, a.knockTimer - dt);
        a.kvy -= 21 * dt;
        a.x += a.kvx * dt;
        a.z += a.kvz * dt;
        a.hopY += a.kvy * dt;
        if (a.hopY <= 0) {
          a.hopY = 0;
          a.kvy = a.kvy < -2.2 ? -a.kvy * 0.32 : 0;
          const fric = Math.exp(-6.5 * dt);
          a.kvx *= fric;
          a.kvz *= fric;
        }
        a.group.position.set(a.x, a.hopY + (a.knockTimer > 0.35 ? 0.16 : 0), a.z);
        const standBlend = a.knockTimer < 0.4 ? a.knockTimer / 0.4 : 1;
        a.group.rotation.x = a.krx * standBlend;
        a.group.rotation.z = a.krz * standBlend;
        continue;
      }
      a.group.rotation.x = THREE.MathUtils.damp(a.group.rotation.x, 0, 12, dt);
      a.group.rotation.z = THREE.MathUtils.damp(a.group.rotation.z, 0, 12, dt);

      const tdx = a.x - truckX;
      const tdz = a.z - truckZ;
      const tDist = Math.hypot(tdx, tdz);

      if (tDist < 6.8 && tDist > 0.01) {
        a.targetX = a.x + (tdx / tDist) * 5.6;
        a.targetZ = a.z + (tdz / tDist) * 5.6;
        a.pauseTimer = 0;
        if (tDist < 4.0 && a.hopY <= 0.01) {
          a.hopVel = a.kind === 'deer' ? 4.4 : 3.2;
        }
      }

      if (a.hopY > 0 || a.hopVel > 0) {
        a.hopVel -= 19 * dt;
        a.hopY = Math.max(0, a.hopY + a.hopVel * dt);
        if (a.hopY === 0) a.hopVel = 0;
      }

      if (a.pauseTimer > 0) {
        a.pauseTimer -= dt;
        a.tail.rotation.y = Math.sin(elapsed * 11 + a.phase) * 0.45;
        a.head.rotation.x = (a.kind === 'deer' ? 0.25 : 0.08) + Math.sin(elapsed * 2 + a.phase) * 0.12;
        a.head.rotation.y = Math.sin(elapsed * 1.3 + a.phase) * 0.25;
        a.legFL.rotation.x = THREE.MathUtils.damp(a.legFL.rotation.x, 0, 10, dt);
        a.legFR.rotation.x = THREE.MathUtils.damp(a.legFR.rotation.x, 0, 10, dt);
        a.legBL.rotation.x = THREE.MathUtils.damp(a.legBL.rotation.x, 0, 10, dt);
        a.legBR.rotation.x = THREE.MathUtils.damp(a.legBR.rotation.x, 0, 10, dt);
        a.group.position.set(a.x, a.hopY, a.z);
        continue;
      }

      const dx = a.targetX - a.x;
      const dz = a.targetZ - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.4) {
        a.pauseTimer = 1.2 + Math.random() * 2.4;
        a.targetX = a.homeX + (Math.random() - 0.5) * 9.0;
        a.targetZ = a.homeZ + (Math.random() - 0.5) * 9.0;
        continue;
      }

      const spd = tDist < 6.8 ? 5.6 : a.kind === 'dog' ? 2.5 : 1.7;
      const vx = (dx / dist) * spd;
      const vz = (dz / dist) * spd;
      a.x += vx * dt;
      a.z += vz * dt;
      a.group.position.set(a.x, a.hopY, a.z);

      a.yaw = dampAngle(a.yaw, Math.atan2(vx, vz), 9, dt);
      a.group.rotation.y = a.yaw;

      a.phase += dt * spd * 4.5;
      const stride = Math.sin(a.phase) * 0.58;
      a.legFL.rotation.x = stride;
      a.legBR.rotation.x = stride;
      a.legFR.rotation.x = -stride;
      a.legBL.rotation.x = -stride;
      a.head.rotation.x = Math.sin(a.phase * 0.5) * 0.08;
      a.head.rotation.y = THREE.MathUtils.damp(a.head.rotation.y, 0, 6, dt);
      a.tail.rotation.y = Math.sin(elapsed * 14 + a.phase) * 0.55;
    }
  }
}
