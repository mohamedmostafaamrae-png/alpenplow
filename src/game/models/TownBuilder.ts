import * as THREE from 'three';
import {
  createContactShadowTexture,
  createHazardStripeTexture,
  createShopSignTexture,
  createStoneWallTexture,
  createTimberTexture,
  MAP_LAYOUTS,
  WORLD_SIZE,
} from '../textures';
import { MapId } from '../types';

export interface BoxCollider {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
  kind?: 'tree' | 'lamp' | 'monument';
  targetIndex?: number;
}

export interface InteractiveSwayObject {
  pivot: THREE.Group;
  x: number;
  z: number;
  height: number;
  tiltX: number;
  tiltZ: number;
  velX: number;
  velZ: number;
  kind: 'tree' | 'lamp';
}

export interface DynamicProp {
  group: THREE.Group;
  kind: 'stake' | 'cone' | 'barricade' | 'bench' | 'bin' | 'crate' | 'gift' | 'snowman';
  materialSound: 'plastic' | 'wood' | 'metal' | 'snow';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  radius: number;
  mass: number;
  hitCooldown: number;
  knocked: boolean;
}

export interface FuelStationInfo {
  x: number;
  z: number;
  bayX: number;
  bayZ: number;
  bayRadius: number;
  bayRing: THREE.Mesh;
}

export interface TownEnvironment {
  group: THREE.Group;
  boxColliders: BoxCollider[];
  circleColliders: CircleCollider[];
  chimneys: THREE.Vector3[];
  lampMaterials: THREE.MeshStandardMaterial[];
  windowMaterials: THREE.MeshStandardMaterial[];
  snowmenGroups: THREE.Group[];
  interactiveTrees: InteractiveSwayObject[];
  interactiveLamps: InteractiveSwayObject[];
  dynamicProps: DynamicProp[];
  fuelStation: FuelStationInfo;
}

export function buildCozyMountainTown(
  maxAnisotropy: number,
  mapId: MapId = 'village'
): TownEnvironment {
  const group = new THREE.Group();
  const boxColliders: BoxCollider[] = [];
  const circleColliders: CircleCollider[] = [];
  const chimneys: THREE.Vector3[] = [];
  const lampMaterials: THREE.MeshStandardMaterial[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const snowmenGroups: THREE.Group[] = [];
  const interactiveTrees: InteractiveSwayObject[] = [];
  const interactiveLamps: InteractiveSwayObject[] = [];
  const dynamicProps: DynamicProp[] = [];

  const timberTex = createTimberTexture(maxAnisotropy);
  const stoneTex = createStoneWallTexture(maxAnisotropy);
  const contactShadowTex = createContactShadowTexture();
  const hazardTex = createHazardStripeTexture(maxAnisotropy);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    color: '#c49172',
    roughness: 0.78,
    metalness: 0.02,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: '#3f281d',
    roughness: 0.72,
    metalness: 0.05,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    color: '#4b3426',
    roughness: 0.92,
    metalness: 0.02,
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({
    color: '#f4f8fe',
    roughness: 0.72,
    metalness: 0.02,
  });
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: '#d9efff',
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.9,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: '#252c36',
    roughness: 0.36,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e5b84b',
    roughness: 0.25,
    metalness: 0.85,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: '#a34c33',
    roughness: 0.78,
  });
  const orangeStakeMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    roughness: 0.38,
    metalness: 0.12,
  });
  const rubberBaseMat = new THREE.MeshStandardMaterial({
    color: '#1b1f26',
    roughness: 0.88,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.45,
    metalness: 0.2,
  });
  const metalBinMat = new THREE.MeshStandardMaterial({
    color: '#6e7b8b',
    roughness: 0.35,
    metalness: 0.72,
  });
  const crateWoodMat = new THREE.MeshStandardMaterial({
    color: '#a87447',
    roughness: 0.8,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: '#ffe6ad',
    emissive: '#ffaa3b',
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  windowMaterials.push(warmWindowMat);

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4cf',
    emissive: '#ffb84d',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  lampMaterials.push(lanternGlowMat);

  const addContactShadow = (parent: THREE.Object3D, w: number, d: number, opacity = 0.36) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.02;
    parent.add(mesh);
  };

  // Detailed Realistic Alpine Chalet Builder
  const buildChalet = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    rotY: number,
    wallHex: string,
    options?: { signLabel?: string; signColor?: string; hasAwning?: boolean; shutterColor?: string }
  ) => {
    const chalet = new THREE.Group();
    chalet.position.set(x, 0, z);
    chalet.rotation.y = rotY;
    addContactShadow(chalet, w * 1.44, d * 1.44, 0.4);

    // 1. Stone Foundation Plinth + Corner Pilasters + Stepped Entrance Landing
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.54, 0.92, d + 0.54), stoneMat);
    plinth.position.y = 0.46;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    chalet.add(plinth);

    const stepBottom = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 1.15), stoneMat);
    stepBottom.position.set(0, 0.12, d * 0.5 + 0.58);
    stepBottom.castShadow = true;
    chalet.add(stepBottom);
    const stepTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.24, 0.72), stoneMat);
    stepTop.position.set(0, 0.36, d * 0.5 + 0.42);
    stepTop.castShadow = true;
    chalet.add(stepTop);

    // 2. Lower Masonry/Stucco + Upper Timber Story + Horizontal Timber Belt Moldings
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      roughness: 0.74,
      metalness: 0.03,
    });
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.56, d), wallMat);
    lowerBody.position.y = 0.92 + h * 0.28;
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    chalet.add(lowerBody);

    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h * 0.46, d + 0.18), timberMat);
    upperBody.position.y = 0.92 + h * 0.78;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    chalet.add(upperBody);

    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.16, d + 0.34), darkWoodMat);
    beltTrim.position.y = 0.92 + h * 0.56;
    chalet.add(beltTrim);

    // 3. Exposed Corner Timber Posts
    [-w * 0.5, w * 0.5].forEach((bx) => {
      [-d * 0.5, d * 0.5].forEach((bz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, h + 0.22, 0.36), darkWoodMat);
        post.position.set(bx, 0.92 + h * 0.5, bz);
        chalet.add(post);
      });
    });

    // 4. Steep Overhanging Gable Roof + Thick Snow Blanket + Eave Icicles + Pitched Roof Dormer
    const roofH = h * 0.8;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-w * 0.67, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo(w * 0.67, 0);
    roofShape.lineTo(w * 0.59, -0.24);
    roofShape.lineTo(0, roofH - 0.3);
    roofShape.lineTo(-w * 0.59, -0.24);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: d + 1.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    roofGeo.center();
    const roofMesh = new THREE.Mesh(roofGeo, darkWoodMat);
    roofMesh.position.y = 0.92 + h + roofH * 0.42;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    chalet.add(roofMesh);

    const snowCapShape = new THREE.Shape();
    snowCapShape.moveTo(-w * 0.69, 0.05);
    snowCapShape.lineTo(0, roofH + 0.18);
    snowCapShape.lineTo(w * 0.69, 0.05);
    snowCapShape.lineTo(w * 0.61, -0.09);
    snowCapShape.lineTo(0, roofH - 0.04);
    snowCapShape.lineTo(-w * 0.61, -0.09);
    snowCapShape.closePath();
    const snowCapGeo = new THREE.ExtrudeGeometry(snowCapShape, {
      depth: d + 1.54,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    snowCapGeo.center();
    const snowCapMesh = new THREE.Mesh(snowCapGeo, snowRoofMat);
    snowCapMesh.position.y = 0.92 + h + roofH * 0.46 + 0.14;
    snowCapMesh.castShadow = true;
    snowCapMesh.receiveShadow = true;
    chalet.add(snowCapMesh);

    // Gable end timber filler triangles + exposed diagonal Alpine trusses
    [-1, 1].forEach((endSide) => {
      const gableZ = endSide * (d * 0.5 + 0.04);
      const triShape = new THREE.Shape();
      triShape.moveTo(-w * 0.49, 0);
      triShape.lineTo(0, roofH - 0.2);
      triShape.lineTo(w * 0.49, 0);
      triShape.closePath();
      const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.14, bevelEnabled: false });
      triGeo.center();
      const gableFill = new THREE.Mesh(triGeo, timberMat);
      gableFill.position.set(0, 0.92 + h + (roofH - 0.2) * 0.34, gableZ);
      chalet.add(gableFill);

      // Center vertical king-post & decorative diagonal struts on front/rear gables
      const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, roofH * 0.72, 0.22), darkWoodMat);
      kingPost.position.set(0, 0.92 + h + roofH * 0.34, gableZ + endSide * 0.08);
      chalet.add(kingPost);
      [-1, 1].forEach((diag) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, roofH * 0.55, 0.18), darkWoodMat);
        strut.position.set(diag * w * 0.16, 0.92 + h + roofH * 0.22, gableZ + endSide * 0.08);
        strut.rotation.z = diag * -0.58;
        chalet.add(strut);
      });
    });

    // True Pitched Gable Side Dormer Window (replaces plain box!)
    {
      const dormX = -w * 0.34;
      const dormY = 0.92 + h + roofH * 0.34;
      const dormBody = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.96, 1.36), timberMat);
      dormBody.position.set(dormX, dormY, 0);
      dormBody.castShadow = true;
      chalet.add(dormBody);

      const dormWin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.68), warmWindowMat);
      dormWin.position.set(dormX - 0.7, dormY, 0);
      chalet.add(dormWin);

      const dormRoofShape = new THREE.Shape();
      dormRoofShape.moveTo(-0.85, 0);
      dormRoofShape.lineTo(0, 0.56);
      dormRoofShape.lineTo(0.85, 0);
      dormRoofShape.lineTo(0.75, -0.1);
      dormRoofShape.lineTo(0, 0.42);
      dormRoofShape.lineTo(-0.75, -0.1);
      dormRoofShape.closePath();
      const dormRoofGeo = new THREE.ExtrudeGeometry(dormRoofShape, {
        depth: 1.75,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 1,
      });
      dormRoofGeo.center();
      dormRoofGeo.rotateY(Math.PI / 2);
      const dormRoof = new THREE.Mesh(dormRoofGeo, snowRoofMat);
      dormRoof.position.set(dormX - 0.1, dormY + 0.68, 0);
      dormRoof.castShadow = true;
      chalet.add(dormRoof);
    }

    // Decorative Icicles along eaves
    const icicleGeo = new THREE.ConeGeometry(0.06, 0.36, 5);
    icicleGeo.rotateX(Math.PI);
    for (let iz = -d * 0.46; iz <= d * 0.46; iz += 0.95) {
      [-w * 0.61, w * 0.61].forEach((ix) => {
        const icicle = new THREE.Mesh(icicleGeo, iceMat);
        icicle.position.set(ix, 0.92 + h - 0.18, iz);
        chalet.add(icicle);
      });
    }

    // 5. Front Wooden Balcony with Railings & Carved Brackets
    const balconyY = 0.92 + h * 0.56;
    const balconyDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.16, 1.12), darkWoodMat);
    balconyDeck.position.set(0, balconyY, d * 0.5 + 0.52);
    balconyDeck.castShadow = true;
    chalet.add(balconyDeck);

    const railFront = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.1, 0.1), darkWoodMat);
    railFront.position.set(0, balconyY + 0.52, d * 0.5 + 1.0);
    chalet.add(railFront);
    const railSnow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.08, 0.12), snowRoofMat);
    railSnow.position.set(0, balconyY + 0.59, d * 0.5 + 1.0);
    chalet.add(railSnow);
    for (let bx = -w * 0.34; bx <= w * 0.35; bx += w * 0.17) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), darkWoodMat);
      bal.position.set(bx, balconyY + 0.28, d * 0.5 + 1.0);
      chalet.add(bal);
    }

    // 6. Stone Chimney with Flue Cap & Dual Terracotta Flue Pipes
    const chimX = w * 0.28;
    const chimZ = -d * 0.22;
    const chimH = roofH + 1.35;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.04, chimH, 1.04), stoneMat);
    chimney.position.set(chimX, 0.92 + h + chimH * 0.4, chimZ);
    chimney.castShadow = true;
    chalet.add(chimney);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 1.26), snowRoofMat);
    chimCap.position.set(chimX, 0.92 + h + chimH * 0.9, chimZ);
    chalet.add(chimCap);

    [-0.22, 0.22].forEach((fx) => {
      const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.36, 8), terracottaMat);
      flue.position.set(chimX + fx, 0.92 + h + chimH * 0.9 + 0.22, chimZ);
      chalet.add(flue);
    });

    const worldChim = new THREE.Vector3(chimX, 0.92 + h + chimH * 0.96 + 0.3, chimZ)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
      .add(new THREE.Vector3(x, 0, z));
    chimneys.push(worldChim);

    // 7. Recessed Paneled Door + Stone Archway Frame + Brass Handle + Porch Lantern + Mullioned Windows
    const doorStoneFrame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.34, 0.24), stoneMat);
    doorStoneFrame.position.set(0, 2.02, d * 0.5 + 0.03);
    chalet.add(doorStoneFrame);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.08, 0.28), darkWoodMat);
    door.position.set(0, 1.92, d * 0.5 + 0.06);
    chalet.add(door);

    // Recessed door panels + upper door window + brass handle
    const doorWindow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.32), warmWindowMat);
    doorWindow.position.set(0, 2.38, d * 0.5 + 0.08);
    chalet.add(doorWindow);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), brassMat);
    handle.position.set(0.42, 1.76, d * 0.5 + 0.22);
    chalet.add(handle);

    // Festive Evergreen Christmas Wreath & Red Ribbon
    const wreathMat = new THREE.MeshStandardMaterial({ color: '#1f5c3a', roughness: 0.85 });
    const bowMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), wreathMat);
    wreath.position.set(0, 2.95, d * 0.5 + 0.2);
    chalet.add(wreath);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.1), bowMat);
    bow.position.set(0, 2.66, d * 0.5 + 0.22);
    chalet.add(bow);

    // Bracketed Porch Lantern Sconce
    const sconceArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.28), ironMat);
    sconceArm.position.set(0.96, 2.75, d * 0.5 + 0.18);
    chalet.add(sconceArm);
    const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.24, 6), lanternGlowMat);
    sconce.position.set(0.96, 2.58, d * 0.5 + 0.28);
    chalet.add(sconce);

    const shutterMat = new THREE.MeshStandardMaterial({
      color: options?.shutterColor ?? '#2e5746',
      roughness: 0.72,
    });
    const pineBoxMat = new THREE.MeshStandardMaterial({ color: '#2b5943', roughness: 0.85 });

    [-w * 0.3, w * 0.3].forEach((wx) => {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.16), darkWoodMat);
      winFrame.position.set(wx, 2.15, d * 0.5 + 0.05);
      chalet.add(winFrame);

      const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.2), warmWindowMat);
      winPane.position.set(wx, 2.15, d * 0.5 + 0.06);
      chalet.add(winPane);

      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.94, 0.22), darkWoodMat);
      barV.position.set(wx, 2.15, d * 0.5 + 0.07);
      chalet.add(barV);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.22), darkWoodMat);
      barH.position.set(wx, 2.15, d * 0.5 + 0.07);
      chalet.add(barH);

      [-0.72, 0.72].forEach((sx) => {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.12, 0.1), shutterMat);
        shutter.position.set(wx + sx, 2.15, d * 0.5 + 0.08);
        chalet.add(shutter);
      });

      const sillBox = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.22, 0.3), darkWoodMat);
      sillBox.position.set(wx, 1.54, d * 0.5 + 0.18);
      chalet.add(sillBox);
      const greens = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.16, 0.22), pineBoxMat);
      greens.position.set(wx, 1.68, d * 0.5 + 0.18);
      chalet.add(greens);
    });

    const upWin = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.96, 0.2), warmWindowMat);
    upWin.position.set(0, balconyY + 0.95, d * 0.5 + 0.12);
    chalet.add(upWin);
    const upFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.12, 0.14), darkWoodMat);
    upFrame.position.set(0, balconyY + 0.95, d * 0.5 + 0.11);
    chalet.add(upFrame);

    [-d * 0.22, d * 0.22].forEach((wz) => {
      [-1, 1].forEach((side) => {
        const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.1), darkWoodMat);
        sFrame.position.set(side * (w * 0.5 + 0.03), 2.25, wz);
        chalet.add(sFrame);
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.92, 0.92), warmWindowMat);
        sWin.position.set(side * (w * 0.5 + 0.05), 2.25, wz);
        chalet.add(sWin);
      });
    });

    // 8. Stacked Firewood Logs beside porch
    const logGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.65, 7);
    logGeo.rotateX(Math.PI / 2);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3 - row; col++) {
        const log = new THREE.Mesh(logGeo, timberMat);
        log.position.set(-w * 0.36 + col * 0.24 + row * 0.12, 0.98 + row * 0.2, d * 0.5 + 0.34);
        chalet.add(log);
      }
    }

    // 9. Optional Striped Shop Awning & Painted Hanging Sign
    if (options?.hasAwning) {
      const awningMat = new THREE.MeshStandardMaterial({ color: '#c44536', roughness: 0.62 });
      const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.22, 1.38), awningMat);
      awning.position.set(0, 3.04, d * 0.5 + 0.68);
      awning.rotation.x = 0.26;
      awning.castShadow = true;
      chalet.add(awning);
    }

    if (options?.signLabel) {
      const signTex = createShopSignTexture(
        options.signLabel,
        options.signColor ?? '#3b261d',
        maxAnisotropy
      );
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.14), signMat);
      sign.position.set(0, balconyY + 0.28, d * 0.5 + 1.08);
      chalet.add(sign);
    }

    group.add(chalet);

    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const effW = w * cos + d * sin;
    const effD = w * sin + d * cos;
    boxColliders.push({ x, z, hw: effW * 0.5 + 0.4, hd: effD * 0.5 + 0.45 });
  };

  // Map-Specific Chalets & Landmarks!
  if (mapId === 'village') {
    buildChalet(-17, -12, 7.6, 5.8, 3.9, 0, '#e5d4be', {
      signLabel: 'BAKERY',
      signColor: '#7c3626',
      hasAwning: true,
      shutterColor: '#36634e',
    });
    buildChalet(17, -12, 8.2, 6.0, 4.1, 0, '#b86c52', {
      signLabel: 'SKI LODGE',
      signColor: '#234a66',
      shutterColor: '#264459',
    });
    buildChalet(-17, 12, 7.4, 5.8, 3.8, Math.PI, '#9ab0ba', {
      signLabel: 'GEAR SHOP',
      signColor: '#2c4c3e',
      shutterColor: '#6d392c',
    });
    buildChalet(17, 12, 8.4, 6.2, 4.2, Math.PI, '#d2b289', {
      signLabel: 'COCOA INN',
      signColor: '#5c3322',
      hasAwning: true,
      shutterColor: '#3a5743',
    });
    buildChalet(-17, -37, 8.0, 6.2, 4.2, 0, '#a67456');
    buildChalet(17, -37, 8.4, 6.0, 4.0, 0, '#e2d4c0', { hasAwning: true });
    buildChalet(-46, -12, 7.2, 6.4, 3.9, Math.PI / 2, '#b8866b');
    buildChalet(46, -12, 7.4, 6.4, 3.9, -Math.PI / 2, '#cfc0ae');
    buildChalet(-17, 37, 8.2, 6.0, 4.0, Math.PI, '#8a9e90');
    buildChalet(17, 37, 7.8, 6.2, 4.2, Math.PI, '#dcc8b0', { hasAwning: true });
  } else if (mapId === 'resort') {
    buildChalet(-18, -13, 9.2, 6.4, 4.4, 0, '#b86c52', {
      signLabel: 'GONDOLA BASE',
      signColor: '#1e425e',
      hasAwning: true,
    });
    buildChalet(18, -13, 9.0, 6.2, 4.3, 0, '#e5d4be', {
      signLabel: 'ALPINE HOTEL',
      signColor: '#6b3324',
      hasAwning: true,
    });
    buildChalet(-18, 13, 8.2, 6.0, 4.0, Math.PI, '#9ab0ba', {
      signLabel: 'SKI RENTAL',
      signColor: '#2a4a3a',
    });
    buildChalet(18, 13, 8.4, 6.0, 4.1, Math.PI, '#d2b289', {
      signLabel: 'APRES CAFE',
      signColor: '#5c3322',
      hasAwning: true,
    });
    buildChalet(-22, -39, 8.5, 6.0, 4.0, 0, '#a67456');
    buildChalet(22, -39, 8.5, 6.0, 4.0, 0, '#e2d4c0');
    buildChalet(-48, 0, 7.2, 7.0, 4.0, Math.PI / 2, '#c8b29b');
    buildChalet(48, 0, 7.2, 7.0, 4.0, -Math.PI / 2, '#9eb0b8');
  } else if (mapId === 'harbor') {
    buildChalet(-17, -34, 8.2, 6.0, 4.0, 0, '#d8c5ae', {
      signLabel: 'HARBOR INN',
      signColor: '#244663',
      hasAwning: true,
    });
    buildChalet(17, -34, 8.4, 6.0, 4.1, 0, '#b86c52', {
      signLabel: 'RIVER BAKERY',
      signColor: '#7c3626',
      hasAwning: true,
    });
    buildChalet(-17, 34, 8.2, 6.0, 4.0, Math.PI, '#8a9e90', {
      signLabel: 'BOAT HOUSE',
      signColor: '#2b4d42',
    });
    buildChalet(17, 34, 8.0, 6.0, 4.0, Math.PI, '#e5d4be', {
      signLabel: 'COCOA BAR',
      signColor: '#5c3322',
      hasAwning: true,
    });
    buildChalet(-17, -12, 7.4, 5.2, 3.8, 0, '#c8b29b');
    buildChalet(17, -12, 7.4, 5.2, 3.8, 0, '#9ab0ba');
    buildChalet(-17, 12, 7.4, 5.2, 3.8, Math.PI, '#d2b289');
    buildChalet(17, 12, 7.4, 5.2, 3.8, Math.PI, '#b8866b');
  } else {
    buildChalet(-19, -13, 8.2, 6.0, 4.1, 0, '#c8b29b', {
      signLabel: 'RESCUE DEPOT',
      signColor: '#7c3626',
      hasAwning: true,
    });
    buildChalet(19, -13, 8.2, 6.0, 4.1, 0, '#9ab0ba', {
      signLabel: 'PLOW GARAGE',
      signColor: '#234a66',
    });
    buildChalet(-19, 13, 8.2, 6.0, 4.1, Math.PI, '#d2b289', {
      signLabel: 'SUMMIT CAFE',
      signColor: '#5c3322',
      hasAwning: true,
    });
    buildChalet(19, 13, 8.2, 6.0, 4.1, Math.PI, '#b86c52', {
      signLabel: 'WEATHER STN',
      signColor: '#2c4c3e',
    });
    buildChalet(-20, -40, 8.5, 6.0, 4.2, 0, '#e2d4c0');
    buildChalet(20, -40, 8.5, 6.0, 4.2, 0, '#a67456');
    buildChalet(-49, -12, 7.0, 6.2, 4.0, Math.PI / 2, '#9eb0b8');
    buildChalet(49, 12, 7.0, 6.2, 4.0, -Math.PI / 2, '#d8c5ae');
  }

  // Harbor Map: 3D Raised Stone Bridge Balustrades along river bridges
  if (mapId === 'harbor') {
    [-34, 0, 34].forEach((bx) => {
      const halfBridgeW = bx === 0 ? 6.6 : 5.6;
      [-halfBridgeW, halfBridgeW].forEach((ox) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 16.5), stoneMat);
        rail.position.set(bx + ox, 0.48, 0);
        rail.castShadow = true;
        group.add(rail);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 16.7), snowRoofMat);
        cap.position.set(bx + ox, 1.0, 0);
        group.add(cap);

        boxColliders.push({ x: bx + ox, z: 0, hw: 0.45, hd: 8.4 });
      });
    });
  }

  // Grand Clocktower Town Hall (Upgraded with Arched Portico, Clock Hands, Quoin Columns & Spire Finial)
  {
    const hall = new THREE.Group();
    const hallZ = mapId === 'harbor' ? -40 : -39;
    hall.position.set(0, 0, hallZ);
    addContactShadow(hall, 12.8, 10.6, 0.44);

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.8, 6.8), stoneMat);
    base.position.y = 2.4;
    base.castShadow = true;
    base.receiveShadow = true;
    hall.add(base);

    [-4.6, 4.6].forEach((qx) => {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.0, 7.1), darkWoodMat);
      quoin.position.set(qx, 2.5, 0);
      hall.add(quoin);
    });

    // Twin illuminated side windows on Town Hall facade
    [-2.8, 2.8].forEach((wx) => {
      const hw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.2), warmWindowMat);
      hw.position.set(wx, 2.7, 3.42);
      hall.add(hw);
    });

    // Grand Double Entry Door
    const hallDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.8, 0.24), darkWoodMat);
    hallDoor.position.set(0, 1.4, 3.42);
    hall.add(hallDoor);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.0, 9.8, 4.0), timberMat);
    tower.position.set(0, 4.9, 0);
    tower.castShadow = true;
    hall.add(tower);

    const belfry = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.45, 4.5), darkWoodMat);
    belfry.position.set(0, 9.7, 0);
    hall.add(belfry);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.25, 3.9, 4), snowRoofMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 11.8, 0);
    spire.castShadow = true;
    hall.add(spire);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), brassMat);
    finial.position.set(0, 13.9, 0);
    hall.add(finial);

    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.22, 20), warmWindowMat);
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 7.8, 2.04);
    hall.add(clockFace);

    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.11, 8, 24), ironMat);
    clockRim.position.set(0, 7.8, 2.1);
    hall.add(clockRim);

    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.08), ironMat);
    hourHand.position.set(0.16, 7.98, 2.16);
    hourHand.rotation.z = -0.65;
    hall.add(hourHand);

    const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), ironMat);
    minuteHand.position.set(-0.22, 8.05, 2.17);
    minuteHand.rotation.z = 0.45;
    hall.add(minuteHand);

    group.add(hall);
    boxColliders.push({ x: 0, z: hallZ, hw: 5.0, hd: 3.8 });
  }

  // Central Plaza Snowman Monument
  {
    const smX = 0;
    const smZ = mapId === 'harbor' ? -22 : 0;
    const monument = new THREE.Group();
    monument.position.set(smX, 0, smZ);
    addContactShadow(monument, 6.8, 6.8, 0.42);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.75, 0.68, 12), stoneMat);
    plinth.position.y = 0.34;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    monument.add(plinth);

    const snowMound = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.3, 0.32, 12), snowRoofMat);
    snowMound.position.y = 0.8;
    monument.add(snowMound);

    const snowman = new THREE.Group();
    snowman.position.set(0, 0.92, 0);

    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), snowRoofMat);
    s1.position.y = 0.72;
    s1.castShadow = true;
    snowman.add(s1);

    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 12), snowRoofMat);
    s2.position.y = 1.9;
    s2.castShadow = true;
    snowman.add(s2);

    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), snowRoofMat);
    s3.position.y = 2.8;
    s3.castShadow = true;
    snowman.add(s3);

    const scarfMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.85 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 16), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.4;
    snowman.add(scarf);

    const noseMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6 });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), noseMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.8, 0.55);
    snowman.add(nose);

    [-0.14, 0.14].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), ironMat);
      eye.position.set(ex, 2.94, 0.4);
      snowman.add(eye);
    });

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 14), ironMat);
    hatBrim.position.y = 3.2;
    snowman.add(hatBrim);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 14), ironMat);
    hatTop.position.y = 3.48;
    snowman.add(hatTop);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 6), darkWoodMat);
      arm.position.set(side * 0.82, 2.04, 0);
      arm.rotation.z = side * -0.95;
      snowman.add(arm);
    });

    monument.add(snowman);
    snowmenGroups.push(snowman);
    group.add(monument);
    circleColliders.push({ x: smX, z: smZ, r: 2.8, kind: 'monument' });
  }

  // Grand Festive Village Christmas Tree
  {
    const treeX = -9.6;
    const treeZ = mapId === 'harbor' ? -25.8 : -9.4;
    const xmasGroup = new THREE.Group();
    xmasGroup.position.set(treeX, 0, treeZ);
    addContactShadow(xmasGroup, 5.6, 5.6, 0.44);

    const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 0.46, 12), stoneMat);
    baseRim.position.y = 0.23;
    baseRim.castShadow = true;
    baseRim.receiveShadow = true;
    xmasGroup.add(baseRim);

    const treeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.4, 8), barkMat);
    treeTrunk.position.y = 1.0;
    xmasGroup.add(treeTrunk);

    const xmasPineMat = new THREE.MeshStandardMaterial({ color: '#1b4d38', roughness: 0.8 });
    const tiers = [
      { y: 2.2, r: 2.15, h: 2.3 },
      { y: 3.7, r: 1.65, h: 2.0 },
      { y: 5.0, r: 1.15, h: 1.75 },
      { y: 6.1, r: 0.68, h: 1.35 },
    ];
    tiers.forEach((tr, ti) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 9), xmasPineMat);
      cone.position.y = tr.y;
      cone.rotation.y = ti * 0.55;
      cone.castShadow = true;
      cone.receiveShadow = true;
      xmasGroup.add(cone);
    });

    const redBaubleMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#b91c1c',
      emissiveIntensity: 0.55,
      metalness: 0.5,
      roughness: 0.22,
    });
    const goldBaubleMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#ca8a04',
      emissiveIntensity: 0.75,
      metalness: 0.75,
      roughness: 0.2,
    });
    const orbGeo = new THREE.SphereGeometry(0.16, 8, 8);
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      const angle = i * 2.1;
      const tierY = 1.55 + t * 4.5;
      const rad = 1.95 * (1 - t * 0.72);
      const orbMat = i % 3 === 0 ? lanternGlowMat : i % 2 === 0 ? redBaubleMat : goldBaubleMat;
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(Math.cos(angle) * rad, tierY, Math.sin(angle) * rad);
      xmasGroup.add(orb);
    }

    const starMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 1.4,
      metalness: 0.65,
      roughness: 0.2,
    });
    lampMaterials.push(starMat);
    const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMat);
    starA.position.y = 7.0;
    xmasGroup.add(starA);

    const giftColors = ['#dc2626', '#2563eb', '#16a34a', '#d97706'];
    [
      [1.05, 0.65, 0.56],
      [-1.1, 0.55, 0.48],
      [0.35, -1.15, 0.52],
      [-0.65, 1.05, 0.45],
    ].forEach(([gx, gz, gs], idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(gs, gs * 0.85, gs),
        new THREE.MeshStandardMaterial({ color: giftColors[idx % giftColors.length], roughness: 0.45 })
      );
      box.position.set(gx, 0.46 + gs * 0.42, gz);
      box.rotation.y = idx * 0.55;
      box.castShadow = true;
      xmasGroup.add(box);
    });

    group.add(xmasGroup);
    circleColliders.push({ x: treeX, z: treeZ, r: 2.15, kind: 'monument' });
  }

  // Interactive Cast-Iron Gooseneck Streetlamps (Sway & Rattle When Bumped!)
  const lampPositions: [number, number][] = [
    [-11.5, -11.5],
    [11.5, -11.5],
    [-11.5, 11.5],
    [11.5, 11.5],
    [-27, -6.5],
    [27, -6.5],
    [-27, 6.5],
    [27, 6.5],
    [-27, -29.8],
    [27, -29.8],
    [-27, 29.8],
    [27, 29.8],
  ];

  const basePlinthGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.48, 8);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.13, 3.3, 8);
  const globeGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.42, 6);
  const capGeo = new THREE.ConeGeometry(0.32, 0.24, 6);
  const lampWreathMat = new THREE.MeshStandardMaterial({ color: '#1f5c3a', roughness: 0.85 });
  const lampBowMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });

  for (const [lx, lz] of lampPositions) {
    const lampBase = new THREE.Group();
    lampBase.position.set(lx, 0, lz);
    addContactShadow(lampBase, 1.35, 1.35, 0.34);

    const pivot = new THREE.Group();
    lampBase.add(pivot);

    const plinth = new THREE.Mesh(basePlinthGeo, ironMat);
    plinth.position.y = 0.24;
    plinth.castShadow = true;
    pivot.add(plinth);

    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.y = 1.95;
    post.castShadow = true;
    pivot.add(post);

    const dir = lx > 0 ? -1 : 1;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.4, 0),
      new THREE.Vector3(dir * 0.25, 3.75, 0),
      new THREE.Vector3(dir * 0.55, 3.6, 0),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.045, 6, false), ironMat);
    pivot.add(arm);

    const globe = new THREE.Mesh(globeGeo, lanternGlowMat);
    globe.position.set(dir * 0.55, 3.32, 0);
    pivot.add(globe);

    const cap = new THREE.Mesh(capGeo, snowRoofMat);
    cap.position.set(dir * 0.55, 3.6, 0);
    pivot.add(cap);

    const lampWreath = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), lampWreathMat);
    lampWreath.position.set(0, 2.35, 0.14);
    pivot.add(lampWreath);
    const lampBow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), lampBowMat);
    lampBow.position.set(0, 2.18, 0.16);
    pivot.add(lampBow);

    group.add(lampBase);
    const lampIdx = interactiveLamps.length;
    interactiveLamps.push({
      pivot,
      x: lx,
      z: lz,
      height: 3.6,
      tiltX: 0,
      tiltZ: 0,
      velX: 0,
      velZ: 0,
      kind: 'lamp',
    });
    circleColliders.push({ x: lx, z: lz, r: 0.42, kind: 'lamp', targetIndex: lampIdx });
  }

  // Composite 3D ALPINE FUEL Gas Station (Canopy, Twin Dispensers, Hoses, Price Totem & Refueling Bay)
  const layout = MAP_LAYOUTS[mapId];
  const fsCfg = layout.fuelStation;
  let fuelStationInfo: FuelStationInfo;
  {
    const fsGroup = new THREE.Group();
    fsGroup.position.set(fsCfg.x, 0, fsCfg.z);
    fsGroup.rotation.y = fsCfg.rotY;

    const canopyGreenMat = new THREE.MeshStandardMaterial({
      color: '#065f46',
      roughness: 0.42,
      metalness: 0.28,
    });
    const fuelGlowMat = new THREE.MeshStandardMaterial({
      color: '#6ee7b7',
      emissive: '#10b981',
      emissiveIntensity: 1.3,
      roughness: 0.25,
    });
    const pumpRedMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      roughness: 0.35,
      metalness: 0.22,
    });
    const pumpWhiteMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 0.32,
      metalness: 0.15,
    });
    lampMaterials.push(fuelGlowMat);

    // Raised concrete pump island
    const island = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.24, 1.18), stoneMat);
    island.position.set(0, 0.12, 0);
    island.castShadow = true;
    island.receiveShadow = true;
    fsGroup.add(island);

    // Canopy steel columns
    [-2.5, 2.5].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.7, 0.32), ironMat);
      col.position.set(cx, 1.95, 0);
      col.castShadow = true;
      fsGroup.add(col);
    });

    // Illuminated overhanging station canopy
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.46, 5.2), canopyGreenMat);
    canopyRoof.position.set(0, 3.95, 1.15);
    canopyRoof.castShadow = true;
    fsGroup.add(canopyRoof);

    const canopySnow = new THREE.Mesh(new THREE.BoxGeometry(8.35, 0.18, 5.35), snowRoofMat);
    canopySnow.position.set(0, 4.26, 1.15);
    canopySnow.castShadow = true;
    fsGroup.add(canopySnow);

    const fasciaStrip = new THREE.Mesh(new THREE.BoxGeometry(8.28, 0.14, 5.28), fuelGlowMat);
    fasciaStrip.position.set(0, 3.82, 1.15);
    fsGroup.add(fasciaStrip);

    // Overhead LED soffit lights
    [-1.8, 1.8].forEach((lx) => {
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 2.2), warmWindowMat);
      soffit.position.set(lx, 3.69, 1.35);
      fsGroup.add(soffit);
    });

    const fuelSignTex = createShopSignTexture('ALPINE FUEL', '#064e3b', maxAnisotropy);
    const fuelSignMat = new THREE.MeshStandardMaterial({ map: fuelSignTex, roughness: 0.45 });
    const frontSign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.12), fuelSignMat);
    frontSign.position.set(0, 3.96, 3.79);
    fsGroup.add(frontSign);
    const backSign = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.12), fuelSignMat);
    backSign.position.set(0, 3.96, -1.49);
    backSign.rotation.y = Math.PI;
    fsGroup.add(backSign);

    // Dual realistic fuel pump dispensers + hoses + nozzle handles
    [-1.2, 1.2].forEach((px) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.85, 0.56), pumpWhiteMat);
      base.position.set(px, 0.66, 0);
      base.castShadow = true;
      fsGroup.add(base);

      const header = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.58), canopyGreenMat);
      header.position.set(px, 1.34, 0);
      header.castShadow = true;
      fsGroup.add(header);

      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.6), fuelGlowMat);
      screen.position.set(px, 1.32, 0);
      fsGroup.add(screen);

      const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.18), pumpRedMat);
      nozzle.position.set(px + 0.46, 1.12, 0.05);
      fsGroup.add(nozzle);

      const hosePts = [
        new THREE.Vector3(px + 0.43, 1.42, 0),
        new THREE.Vector3(px + 0.66, 0.92, 0.16),
        new THREE.Vector3(px + 0.46, 1.06, 0.06),
      ];
      const hose = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 10, 0.032, 6, false),
        rubberBaseMat
      );
      fsGroup.add(hose);
    });

    // Protective striped bollards at ends of pump island
    [-3.15, 3.15].forEach((bx) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.95, 10), hazardMat);
      bollard.position.set(bx, 0.48, 0);
      bollard.castShadow = true;
      fsGroup.add(bollard);
    });

    // Illuminated drive-through Refueling Bay indicator ring
    const bayRingMat = new THREE.MeshBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const bayRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.68, 36), bayRingMat);
    bayRing.rotation.x = -Math.PI / 2;
    bayRing.position.set(0, 0.035, 2.55);
    fsGroup.add(bayRing);

    group.add(fsGroup);

    // Island collider (keeps drive-through lane in front completely clear!)
    boxColliders.push({ x: fsCfg.x, z: fsCfg.z, hw: 3.35, hd: 0.72 });

    const dirX = Math.sin(fsCfg.rotY);
    const dirZ = Math.cos(fsCfg.rotY);
    fuelStationInfo = {
      x: fsCfg.x,
      z: fsCfg.z,
      bayX: fsCfg.x + dirX * 2.55,
      bayZ: fsCfg.z + dirZ * 2.55,
      bayRadius: 4.35,
      bayRing,
    };
  }

  // Organic Multi-Layered Alpine Pine Trees (Individual Interactive Trees inside town + Instanced outer valley forest)
  const isNearFuelStation = (px: number, pz: number) =>
    Math.hypot(px - fsCfg.x, pz - fsCfg.z) < 7.2;

  const isNearRoad = (tx: number, tz: number) =>
    layout.roads.some(
      (r) =>
        Math.abs(tx - r.x) < r.w * 0.5 + 3.0 &&
        Math.abs(tz - r.z) < r.h * 0.5 + 3.0
    );

  const isInsideChalet = (px: number, pz: number) =>
    isNearFuelStation(px, pz) ||
    boxColliders.some(
      (b) => Math.abs(px - b.x) < b.hw + 1.0 && Math.abs(pz - b.z) < b.hd + 1.0
    );

  const pinePalette = [
    new THREE.Color('#214a39'),
    new THREE.Color('#2a5b46'),
    new THREE.Color('#1c4034'),
    new THREE.Color('#30624d'),
  ];

  // Build rich organic multi-tier pine tree with root flares & rotated jagged foliage boughs
  const buildOrganicPineMesh = (scale: number, seed: number): THREE.Group => {
    const tree = new THREE.Group();
    const tint = pinePalette[seed % pinePalette.length];
    const pineMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 });

    // Tapered natural trunk + 3 root buttresses
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.85, 8), barkMat);
    trunk.position.y = 0.92;
    trunk.castShadow = true;
    tree.add(trunk);

    for (let r = 0; r < 3; r++) {
      const ra = (r / 3) * Math.PI * 2 + seed * 0.5;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 5), barkMat);
      root.position.set(Math.cos(ra) * 0.2, 0.22, Math.sin(ra) * 0.2);
      root.rotation.z = -Math.cos(ra) * 0.45;
      root.rotation.x = Math.sin(ra) * 0.45;
      tree.add(root);
    }

    // 5 staggered, asymmetrical jagged pine bough tiers + clinging snow dust caps
    const layerSpecs = [
      { y: 1.75, r: 1.72, h: 1.55, snow: false },
      { y: 2.58, r: 1.48, h: 1.48, snow: true },
      { y: 3.42, r: 1.2, h: 1.38, snow: false },
      { y: 4.18, r: 0.92, h: 1.25, snow: true },
      { y: 4.88, r: 0.58, h: 1.15, snow: true },
    ];
    layerSpecs.forEach((ls, li) => {
      const bough = new THREE.Mesh(new THREE.ConeGeometry(ls.r, ls.h, 7), pineMat);
      bough.position.set(
        Math.sin(seed * 2.1 + li * 1.9) * 0.06,
        ls.y,
        Math.cos(seed * 1.7 + li * 2.3) * 0.06
      );
      bough.rotation.y = li * 0.72 + seed * 0.4;
      bough.castShadow = true;
      bough.receiveShadow = true;
      tree.add(bough);

      if (ls.snow) {
        const snowDust = new THREE.Mesh(
          new THREE.ConeGeometry(ls.r * 0.78, ls.h * 0.62, 7),
          snowRoofMat
        );
        snowDust.position.set(bough.position.x, ls.y + ls.h * 0.22, bough.position.z);
        snowDust.rotation.y = bough.rotation.y + 0.12;
        snowDust.castShadow = true;
        tree.add(snowDust);
      }
    });

    tree.scale.setScalar(scale);
    return tree;
  };

  const parkCandidates: [number, number][] = [
    [-25, -14],
    [25, -14],
    [-25, 14],
    [25, 14],
    [-46, -2],
    [46, -2],
    [-26, -37],
    [26, -37],
    [-26, 37],
    [26, 37],
    [-46, -34],
    [46, -34],
    [-46, 34],
    [46, 34],
  ];

  parkCandidates.forEach(([px, pz], idx) => {
    if (isNearRoad(px, pz) || isNearFuelStation(px, pz)) return;
    const scale = 0.92 + (idx % 3) * 0.12;
    const treeBase = new THREE.Group();
    treeBase.position.set(px, 0, pz);
    addContactShadow(treeBase, 3.6 * scale, 3.6 * scale, 0.38);

    const pivot = buildOrganicPineMesh(scale, idx);
    treeBase.add(pivot);
    group.add(treeBase);

    const treeIdx = interactiveTrees.length;
    interactiveTrees.push({
      pivot,
      x: px,
      z: pz,
      height: 5.4 * scale,
      tiltX: 0,
      tiltZ: 0,
      velX: 0,
      velZ: 0,
      kind: 'tree',
    });
    circleColliders.push({ x: px, z: pz, r: 0.72 * scale, kind: 'tree', targetIndex: treeIdx });
  });

  // Outer Valley Forest Pines (5-layer organic instanced forest)
  const outerTrees: { x: number; z: number; scale: number; isCollider: boolean }[] = [];
  for (let i = 0; i < 185; i++) {
    const angle = (i / 185) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const radius = 78 + Math.random() * 48;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if ((Math.abs(tx) < 76 && Math.abs(tz) < 66) || isNearRoad(tx, tz)) continue;
    outerTrees.push({
      x: tx,
      z: tz,
      scale: 0.9 + Math.random() * 0.55,
      isCollider: Math.abs(tx) < 84 && Math.abs(tz) < 74,
    });
  }

  const count = outerTrees.length;
  if (count > 0) {
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.19, 0.34, 1.6, 7),
      barkMat,
      count
    );
    const tier1Inst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.75, 1.9, 7),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
      count
    );
    const tier2Inst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.42, 1.75, 7),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
      count
    );
    const tier3Inst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.06, 1.5, 7),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
      count
    );
    const tierSnowInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.74, 1.25, 7),
      snowRoofMat,
      count
    );
    trunkInst.castShadow = true;
    tier1Inst.castShadow = true;
    tier2Inst.castShadow = true;
    tier3Inst.castShadow = true;
    tierSnowInst.castShadow = true;

    const dummy = new THREE.Object3D();
    outerTrees.forEach((tp, idx) => {
      const s = tp.scale;
      const rot = (idx * 1.7) % (Math.PI * 2);

      dummy.position.set(tp.x, 0.8 * s, tp.z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, 1.85 * s, tp.z);
      dummy.rotation.y = rot + 0.3;
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x + 0.04, 2.85 * s, tp.z - 0.03);
      dummy.rotation.y = rot + 0.95;
      dummy.updateMatrix();
      tier2Inst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x - 0.04, 3.78 * s, tp.z + 0.04);
      dummy.rotation.y = rot + 1.65;
      dummy.updateMatrix();
      tier3Inst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tp.x, 4.55 * s, tp.z);
      dummy.rotation.y = rot + 2.2;
      dummy.updateMatrix();
      tierSnowInst.setMatrixAt(idx, dummy.matrix);

      const tint = pinePalette[idx % pinePalette.length];
      tier1Inst.setColorAt(idx, tint);
      tier2Inst.setColorAt(idx, tint);
      tier3Inst.setColorAt(idx, tint);

      if (tp.isCollider) {
        circleColliders.push({ x: tp.x, z: tp.z, r: 0.72 * s });
      }
    });

    [trunkInst, tier1Inst, tier2Inst, tier3Inst, tierSnowInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      inst.frustumCulled = false;
    });
    group.add(trunkInst, tier1Inst, tier2Inst, tier3Inst, tierSnowInst);
  }

  // Dynamic Knockable & Physics-Reactive Street Props (Cones, Stakes, Barricades, Benches, Bins, Crates, Mini Snowmen!)
  const addDynamicProp = (
    kind: DynamicProp['kind'],
    x: number,
    z: number,
    ry = 0
  ) => {
    if (isInsideChalet(x, z)) return;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;

    let materialSound: DynamicProp['materialSound'] = 'wood';
    let radius = 0.55;
    let mass = 1.0;

    if (kind === 'stake') {
      materialSound = 'plastic';
      radius = 0.35;
      mass = 0.45;
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.2, 8), orangeStakeMat);
      stake.position.y = 0.6;
      stake.castShadow = true;
      g.add(stake);
      const refl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 8), snowRoofMat);
      refl.position.y = 1.05;
      g.add(refl);
    } else if (kind === 'cone') {
      materialSound = 'plastic';
      radius = 0.42;
      mass = 0.55;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.56), rubberBaseMat);
      base.position.y = 0.04;
      base.castShadow = true;
      g.add(base);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.76, 12), orangeStakeMat);
      cone.position.y = 0.44;
      cone.castShadow = true;
      g.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.165, 0.16, 12), snowRoofMat);
      band.position.y = 0.52;
      g.add(band);
    } else if (kind === 'barricade') {
      materialSound = 'wood';
      radius = 0.85;
      mass = 1.35;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 0.1), hazardMat);
      plank.position.y = 0.78;
      plank.castShadow = true;
      g.add(plank);
      const lowerPlank = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 0.08), crateWoodMat);
      lowerPlank.position.y = 0.42;
      g.add(lowerPlank);
      [-0.65, 0.65].forEach((lx) => {
        const legA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.08), crateWoodMat);
        legA.position.set(lx, 0.46, 0.14);
        legA.rotation.x = 0.26;
        legA.castShadow = true;
        g.add(legA);
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.96, 0.08), crateWoodMat);
        legB.position.set(lx, 0.46, -0.14);
        legB.rotation.x = -0.26;
        legB.castShadow = true;
        g.add(legB);
      });
    } else if (kind === 'bench') {
      materialSound = 'wood';
      radius = 0.9;
      mass = 1.8;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.52), darkWoodMat);
      seat.position.y = 0.48;
      seat.castShadow = true;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.09), darkWoodMat);
      back.position.set(0, 0.78, -0.22);
      back.rotation.x = -0.16;
      back.castShadow = true;
      g.add(back);
      [-0.72, 0.72].forEach((lx) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.5), ironMat);
        frame.position.set(lx, 0.24, 0);
        g.add(frame);
      });
    } else if (kind === 'bin') {
      materialSound = 'metal';
      radius = 0.46;
      mass = 1.2;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.29, 0.85, 12), metalBinMat);
      drum.position.y = 0.43;
      drum.castShadow = true;
      g.add(drum);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), ironMat);
      lid.position.y = 0.85;
      g.add(lid);
    } else if (kind === 'crate') {
      materialSound = 'wood';
      radius = 0.52;
      mass = 1.1;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.76), crateWoodMat);
      crate.position.y = 0.34;
      crate.castShadow = true;
      g.add(crate);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), darkWoodMat);
      band.position.y = 0.52;
      g.add(band);
    } else if (kind === 'gift') {
      materialSound = 'wood';
      radius = 0.46;
      mass = 0.75;
      const colors = ['#dc2626', '#2563eb', '#16a34a'];
      const c = colors[dynamicProps.length % colors.length];
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.6, 0.68),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 })
      );
      box.position.y = 0.3;
      box.castShadow = true;
      g.add(box);
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 0.12), brassMat);
      rib1.position.y = 0.3;
      g.add(rib1);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.7), brassMat);
      rib2.position.y = 0.3;
      g.add(rib2);
    } else {
      // Mini interactive roadside snowman!
      materialSound = 'snow';
      radius = 0.56;
      mass = 0.9;
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), snowRoofMat);
      b1.position.y = 0.36;
      b1.castShadow = true;
      g.add(b1);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), snowRoofMat);
      b2.position.y = 0.92;
      b2.castShadow = true;
      g.add(b2);
      const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), snowRoofMat);
      b3.position.y = 1.32;
      b3.castShadow = true;
      g.add(b3);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 6), orangeStakeMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 1.32, 0.26);
      g.add(nose);
      const scarf = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.06, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.8 })
      );
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.15;
      g.add(scarf);
    }

    group.add(g);
    dynamicProps.push({
      group: g,
      kind,
      materialSound,
      x,
      y: 0,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      radius,
      mass,
      hitCooldown: 0,
      knocked: false,
    });
  };

  // Orange reflective snow stakes along road corners (now physically knockable!)
  const stakePositions: [number, number][] = [
    [-12, -12],
    [12, -12],
    [-12, 12],
    [12, 12],
    [-28, -19],
    [28, -19],
    [-28, 19],
    [28, 19],
  ];
  for (const [sx, sz] of stakePositions) {
    addDynamicProp('stake', sx, sz, 0);
  }

  // Plaza & Curbside Street Furniture, Cones, Sawhorses, Bins, Crates & Mini-Snowmen
  const streetProps: [DynamicProp['kind'], number, number, number][] = [
    // Traffic cones near work zones & intersections
    ['cone', -6.8, -12.6, 0],
    ['cone', 6.8, -12.6, 0],
    ['cone', -13.2, -5.8, 0],
    ['cone', 13.2, 5.8, 0],
    ['cone', -28.5, -13.5, 0],
    ['cone', 28.5, 13.5, 0],
    ['cone', -5.5, 29.5, 0],
    ['cone', 5.5, -29.5, 0],
    // Wooden Alpine Sawhorse Road Barricades
    ['barricade', -14.2, -18.5, 0.25],
    ['barricade', 14.2, 18.5, -0.25],
    ['barricade', -28.5, 2.2, Math.PI / 2],
    ['barricade', 28.5, -2.2, Math.PI / 2],
    // Plaza Benches
    ['bench', -8.8, -4.4, Math.PI / 2],
    ['bench', 8.8, 4.4, -Math.PI / 2],
    ['bench', -4.2, 8.8, Math.PI],
    ['bench', 4.2, -8.8, 0],
    // Street Bins & Supply Crates near shops
    ['bin', -12.4, -8.2, 0],
    ['bin', 12.4, 8.2, 0],
    ['bin', -26.4, -10.5, 0],
    ['bin', 26.4, 10.5, 0],
    ['crate', -13.5, -16.8, 0.3],
    ['crate', 13.5, -16.8, -0.2],
    ['crate', -13.5, 16.8, 0.15],
    ['crate', 13.5, 16.8, -0.35],
    // Holiday Gift Stacks & Mini Roadside Snowmen
    ['gift', -8.2, -7.2, 0.4],
    ['gift', -11.2, -7.4, -0.3],
    ['snowman', -11.4, 7.6, 0.6],
    ['snowman', 11.4, -7.6, -2.4],
    ['snowman', -24.5, -26.5, 0.4],
    ['snowman', 24.5, 26.5, -2.2],
  ];
  for (const [k, px, pz, pr] of streetProps) {
    addDynamicProp(k, px, pz, pr);
  }

  // Extended Valley Floor + Mountain Peaks
  const valleyGeo = new THREE.PlaneGeometry(540, 540);
  valleyGeo.rotateX(-Math.PI / 2);
  const valleyFloor = new THREE.Mesh(
    valleyGeo,
    new THREE.MeshStandardMaterial({ color: '#e6eff8', roughness: 0.85, metalness: 0.02 })
  );
  valleyFloor.position.y = -0.14;
  valleyFloor.receiveShadow = true;
  group.add(valleyFloor);

  const peakMat = new THREE.MeshStandardMaterial({ color: '#6b7e96', roughness: 0.85, flatShading: true });
  const peakSnowMat = new THREE.MeshStandardMaterial({ color: '#eef5fc', roughness: 0.75, flatShading: true });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 148 + (i % 3) * 24;
    const mx = Math.cos(a) * dist;
    const mz = Math.sin(a) * dist;
    const mh = 28 + (i % 4) * 11;
    const mr = 25 + (i % 3) * 8;

    const peakGroup = new THREE.Group();
    peakGroup.position.set(mx, -0.2, mz);
    peakGroup.rotation.y = a;

    const baseCone = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), peakMat);
    baseCone.position.y = mh * 0.5;
    peakGroup.add(baseCone);

    const capCone = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.52, mh * 0.52, 6), peakSnowMat);
    capCone.position.y = mh * 0.75;
    peakGroup.add(capCone);

    group.add(peakGroup);
  }

  void WORLD_SIZE;

  return {
    group,
    boxColliders,
    circleColliders,
    chimneys,
    lampMaterials,
    windowMaterials,
    snowmenGroups,
    interactiveTrees,
    interactiveLamps,
    dynamicProps,
    fuelStation: fuelStationInfo,
  };
}
