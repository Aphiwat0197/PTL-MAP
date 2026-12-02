import * as THREE from 'three';
import { ProceduralTexturePack } from './proceduralTextures';

export interface AnimatedCar {
  group: THREE.Group;
  axis: 'x' | 'z';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
}

export interface AnimatedCloud {
  group: THREE.Group;
  speed: number;
  minX: number;
  maxX: number;
}

export interface CampusSceneRefs {
  campusGroup: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  signGlowMaterials: THREE.MeshStandardMaterial[];
  nightLights: THREE.PointLight[];
  clickableObjects: THREE.Object3D[];
  flagMesh: THREE.Mesh;
  flagOriginalPositions: Float32Array;
  cars: AnimatedCar[];
  clouds: AnimatedCloud[];
  cloudMaterials: THREE.MeshStandardMaterial[];
  starsPoints: THREE.Points;
  starsMaterial: THREE.PointsMaterial;
  moonMesh: THREE.Mesh;
  sunDisc: THREE.Mesh;
  dispose: () => void;
}

function tagClickable(obj: THREE.Object3D, locationId: string, clickableObjects: THREE.Object3D[]) {
  obj.userData.locationId = locationId;
  obj.traverse((child) => {
    child.userData.locationId = locationId;
  });
  clickableObjects.push(obj);
}

/** Creates a cute low-poly pitched gable roof prism centered at bottom */
function createGableRoof(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
): THREE.Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -hd);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates a hipped/pyramidal low-poly Thai roof */
function createHippedRoof(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
): THREE.Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const ridgeHalf = Math.max(0.2, hw - hd * 0.65);

  const vertices = new Float32Array([
    // Bottom corners: 0:(-hw,0,hd), 1:(hw,0,hd), 2:(hw,0,-hd), 3:(-hw,0,-hd)
    // Ridge ends: 4:(-ridgeHalf, height, 0), 5:(ridgeHalf, height, 0)
    // Front face
    -hw, 0, hd, hw, 0, hd, ridgeHalf, height, 0,
    -hw, 0, hd, ridgeHalf, height, 0, -ridgeHalf, height, 0,
    // Back face
    hw, 0, -hd, -hw, 0, -hd, -ridgeHalf, height, 0,
    hw, 0, -hd, -ridgeHalf, height, 0, ridgeHalf, height, 0,
    // Left hip
    -hw, 0, -hd, -hw, 0, hd, -ridgeHalf, height, 0,
    // Right hip
    hw, 0, hd, hw, 0, -hd, ridgeHalf, height, 0,
    // Bottom cap
    -hw, 0, -hd, hw, 0, -hd, hw, 0, hd,
    -hw, 0, -hd, hw, 0, hd, -hw, 0, hd,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildCampusScene(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): CampusSceneRefs {
  const campusGroup = new THREE.Group();
  scene.add(campusGroup);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const signGlowMaterials: THREE.MeshStandardMaterial[] = [];
  const nightLights: THREE.PointLight[] = [];
  const clickableObjects: THREE.Object3D[] = [];
  const cars: AnimatedCar[] = [];
  const clouds: AnimatedCloud[] = [];
  const cloudMaterials: THREE.MeshStandardMaterial[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Shared Low-Poly Cute PBR Material Palette
  const matGroundOuter = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8bd16b, roughness: 0.92, metalness: 0.0 }),
  );
  const matCampusLawn = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x77c95c, roughness: 0.88, metalness: 0.0 }),
  );
  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltTile,
      color: 0x677282,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );
  const matSidewalk = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8, metalness: 0.02 }),
  );
  const matParking = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.04 }),
  );
  const matCourtyard = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1e8d8, roughness: 0.78, metalness: 0.02 }),
  );
  const matRoadLine = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6, metalness: 0.0 }),
  );
  const matWhitePaint = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.05 }),
  );

  // Building walls & roofs
  const matWallCream = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff4e0, roughness: 0.72, metalness: 0.03 }),
  );
  const matWallPeach = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf9dcc4, roughness: 0.7, metalness: 0.04 }),
  );
  const matWallLightGrey = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.68, metalness: 0.06 }),
  );
  const matWallWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 }),
  );
  const matRoofTerracotta = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8613c, roughness: 0.52, metalness: 0.08 }),
  );
  const matRoofCoralRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe64848, roughness: 0.5, metalness: 0.08 }),
  );
  const matRoofSlateBlue = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c768d, roughness: 0.45, metalness: 0.25 }),
  );
  const matRoofSkyMetal = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa5c8e4, roughness: 0.38, metalness: 0.38 }),
  );
  const matRoofDarkSlate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.28 }),
  );
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.72 }),
  );
  const matDarkSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75 }),
  );
  const matGold = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 }),
  );
  const matWood = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9a5b32, roughness: 0.82, metalness: 0.02 }),
  );

  // Window material factory (glows warm golden-amber at night)
  const createWindowMat = (dayColor = 0x5282a8, nightGlow = 0xffcf6e) => {
    const m = trackMat(
      new THREE.MeshStandardMaterial({
        color: dayColor,
        roughness: 0.2,
        metalness: 0.35,
        emissive: new THREE.Color(nightGlow),
        emissiveIntensity: 0,
      }),
    );
    windowMaterials.push(m);
    return m;
  };
  const matWindowWarm = createWindowMat(0x5282a8, 0xffd170);
  const matWindowCool = createWindowMat(0x4a7599, 0x9be7ff);

  // Helper to add soft radial contact shadow under buildings
  const matShadowPlane = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    }),
  );
  const addContactShadow = (w: number, d: number, x: number, z: number) => {
    const s = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w * 1.15, d * 1.15)), matShadowPlane);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, 0.025, z);
    campusGroup.add(s);
  };

  // =========================================================
  // 1. EXPANSIVE GROUND + COUNTRYSIDE HILLS (NO FLOATING SLAB)
  // =========================================================
  const outerGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(480, 480)), matGroundOuter);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  campusGroup.add(outerGround);

  // Inner campus turf base
  const campusBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(132, 0.2, 98)), matCampusLawn);
  campusBase.position.set(0, -0.09, 1);
  campusBase.receiveShadow = true;
  campusGroup.add(campusBase);

  // Phatthalung Low-Poly Limestone Karst Mountains in the distant background (like Image 4!)
  const hillMat1 = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x58a665, roughness: 0.9, metalness: 0.0, flatShading: true }),
  );
  const hillMat2 = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x458b59, roughness: 0.92, metalness: 0.0, flatShading: true }),
  );
  const hillConfigs = [
    { x: -115, z: -125, r: 28, h: 38, m: hillMat1 },
    { x: -62, z: -135, r: 34, h: 48, m: hillMat2 },
    { x: -12, z: -122, r: 24, h: 32, m: hillMat1 },
    { x: 48, z: -140, r: 38, h: 52, m: hillMat2 },
    { x: 112, z: -118, r: 30, h: 36, m: hillMat1 },
    { x: -138, z: -45, r: 26, h: 30, m: hillMat2 },
    { x: 142, z: -38, r: 28, h: 34, m: hillMat1 },
    { x: -130, z: 45, r: 22, h: 24, m: hillMat1 },
    { x: 136, z: 58, r: 25, h: 28, m: hillMat2 },
  ];
  hillConfigs.forEach((hc, idx) => {
    const hillGroup = new THREE.Group();
    const mainPeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hc.r, hc.h, 7)), hc.m);
    mainPeak.position.y = hc.h / 2 - 0.5;
    mainPeak.rotation.y = idx * 0.8;
    const shoulder = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(hc.r * 0.72, hc.h * 0.68, 6)),
      hc.m,
    );
    shoulder.position.set(hc.r * 0.55, (hc.h * 0.68) / 2 - 0.5, hc.r * 0.2);
    const shoulder2 = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(hc.r * 0.58, hc.h * 0.54, 6)),
      hc.m,
    );
    shoulder2.position.set(-hc.r * 0.48, (hc.h * 0.54) / 2 - 0.5, -hc.r * 0.15);
    hillGroup.add(mainPeak, shoulder, shoulder2);
    hillGroup.position.set(hc.x, 0, hc.z);
    campusGroup.add(hillGroup);
  });

  // =========================================================
  // 2. ROAD NETWORK & SIDEWALKS (MATCHING AERIAL MAP)
  // =========================================================
  const addRoad = (w: number, d: number, x: number, z: number, y = 0.03) => {
    const road = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.06, d)), matAsphalt);
    road.position.set(x, y, z);
    road.receiveShadow = true;
    campusGroup.add(road);
  };

  // Front Main Highway (ถนนใหญ่ด้านหน้า)
  addRoad(176, 11, 0, 53.5, 0.03);
  // Perimeter West, East, North roads
  addRoad(6.5, 108, -68, 1.5, 0.03);
  addRoad(6.5, 108, 68, 1.5, 0.03);
  addRoad(142, 6.5, 0, -50, 0.03);

  // Central Vertical Avenue (from entrance gate to back road)
  addRoad(6.8, 97, -14, 1.5, 0.035);
  // Inner horizontal roads
  addRoad(48, 4.2, -41, 44.8, 0.035); // Front left road near parking
  addRoad(40, 4.2, 9, 43.5, 0.035); // Front right road near Norah Ville (stops west of library fence)
  addRoad(50.8, 3.2, -39.4, -35.0, 0.035); // Upper-left road between Electrical & Food depts (to West gate)
  addRoad(27.3, 3.4, -30.65, -20.2, 0.035); // Upper-left road ending at ศูนย์บ่มเพาะ · อวท.
  addRoad(56, 3.8, 17, -4.5, 0.035); // Mid-right road between Workshops & Ratchaphruek
  addRoad(60, 3.4, 17, -23.5, 0.035); // Upper-right road between Workshops & Construction
  // U-loop road around Shrine Plaza flush against Ratchaphruek & Suphannikar
  addRoad(24.8, 2.5, -1.6, 6.75, 0.035);
  addRoad(24.8, 2.5, -1.6, 20.2, 0.035);
  addRoad(2.5, 15.95, 9.55, 13.475, 0.035);
  // Canteen access road (stays north of Public Library dividing fence)
  addRoad(3.6, 36, 34, 7, 0.035);

  // Dashed yellow road center lines on front highway & central avenue
  for (let x = -78; x <= 78; x += 6) {
    const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.02, 0.25)), matRoadLine);
    dash.position.set(x, 0.065, 53.5);
    campusGroup.add(dash);
  }
  for (let z = -44; z <= 46; z += 5.5) {
    const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.02, 2.8)), matRoadLine);
    dash.position.set(-14, 0.07, z);
    campusGroup.add(dash);
  }

  // Zebra crosswalk at entrance & north junction
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.02, 2.8)), matWhitePaint);
    stripe.position.set(-14 + i * 0.9, 0.07, 49.5);
    campusGroup.add(stripe);
    const stripeN = stripe.clone();
    stripeN.position.set(-14 + i * 0.9, 0.07, -46.2);
    campusGroup.add(stripeN);
  }

  // Front sidewalk curb (only left of main gate; front-right opens directly as Hotel & Library parking)
  const sidewalkFrontL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(47, 0.14, 2.6)), matSidewalk);
  sidewalkFrontL.position.set(-43.5, 0.05, 47.4);
  sidewalkFrontL.receiveShadow = true;
  campusGroup.add(sidewalkFrontL);

  // =========================================================
  // 2B. PERIMETER CAMPUS FENCE (เว้นด้านหน้าฝั่งโรงแรมโนราห์วิลล์และห้องสมุดประชาชน ไม่มีรั้วกั้น)
  // =========================================================
  const fenceWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf5ebe0, roughness: 0.78, metalness: 0.02 }),
  );
  const fenceRailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 }),
  );
  const fenceCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8613c, roughness: 0.55, metalness: 0.08 }),
  );

  const fenceSegments: { w: number; d: number; x: number; z: number }[] = [
    // Front (South) fence: only left of Main Gate (right side opens to Hotel & Public Library)
    { w: 43.5, d: 0.36, x: -42.5, z: 46.8 },
    // West (Left) fence: gate opening at z = -35.0 (between Electrical & Food) and open along ศูนย์บ่มเพาะ วท.พัทลุง
    { w: 0.36, d: 9.3, x: -64.3, z: -41.85 },
    { w: 0.36, d: 5.8, x: -64.3, z: -29.9 },
    { w: 0.36, d: 65.6, x: -64.3, z: 14.0 },
    // East (Right) fence: runs down from back corner to behind Public Library
    { w: 0.36, d: 73.3, x: 64.3, z: -9.85 },
    // Dividing fence separating Public Library / กศน. from College (behind library & beside hotel)
    { w: 34.9, d: 0.36, x: 46.85, z: 26.8 },
    { w: 0.36, d: 20.4, x: 29.4, z: 37.0 },
    // North (Back) fence with opening for North road exit (x = -14)
    { w: 46.5, d: 0.36, x: -41.0, z: -46.5 },
    { w: 74.5, d: 0.36, x: 27.0, z: -46.5 },
  ];

  const pillarCoords: [number, number][] = [];
  const pushPillar = (px: number, pz: number) => {
    if (!pillarCoords.some(([cx, cz]) => Math.hypot(cx - px, cz - pz) < 0.3)) {
      pillarCoords.push([px, pz]);
    }
  };
  fenceSegments.forEach((seg) => {
    // Lower masonry wall (taller perimeter & dividing fence)
    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(seg.w, 1.45, seg.d)),
      fenceWallMat,
    );
    wall.position.set(seg.x, 0.725, seg.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    campusGroup.add(wall);

    // Upper wrought-iron railing bars (3 tiers for taller fence)
    const isHoriz = seg.w > seg.d;
    const railGeo = trackGeo(
      new THREE.BoxGeometry(isHoriz ? seg.w : 0.12, 0.1, isHoriz ? 0.12 : seg.d),
    );
    [1.78, 2.14, 2.5].forEach((ry) => {
      const rail = new THREE.Mesh(railGeo, fenceRailMat);
      rail.position.set(seg.x, ry, seg.z);
      campusGroup.add(rail);
    });

    // Collect fence pillar positions along segment (deduplicating corners)
    const len = isHoriz ? seg.w : seg.d;
    const steps = Math.max(2, Math.round(len / 6.2));
    for (let i = 0; i <= steps; i++) {
      const offset = -len / 2 + (i / steps) * len;
      if (isHoriz) pushPillar(seg.x + offset, seg.z);
      else pushPillar(seg.x, seg.z + offset);
    }
  });

  // Instanced Fence Pillars + Terracotta Caps (taller proportional to wall & rails)
  const fPillarGeo = trackGeo(new THREE.BoxGeometry(0.64, 2.78, 0.64));
  fPillarGeo.translate(0, 1.39, 0);
  const fCapGeo = trackGeo(new THREE.BoxGeometry(0.78, 0.22, 0.78));
  fCapGeo.translate(0, 2.88, 0);

  const fPillarInst = new THREE.InstancedMesh(fPillarGeo, fenceWallMat, pillarCoords.length);
  const fCapInst = new THREE.InstancedMesh(fCapGeo, fenceCapMat, pillarCoords.length);
  fPillarInst.castShadow = !isSoftwareGl;
  fPillarInst.receiveShadow = true;

  const fenceDummy = new THREE.Object3D();
  pillarCoords.forEach(([px, pz], idx) => {
    fenceDummy.position.set(px, 0, pz);
    fenceDummy.rotation.set(0, 0, 0);
    fenceDummy.scale.set(1, 1, 1);
    fenceDummy.updateMatrix();
    fPillarInst.setMatrixAt(idx, fenceDummy.matrix);
    fCapInst.setMatrixAt(idx, fenceDummy.matrix);
  });
  fPillarInst.instanceMatrix.needsUpdate = true;
  fCapInst.instanceMatrix.needsUpdate = true;
  fPillarInst.computeBoundingSphere();
  fCapInst.computeBoundingSphere();
  campusGroup.add(fPillarInst, fCapInst);

  // Closed West Gate between Electrical Dept & Food/Nutrition Dept (x = -64.3, z = -35.0)
  {
    const closedGate = new THREE.Group();
    const gateW = 4.15;
    // Top, middle, and bottom horizontal frame bars
    [0.24, 1.38, 2.48].forEach((ry) => {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.11, gateW)),
        fenceRailMat,
      );
      bar.position.y = ry;
      bar.castShadow = true;
      closedGate.add(bar);
    });
    // Lower solid steel kick-panel (both closed gate leaves)
    const kickPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.72, gateW - 0.1)),
      matDarkSteel,
    );
    kickPanel.position.y = 0.56;
    kickPanel.castShadow = true;
    closedGate.add(kickPanel);

    // Vertical pickets + center meeting stiles
    const picketGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.35, 0.08));
    for (let pz = -1.85; pz <= 1.85; pz += 0.37) {
      const p = new THREE.Mesh(picketGeo, fenceRailMat);
      p.position.set(0, 1.35, pz);
      closedGate.add(p);
    }
    [-0.07, 0.07].forEach((sz) => {
      const stile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.45, 0.09)), matDarkSteel);
      stile.position.set(0, 1.35, sz);
      closedGate.add(stile);
    });
    // Red closed-gate latch / warning plate at center
    const latchPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.24, 0.55)),
      matRoofCoralRed,
    );
    latchPlate.position.set(0, 1.38, 0);
    closedGate.add(latchPlate);

    closedGate.position.set(-64.3, 0, -35.0);
    campusGroup.add(closedGate);
  }

  // Closed Back (North) Gate + Overhead "วิทยาลัยเทคนิคพัทลุง" Signboard (x = -14.0, z = -46.5)
  {
    const backGate = new THREE.Group();
    const openW = 7.5;

    // Tall gate pillars at x = ±3.75 matching fence corners
    [-3.75, 3.75].forEach((px) => {
      const pMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 4.65, 0.92)), fenceWallMat);
      pMesh.position.set(px, 2.325, 0);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.28, 1.12)), fenceCapMat);
      cap.position.set(px, 4.78, 0);
      cap.castShadow = true;
      backGate.add(pMesh, cap);
    });

    // Closed double-leaf wrought-iron gate spanning between the two pillars
    const leafSpan = openW - 0.85;
    [0.24, 1.38, 2.48].forEach((ry) => {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(leafSpan, 0.11, 0.14)),
        fenceRailMat,
      );
      bar.position.y = ry;
      bar.castShadow = true;
      backGate.add(bar);
    });
    const kickPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(leafSpan - 0.1, 0.72, 0.08)),
      matDarkSteel,
    );
    kickPanel.position.y = 0.56;
    kickPanel.castShadow = true;
    backGate.add(kickPanel);

    const picketGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.35, 0.08));
    for (let px = -3.15; px <= 3.15; px += 0.35) {
      const p = new THREE.Mesh(picketGeo, fenceRailMat);
      p.position.set(px, 1.35, 0);
      backGate.add(p);
    }
    [-0.07, 0.07].forEach((sx) => {
      const stile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 2.45, 0.14)), matDarkSteel);
      stile.position.set(sx, 1.35, 0);
      backGate.add(stile);
    });
    const latchPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.6, 0.26, 0.18)),
      matRoofCoralRed,
    );
    latchPlate.position.set(0, 1.38, 0);
    backGate.add(latchPlate);

    // Overhead Signboard Beam ("วิทยาลัยเทคนิคพัทลุง") spanning the top of the gate
    const signFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.2, 1.55, 0.42)),
      matWood,
    );
    signFrame.position.set(0, 3.68, 0);
    signFrame.castShadow = true;
    const signRoofCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.5, 0.24, 0.68)),
      matRoofTerracotta,
    );
    signRoofCap.position.set(0, 4.55, 0);
    signRoofCap.castShadow = true;

    const backSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.schoolSign,
        roughness: 0.35,
        metalness: 0.15,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.schoolSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(backSignMat);

    // North-facing sign (facing outside rear road) & South-facing sign (facing inside campus)
    const signNorth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 1.32)), backSignMat);
    signNorth.position.set(0, 3.68, -0.22);
    signNorth.rotation.y = Math.PI;

    const signSouth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 1.32)), backSignMat);
    signSouth.position.set(0, 3.68, 0.22);

    backGate.add(signFrame, signRoofCap, signNorth, signSouth);
    backGate.position.set(-14.0, 0, -46.5);
    campusGroup.add(backGate);

    const backGateLight = new THREE.PointLight(0xffb84d, 0, 22, 1.5);
    backGateLight.position.set(-14.0, 4.8, -48.6);
    campusGroup.add(backGateLight);
    nightLights.push(backGateLight);
  }

  // =========================================================
  // 3. HELPER: COMPOSITE LOW-POLY BUILDING BUILDER
  // =========================================================
  function createAcademicBuilding(opts: {
    id: string;
    w: number;
    h: number;
    d: number;
    x: number;
    z: number;
    wallMat: THREE.Material;
    roofMat: THREE.Material;
    roofStyle?: 'hip' | 'gable' | 'flat-slant';
    floors?: number;
    winMat?: THREE.Material;
    rotY?: number;
    hasPortico?: boolean;
    skipFrontWindows?:
      | { floor: number; minX: number; maxX: number }
      | { floor: number; minX: number; maxX: number }[];
    skipBackWindows?: { floor: number; minX: number; maxX: number };
  }) {
    const g = new THREE.Group();
    const {
      id,
      w,
      h,
      d,
      x,
      z,
      wallMat,
      roofMat,
      roofStyle = 'hip',
      floors = 2,
      winMat = matWindowWarm,
      rotY = 0,
      hasPortico = false,
      skipFrontWindows,
      skipBackWindows,
    } = opts;

    // 1. Plinth base
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6)),
      matSidewalk,
    );
    plinth.position.y = 0.175;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    g.add(plinth);

    // 2. Main building body
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = 0.35 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 3. Roof overhang trim + roof
    const overhang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.8, 0.22, d + 0.8)),
      matWhitePaint,
    );
    overhang.position.y = 0.35 + h + 0.08;
    g.add(overhang);

    if (roofStyle === 'hip') {
      const roof = createHippedRoof(w + 1.1, Math.min(2.6, d * 0.28), d + 1.1, roofMat);
      roof.position.y = 0.35 + h + 0.18;
      g.add(roof);
    } else if (roofStyle === 'gable') {
      const roof = createGableRoof(w + 1.0, Math.min(2.4, w * 0.18), d + 1.0, roofMat);
      roof.position.y = 0.35 + h + 0.18;
      g.add(roof);
    } else {
      const roof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 1.0, 0.45, d + 1.0)),
        roofMat,
      );
      roof.position.y = 0.35 + h + 0.32;
      roof.castShadow = true;
      g.add(roof);
    }

    // 4. Window bands on front & back faces
    const winCount = Math.max(2, Math.floor(w / 2.2));
    const winGeo = trackGeo(new THREE.BoxGeometry(1.15, Math.min(0.85, (h / floors) * 0.52), 0.12));
    for (let f = 0; f < floors; f++) {
      const wy = 0.35 + (f + 0.55) * (h / floors);
      for (let i = 0; i < winCount; i++) {
        const wx = -w / 2 + ((i + 0.5) / winCount) * w;
        const frontRules = skipFrontWindows
          ? Array.isArray(skipFrontWindows)
            ? skipFrontWindows
            : [skipFrontWindows]
          : [];
        const skipFront =
          frontRules.some(
            (rule) => rule.floor === f && wx >= rule.minX && wx <= rule.maxX,
          ) ||
          (hasPortico && f === 0 && Math.abs(wx) < 2.2);

        if (!skipFront) {
          const winF = new THREE.Mesh(winGeo, winMat);
          winF.position.set(wx, wy, d / 2 + 0.03);
          g.add(winF);
        }
        const skipBack =
          skipBackWindows &&
          skipBackWindows.floor === f &&
          wx >= skipBackWindows.minX &&
          wx <= skipBackWindows.maxX;
        if (!skipBack) {
          const winB = new THREE.Mesh(winGeo, winMat);
          winB.position.set(wx, wy, -d / 2 - 0.03);
          g.add(winB);
        }
      }
      // Subtle floor ledge
      if (f > 0) {
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w + 0.3, 0.12, d + 0.3)),
          matWhitePaint,
        );
        ledge.position.y = 0.35 + f * (h / floors);
        g.add(ledge);
      }
    }

    // 5. Optional entrance portico with columns & glass lobby doors
    if (hasPortico) {
      const pHeight = Math.min(2.8, h * 0.4);
      const pCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.35, 2.2)), wallMat);
      pCanopy.position.set(0, 0.35 + pHeight, d / 2 + 1.0);
      const pColGeo = trackGeo(new THREE.BoxGeometry(0.32, pHeight, 0.32));
      const pColL = new THREE.Mesh(pColGeo, matWhitePaint);
      pColL.position.set(-1.55, 0.35 + pHeight / 2, d / 2 + 1.85);
      const pColR = new THREE.Mesh(pColGeo, matWhitePaint);
      pColR.position.set(1.55, 0.35 + pHeight / 2, d / 2 + 1.85);
      const pDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, pHeight * 0.82, 0.12)), winMat);
      pDoor.position.set(0, 0.35 + (pHeight * 0.82) / 2, d / 2 + 0.05);
      const pRoof = createGableRoof(4.3, 1.2, 2.5, roofMat);
      pRoof.position.set(0, 0.35 + pHeight + 0.15, d / 2 + 1.0);
      g.add(pCanopy, pColL, pColR, pDoor, pRoof);
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    campusGroup.add(g);
    addContactShadow(w, d, x, z);
    tagClickable(g, id, clickableObjects);
    return g;
  }

  function attachBuildingSignboard(
    building: THREE.Group,
    id: string,
    texture: THREE.CanvasTexture,
    opts: { width: number; height: number; y: number; depth: number; sides: ('front' | 'back')[] },
  ) {
    const signFrameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 }),
    );
    const signFaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.42,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: texture,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(signFaceMat);

    const frameGeo = trackGeo(new THREE.BoxGeometry(opts.width + 0.24, opts.height + 0.14, 0.16));
    const faceGeo = trackGeo(new THREE.PlaneGeometry(opts.width, opts.height));
    const halfD = opts.depth / 2;

    opts.sides.forEach((side) => {
      const dir = side === 'front' ? 1 : -1;
      const frame = new THREE.Mesh(frameGeo, signFrameMat);
      frame.position.set(0, opts.y, dir * (halfD + 0.08));
      const face = new THREE.Mesh(faceGeo, signFaceMat);
      face.position.set(0, opts.y, dir * (halfD + 0.17));
      if (side === 'back') face.rotation.y = Math.PI;
      building.add(frame, face);
      tagClickable(frame, id, clickableObjects);
      tagClickable(face, id, clickableObjects);
    });
  }

  // =========================================================
  // 4. FRONT ZONE: MAIN ENTRANCE GATE & SCHOOL SIGN (IMAGE 4)
  // =========================================================
  {
    const gateGroup = new THREE.Group();
    const pillarGeo = trackGeo(new THREE.BoxGeometry(1.1, 5.2, 1.1));
    const pillarL = new THREE.Mesh(pillarGeo, matWallLightGrey);
    pillarL.position.set(-4.3, 2.6, 0);
    pillarL.castShadow = true;
    const pillarR = new THREE.Mesh(pillarGeo, matWallLightGrey);
    pillarR.position.set(4.3, 2.6, 0);
    pillarR.castShadow = true;

    // Crossbeam
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.2, 0.9, 1.3)), matWallCream);
    beam.position.set(0, 5.1, 0);
    beam.castShadow = true;

    // Crossbeam Signboard on Main Entrance Gate ("วิทยาลัยเทคนิคพัทลุง")
    const gateArchSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.gateArchSign,
        roughness: 0.35,
        metalness: 0.12,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.gateArchSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(gateArchSignMat);

    const gateSignFrameGeo = trackGeo(new THREE.BoxGeometry(8.6, 0.78, 0.08));
    const gateSignFaceGeo = trackGeo(new THREE.PlaneGeometry(8.46, 0.68));

    // South-facing (facing road outside)
    const gSignFrameS = new THREE.Mesh(gateSignFrameGeo, matDarkSteel);
    gSignFrameS.position.set(0, 5.1, 0.69);
    const gSignFaceS = new THREE.Mesh(gateSignFaceGeo, gateArchSignMat);
    gSignFaceS.position.set(0, 5.1, 0.74);

    // North-facing (facing campus inside)
    const gSignFrameN = new THREE.Mesh(gateSignFrameGeo, matDarkSteel);
    gSignFrameN.position.set(0, 5.1, -0.69);
    const gSignFaceN = new THREE.Mesh(gateSignFaceGeo, gateArchSignMat);
    gSignFaceN.position.set(0, 5.1, -0.74);
    gSignFaceN.rotation.y = Math.PI;

    // Central Thai tiered gable roof
    const mainRoof = createGableRoof(11.6, 2.4, 3.8, matRoofTerracotta);
    mainRoof.position.set(0, 5.5, 0);
    const upperTierRoof = createGableRoof(6.6, 1.4, 3.2, matRoofTerracotta);
    upperTierRoof.position.set(0, 6.7, 0);

    // Side guard pavilions
    const sideBoothGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.6, 2.4));
    const boothL = new THREE.Mesh(sideBoothGeo, matWallPeach);
    boothL.position.set(-6.4, 1.3, 0);
    boothL.castShadow = true;
    const boothR = new THREE.Mesh(sideBoothGeo, matWallPeach);
    boothR.position.set(6.4, 1.3, 0);
    boothR.castShadow = true;

    const sideRoofL = createGableRoof(3.4, 1.3, 3.2, matRoofTerracotta);
    sideRoofL.position.set(-6.4, 2.6, 0);
    const sideRoofR = createGableRoof(3.4, 1.3, 3.2, matRoofTerracotta);
    sideRoofR.position.set(6.4, 2.6, 0);

    // Blue Welcome Signs on both sides of gate (matching Image 4!)
    const signBoardMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.gateBanner,
        roughness: 0.4,
        metalness: 0.05,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.gateBanner,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(signBoardMat);

    const welcomeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.5, 0.25)), signBoardMat);
    welcomeL.position.set(-9.8, 1.8, 1.2);
    const welcomeR = welcomeL.clone();
    welcomeR.position.set(9.8, 1.8, 1.2);

    // Accordion gate barrier bar
    const gateBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.9, 0.18)), matSteel);
    gateBar.position.set(-1.1, 0.55, 0);

    // School Name Monument Sign (ป้ายชื่อโรงเรียน วิทยาลัยเทคนิคพัทลุง) beside the gate
    const monumentBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10.5, 0.7, 1.6)),
      matWallCream,
    );
    monumentBase.position.set(-17.5, 0.35, 1.2);
    monumentBase.castShadow = true;

    const monumentWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6, 2.6, 0.9)),
      matWood,
    );
    monumentWall.position.set(-17.5, 1.9, 1.2);
    monumentWall.castShadow = true;

    const schoolSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.schoolSign,
        roughness: 0.35,
        metalness: 0.15,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.schoolSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(schoolSignMat);

    const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.1, 2.25)), schoolSignMat);
    signFace.position.set(-17.5, 1.95, 1.67);

    // Night illumination spotlights for gate arch sign & monument sign
    const gateNightLight = new THREE.PointLight(0xffdf96, 0, 18, 1.6);
    gateNightLight.position.set(0, 6.4, 2.2);
    nightLights.push(gateNightLight);

    const monumentNightLight = new THREE.PointLight(0xffdf96, 0, 16, 1.6);
    monumentNightLight.position.set(-17.5, 3.6, 2.8);
    nightLights.push(monumentNightLight);

    gateGroup.add(
      pillarL,
      pillarR,
      beam,
      gSignFrameS,
      gSignFaceS,
      gSignFrameN,
      gSignFaceN,
      mainRoof,
      upperTierRoof,
      boothL,
      boothR,
      sideRoofL,
      sideRoofR,
      welcomeL,
      welcomeR,
      gateBar,
      monumentBase,
      monumentWall,
      signFace,
      gateNightLight,
      monumentNightLight,
    );
    tagClickable(gSignFaceS, 'main-gate', clickableObjects);
    tagClickable(gSignFaceN, 'main-gate', clickableObjects);
    gateGroup.position.set(-14, 0, 47);
    campusGroup.add(gateGroup);
    tagClickable(gateGroup, 'main-gate', clickableObjects);
  }

  // Guard Booth & Parking Shed
  createAcademicBuilding({
    id: 'main-gate',
    w: 3.0,
    h: 2.3,
    d: 2.8,
    x: -8.5,
    z: 42.2,
    wallMat: matWallPeach,
    roofMat: matRoofTerracotta,
    roofStyle: 'hip',
    floors: 1,
  });

  // Parking Shed (โรงจอดรถ) - front left
  {
    const parkGroup = new THREE.Group();
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 0.1, 5.2)), matParking);
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(35, 0.22, 4.4)), matRoofSlateBlue);
    roof.position.y = 2.4;
    roof.rotation.x = 0.08;
    roof.castShadow = true;
    parkGroup.add(pad, roof);

    for (let px = -15; px <= 15; px += 6) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 8)), matSteel);
      post.position.set(px, 1.2, -1.6);
      const postF = post.clone();
      postF.position.set(px, 1.2, 1.6);
      parkGroup.add(post, postF);
    }

    // Cute parked motorbikes & mini cars
    const scooterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }));
    for (let sx = -14; sx <= 14; sx += 2.6) {
      const scoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.75, 1.5)), scooterMat);
      scoot.position.set(sx, 0.45, 0.2);
      scoot.castShadow = true;
      parkGroup.add(scoot);
    }
    parkGroup.position.set(-41, 0, 41);
    campusGroup.add(parkGroup);
    tagClickable(parkGroup, 'parking-shed', clickableObjects);
  }

  // =========================================================
  // 5. LEFT ZONE: FOOTBALL FIELD (สนามฟุตบอล)
  // =========================================================
  {
    const fieldGroup = new THREE.Group();
    const borderApron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(39.5, 0.12, 26.5)),
      matSidewalk,
    );
    borderApron.position.y = 0.06;
    borderApron.receiveShadow = true;

    const pitchMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.footballField,
        roughness: 0.85,
        metalness: 0.0,
      }),
    );
    const pitch = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(37, 24)), pitchMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.14;
    pitch.receiveShadow = true;

    // Goalposts (left and right ends)
    const buildGoal = (gx: number) => {
      const gg = new THREE.Group();
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8));
      const p1 = new THREE.Mesh(postGeo, matWhitePaint);
      p1.position.set(0, 0.8, -1.8);
      const p2 = new THREE.Mesh(postGeo, matWhitePaint);
      p2.position.set(0, 0.8, 1.8);
      const crossbar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.7, 8)),
        matWhitePaint,
      );
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(0, 1.6, 0);
      const net = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.9, 1.5, 3.5)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.35,
            roughness: 0.9,
          }),
        ),
      );
      net.position.set(gx > 0 ? 0.45 : -0.45, 0.78, 0);
      gg.add(p1, p2, crossbar, net);
      gg.position.set(gx, 0.12, 0);
      return gg;
    };

    // Spectator benches on north & south edge
    const benchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }));
    for (let bx = -10; bx <= 10; bx += 10) {
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.55, 1.1)), benchMat);
      bench.position.set(bx, 0.35, -13.1);
      bench.castShadow = true;
      fieldGroup.add(bench);
    }

    // 4 Small Colored Grandstands (อัฒจันทร์เล็ก 4 สี: แดง เหลือง น้ำเงิน เขียว)
    // Positioned between the Parking Shed (z=38.4..43.6) and Football Field apron (z=9.75..36.25), facing North (-Z) toward the pitch
    const grandstandColors = [0xef4444, 0xfacc15, 0x2563eb, 0x16a34a];
    const grandstandXs = [-11.6, -3.9, 3.9, 11.6];
    const gsPadGeo = trackGeo(new THREE.BoxGeometry(6.3, 0.12, 1.9));
    const gsPostRearGeo = trackGeo(new THREE.BoxGeometry(0.09, 1.98, 0.09));
    const gsPostMidGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.05, 0.08));
    const gsBenchGeo = trackGeo(new THREE.BoxGeometry(5.85, 0.09, 0.42));
    const gsFootGeo = trackGeo(new THREE.BoxGeometry(5.85, 0.06, 0.34));
    const gsSideRailGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.07, 1.55));
    const gsBackRailGeo = trackGeo(new THREE.BoxGeometry(6.0, 0.07, 0.07));
    const gsRoofGeo = trackGeo(new THREE.BoxGeometry(6.4, 0.08, 2.05));
    const gsFasciaGeo = trackGeo(new THREE.BoxGeometry(6.42, 0.12, 0.08));

    grandstandColors.forEach((hexColor, idx) => {
      const gsGroup = new THREE.Group();
      const matSeat = trackMat(
        new THREE.MeshStandardMaterial({
          color: hexColor,
          roughness: 0.42,
          metalness: 0.08,
        }),
      );
      const matCanopy = trackMat(
        new THREE.MeshStandardMaterial({
          color: hexColor,
          roughness: 0.48,
          metalness: 0.14,
        }),
      );

      const pad = new THREE.Mesh(gsPadGeo, matSidewalk);
      pad.position.y = 0.06;
      pad.receiveShadow = true;
      gsGroup.add(pad);

      // Steel support frame uprights
      [-2.85, -0.95, 0.95, 2.85].forEach((px) => {
        const rearPost = new THREE.Mesh(gsPostRearGeo, matDarkSteel);
        rearPost.position.set(px, 1.05, -0.82);
        rearPost.castShadow = true;
        const midPost = new THREE.Mesh(gsPostMidGeo, matDarkSteel);
        midPost.position.set(px, 0.58, 0.05);
        gsGroup.add(rearPost, midPost);
      });

      // 3 stepped bleacher tiers (low front +Z, high rear -Z; rotated PI below to face pitch -Z)
      const tierSpecs = [
        { zSeat: 0.56, ySeat: 0.36, zFoot: 0.74, yFoot: 0.16 },
        { zSeat: 0.04, ySeat: 0.72, zFoot: 0.28, yFoot: 0.48 },
        { zSeat: -0.48, ySeat: 1.08, zFoot: -0.24, yFoot: 0.82 },
      ];
      tierSpecs.forEach((t) => {
        const seat = new THREE.Mesh(gsBenchGeo, matSeat);
        seat.position.set(0, t.ySeat, t.zSeat);
        seat.castShadow = true;
        seat.receiveShadow = true;
        const foot = new THREE.Mesh(gsFootGeo, matSteel);
        foot.position.set(0, t.yFoot, t.zFoot);
        gsGroup.add(seat, foot);
      });

      // Colored side & back safety rails
      [-2.96, 2.96].forEach((sx) => {
        const sideRail = new THREE.Mesh(gsSideRailGeo, matSeat);
        sideRail.position.set(sx, 0.98, 0.02);
        sideRail.rotation.x = 0.42;
        gsGroup.add(sideRail);
      });
      const backRail = new THREE.Mesh(gsBackRailGeo, matSeat);
      backRail.position.set(0, 1.46, -0.82);
      gsGroup.add(backRail);

      // Sloped colored mini-canopy roof overhead
      const canopy = new THREE.Mesh(gsRoofGeo, matCanopy);
      canopy.position.set(0, 2.04, -0.05);
      canopy.rotation.x = -0.14;
      canopy.castShadow = true;
      const frontFascia = new THREE.Mesh(gsFasciaGeo, matWhitePaint);
      frontFascia.position.set(0, 2.16, 0.94);
      gsGroup.add(canopy, frontFascia);

      gsGroup.rotation.y = Math.PI;
      gsGroup.position.set(grandstandXs[idx], 0, 14.35);
      fieldGroup.add(gsGroup);
    });

    fieldGroup.add(borderApron, pitch, buildGoal(-16.2), buildGoal(16.2));
    fieldGroup.position.set(-41, 0, 23);
    campusGroup.add(fieldGroup);
    tagClickable(fieldGroup, 'football-field', clickableObjects);
  }

  // =========================================================
  // 6. CENTER ZONE: FLAGPOLE (BETWEEN DOME & TEPTARO), HONEYCOMB DOME & ADMIN + UPPER-LEFT
  // =========================================================
  // Flagpole (เสาธงชาติ) placed between Honeycomb Dome & Teptaro + paved walkway beside Flagpole to Admin Building
  let flagMesh!: THREE.Mesh;
  let flagOriginalPositions!: Float32Array;
  {
    const fpGroup = new THREE.Group();
    const plazaLawn = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22, 0.1, 6.4)),
      matCampusLawn,
    );
    plazaLawn.position.y = 0.05;
    plazaLawn.receiveShadow = true;

    const base1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.45, 0.34, 8)), matCourtyard);
    base1.position.y = 0.22;
    base1.receiveShadow = true;
    const base2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.75, 0.42, 8)), matWhitePaint);
    base2.position.y = 0.55;
    base2.castShadow = true;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.17, 13.5, 12)), matSteel);
    pole.position.y = 7.2;
    pole.castShadow = true;
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 12, 12)), matGold);
    finial.position.y = 14.1;

    const flagGeo = trackGeo(new THREE.PlaneGeometry(3.6, 2.2, 14, 8));
    flagGeo.translate(1.8, 0, 0);
    flagOriginalPositions = Float32Array.from(flagGeo.attributes.position.array);
    const flagMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.thaiFlag,
        side: THREE.DoubleSide,
        roughness: 0.65,
        metalness: 0.02,
      }),
    );
    flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.1, 12.6, 0);
    flagMesh.castShadow = true;

    fpGroup.add(plazaLawn, base1, base2, pole, finial, flagMesh);
    fpGroup.position.set(-30.5, 0, -7.4);
    campusGroup.add(fpGroup);
    tagClickable(fpGroup, 'flagpole', clickableObjects);

    // Paved Walkway beside Flagpole leading directly to Admin Building's East Entrance (facing Honeycomb Dome)
    const walkCurbH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(29.2, 0.12, 3.6)), matSidewalk);
    walkCurbH.position.set(-31.8, 0.06, -7.4);
    walkCurbH.receiveShadow = true;
    const walkPaveH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28.8, 0.14, 2.9)), matCourtyard);
    walkPaveH.position.set(-31.8, 0.08, -7.4);
    walkPaveH.receiveShadow = true;

    const walkCurbV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.12, 18.2)), matSidewalk);
    walkCurbV.position.set(-44.15, 0.06, 0.0);
    walkCurbV.receiveShadow = true;
    const walkPaveV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.14, 17.6)), matCourtyard);
    walkPaveV.position.set(-44.15, 0.08, 0.0);
    walkPaveV.receiveShadow = true;

    campusGroup.add(walkCurbH, walkPaveH, walkCurbV, walkPaveV);

    // Subtle stone paver joint lines along the walkway to Admin Building
    const jointGeoH = trackGeo(new THREE.BoxGeometry(0.1, 0.02, 2.7));
    for (let jx = -45.2; jx <= -18.2; jx += 2.2) {
      if (Math.abs(jx - -30.5) < 2.3) continue; // skip under flagpole dais
      const j = new THREE.Mesh(jointGeoH, matSidewalk);
      j.position.set(jx, 0.155, -7.4);
      campusGroup.add(j);
    }
    const jointGeoV = trackGeo(new THREE.BoxGeometry(3.5, 0.02, 0.1));
    for (let jz = -5.4; jz <= 8.4; jz += 2.2) {
      const j = new THREE.Mesh(jointGeoV, matSidewalk);
      j.position.set(-44.15, 0.155, jz);
      campusGroup.add(j);
    }
  }

  // ฐานพระ 6 องค์ หลังคาทรงไทย ข้างเสาธงทางขวา ชิดโดมรวงผึ้ง หันหน้าเข้าหาโดมรวงผึ้ง (x: -24.2, z: -5.75, facing +Z)
  {
    const fpShrine = new THREE.Group();
    const sw = 6.4;
    const sd = 2.2;

    const matShrineGold = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5b82e,
        roughness: 0.24,
        metalness: 0.86,
      }),
    );

    // 1. Stepped white concrete/marble shrine base (ฐานชุกชี) + front steps facing Dome (+Z)
    const basePlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw + 0.4, 0.34, sd + 0.4)),
      matWhitePaint,
    );
    basePlinth.position.y = 0.17;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;

    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 0.55)), matSidewalk);
    step1.position.set(0, 0.08, sd / 2 + 0.36);
    step1.receiveShadow = true;

    // Raised rear altar bench holding 6 Buddha statues cleanly visible from front
    const altarTier1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw - 0.3, 0.48, 0.96)),
      matWhitePaint,
    );
    altarTier1.position.set(0, 0.58, -0.38);
    altarTier1.castShadow = true;
    altarTier1.receiveShadow = true;

    const altarGoldTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw - 0.22, 0.07, 1.02)),
      matShrineGold,
    );
    altarGoldTrim.position.set(0, 0.84, -0.38);

    fpShrine.add(basePlinth, step1, altarTier1, altarGoldTrim);

    // 2. 6 Golden Seated Buddhas in a dignified row facing +Z (towards Honeycomb Dome)
    const createMiniBuddha = () => {
      const bg = new THREE.Group();
      const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.12, 0.42)), matShrineGold);
      ped.position.y = 0.06;
      ped.castShadow = true;

      const lap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 10)),
        matShrineGold,
      );
      lap.scale.set(1.15, 1, 0.7);
      lap.position.set(0, 0.17, 0.02);
      lap.castShadow = true;

      const torso = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.28, 10)),
        matShrineGold,
      );
      torso.scale.set(1.05, 1, 0.7);
      torso.position.set(0, 0.34, 0);
      torso.castShadow = true;

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 10)), matShrineGold);
      head.scale.set(0.92, 1.12, 0.95);
      head.position.set(0, 0.55, 0);
      head.castShadow = true;

      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.14, 8)), matShrineGold);
      flame.position.set(0, 0.69, 0);

      // Subtle arms resting in lap / knee
      const arms = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.12, 0.032, 6, 10, Math.PI)),
        matShrineGold,
      );
      arms.rotation.x = Math.PI / 2;
      arms.rotation.z = Math.PI;
      arms.position.set(0, 0.25, 0.05);

      bg.add(ped, lap, torso, head, flame, arms);
      return bg;
    };

    const buddhaSpacing = 0.92;
    for (let bi = 0; bi < 6; bi++) {
      const bx = (bi - 2.5) * buddhaSpacing;
      const b = createMiniBuddha();
      b.position.set(bx, 0.875, -0.36);
      fpShrine.add(b);
    }

    // Twin golden lotus offering vases in front of altar
    [-2.75, 2.75].forEach((vx) => {
      const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.22, 8)), matShrineGold);
      vase.position.set(vx, 0.45, 0.45);
      const lotus = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.09, 0.12, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 })),
      );
      lotus.position.set(vx, 0.61, 0.45);
      fpShrine.add(vase, lotus);
    });

    // 3. White & gold Thai pavilion columns (open front view so all 6 Buddhas are unobstructed)
    const colPositions: [number, number][] = [
      [-3.0, -0.95],
      [-1.0, -0.95],
      [1.0, -0.95],
      [3.0, -0.95],
      [-3.0, 0.95],
      [3.0, 0.95],
    ];
    const colH = 2.15;
    const colGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.105, colH, 10));
    const colCapGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.14, 10));
    colPositions.forEach(([cx, cz]) => {
      const col = new THREE.Mesh(colGeo, matWhitePaint);
      col.position.set(cx, 0.34 + colH / 2, cz);
      col.castShadow = true;
      const cap = new THREE.Mesh(colCapGeo, matShrineGold);
      cap.position.set(cx, 0.34 + colH - 0.05, cz);
      fpShrine.add(col, cap);
    });

    // Golden front architrave beam
    const frontBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw + 0.1, 0.14, 0.18)),
      matShrineGold,
    );
    frontBeam.position.set(0, 0.34 + colH + 0.05, 0.95);
    const backBeam = frontBeam.clone();
    backBeam.position.z = -0.95;
    fpShrine.add(frontBeam, backBeam);

    // 4. Two-Tiered Traditional Thai Roof (หลังคาทรงไทยซ้อนชั้น + ปั้นลมทอง + ช่อฟ้า)
    const roofBaseY = 0.34 + colH + 0.12;
    const lowerThaiRoof = createGableRoof(2.8, 0.95, sw + 0.8, matRoofTerracotta);
    lowerThaiRoof.rotation.y = Math.PI / 2;
    lowerThaiRoof.position.set(0, roofBaseY, 0);

    const upperThaiRoof = createGableRoof(1.85, 0.85, 4.2, matRoofTerracotta);
    upperThaiRoof.rotation.y = Math.PI / 2;
    upperThaiRoof.position.set(0, roofBaseY + 0.62, 0);

    // Golden Thai roof ridge beams & curved Chofah (ช่อฟ้า) spires at the gable peaks
    const lowerRidge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw + 0.95, 0.1, 0.12)),
      matShrineGold,
    );
    lowerRidge.position.set(0, roofBaseY + 0.96, 0);

    const upperRidge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.35, 0.1, 0.12)),
      matShrineGold,
    );
    upperRidge.position.set(0, roofBaseY + 1.48, 0);

    const addChofah = (cx: number, cy: number, dirX: number) => {
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.42, 6)), matShrineGold);
      spire.position.set(cx + dirX * 0.08, cy + 0.18, 0);
      spire.rotation.z = -dirX * 0.32;
      const base = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), matShrineGold);
      base.position.set(cx, cy, 0);
      fpShrine.add(spire, base);
    };
    addChofah(-(sw + 0.8) / 2, roofBaseY + 0.95, -1);
    addChofah((sw + 0.8) / 2, roofBaseY + 0.95, 1);
    addChofah(-2.1, roofBaseY + 1.48, -1);
    addChofah(2.1, roofBaseY + 1.48, 1);

    // Golden Thai gable bargeboard trims (ปั้นลม) on East & West ends
    [-1, 1].forEach((sideX) => {
      const gx = sideX * ((sw + 0.8) / 2 + 0.02);
      const b1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.09, 1.72)), matShrineGold);
      b1.position.set(gx, roofBaseY + 0.51, -0.7);
      b1.rotation.x = -0.59;
      const b2 = b1.clone();
      b2.position.z = 0.7;
      b2.rotation.x = 0.59;
      fpShrine.add(b1, b2);
    });

    // Warm night illumination inside the Thai shrine
    const fpShrineLight = new THREE.PointLight(0xffcb6b, 0, 14, 1.5);
    fpShrineLight.position.set(0, 2.2, 0.8);
    nightLights.push(fpShrineLight);

    fpShrine.add(lowerThaiRoof, upperThaiRoof, lowerRidge, upperRidge, fpShrineLight);
    fpShrine.position.set(-24.2, 0, -5.75);
    campusGroup.add(fpShrine);
    addContactShadow(sw, sd, -24.2, -5.75);
    tagClickable(fpShrine, 'flagpole-shrine', clickableObjects);
  }

  // Honeycomb Dome (โดมรวงผึ้ง) with full solid extruded barrel-vault roof!
  {
    const domeGroup = new THREE.Group();
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 0.25, 13.6)), matCourtyard);
    floor.position.y = 0.125;
    floor.receiveShadow = true;

    // Court markings inside dome
    const court = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(19, 9.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 })),
    );
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.27;

    // Steel columns supporting the arched roof
    for (let cx = -10.5; cx <= 10.5; cx += 5.25) {
      for (const cz of [-6.1, 6.1]) {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 4.9, 8)), matSteel);
        col.position.set(cx, 2.45, cz);
        col.castShadow = true;
        domeGroup.add(col);
      }
    }

    // Solid extruded barrel-vault arched roof (thick curved shell facing +Y)
    const archSpan = 7.4; // half-depth (total 14.8m overhang)
    const archPeak = 3.2; // arch rise above eave
    const roofThickness = 0.42;
    const segs = 12;
    const archShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak;
      if (i === 0) archShape.moveTo(x2d, y2d);
      else archShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - roofThickness;
      archShape.lineTo(x2d, y2d);
    }
    archShape.closePath();

    const domeRoofGeo = trackGeo(
      new THREE.ExtrudeGeometry(archShape, {
        depth: 24.8,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 1,
      }),
    );
    domeRoofGeo.translate(0, 0, -12.4);
    domeRoofGeo.rotateY(Math.PI / 2); // Extrude along X axis, arch spans Z axis
    domeRoofGeo.computeVertexNormals();

    const domeRoof = new THREE.Mesh(domeRoofGeo, matRoofCoralRed);
    domeRoof.position.y = 4.9;
    domeRoof.castShadow = true;
    domeRoof.receiveShadow = true;

    // White steel arch ribs & eave fascia beams
    const eaveBeamGeo = trackGeo(new THREE.BoxGeometry(24.8, 0.35, 0.35));
    const eaveF = new THREE.Mesh(eaveBeamGeo, matWhitePaint);
    eaveF.position.set(0, 4.75, 6.5);
    const eaveB = eaveF.clone();
    eaveB.position.set(0, 4.75, -6.5);
    domeGroup.add(eaveF, eaveB);

    // Arched end-gable fascia panels so ends look crisp & finished
    const endShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak;
      if (i === 0) endShape.moveTo(x2d, y2d);
      else endShape.lineTo(x2d, y2d);
    }
    endShape.closePath();
    const endGeo = trackGeo(new THREE.ExtrudeGeometry(endShape, { depth: 0.25, bevelEnabled: false }));
    endGeo.rotateY(Math.PI / 2);
    const endL = new THREE.Mesh(endGeo, matWallCream);
    endL.position.set(-12.2, 4.75, 0);
    const endR = new THREE.Mesh(endGeo, matWallCream);
    endR.position.set(11.95, 4.75, 0);

    // Transverse white roof ribs across top of dome
    const ribShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak + 0.14;
      if (i === 0) ribShape.moveTo(x2d, y2d);
      else ribShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - 0.1;
      ribShape.lineTo(x2d, y2d);
    }
    ribShape.closePath();
    const ribGeo = trackGeo(new THREE.ExtrudeGeometry(ribShape, { depth: 0.3, bevelEnabled: false }));
    ribGeo.rotateY(Math.PI / 2);
    for (let rx = -10.5; rx <= 10.5; rx += 5.25) {
      const rib = new THREE.Mesh(ribGeo, matWhitePaint);
      rib.position.set(rx - 0.15, 4.9, 0);
      domeGroup.add(rib);
    }

    // Signboards "โดมรวงผึ้ง" mounted on front (East) & rear (West) arched gable fascias
    const domeSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.honeycombDomeSign,
        roughness: 0.45,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.honeycombDomeSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(domeSignMat);

    const signBackGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.52, 8.35));
    const signFaceGeo = trackGeo(new THREE.PlaneGeometry(8.15, 1.38));

    const domeSignBackE = new THREE.Mesh(signBackGeo, matSteel);
    domeSignBackE.position.set(12.26, 5.62, 0);
    const domeSignFaceE = new THREE.Mesh(signFaceGeo, domeSignMat);
    domeSignFaceE.rotation.y = Math.PI / 2;
    domeSignFaceE.position.set(12.33, 5.62, 0);

    const domeSignBackW = new THREE.Mesh(signBackGeo, matSteel);
    domeSignBackW.position.set(-12.26, 5.62, 0);
    const domeSignFaceW = new THREE.Mesh(signFaceGeo, domeSignMat);
    domeSignFaceW.rotation.y = -Math.PI / 2;
    domeSignFaceW.position.set(-12.33, 5.62, 0);

    domeGroup.add(
      floor,
      court,
      domeRoof,
      endL,
      endR,
      domeSignBackE,
      domeSignFaceE,
      domeSignBackW,
      domeSignFaceW,
    );
    domeGroup.position.set(-30, 0, 2.8);
    campusGroup.add(domeGroup);
    addContactShadow(24, 14, -30, 2.8);
    tagClickable(domeGroup, 'honeycomb-dome', clickableObjects);
  }

  // ตึกอำนวยการ (Admin Building - 3 stories, entrance portico facing Honeycomb Dome on the East)
  createAcademicBuilding({
    id: 'admin-building',
    w: 12.0,
    h: 6.9,
    d: 12.5,
    x: -52.8,
    z: 2.8,
    wallMat: matWallCream,
    roofMat: matRoofTerracotta,
    roofStyle: 'hip',
    floors: 3,
    rotY: Math.PI / 2,
    hasPortico: true,
  });

  // Upper-Left Campus Buildings matching Image 1
  {
    const teptaroBuilding = createAcademicBuilding({
      id: 'teptaro-building',
      w: 19,
      h: 5.6,
      d: 6.4,
      x: -31,
      z: -14.2,
      wallMat: matWallLightGrey,
      roofMat: matRoofSlateBlue,
      roofStyle: 'hip',
      floors: 3,
      skipFrontWindows: { floor: 2, minX: -5.6, maxX: 5.6 },
      skipBackWindows: { floor: 2, minX: -5.6, maxX: 5.6 },
    });
    attachBuildingSignboard(teptaroBuilding, 'teptaro-building', textures.teptaroSign, {
      width: 10.6,
      height: 1.66,
      y: 5.03,
      depth: 6.4,
      sides: ['front', 'back'],
    });
  }

  // ธนาคารโรงเรียน (1-Story Pink GSB Bank Building fitted cleanly between อาคารเทพทาโร and Central Avenue edge)
  {
    const bankBuilding = new THREE.Group();
    const bw = 2.9; // Slim width along X so plinth/roof stay strictly west of Central Avenue (-17.4)
    const bd = 6.4; // Elongated along Z to fit the lawn strip beside Teptaro
    const bh = 3.0;

    // GSB signature materials (soft pink walls + vibrant GSB magenta accents)
    const matWallPink = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.62, metalness: 0.04 }),
    );
    const matGsbPink = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.38, metalness: 0.08 }),
    );
    const matGsbDarkPink = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.45, metalness: 0.1 }),
    );

    // 1. Plinth base (3.3 x 6.8 -> East edge at -19.25 + 1.65 = -17.60, strictly clear of -17.4 road)
    const bankPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw + 0.4, 0.32, bd + 0.4)),
      matSidewalk,
    );
    bankPlinth.position.y = 0.16;
    bankPlinth.receiveShadow = true;
    bankPlinth.castShadow = true;

    // 2. Main 1-story building body
    const bankBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
      matWallPink,
    );
    bankBody.position.y = 0.32 + bh / 2;
    bankBody.receiveShadow = true;
    bankBody.castShadow = true;

    // 3. Modern GSB fascia trim + compact hipped roof (roof width 3.4 -> East edge at -17.55, zero road overlap)
    const bankFascia = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw + 0.32, 0.24, bd + 0.32)),
      matGsbPink,
    );
    bankFascia.position.y = 0.32 + bh + 0.1;

    const bankOverhang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw + 0.44, 0.12, bd + 0.44)),
      matWhitePaint,
    );
    bankOverhang.position.y = 0.32 + bh + 0.26;

    const bankRoof = createHippedRoof(bw + 0.5, 0.95, bd + 0.5, matGsbPink);
    bankRoof.position.y = 0.32 + bh + 0.31;

    // 4. South Entrance Facade (+Z, facing paved walkway & Honeycomb Dome)
    const bankDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.55, 2.15, 0.12)),
      matWindowWarm,
    );
    bankDoor.position.set(0, 0.32 + 1.075, bd / 2 + 0.04);

    const bankCanopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.2, 0.14, 0.85)),
      matGsbPink,
    );
    bankCanopy.position.set(0, 0.32 + 2.22, bd / 2 + 0.44);

    // Paved step connecting South door to Flagpole walkway (z = -9.2)
    const bankWalkPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 0.12, 1.8)),
      matSidewalk,
    );
    bankWalkPad.position.set(0, 0.06, bd / 2 + 1.0);
    bankWalkPad.receiveShadow = true;

    // Shared glowing signboard material ("ธนาคารโรงเรียน")
    const bankSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.schoolBankSign,
        roughness: 0.35,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.schoolBankSign,
        emissiveIntensity: 0.2,
      }),
    );
    signGlowMaterials.push(bankSignMat);

    // South signboard above canopy
    const bankSignFrameS = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.75, 0.62, 0.12)),
      matGsbDarkPink,
    );
    bankSignFrameS.position.set(0, 2.98, bd / 2 + 0.06);

    const bankSignMeshS = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.62, 0.54)),
      bankSignMat,
    );
    bankSignMeshS.position.set(0, 2.98, bd / 2 + 0.13);

    // 5. East Roadside Facade (+X, facing Central Avenue — slim flush signboard + teller windows)
    const bankSignFrameE = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.78, 4.4)),
      matGsbDarkPink,
    );
    bankSignFrameE.position.set(bw / 2 + 0.06, 2.88, 0);

    const bankSignMeshE = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.25, 0.68)),
      bankSignMat,
    );
    bankSignMeshE.rotation.y = Math.PI / 2;
    bankSignMeshE.position.set(bw / 2 + 0.13, 2.88, 0);

    // East & North glass windows
    const winSideGeo = trackGeo(new THREE.BoxGeometry(0.1, 1.05, 1.25));
    const winEast1 = new THREE.Mesh(winSideGeo, matWindowWarm);
    winEast1.position.set(bw / 2 + 0.02, 0.32 + 1.45, -1.6);
    const winEast2 = new THREE.Mesh(winSideGeo, matWindowWarm);
    winEast2.position.set(bw / 2 + 0.02, 0.32 + 1.45, 0);
    const winEast3 = new THREE.Mesh(winSideGeo, matWindowWarm);
    winEast3.position.set(bw / 2 + 0.02, 0.32 + 1.45, 1.6);

    const winNorth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.4, 1.05, 0.1)),
      matWindowWarm,
    );
    winNorth.position.set(0, 0.32 + 1.45, -bd / 2 - 0.02);

    // Night illumination for South & East signboards
    const bankSignLight = new THREE.PointLight(0xffdf96, 0, 14, 1.6);
    bankSignLight.position.set(bw / 2 + 0.8, 3.5, bd / 2 + 0.8);
    nightLights.push(bankSignLight);

    bankBuilding.add(
      bankPlinth,
      bankBody,
      bankFascia,
      bankOverhang,
      bankRoof,
      bankDoor,
      bankCanopy,
      bankWalkPad,
      bankSignFrameS,
      bankSignMeshS,
      bankSignFrameE,
      bankSignMeshE,
      winEast1,
      winEast2,
      winEast3,
      winNorth,
      bankSignLight,
    );

    bankBuilding.position.set(-19.25, 0, -14.1);
    campusGroup.add(bankBuilding);
    addContactShadow(bw, bd, -19.25, -14.1);

    tagClickable(bankBuilding, 'school-bank', clickableObjects);
    tagClickable(bankSignFrameS, 'school-bank', clickableObjects);
    tagClickable(bankSignMeshS, 'school-bank', clickableObjects);
    tagClickable(bankSignFrameE, 'school-bank', clickableObjects);
    tagClickable(bankSignMeshE, 'school-bank', clickableObjects);
  }

  {
    const fashionBuilding = createAcademicBuilding({
      id: 'fashion-infirmary',
      w: 14,
      h: 4.0,
      d: 6.0,
      x: -51,
      z: -14.2,
      wallMat: matWallCream,
      roofMat: matRoofTerracotta,
      roofStyle: 'hip',
      floors: 2,
      skipFrontWindows: { floor: 1, minX: -4.7, maxX: 4.7 },
      skipBackWindows: { floor: 1, minX: -4.7, maxX: 4.7 },
    });
    attachBuildingSignboard(fashionBuilding, 'fashion-infirmary', textures.fashionInfirmarySign, {
      width: 9.0,
      height: 1.55,
      y: 3.38,
      depth: 6.0,
      sides: ['front', 'back'],
    });
  }

  {
    const incGroup = createAcademicBuilding({
      id: 'activity-incubation',
      w: 20.0,
      h: 4.4,
      d: 7.0,
      x: -54.3,
      z: -22.8,
      wallMat: matWallWhite,
      roofMat: matRoofSkyMetal,
      roofStyle: 'hip',
      floors: 2,
    });

    // West-facing (street-facing) shopfront entrance & "ศูนย์บ่มเพาะ วท.พัทลุง" signboard
    const incSignBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.2, 1.56, 5.8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.5 })),
    );
    incSignBack.position.set(-10.12, 3.35, 0);

    const incSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.incubationSign,
        roughness: 0.35,
        metalness: 0.1,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.incubationSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(incSignMat);
    const incSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.55, 1.38)), incSignMat);
    incSignFace.rotation.y = -Math.PI / 2;
    incSignFace.position.set(-10.24, 3.35, 0);

    // Street-side glass shopfront doors & blue awning below signboard
    const incDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 2.0, 2.8)),
      matWindowCool,
    );
    incDoor.position.set(-10.05, 1.35, 0);
    const incAwning = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.18, 4.4)),
      matRoofSkyMetal,
    );
    incAwning.position.set(-10.42, 2.45, 0);
    incAwning.rotation.z = 0.22;

    incGroup.add(incSignBack, incSignFace, incDoor, incAwning);

    // Night illumination on West street-facing sign
    const incLight = new THREE.PointLight(0xffb84d, 0, 22, 1.5);
    incLight.position.set(-66.0, 4.4, -22.8);
    campusGroup.add(incLight);
    nightLights.push(incLight);
  }

  createAcademicBuilding({
    id: 'food-nutrition',
    w: 14,
    h: 4.0,
    d: 5.4,
    x: -50,
    z: -30.4,
    wallMat: matWallPeach,
    roofMat: matRoofTerracotta,
    roofStyle: 'hip',
    floors: 2,
  });

  {
    const relatedBuilding = createAcademicBuilding({
      id: 'related-dept',
      w: 18,
      h: 4.4,
      d: 6.0,
      x: -31,
      z: -29.5,
      wallMat: matWallLightGrey,
      roofMat: matRoofDarkSlate,
      roofStyle: 'hip',
      floors: 2,
      skipFrontWindows: { floor: 1, minX: -5.3, maxX: 5.3 },
      skipBackWindows: { floor: 1, minX: -5.3, maxX: 5.3 },
    });
    attachBuildingSignboard(relatedBuilding, 'related-dept', textures.relatedDeptSign, {
      width: 10.2,
      height: 1.72,
      y: 3.66,
      depth: 6.0,
      sides: ['front', 'back'],
    });
  }

  // ทางเดินมีหลังคาโดมเล็กๆ เชื่อมระหว่างแผนกอาหารและโภชนาการ กับ แผนกวิชาสัมพันธ์ (x = -41.5)
  {
    const miniDomeWalk = new THREE.Group();
    const walkCurb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.28, 0.1, 11.5)),
      matSidewalk,
    );
    walkCurb.position.set(0, 0.05, 2.05);
    walkCurb.receiveShadow = true;

    const walkPave = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.96, 0.12, 11.3)),
      matCourtyard,
    );
    walkPave.position.set(0, 0.07, 2.05);
    walkPave.receiveShadow = true;
    miniDomeWalk.add(walkCurb, walkPave);

    const canopyLen = 7.2;
    const colH = 2.85;
    const halfSpan = 1.12;
    const archPeak = 0.78;
    const roofThick = 0.18;
    const segs = 10;

    // Steel columns along both sides of the passage
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, colH, 8));
    [-3.2, -1.05, 1.05, 3.2].forEach((pz) => {
      [-0.92, 0.92].forEach((px) => {
        const post = new THREE.Mesh(postGeo, matSteel);
        post.position.set(px, colH / 2 + 0.1, pz);
        post.castShadow = true;
        miniDomeWalk.add(post);
      });
    });

    // Eave fascia beams
    const eaveBeamGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.16, canopyLen + 0.2));
    const eaveL = new THREE.Mesh(eaveBeamGeo, matWhitePaint);
    eaveL.position.set(-0.96, colH + 0.05, 0);
    const eaveR = eaveL.clone();
    eaveR.position.x = 0.96;
    miniDomeWalk.add(eaveL, eaveR);

    // Arched mini-dome roof shell
    const miniArch = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -halfSpan + t * halfSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak;
      if (i === 0) miniArch.moveTo(x2d, y2d);
      else miniArch.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -halfSpan + t * halfSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - roofThick;
      miniArch.lineTo(x2d, y2d);
    }
    miniArch.closePath();

    const miniDomeGeo = trackGeo(
      new THREE.ExtrudeGeometry(miniArch, {
        depth: canopyLen,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 1,
      }),
    );
    miniDomeGeo.translate(0, 0, -canopyLen / 2);
    miniDomeGeo.computeVertexNormals();

    const miniDomeRoof = new THREE.Mesh(miniDomeGeo, matRoofCoralRed);
    miniDomeRoof.position.y = colH + 0.14;
    miniDomeRoof.castShadow = true;
    miniDomeRoof.receiveShadow = true;
    miniDomeWalk.add(miniDomeRoof);

    // White transverse arch ribs on top of the mini dome
    const ribArch = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -halfSpan + t * halfSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak + 0.06;
      if (i === 0) ribArch.moveTo(x2d, y2d);
      else ribArch.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -halfSpan + t * halfSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - 0.05;
      ribArch.lineTo(x2d, y2d);
    }
    ribArch.closePath();
    const miniRibGeo = trackGeo(
      new THREE.ExtrudeGeometry(ribArch, { depth: 0.14, bevelEnabled: false }),
    );
    miniRibGeo.translate(0, 0, -0.07);
    [-3.2, -1.05, 1.05, 3.2].forEach((rz) => {
      const rib = new THREE.Mesh(miniRibGeo, matWhitePaint);
      rib.position.set(0, colH + 0.14, rz);
      miniDomeWalk.add(rib);
    });

    // Small warm under-dome walkway light at night
    const miniBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(miniBulbMat);
    const miniBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), miniBulbMat);
    miniBulb.position.set(0, colH + 0.55, 0);
    miniDomeWalk.add(miniBulb);

    miniDomeWalk.position.set(-41.5, 0, -29.7);
    campusGroup.add(miniDomeWalk);
  }

  {
    const elecBuilding = createAcademicBuilding({
      id: 'electrical-power',
      w: 24,
      h: 5.2,
      d: 7.8,
      x: -45,
      z: -40.8,
      wallMat: matWallLightGrey,
      roofMat: matRoofDarkSlate,
      roofStyle: 'hip',
      floors: 2,
      winMat: matWindowCool,
      skipFrontWindows: { floor: 1, minX: -5.5, maxX: 5.5 },
    });
    attachBuildingSignboard(elecBuilding, 'electrical-power', textures.electricalSign, {
      width: 9.4,
      height: 1.66,
      y: 4.26,
      depth: 7.8,
      sides: ['front'],
    });
  }

  {
    const smartBuilding = createAcademicBuilding({
      id: 'smart-classroom',
      w: 9.5,
      h: 8.6,
      d: 6.5,
      x: -24,
      z: -40.8,
      wallMat: matWallCream,
      roofMat: matRoofTerracotta,
      roofStyle: 'hip',
      floors: 4,
      skipFrontWindows: { floor: 3, minX: -4.5, maxX: 4.5 },
      skipBackWindows: { floor: 3, minX: -4.5, maxX: 4.5 },
    });
    attachBuildingSignboard(smartBuilding, 'smart-classroom', textures.smartClassroomSign, {
      width: 8.2,
      height: 1.54,
      y: 7.92,
      depth: 6.5,
      sides: ['front', 'back'],
    });
  }

  // =========================================================
  // 7. RIGHT ZONE: HOTEL, SHRINES, ACADEMIC, CANTEEN, WORKSHOPS
  // =========================================================
  // Co-op Store (สหกรณ์วิทยาลัยเทคนิคพัทลุง)
  {
    const coopStore = createAcademicBuilding({
      id: 'coop-store',
      w: 6.5,
      h: 3.6,
      d: 7.5,
      x: -2,
      z: 36,
      wallMat: matWallCream,
      roofMat: matRoofCoralRed,
      roofStyle: 'hip',
      floors: 1,
      skipFrontWindows: [{ floor: 0, minX: -1.3, maxX: 1.3 }],
    });

    // Glass entrance door in the center of South facade
    const coopDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 2.3, 0.12)),
      matWindowWarm,
    );
    coopDoor.position.set(0, 0.35 + 1.15, 7.5 / 2 + 0.05);

    const coopCanopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 0.16, 1.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.4 })),
    );
    coopCanopy.position.set(0, 0.35 + 2.35, 7.5 / 2 + 0.6);

    // Prominent signboard "สหกรณ์วิทยาลัยเทคนิคพัทลุง" on the South facade facing the road/parking lot
    const coopSignFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.4, 0.92, 0.16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5 })),
    );
    coopSignFrame.position.set(0, 3.12, 7.5 / 2 + 0.08);

    const coopSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.coopSign,
        roughness: 0.35,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.coopSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(coopSignMat);

    const coopSignMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.2, 0.82)),
      coopSignMat,
    );
    coopSignMesh.position.set(0, 3.12, 7.5 / 2 + 0.18);

    // Warm night accent light for Co-op sign
    const coopSignLight = new THREE.PointLight(0xffdf96, 0, 14, 1.6);
    coopSignLight.position.set(0, 3.8, 7.5 / 2 + 1.2);
    nightLights.push(coopSignLight);

    coopStore.add(coopDoor, coopCanopy, coopSignFrame, coopSignMesh, coopSignLight);
    tagClickable(coopSignFrame, 'coop-store', clickableObjects);
    tagClickable(coopSignMesh, 'coop-store', clickableObjects);
  }

  // อาคารงานประชาสัมพันธ์ (1-Story Public Relations Building - Door faces West towards football field)
  {
    const prBuilding = new THREE.Group();
    const prW = 4.2;
    const prD = 5.2;
    const prH = 3.1;

    // Plinth foundation base
    const prPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(prW + 0.6, 0.35, prD + 0.6)),
      matSidewalk,
    );
    prPlinth.position.y = 0.175;
    prPlinth.receiveShadow = true;
    prPlinth.castShadow = true;

    // Main 1-story building body
    const prBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(prW, prH, prD)),
      matWallCream,
    );
    prBody.position.y = 0.35 + prH / 2;
    prBody.receiveShadow = true;
    prBody.castShadow = true;

    // Roof overhang trim & hipped terracotta roof
    const prOverhang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(prW + 0.8, 0.2, prD + 0.8)),
      matWhitePaint,
    );
    prOverhang.position.y = 0.35 + prH + 0.08;

    const prRoof = createHippedRoof(prW + 1.1, 1.45, prD + 1.1, matRoofCoralRed);
    prRoof.position.y = 0.35 + prH + 0.16;

    // West Facade (-X direction, facing football field and central avenue):
    // 1. Entrance double glass door
    const doorGeo = trackGeo(new THREE.BoxGeometry(0.12, 2.25, 1.85));
    const prDoor = new THREE.Mesh(doorGeo, matWindowWarm);
    prDoor.position.set(-prW / 2 - 0.02, 0.35 + 1.125, 0);

    // Modern entrance canopy extending West towards the road
    const canopyGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.14, 2.4));
    const prCanopy = new THREE.Mesh(
      canopyGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })),
    );
    prCanopy.position.set(-prW / 2 - 0.65, 0.35 + 2.32, 0);

    // Slim steel support pillars for canopy
    const canopyPillarGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.32, 8));
    const canopyPillarL = new THREE.Mesh(canopyPillarGeo, matDarkSteel);
    canopyPillarL.position.set(-prW / 2 - 1.18, 0.35 + 1.16, -1.05);
    const canopyPillarR = new THREE.Mesh(canopyPillarGeo, matDarkSteel);
    canopyPillarR.position.set(-prW / 2 - 1.18, 0.35 + 1.16, 1.05);

    // Entrance stepping porch / pathway connecting to central avenue walkway
    const prSteps = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 0.16, 2.4)),
      matSidewalk,
    );
    prSteps.position.set(-prW / 2 - 0.8, 0.08, 0);
    prSteps.receiveShadow = true;

    // Prominent signboard "งานประชาสัมพันธ์" facing West (-X) towards football field
    const prSignFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.95, 3.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x075985, roughness: 0.5 })),
    );
    prSignFrame.position.set(-prW / 2 - 0.08, 2.9, 0);

    const prSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.prSign,
        roughness: 0.35,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.prSign,
        emissiveIntensity: 0.2,
      }),
    );
    signGlowMaterials.push(prSignMat);

    const prSignMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.4, 0.85)),
      prSignMat,
    );
    prSignMesh.rotation.y = -Math.PI / 2; // Facing West (-X) towards football field!
    prSignMesh.position.set(-prW / 2 - 0.17, 2.9, 0);

    // Windows on West facade (flanking door)
    const winWestGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.15, 1.15));
    const winWestN = new THREE.Mesh(winWestGeo, matWindowWarm);
    winWestN.position.set(-prW / 2 - 0.02, 0.35 + 1.55, -1.65);
    const winWestS = new THREE.Mesh(winWestGeo, matWindowWarm);
    winWestS.position.set(-prW / 2 - 0.02, 0.35 + 1.55, 1.65);

    // Windows on North, South, and East facades
    const winNSGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.15, 0.12));
    const winNorth1 = new THREE.Mesh(winNSGeo, matWindowWarm);
    winNorth1.position.set(-0.85, 0.35 + 1.55, -prD / 2 - 0.02);
    const winNorth2 = new THREE.Mesh(winNSGeo, matWindowWarm);
    winNorth2.position.set(0.85, 0.35 + 1.55, -prD / 2 - 0.02);

    const winSouth1 = new THREE.Mesh(winNSGeo, matWindowWarm);
    winSouth1.position.set(-0.85, 0.35 + 1.55, prD / 2 + 0.02);
    const winSouth2 = new THREE.Mesh(winNSGeo, matWindowWarm);
    winSouth2.position.set(0.85, 0.35 + 1.55, prD / 2 + 0.02);

    const winEast1 = new THREE.Mesh(winWestGeo, matWindowWarm);
    winEast1.position.set(prW / 2 + 0.02, 0.35 + 1.55, -1.35);
    const winEast2 = new THREE.Mesh(winWestGeo, matWindowWarm);
    winEast2.position.set(prW / 2 + 0.02, 0.35 + 1.55, 1.35);

    // Night illumination: warm light on entrance & signboard
    const prSignLight = new THREE.PointLight(0xffdf96, 0, 14, 1.6);
    prSignLight.position.set(-prW / 2 - 1.2, 3.4, 0);
    nightLights.push(prSignLight);

    // Landscaped decorative perimeter garden shrubs
    const shrubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }));
    const shrubGeo = trackGeo(new THREE.SphereGeometry(0.32, 6, 5));
    for (let si = 0; si < 6; si++) {
      const shrub = new THREE.Mesh(shrubGeo, shrubMat);
      shrub.scale.set(1, 0.85, 1);
      if (si < 3) {
        shrub.position.set(-prW / 2 - 0.45, 0.28, -2.1 + si * 0.7);
      } else {
        shrub.position.set(-prW / 2 - 0.45, 0.28, 0.7 + (si - 3) * 0.7);
      }
      prBuilding.add(shrub);
    }

    prBuilding.add(
      prPlinth,
      prBody,
      prOverhang,
      prRoof,
      prDoor,
      prCanopy,
      canopyPillarL,
      canopyPillarR,
      prSteps,
      prSignFrame,
      prSignMesh,
      winWestN,
      winWestS,
      winNorth1,
      winNorth2,
      winSouth1,
      winSouth2,
      winEast1,
      winEast2,
      prSignLight,
    );

    prBuilding.position.set(-8.2, 0, 35.8);
    campusGroup.add(prBuilding);
    addContactShadow(prW, prD, -8.2, 35.8);

    tagClickable(prBuilding, 'public-relations', clickableObjects);
    tagClickable(prBody, 'public-relations', clickableObjects);
    tagClickable(prRoof, 'public-relations', clickableObjects);
    tagClickable(prSignFrame, 'public-relations', clickableObjects);
    tagClickable(prSignMesh, 'public-relations', clickableObjects);
  }

  // โรงแรมโนราห์วิลล์ (Norah Ville Hotel - unobstructed signboard + open front parking lot to highway!)
  {
    const hotel = createAcademicBuilding({
      id: 'norah-ville-hotel',
      w: 23,
      h: 8.6,
      d: 7.4,
      x: 13.5,
      z: 36,
      wallMat: matWallPeach,
      roofMat: matRoofCoralRed,
      roofStyle: 'hip',
      floors: 4,
      hasPortico: true,
      skipFrontWindows: [
        { floor: 1, minX: -10.8, maxX: -2.0 },
        { floor: 0, minX: 2.3, maxX: 11.2 },
      ],
    });

    // Raised 3D signboard frame so zero windows overlap or clip the Thai/English text
    const signBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.8, 1.75, 0.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 })),
    );
    signBack.position.set(-6.4, 3.68, 3.76);
    const norahSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.norahSign,
        roughness: 0.35,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.norahSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(norahSignMat);
    const hSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.4, 1.5)), norahSignMat);
    hSign.position.set(-6.4, 3.68, 3.88);

    // Warm night accent light for Norah Ville Hotel sign
    const hotelSignLight = new THREE.PointLight(0xffdf96, 0, 16, 1.6);
    hotelSignLight.position.set(-6.4, 5.0, 5.2);
    nightLights.push(hotelSignLight);

    // Cafe Signboard on Ground Floor Right ("A cup coffee CAFE’ / ร้านกาแฟ Nora Vill")
    const cafeSignBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.2, 1.65, 0.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x291408, roughness: 0.6 })),
    );
    cafeSignBack.position.set(6.7, 1.48, 3.76);
    const cafeSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.noraCafeSign,
        roughness: 0.35,
        metalness: 0.08,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.noraCafeSign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(cafeSignMat);
    const cafeSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.85, 1.44)), cafeSignMat);
    cafeSignFace.position.set(6.7, 1.48, 3.88);

    hotel.add(signBack, hSign, hotelSignLight, cafeSignBack, cafeSignFace);
    tagClickable(cafeSignBack, 'norah-ville-hotel', clickableObjects);
    tagClickable(cafeSignFace, 'norah-ville-hotel', clickableObjects);

    // Open Hotel Front Parking Lot (ลานจอดรถหน้าโรงแรมเชื่อมต่อถนนใหญ่ ไม่มีรั้วกั้น)
    const lotGroup = new THREE.Group();
    const lotPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31, 0.08, 8.6)), matAsphalt);
    lotPad.position.set(13.5, 0.035, 44.0);
    lotPad.receiveShadow = true;
    lotGroup.add(lotPad);

    const walkStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27, 0.12, 1.8)), matSidewalk);
    walkStrip.position.set(13.5, 0.06, 40.3);
    walkStrip.receiveShadow = true;
    lotGroup.add(walkStrip);

    // Painted parking bay lines + cute parked cars & motorbikes
    const bayLineGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.02, 2.8));
    const parkedCarColors = [0xf8fafc, 0x38bdf8, 0x94a3b8, 0xf59e0b, 0xef4444];
    for (let i = 0; i < 8; i++) {
      const bx = 2.0 + i * 3.1;
      const line = new THREE.Mesh(bayLineGeo, matWhitePaint);
      line.position.set(bx, 0.08, 45.2);
      lotGroup.add(line);

      if (i < 7 && i % 2 === 0) {
        const pCar = new THREE.Group();
        const pcMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: parkedCarColors[(i / 2) % parkedCarColors.length],
            roughness: 0.4,
            metalness: 0.2,
          }),
        );
        const cBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.65, 2.5)), pcMat);
        cBody.position.y = 0.42;
        cBody.castShadow = true;
        const cTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.5, 1.3)), matWhitePaint);
        cTop.position.set(0, 0.92, -0.1);
        pCar.add(cBody, cTop);
        pCar.position.set(bx + 1.55, 0.08, 45.2);
        lotGroup.add(pCar);
      }
    }

    // Parked motorbikes near hotel entrance (matching Image 2!)
    const bikeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
    for (let m = 0; m < 6; m++) {
      const bike = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.65, 1.25)), bikeMat);
      bike.position.set(7.2 + m * 1.1, 0.4, 41.8);
      bike.castShadow = true;
      lotGroup.add(bike);
    }

    campusGroup.add(lotGroup);
    tagClickable(lotGroup, 'norah-ville-hotel', clickableObjects);
  }

  // ห้องสมุดประชาชน อำเภอเมือง จังหวัดพัทลุง / กศน. (ขวาของโรงแรมโนราห์วิลล์ - ไม่มีรั้วกั้นด้านหน้า)
  {
    const libGroup = new THREE.Group();
    const w = 18.0;
    const d = 8.8;
    const matBrick = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc96949, roughness: 0.82, metalness: 0.02 }),
    );
    const matSteps = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb794c4, roughness: 0.75, metalness: 0.02 }),
    );
    const matSignBlack = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.2 }),
    );

    // 1. Plinth & front entrance steps
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.8, 0.42, d + 0.8)), matSidewalk);
    plinth.position.y = 0.21;
    plinth.receiveShadow = true;
    const steps = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.28, 1.4)), matSteps);
    steps.position.set(0, 0.14, d / 2 + 0.7);
    libGroup.add(plinth, steps);

    // 2. Ground floor recessed colonnade body + 4 white front pillars
    const gfBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 1.2, 2.7, d - 1.4)), matBrick);
    gfBody.position.set(0, 0.42 + 1.35, -0.35);
    gfBody.castShadow = true;
    gfBody.receiveShadow = true;
    libGroup.add(gfBody);

    // Dark recessed entrance door on ground floor
    const gfDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.1, 0.16)), matDarkSteel);
    gfDoor.position.set(-2.2, 0.42 + 1.05, d / 2 - 1.05);
    const gfWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.5, 0.14)), matWindowCool);
    gfWin.position.set(4.5, 0.42 + 1.25, d / 2 - 1.05);
    libGroup.add(gfDoor, gfWin);

    const colGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 2.7, 8));
    [-7.6, -3.2, 2.8, 7.6].forEach((cx) => {
      const col = new THREE.Mesh(colGeo, matWallWhite);
      col.position.set(cx, 0.42 + 1.35, d / 2 - 0.1);
      col.castShadow = true;
      libGroup.add(col);
    });

    // 3. Upper 3 stories (Brick infill + White concrete slabs & corner/bay columns)
    const upperH = 7.6;
    const upperBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.3, upperH, d - 0.3)), matBrick);
    upperBody.position.y = 3.12 + upperH / 2;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    libGroup.add(upperBody);

    // Horizontal white concrete floor slabs (floors 2, 3, 4 & roof cornice)
    [3.12, 5.65, 8.18, 10.72].forEach((sy, idx) => {
      const slab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.5, idx === 3 ? 0.9 : 0.36, d + 0.5)),
        matWallWhite,
      );
      slab.position.y = sy + (idx === 3 ? 0.45 : 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      libGroup.add(slab);
    });

    // White vertical concrete frame columns along front & back
    const frameColGeo = trackGeo(new THREE.BoxGeometry(0.62, upperH + 0.8, 0.35));
    [-8.6, -3.2, 2.8, 8.6].forEach((fx) => {
      const fcF = new THREE.Mesh(frameColGeo, matWallWhite);
      fcF.position.set(fx, 3.12 + upperH / 2, d / 2 - 0.05);
      const fcB = fcF.clone();
      fcB.position.z = -d / 2 + 0.05;
      libGroup.add(fcF, fcB);
    });

    // Windows on upper floors (skipping 2nd-floor right-center bay where signboard sits)
    const libWinGeo = trackGeo(new THREE.BoxGeometry(2.1, 1.35, 0.14));
    const winXCols = [-5.9, -0.2, 5.7];
    [4.4, 6.95, 9.45].forEach((wy, fIdx) => {
      winXCols.forEach((wx) => {
        if (!(fIdx === 0 && wx > 1.5)) {
          const wF = new THREE.Mesh(libWinGeo, matWindowCool);
          wF.position.set(wx, wy, d / 2 - 0.05);
          libGroup.add(wF);
        }
        const wB = new THREE.Mesh(libWinGeo, matWindowCool);
        wB.position.set(wx, wy, -d / 2 + 0.05);
        libGroup.add(wB);
      });
    });

    // 4. Signature Black & Gold Signboard with Pointed Gable Peak (2nd floor right-center)
    const signGroup = new THREE.Group();
    const signBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 2.15, 0.24)), matSignBlack);
    const peakRoof = createGableRoof(2.6, 0.85, 0.26, matSignBlack);
    peakRoof.position.set(0, 1.07, 0);
    const peakTrim = createGableRoof(2.85, 0.95, 0.16, matWallWhite);
    peakTrim.position.set(0, 1.12, -0.04);

    const libSignMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.publicLibrarySign,
        roughness: 0.35,
        metalness: 0.12,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: textures.publicLibrarySign,
        emissiveIntensity: 0,
      }),
    );
    signGlowMaterials.push(libSignMat);
    const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.4, 1.95)), libSignMat);
    signFace.position.set(0, 0, 0.13);

    signGroup.add(signBox, peakTrim, peakRoof, signFace);
    signGroup.position.set(2.9, 4.35, d / 2 + 0.06);
    libGroup.add(signGroup);

    // 5. Rooftop telecom antenna masts (matching photo!)
    [-4.5, 4.8].forEach((ax) => {
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 3.6, 6)), matSteel);
      mast.position.set(ax, 12.6, -1.2);
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.12, 0.12)), matSteel);
      bar.position.set(ax, 13.8, -1.2);
      libGroup.add(mast, bar);
    });

    libGroup.position.set(48.5, 0, 34.5);
    campusGroup.add(libGroup);
    addContactShadow(w, d, 48.5, 34.5);
    tagClickable(libGroup, 'public-library-nfe', clickableObjects);

    // Open Front Apron / Parking in front of Public Library (east of dividing fence, open to Highway)
    const libLot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.0, 0.08, 9.2)), matAsphalt);
    libLot.position.set(46.7, 0.035, 43.7);
    libLot.receiveShadow = true;
    campusGroup.add(libLot);

    const libWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 0.12, 2.0)), matSidewalk);
    libWalk.position.set(48.5, 0.06, 39.8);
    libWalk.receiveShadow = true;
    campusGroup.add(libWalk);

    // Parking bay markings in front of Public Library
    const libBayGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.02, 2.8));
    for (let i = 0; i < 6; i++) {
      const line = new THREE.Mesh(libBayGeo, matWhitePaint);
      line.position.set(40.5 + i * 3.2, 0.08, 45.2);
      campusGroup.add(line);
    }

    // Night illumination for Public Library front
    const libLight = new THREE.PointLight(0xffb84d, 0, 26, 1.5);
    libLight.position.set(48.5, 5.2, 41.5);
    campusGroup.add(libLight);
    nightLights.push(libLight);
  }

  // อาคารสุพรรณิการ์ (Suphannikar Building)
  {
    const suphBuilding = createAcademicBuilding({
      id: 'suphannikar-building',
      w: 22,
      h: 6.2,
      d: 6.5,
      x: 12,
      z: 25,
      wallMat: matWallCream,
      roofMat: matRoofCoralRed,
      roofStyle: 'hip',
      floors: 3,
      skipFrontWindows: { floor: 2, minX: -5.4, maxX: 5.4 },
      skipBackWindows: { floor: 2, minX: -5.4, maxX: 5.4 },
    });
    attachBuildingSignboard(suphBuilding, 'suphannikar-building', textures.suphannikarSign, {
      width: 9.8,
      height: 1.52,
      y: 5.52,
      depth: 6.5,
      sides: ['front', 'back'],
    });
  }

  // ลานพระวิษณุกรรม และ พระพุทธรูป (Shrine Plaza - sculpted realistic Phra Witsanukam & Golden Buddha)
  {
    const shrineGroup = new THREE.Group();
    const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 0.16, 9.8)), matCampusLawn);
    lawn.position.set(0.4, 0.08, 0);
    lawn.receiveShadow = true;

    const pathCrossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.5, 0.06, 2.0)), matCourtyard);
    pathCrossH.position.set(0.2, 0.17, 0);
    const pathCrossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.06, 9.0)), matCourtyard);
    pathCrossV.position.set(0, 0.17, 0);
    shrineGroup.add(lawn, pathCrossH, pathCrossV);

    // ---------------------------------------------------------
    // 1. องค์พระวิษณุกรรม (Phra Witsanukam - Dark Bronze Patina, Left)
    // ---------------------------------------------------------
    const pW = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 2.15, 1.15, 8)), matWhitePaint);
    pW.position.set(-4.0, 0.72, 0);
    pW.castShadow = true;
    pW.receiveShadow = true;
    shrineGroup.add(pW);

    // Pentagonal Stone/Terrazzo Backdrop Wall Behind Phra Witsanukam (NO roof overhang)
    const wbGroup = new THREE.Group();
    const wbShape = new THREE.Shape();
    wbShape.moveTo(-1.36, 0);
    wbShape.lineTo(1.36, 0);
    wbShape.lineTo(1.1, 2.86);
    wbShape.lineTo(0, 3.55);
    wbShape.lineTo(-1.1, 2.86);
    wbShape.closePath();

    const matStoneBackdrop = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb8c0ca,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    const wbSlabGeo = trackGeo(
      new THREE.ExtrudeGeometry(wbShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 1,
      }),
    );
    wbSlabGeo.translate(0, 0, -0.12);
    const wbSlab = new THREE.Mesh(wbSlabGeo, matStoneBackdrop);
    wbSlab.castShadow = true;
    wbSlab.receiveShadow = true;
    wbGroup.add(wbSlab);

    // Front textured face with normalized planar UVs (crest 'วท.พท.' left, golden '๖๐' right)
    const wbFaceGeo = trackGeo(new THREE.ShapeGeometry(wbShape));
    const wbPos = wbFaceGeo.attributes.position;
    const wbUv = new Float32Array(wbPos.count * 2);
    for (let i = 0; i < wbPos.count; i++) {
      const vx = wbPos.getX(i);
      const vy = wbPos.getY(i);
      wbUv[i * 2] = (vx + 1.36) / 2.72;
      wbUv[i * 2 + 1] = vy / 3.55;
    }
    wbFaceGeo.setAttribute('uv', new THREE.BufferAttribute(wbUv, 2));
    const matWbFace = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.witsanuBackdrop,
        roughness: 0.72,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const wbFace = new THREE.Mesh(wbFaceGeo, matWbFace);
    wbFace.position.z = 0.145;
    wbFace.receiveShadow = true;
    wbGroup.add(wbFace);

    // 3D Crimson & White Draped Fabric Swags framing the backdrop (matching reference photo)
    const matDrapedRed = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72, metalness: 0.02 }),
    );
    const matDrapedWhite = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, metalness: 0.02 }),
    );

    [-1, 1].forEach((side) => {
      // Top gable draped red fabric (outer) & white swag (inner)
      const topRedCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 3.55, 0.15),
        new THREE.Vector3(side * 0.56, 3.24, 0.18),
        new THREE.Vector3(side * 1.12, 2.86, 0.15),
      ]);
      const topRed = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(topRedCurve, 10, 0.065, 8, false)),
        matDrapedRed,
      );
      const topWhiteCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 3.45, 0.16),
        new THREE.Vector3(side * 0.54, 3.12, 0.17),
        new THREE.Vector3(side * 1.07, 2.82, 0.15),
      ]);
      const topWhite = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(topWhiteCurve, 10, 0.045, 8, false)),
        matDrapedWhite,
      );

      // Tapered vertical side fabric drapes
      const sideRedCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.12, 2.86, 0.15),
        new THREE.Vector3(side * 1.24, 1.48, 0.16),
        new THREE.Vector3(side * 1.36, 0.1, 0.15),
      ]);
      const sideRed = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(sideRedCurve, 8, 0.055, 8, false)),
        matDrapedRed,
      );
      const sideWhiteCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.07, 2.82, 0.15),
        new THREE.Vector3(side * 1.18, 1.48, 0.16),
        new THREE.Vector3(side * 1.29, 0.1, 0.15),
      ]);
      const sideWhite = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(sideWhiteCurve, 8, 0.04, 8, false)),
        matDrapedWhite,
      );
      wbGroup.add(topRed, topWhite, sideRed, sideWhite);
    });

    // 3D Red/White Flower Rosette Puffs at apex, upper corners & lower corners
    const addRosette = (rx: number, ry: number, rz: number, scale: number) => {
      const rg = new THREE.Group();
      const outer = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11 * scale, 0.045 * scale, 8, 12)), matDrapedRed);
      const inner = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08 * scale, 8, 8)), matDrapedWhite);
      rg.add(outer, inner);
      rg.position.set(rx, ry, rz);
      wbGroup.add(rg);
    };
    addRosette(0, 3.53, 0.21, 1.35);
    addRosette(-1.09, 2.86, 0.19, 1.05);
    addRosette(1.09, 2.86, 0.19, 1.05);
    addRosette(-1.33, 0.16, 0.18, 0.95);
    addRosette(1.33, 0.16, 0.18, 0.95);

    wbGroup.position.set(-4.0, 1.3, -0.84);
    shrineGroup.add(wbGroup);

    const matWitsanuBronze = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x242428,
        roughness: 0.28,
        metalness: 0.84,
      }),
    );
    const matWitsanuTrim = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x524638,
        roughness: 0.3,
        metalness: 0.86,
      }),
    );

    const witsanuGroup = new THREE.Group();

    // Stepped dark-bronze square pedestal (matching reference photo)
    const wBase1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.26, 1.05)), matWitsanuBronze);
    wBase1.position.y = 0.13;
    wBase1.castShadow = true;
    const wBase2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.2, 0.84)), matWitsanuBronze);
    wBase2.position.y = 0.36;
    wBase2.castShadow = true;
    witsanuGroup.add(wBase1, wBase2);

    const baseTopY = 0.46;

    // Feet, ankles & lower legs
    [-0.15, 0.15].forEach((fx) => {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.08, 0.26)), matWitsanuBronze);
      foot.position.set(fx, baseTopY + 0.04, 0.06);
      const anklet = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.018, 6, 12)), matWitsanuTrim);
      anklet.rotation.x = Math.PI / 2;
      anklet.position.set(fx, baseTopY + 0.1, 0);
      const calf = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.062, 0.56, 10)),
        matWitsanuBronze,
      );
      calf.position.set(fx, baseTopY + 0.36, 0);
      calf.castShadow = true;
      witsanuGroup.add(foot, anklet, calf);
    });

    // Wrapped Dhoti (ผ้านุ่งโจงกระเบน) & central hanging pleat flap (ชายไหว)
    const dhotiProfile = [
      new THREE.Vector2(0.12, 0.0),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.27, 0.52),
      new THREE.Vector2(0.23, 0.68),
    ];
    const dhotiMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(dhotiProfile, 14)), matWitsanuBronze);
    dhotiMesh.scale.set(1.06, 1, 0.78);
    dhotiMesh.position.y = baseTopY + 0.58;
    dhotiMesh.castShadow = true;

    const frontFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.06)), matWitsanuTrim);
    frontFlap.position.set(0, baseTopY + 0.96, 0.19);
    frontFlap.rotation.x = -0.06;

    const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.036, 8, 16)), matWitsanuTrim);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.04, 0.78, 1);
    belt.position.y = baseTopY + 1.24;
    const buckle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), matWitsanuTrim);
    buckle.position.set(0, baseTopY + 1.24, 0.21);
    witsanuGroup.add(dhotiMesh, frontFlap, belt, buckle);

    // Sculpted athletic torso, collar (กรองศอ) & diagonal sacred cord (สังวาล)
    const torsoProfile = [
      new THREE.Vector2(0.21, 0.0),
      new THREE.Vector2(0.2, 0.16),
      new THREE.Vector2(0.27, 0.44),
      new THREE.Vector2(0.32, 0.62),
      new THREE.Vector2(0.11, 0.72),
    ];
    const torsoW = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(torsoProfile, 14)), matWitsanuBronze);
    torsoW.scale.set(1.06, 1, 0.68);
    torsoW.position.y = baseTopY + 1.24;
    torsoW.castShadow = true;

    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.04, 8, 16)), matWitsanuTrim);
    collar.rotation.x = Math.PI / 2 + 0.22;
    collar.position.set(0, baseTopY + 1.84, 0.05);

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, baseTopY + 1.9, 0.12),
      new THREE.Vector3(0.02, baseTopY + 1.62, 0.2),
      new THREE.Vector3(-0.2, baseTopY + 1.32, 0.14),
      new THREE.Vector3(-0.18, baseTopY + 1.56, -0.15),
      new THREE.Vector3(0.14, baseTopY + 1.9, -0.1),
    ]);
    const sacredCord = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(cordCurve, 18, 0.022, 6, true)),
      matWitsanuTrim,
    );
    witsanuGroup.add(torsoW, collar, sacredCord);

    // Neck, head, serene facial features, pointed ears & Thai tiered crown (ชฎา/เทริด)
    const neckW = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 10)), matWitsanuBronze);
    neckW.position.y = baseTopY + 1.98;

    const headMeshW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 14, 14)), matWitsanuBronze);
    headMeshW.scale.set(0.9, 1.14, 0.94);
    headMeshW.position.y = baseTopY + 2.22;
    headMeshW.castShadow = true;

    const noseW = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.028, 0.09, 6)), matWitsanuBronze);
    noseW.rotation.x = 0.35;
    noseW.position.set(0, baseTopY + 2.21, 0.175);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.16, 6)), matWitsanuTrim);
      ear.position.set(side * 0.19, baseTopY + 2.24, 0);
      ear.rotation.z = -side * 0.32;
      const hairLock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.26, 6)), matWitsanuBronze);
      hairLock.position.set(side * 0.16, baseTopY + 2.06, -0.04);
      hairLock.rotation.z = -side * 0.16;
      witsanuGroup.add(ear, hairLock);
    });

    const crownBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.175, 0.03, 8, 16)), matWitsanuTrim);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = baseTopY + 2.34;
    const crownProfile = [
      new THREE.Vector2(0.165, 0.0),
      new THREE.Vector2(0.145, 0.09),
      new THREE.Vector2(0.11, 0.18),
      new THREE.Vector2(0.065, 0.26),
      new THREE.Vector2(0.0, 0.34),
    ];
    const crownTier = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(crownProfile, 12)), matWitsanuTrim);
    crownTier.position.y = baseTopY + 2.35;
    witsanuGroup.add(neckW, headMeshW, noseW, crownBand, crownTier);

    // Right Arm (-X in +Z facing) holding long vertical measuring staff (ไม้ฉาก/คทา)
    const rArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.31, baseTopY + 1.84, 0),
      new THREE.Vector3(-0.5, baseTopY + 1.56, 0.05),
      new THREE.Vector3(-0.46, baseTopY + 1.62, 0.22),
    ]);
    const rArm = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rArmCurve, 12, 0.055, 8, false)), matWitsanuBronze);
    rArm.castShadow = true;
    const rHand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), matWitsanuBronze);
    rHand.position.set(-0.46, baseTopY + 1.62, 0.24);

    const staff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 3.05, 8)),
      matWitsanuTrim,
    );
    staff.position.set(-0.46, baseTopY + 1.525, 0.24);
    staff.castShadow = true;
    witsanuGroup.add(rArm, rHand, staff);

    // Left Arm (+X in +Z facing) holding hanging plumb bob (ลูกดิ่ง)
    const lArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.31, baseTopY + 1.84, 0),
      new THREE.Vector3(0.42, baseTopY + 1.48, 0.02),
      new THREE.Vector3(0.43, baseTopY + 1.12, 0.1),
    ]);
    const lArm = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(lArmCurve, 12, 0.055, 8, false)), matWitsanuBronze);
    lArm.castShadow = true;
    const lHand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), matWitsanuBronze);
    lHand.position.set(0.43, baseTopY + 1.1, 0.12);

    const plumbLine = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6)),
      matWitsanuTrim,
    );
    plumbLine.position.set(0.45, baseTopY + 0.92, 0.14);
    const plumbCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.16, 8)), matWitsanuTrim);
    plumbCone.rotation.x = Math.PI;
    plumbCone.position.set(0.45, baseTopY + 0.69, 0.14);
    const plumbCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.05, 8)), matWitsanuTrim);
    plumbCap.position.set(0.45, baseTopY + 0.79, 0.14);
    witsanuGroup.add(lArm, lHand, plumbLine, plumbCone, plumbCap);

    // Front offering candle rack & twin flower vases on Phra Witsanukam pedestal
    const candleStandBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.08, 0.06, 0.12)),
      matGold,
    );
    candleStandBase.position.set(0, 0.36, 0.62);
    witsanuGroup.add(candleStandBase);
    for (let cx = -0.45; cx <= 0.46; cx += 0.112) {
      const candle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6)),
        matWhitePaint,
      );
      candle.position.set(cx, 0.49, 0.62);
      witsanuGroup.add(candle);
    }
    [-0.78, 0.78].forEach((vx) => {
      const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.055, 0.26, 8)), matGold);
      vase.position.set(vx, 0.13, 0.45);
      const flowers = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 8, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 })),
      );
      flowers.position.set(vx, 0.34, 0.45);
      witsanuGroup.add(vase, flowers);
    });

    witsanuGroup.position.set(-4.0, 1.3, 0.06);
    shrineGroup.add(witsanuGroup);

    // ---------------------------------------------------------
    // 2. พระพุทธรูปปางมารวิชัย (Golden Seated Buddha, Right) + ศาลาหลังคาทรงไทย
    // ---------------------------------------------------------
    const pB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.05, 2.42, 1.05, 8)), matWhitePaint);
    pB.position.set(4.0, 0.68, 0);
    pB.castShadow = true;
    pB.receiveShadow = true;
    shrineGroup.add(pB);

    const matBuddhaGold = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf5b82e,
        roughness: 0.22,
        metalness: 0.88,
      }),
    );

    const buddhaGroup = new THREE.Group();

    // Golden trapezoid Buddha pedestal with short corner legs (matching reference photo)
    const bPed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.3, 1.24)), matBuddhaGold);
    bPed.position.y = 0.22;
    bPed.castShadow = true;
    const bPedRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.08, 1.3)), matBuddhaGold);
    bPedRim.position.y = 0.36;
    [
      [-0.86, -0.52],
      [0.86, -0.52],
      [-0.86, 0.52],
      [0.86, 0.52],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.16)), matBuddhaGold);
      leg.position.set(lx, 0.06, lz);
      buddhaGroup.add(leg);
    });
    buddhaGroup.add(bPed, bPedRim);

    const seatY = 0.4;

    // Cross-legged seated posture (ขัดสมาธิ)
    const lapPad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.76, 0.88, 0.28, 14)),
      matBuddhaGold,
    );
    lapPad.scale.set(1.16, 1, 0.68);
    lapPad.position.set(0, seatY + 0.14, 0.02);
    lapPad.castShadow = true;

    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, seatY + 0.16, 0.06),
      new THREE.Vector3(-0.36, seatY + 0.18, 0.36),
      new THREE.Vector3(0.0, seatY + 0.19, 0.38),
      new THREE.Vector3(0.36, seatY + 0.18, 0.36),
      new THREE.Vector3(0.78, seatY + 0.16, 0.06),
    ]);
    const frontLegs = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(legCurve, 16, 0.17, 10, false)),
      matBuddhaGold,
    );
    frontLegs.castShadow = true;
    [-0.78, 0.78].forEach((kx) => {
      const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 10)), matBuddhaGold);
      knee.position.set(kx, seatY + 0.16, 0.06);
      buddhaGroup.add(knee);
    });
    buddhaGroup.add(lapPad, frontLegs);

    // Upright serene torso & monastic robe fold (สังฆาฏิ) over left shoulder
    const bTorsoProfile = [
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.31, 0.56),
      new THREE.Vector2(0.36, 0.78),
      new THREE.Vector2(0.14, 0.9),
    ];
    const bTorso = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bTorsoProfile, 14)), matBuddhaGold);
    bTorso.scale.set(1.06, 1, 0.68);
    bTorso.position.y = seatY + 0.24;
    bTorso.castShadow = true;

    const sash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.68, 0.06)), matBuddhaGold);
    sash.position.set(0.11, seatY + 0.78, 0.22);
    sash.rotation.z = -0.06;
    buddhaGroup.add(bTorso, sash);

    // Left Arm (+X in +Z facing) palm-up on lap
    const bLeftArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.34, seatY + 1.0, 0),
      new THREE.Vector3(0.45, seatY + 0.64, 0.02),
      new THREE.Vector3(0.34, seatY + 0.36, 0.22),
      new THREE.Vector3(0.04, seatY + 0.34, 0.26),
    ]);
    const bLeftArm = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bLeftArmCurve, 14, 0.085, 8, false)),
      matBuddhaGold,
    );
    bLeftArm.castShadow = true;
    const bLeftHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.05, 0.14)), matBuddhaGold);
    bLeftHand.position.set(0.02, seatY + 0.34, 0.28);
    buddhaGroup.add(bLeftArm, bLeftHand);

    // Right Arm (-X in +Z facing) reaching down over right knee (ปางมารวิชัย)
    const bRightArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, seatY + 1.0, 0),
      new THREE.Vector3(-0.46, seatY + 0.62, 0.04),
      new THREE.Vector3(-0.62, seatY + 0.32, 0.16),
      new THREE.Vector3(-0.68, seatY + 0.18, 0.28),
    ]);
    const bRightArm = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bRightArmCurve, 14, 0.085, 8, false)),
      matBuddhaGold,
    );
    bRightArm.castShadow = true;
    const bRightHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.18, 0.06)), matBuddhaGold);
    bRightHand.position.set(-0.69, seatY + 0.12, 0.31);
    bRightHand.rotation.x = -0.25;
    buddhaGroup.add(bRightArm, bRightHand);

    // Neck, serene head, elongated earlobes (พระกรรณยาว), hair curls & flame finial (พระรัศมี)
    const bNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.13, 0.16, 12)), matBuddhaGold);
    bNeck.position.y = seatY + 1.18;

    const bHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 14)), matBuddhaGold);
    bHead.scale.set(0.92, 1.14, 0.96);
    bHead.position.y = seatY + 1.46;
    bHead.castShadow = true;

    const bNose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.1, 6)), matBuddhaGold);
    bNose.rotation.x = 0.35;
    bNose.position.set(0, seatY + 1.45, 0.22);

    // Elongated earlobes reaching toward shoulders
    [-1, 1].forEach((side) => {
      const earLobe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.022, 0.28, 8)),
        matBuddhaGold,
      );
      earLobe.position.set(side * 0.23, seatY + 1.38, -0.01);
      earLobe.rotation.z = side * 0.1;
      buddhaGroup.add(earLobe);
    });

    // Hair curl cap (พระเกศา) + cranial bump (อุษณีษะ) + flame finial (เปลวเพลิง)
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      matBuddhaGold,
    );
    hairCap.position.set(0, seatY + 1.5, -0.01);

    const ushnisha = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 10, 10)), matBuddhaGold);
    ushnisha.position.set(0, seatY + 1.74, -0.01);

    const flameProfile = [
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.068, 0.12),
      new THREE.Vector2(0.042, 0.24),
      new THREE.Vector2(0.0, 0.38),
    ];
    const flameFinial = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(flameProfile, 10)), matBuddhaGold);
    flameFinial.position.set(0, seatY + 1.82, -0.01);
    buddhaGroup.add(bNeck, bHead, bNose, hairCap, ushnisha, flameFinial);

    buddhaGroup.position.set(4.0, 1.2, 0);
    shrineGroup.add(buddhaGroup);

    // Traditional Thai 2-Tiered Roof Pavilion over Golden Seated Buddha (ฐานพระมีหลังคาทรงไทย)
    const buddhaRoofGroup = new THREE.Group();
    const bColH = 2.88;
    const bColGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.105, bColH, 10));
    const bColCapGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.09, 0.15, 10));
    const bColFootGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.24));

    [
      [-1.42, -1.06],
      [1.42, -1.06],
      [-1.42, 1.06],
      [1.42, 1.06],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(bColGeo, matWhitePaint);
      col.position.set(cx, bColH / 2, cz);
      col.castShadow = true;
      const cap = new THREE.Mesh(bColCapGeo, matBuddhaGold);
      cap.position.set(cx, bColH - 0.04, cz);
      const foot = new THREE.Mesh(bColFootGeo, matBuddhaGold);
      foot.position.set(cx, 0.05, cz);
      buddhaRoofGroup.add(col, cap, foot);
    });

    // Golden architrave perimeter beams
    const beamFBGeo = trackGeo(new THREE.BoxGeometry(3.02, 0.14, 0.18));
    const beamLRGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.14, 2.3));
    [-1.06, 1.06].forEach((bz) => {
      const b = new THREE.Mesh(beamFBGeo, matBuddhaGold);
      b.position.set(0, bColH + 0.05, bz);
      buddhaRoofGroup.add(b);
    });
    [-1.42, 1.42].forEach((bx) => {
      const b = new THREE.Mesh(beamLRGeo, matBuddhaGold);
      b.position.set(bx, bColH + 0.05, 0);
      buddhaRoofGroup.add(b);
    });

    // Two-tiered Thai gable roof facing +Z (open front toward visitor plaza)
    const bRoofY = bColH + 0.12;
    const bLowerRoof = createGableRoof(3.7, 1.08, 3.05, matRoofTerracotta);
    trackGeo(bLowerRoof.geometry);
    bLowerRoof.position.set(0, bRoofY, 0);

    const bUpperRoof = createGableRoof(2.35, 0.85, 2.25, matRoofTerracotta);
    trackGeo(bUpperRoof.geometry);
    bUpperRoof.position.set(0, bRoofY + 0.62, 0);

    // Golden triangular gable pediments (หน้าบัน) on +Z front and -Z back (outside bevelThickness 0.08)
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-1.5, 0);
    pedShape.lineTo(1.5, 0);
    pedShape.lineTo(0, 0.88);
    pedShape.closePath();
    const pedGeo = trackGeo(new THREE.ShapeGeometry(pedShape));

    const uPedShape = new THREE.Shape();
    uPedShape.moveTo(-0.92, 0);
    uPedShape.lineTo(0.92, 0);
    uPedShape.lineTo(0, 0.66);
    uPedShape.closePath();
    const uPedGeo = trackGeo(new THREE.ShapeGeometry(uPedShape));

    [-1, 1].forEach((sideZ) => {
      const ped = new THREE.Mesh(pedGeo, matBuddhaGold);
      ped.position.set(0, bRoofY + 0.06, sideZ * 1.615);
      if (sideZ < 0) ped.rotation.y = Math.PI;

      const uPed = new THREE.Mesh(uPedGeo, matBuddhaGold);
      uPed.position.set(0, bRoofY + 0.66, sideZ * 1.215);
      if (sideZ < 0) uPed.rotation.y = Math.PI;
      buddhaRoofGroup.add(ped, uPed);
    });

    // Golden ridge beams along Z
    const bLowerRidge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.1, 3.26)),
      matBuddhaGold,
    );
    bLowerRidge.position.set(0, bRoofY + 1.13, 0);
    const bUpperRidge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.1, 2.46)),
      matBuddhaGold,
    );
    bUpperRidge.position.set(0, bRoofY + 1.52, 0);

    // Curved golden Chofah (ช่อฟ้า) spires at front (+Z) & back (-Z) gable peaks
    const addBuddhaChofah = (cz: number, cy: number, dirZ: number) => {
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.42, 6)), matBuddhaGold);
      spire.position.set(0, cy + 0.18, cz + dirZ * 0.08);
      spire.rotation.x = dirZ * 0.32;
      const base = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), matBuddhaGold);
      base.position.set(0, cy, cz);
      buddhaRoofGroup.add(spire, base);
    };
    addBuddhaChofah(-1.61, bRoofY + 1.12, -1);
    addBuddhaChofah(1.61, bRoofY + 1.12, 1);
    addBuddhaChofah(-1.21, bRoofY + 1.51, -1);
    addBuddhaChofah(1.21, bRoofY + 1.51, 1);

    // Golden Thai gable bargeboard trims (ปั้นลม) on front (+Z) & back (-Z)
    const lowerSlopeLen = Math.hypot(1.85, 1.08) + 0.14;
    const lowerSlopeAngle = Math.atan2(1.08, 1.85);
    const lowerBargeGeo = trackGeo(new THREE.BoxGeometry(lowerSlopeLen, 0.09, 0.08));

    const upperSlopeLen = Math.hypot(1.175, 0.85) + 0.12;
    const upperSlopeAngle = Math.atan2(0.85, 1.175);
    const upperBargeGeo = trackGeo(new THREE.BoxGeometry(upperSlopeLen, 0.08, 0.08));

    [-1, 1].forEach((sideZ) => {
      const lLeft = new THREE.Mesh(lowerBargeGeo, matBuddhaGold);
      lLeft.position.set(-0.925, bRoofY + 0.57, sideZ * 1.62);
      lLeft.rotation.z = lowerSlopeAngle;
      const lRight = new THREE.Mesh(lowerBargeGeo, matBuddhaGold);
      lRight.position.set(0.925, bRoofY + 0.57, sideZ * 1.62);
      lRight.rotation.z = -lowerSlopeAngle;

      const uLeft = new THREE.Mesh(upperBargeGeo, matBuddhaGold);
      uLeft.position.set(-0.5875, bRoofY + 0.62 + 0.455, sideZ * 1.22);
      uLeft.rotation.z = upperSlopeAngle;
      const uRight = new THREE.Mesh(upperBargeGeo, matBuddhaGold);
      uRight.position.set(0.5875, bRoofY + 0.62 + 0.455, sideZ * 1.22);
      uRight.rotation.z = -upperSlopeAngle;

      buddhaRoofGroup.add(lLeft, lRight, uLeft, uRight);
    });

    buddhaRoofGroup.add(bLowerRoof, bUpperRoof, bLowerRidge, bUpperRidge);
    buddhaRoofGroup.position.set(4.0, 1.2, 0);
    shrineGroup.add(buddhaRoofGroup);

    shrineGroup.position.set(-2.2, 0, 13.5);
    campusGroup.add(shrineGroup);
    tagClickable(shrineGroup, 'shrine-plaza', clickableObjects);

    // Warm night accent light illuminating Phra Witsanukam & Golden Buddha
    const shrineNightLight = new THREE.PointLight(0xffcb6b, 0, 22, 1.5);
    shrineNightLight.position.set(-2.2, 3.8, 16.5);
    campusGroup.add(shrineNightLight);
    nightLights.push(shrineNightLight);
  }

  // ซุ้มที่นั่งพักผ่อน 5 ซุ้มในระนาบเดียวกัน (ด้านหลังลานพระวิษณุกรรม)
  {
    const gazebosGroup = new THREE.Group();
    const gPadGeo = trackGeo(new THREE.BoxGeometry(1.85, 0.16, 1.65));
    const gPostGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6));
    const gTableTopGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.09, 0.65));
    const gTableLegGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.58, 0.5));
    const gBenchGeo = trackGeo(new THREE.BoxGeometry(0.98, 0.08, 0.28));
    const gBenchLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.34, 0.24));
    const gRoofGeo = createHippedRoof(2.1, 0.8, 1.9, matRoofTerracotta);
    const gEaveGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.11, 1.7));
    const gBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(gBulbMat);
    const gBulbGeo = trackGeo(new THREE.SphereGeometry(0.12, 8, 8));

    const gazeboZs = [9.25, 11.35, 13.45, 15.55, 17.65];
    gazeboZs.forEach((gzPos) => {
      const gz = new THREE.Group();
      const pad = new THREE.Mesh(gPadGeo, matCourtyard);
      pad.position.y = 0.08;
      pad.receiveShadow = true;

      // 4 corner posts
      [
        [-0.76, -0.66],
        [0.76, -0.66],
        [-0.76, 0.66],
        [0.76, 0.66],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(gPostGeo, matWallCream);
        post.position.set(px, 1.1, pz);
        post.castShadow = true;
        gz.add(post);
      });

      // Wooden table & two benches inside
      const tTop = new THREE.Mesh(gTableTopGeo, matWood);
      tTop.position.set(0, 0.72, 0);
      tTop.castShadow = true;
      [-0.32, 0.32].forEach((lx) => {
        const tLeg = new THREE.Mesh(gTableLegGeo, matDarkSteel);
        tLeg.position.set(lx, 0.41, 0);
        gz.add(tLeg);
      });

      [-0.48, 0.48].forEach((bz) => {
        const bench = new THREE.Mesh(gBenchGeo, matWood);
        bench.position.set(0, 0.46, bz);
        bench.castShadow = true;
        [-0.32, 0.32].forEach((lx) => {
          const bLeg = new THREE.Mesh(gBenchLegGeo, matDarkSteel);
          bLeg.position.set(lx, 0.3, bz);
          gz.add(bLeg);
        });
        gz.add(bench);
      });

      // Roof eave, hipped roof & warm ceiling bulb
      const eave = new THREE.Mesh(gEaveGeo, matWhitePaint);
      eave.position.y = 2.06;
      const roof = gRoofGeo.clone();
      roof.position.y = 2.12;
      const bulb = new THREE.Mesh(gBulbGeo, gBulbMat);
      bulb.position.y = 1.94;

      gz.add(pad, tTop, eave, roof, bulb);
      gz.rotation.y = Math.PI / 2;
      gz.position.set(6.7, 0, gzPos);
      gazebosGroup.add(gz);
    });

    campusGroup.add(gazebosGroup);
    tagClickable(gazebosGroup, 'seating-pavilions', clickableObjects);

    const pavLight = new THREE.PointLight(0xffb84d, 0, 20, 1.6);
    pavLight.position.set(6.7, 2.8, 13.45);
    campusGroup.add(pavLight);
    nightLights.push(pavLight);
  }

  // ซุ้มขายของ 6 ซุ้ม (รูปตัว L บริเวณสนามหญ้าหน้าอาคารสุพรรณิการ์ และสหกรณ์)
  {
    const vendorGroup = new THREE.Group();

    // L-shaped concrete courtyard walkway under & in front of the 6 booths
    const eastApron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 0.14, 9.6)),
      matCourtyard,
    );
    eastApron.position.set(-1.6, 0.07, 26.4);
    eastApron.receiveShadow = true;

    const southApron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6, 0.14, 3.4)),
      matCourtyard,
    );
    southApron.position.set(-5.0, 0.07, 29.8);
    southApron.receiveShadow = true;
    vendorGroup.add(eastApron, southApron);

    const boothLowerGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.96, 1.75));
    const boothBackGeo = trackGeo(new THREE.BoxGeometry(2.2, 1.48, 0.14));
    const boothSideWallGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.48, 1.62));
    const boothCounterGeo = trackGeo(new THREE.BoxGeometry(2.34, 0.09, 0.56));
    const boothFrontAccentGeo = trackGeo(new THREE.BoxGeometry(2.04, 0.72, 0.06));
    const boothPostGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.5, 0.11));
    const boothAwningGeo = trackGeo(new THREE.BoxGeometry(2.44, 0.09, 0.95));
    const boothSignBackGeo = trackGeo(new THREE.BoxGeometry(2.18, 0.48, 0.08));
    const boothSignFaceGeo = trackGeo(new THREE.PlaneGeometry(2.10, 0.42));
    const boothSignBracketGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.46, 0.06));
    const displayCaseGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.32, 0.32));
    const cupGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.048, 0.16, 8));
    const stoolTopGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 10));
    const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 0.46, 8));
    const vBulbGeo = trackGeo(new THREE.SphereGeometry(0.1, 8, 8));

    const vBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(vBulbMat);

    const glassCaseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.15,
        metalness: 0.1,
        transparent: true,
        opacity: 0.65,
      }),
    );

    const boothAccentColors = [0x0284c7, 0xea580c, 0xdc2626, 0x059669, 0xd97706, 0x7c3aed];
    const boothSpecs = [
      // East side (along Suphannikar west end, facing West -X)
      { x: -0.95, z: 22.8, rotY: -Math.PI / 2 },
      { x: -0.95, z: 25.4, rotY: -Math.PI / 2 },
      { x: -0.95, z: 28.0, rotY: -Math.PI / 2 },
      // South side (along Co-op north side, facing North -Z)
      { x: -3.0, z: 30.35, rotY: Math.PI },
      { x: -5.6, z: 30.35, rotY: Math.PI },
      { x: -8.2, z: 30.35, rotY: Math.PI },
    ];

    boothSpecs.forEach((spec, idx) => {
      const stall = new THREE.Group();
      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: boothAccentColors[idx % boothAccentColors.length],
          roughness: 0.55,
          metalness: 0.05,
        }),
      );

      // Base kiosk cabinet & walls
      const lower = new THREE.Mesh(boothLowerGeo, matWallCream);
      lower.position.set(0, 0.14 + 0.48, 0);
      lower.castShadow = true;
      lower.receiveShadow = true;

      const frontAccent = new THREE.Mesh(boothFrontAccentGeo, accentMat);
      frontAccent.position.set(0, 0.58, 0.88);

      const backWall = new THREE.Mesh(boothBackGeo, matWallWhite);
      backWall.position.set(0, 1.1 + 0.74, -0.8);
      backWall.castShadow = true;

      [-1.04, 1.04].forEach((sx) => {
        const sideWall = new THREE.Mesh(boothSideWallGeo, matWallCream);
        sideWall.position.set(sx, 1.1 + 0.74, -0.06);
        sideWall.castShadow = true;
        const post = new THREE.Mesh(boothPostGeo, matWhitePaint);
        post.position.set(sx, 1.1 + 0.75, 0.82);
        post.castShadow = true;
        stall.add(sideWall, post);
      });

      // Serving counter ledge & display items
      const counter = new THREE.Mesh(boothCounterGeo, matWood);
      counter.position.set(0, 1.12, 0.96);
      counter.castShadow = true;

      const glassBox = new THREE.Mesh(displayCaseGeo, glassCaseMat);
      glassBox.position.set(-0.55, 1.33, 0.96);
      const cup1 = new THREE.Mesh(cupGeo, accentMat);
      cup1.position.set(0.35, 1.25, 0.98);
      const cup2 = new THREE.Mesh(cupGeo, matGold);
      cup2.position.set(0.58, 1.25, 0.95);

      if (idx === 0) {
        // Special toast grill & toast slices for ร้านวราง ปังปิ้ง
        const toastGrill = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.26)),
          matDarkSteel,
        );
        toastGrill.position.set(-0.06, 1.23, 0.96);
        const toastMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }),
        );
        const toastSlice1 = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.04)),
          toastMat,
        );
        toastSlice1.position.set(-0.12, 1.32, 0.96);
        const toastSlice2 = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.04)),
          toastMat,
        );
        toastSlice2.position.set(0.0, 1.32, 0.96);
        stall.add(toastGrill, toastSlice1, toastSlice2);
      }

      // Sloped awning + pitched gable roof
      const awning = new THREE.Mesh(boothAwningGeo, accentMat);
      awning.position.set(0, 2.15, 1.22);
      awning.rotation.x = 0.28;
      awning.castShadow = true;

      const roof = createGableRoof(2.55, 0.68, 2.15, accentMat);
      trackGeo(roof.geometry);
      roof.position.set(0, 2.55, 0);

      // Header beam between front posts under gable
      const headerBeam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.28, 0.2, 0.12)),
        matWallCream,
      );
      headerBeam.position.set(0, 2.45, 0.82);

      // Thai stall signboard mounted prominently at the FRONT edge of the awning (ด้านหน้าสุด ไม่โดนหลังคาบัง)
      const signGroup = new THREE.Group();
      signGroup.position.set(0, 2.22, 1.68);
      signGroup.rotation.x = -0.06;

      const signBack = new THREE.Mesh(boothSignBackGeo, matDarkSteel);
      signBack.castShadow = true;

      const stallSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.vendorSigns[idx % textures.vendorSigns.length],
          roughness: 0.4,
          metalness: 0.05,
          emissive: new THREE.Color(0x1e293b),
          emissiveMap: textures.vendorSigns[idx % textures.vendorSigns.length],
          emissiveIntensity: 0,
        }),
      );
      signGlowMaterials.push(stallSignMat);
      const signFace = new THREE.Mesh(boothSignFaceGeo, stallSignMat);
      signFace.position.set(0, 0, 0.045);

      // Steel mounting brackets behind sign
      [-0.92, 0.92].forEach((bx) => {
        const bracket = new THREE.Mesh(boothSignBracketGeo, matDarkSteel);
        bracket.position.set(bx, -0.06, -0.04);
        signGroup.add(bracket);
      });

      signGroup.add(signBack, signFace);

      // Under-awning light bulb
      const bulb = new THREE.Mesh(vBulbGeo, vBulbMat);
      bulb.position.set(0, 2.04, 1.12);

      // 2 customer stools in front of counter
      [-0.5, 0.5].forEach((stx) => {
        const sLeg = new THREE.Mesh(stoolLegGeo, matDarkSteel);
        sLeg.position.set(stx, 0.37, 1.46);
        const sTop = new THREE.Mesh(stoolTopGeo, matWood);
        sTop.position.set(stx, 0.62, 1.46);
        sTop.castShadow = true;
        stall.add(sLeg, sTop);
      });

      stall.add(
        lower,
        frontAccent,
        backWall,
        counter,
        glassBox,
        cup1,
        cup2,
        awning,
        roof,
        headerBeam,
        signGroup,
        bulb,
      );
      stall.position.set(spec.x, 0, spec.z);
      stall.rotation.y = spec.rotY;
      vendorGroup.add(stall);
    });

    campusGroup.add(vendorGroup);
    tagClickable(vendorGroup, 'vendor-booths', clickableObjects);

    [
      [-1.8, 25.4],
      [-5.6, 29.6],
    ].forEach(([lx, lz]) => {
      const vLight = new THREE.PointLight(0xffb84d, 0, 18, 1.6);
      vLight.position.set(lx, 3.1, lz);
      campusGroup.add(vLight);
      nightLights.push(vLight);
    });
  }

  // สนามบาสเกตบอล (Basketball Court behind Shrine Plaza road loop, beside Parichat Building)
  {
    const bballGroup = new THREE.Group();
    const apronW = 7.4;
    const apronD = 13.6;
    const courtW = 6.2;
    const courtD = 12.2;

    const bApron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(apronW, 0.16, apronD)),
      matSidewalk,
    );
    bApron.position.y = 0.08;
    bApron.receiveShadow = true;

    const matCourtBlue = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.72 }),
    );
    const matCourtOrange = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72 }),
    );

    const bSurface = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(courtW, courtD)), matCourtBlue);
    bSurface.rotation.x = -Math.PI / 2;
    bSurface.position.y = 0.175;
    bSurface.receiveShadow = true;

    // Painted key lanes & center circle in warm orange
    const keyGeo = trackGeo(new THREE.PlaneGeometry(2.3, 2.5));
    const keyN = new THREE.Mesh(keyGeo, matCourtOrange);
    keyN.rotation.x = -Math.PI / 2;
    keyN.position.set(0, 0.185, -courtD / 2 + 1.25);
    const keyS = keyN.clone();
    keyS.position.set(0, 0.185, courtD / 2 - 1.25);

    const centerDisc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.05, 16)),
      matCourtOrange,
    );
    centerDisc.rotation.x = -Math.PI / 2;
    centerDisc.position.y = 0.185;

    // Crisp white court lines
    const bLineH = trackGeo(new THREE.BoxGeometry(courtW, 0.02, 0.1));
    const bLineV = trackGeo(new THREE.BoxGeometry(0.1, 0.02, courtD));
    const lineN = new THREE.Mesh(bLineH, matWhitePaint);
    lineN.position.set(0, 0.19, -courtD / 2);
    const lineS = lineN.clone();
    lineS.position.set(0, 0.19, courtD / 2);
    const lineMid = lineN.clone();
    lineMid.position.set(0, 0.19, 0);
    const lineW = new THREE.Mesh(bLineV, matWhitePaint);
    lineW.position.set(-courtW / 2, 0.19, 0);
    const lineE = lineW.clone();
    lineE.position.set(courtW / 2, 0.19, 0);

    const centerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.0, 1.1, 20)),
      matWhitePaint,
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.195;

    bballGroup.add(
      bApron,
      bSurface,
      keyN,
      keyS,
      centerDisc,
      lineN,
      lineS,
      lineMid,
      lineW,
      lineE,
      centerRing,
    );

    // Basketball hoops at both baselines (North & South ends)
    const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 2.95, 8));
    const armGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.85));
    const boardGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.95, 0.08));
    const shooterGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.42, 0.09));
    const rimGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.035, 6, 12));
    const netGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.13, 0.34, 8, 1, true));

    [-1, 1].forEach((dir) => {
      const hoop = new THREE.Group();
      const post = new THREE.Mesh(poleGeo, matDarkSteel);
      post.position.set(0, 1.55, 0);
      post.castShadow = true;
      const arm = new THREE.Mesh(armGeo, matDarkSteel);
      arm.position.set(0, 2.88, -dir * 0.42);
      const board = new THREE.Mesh(boardGeo, matWhitePaint);
      board.position.set(0, 2.95, -dir * 0.82);
      board.castShadow = true;
      const shooter = new THREE.Mesh(shooterGeo, rimMat);
      shooter.position.set(0, 2.86, -dir * 0.83);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 2.7, -dir * 1.08);
      const net = new THREE.Mesh(netGeo, matWhitePaint);
      net.position.set(0, 2.52, -dir * 1.08);

      hoop.add(post, arm, board, shooter, rim, net);
      hoop.position.set(0, 0, dir * (courtD / 2 + 0.32));
      bballGroup.add(hoop);
    });

    bballGroup.position.set(15.1, 0, 13.5);
    campusGroup.add(bballGroup);
    tagClickable(bballGroup, 'basketball-court', clickableObjects);

    const bballLight = new THREE.PointLight(0xffb84d, 0, 24, 1.5);
    bballLight.position.set(15.1, 5.2, 13.5);
    campusGroup.add(bballLight);
    nightLights.push(bballLight);
  }

  // อาคารราชพฤกษ์ (Ratchaphruek)
  {
    const ratchaBuilding = createAcademicBuilding({
      id: 'ratchaphruek-building',
      w: 23,
      h: 5.8,
      d: 6.4,
      x: 4,
      z: 2,
      wallMat: matWallCream,
      roofMat: matRoofTerracotta,
      roofStyle: 'hip',
      floors: 3,
      skipFrontWindows: { floor: 2, minX: -5.6, maxX: 5.6 },
      skipBackWindows: { floor: 2, minX: -5.6, maxX: 5.6 },
    });
    attachBuildingSignboard(ratchaBuilding, 'ratchaphruek-building', textures.ratchaphruekSign, {
      width: 10.2,
      height: 1.56,
      y: 5.2,
      depth: 6.4,
      sides: ['front', 'back'],
    });
  }

  // อาคารปาริชาติ (Parichat - vertical N-S)
  {
    const pariBuilding = createAcademicBuilding({
      id: 'parichat-building',
      w: 20,
      h: 5.8,
      d: 6.4,
      x: 23,
      z: 8,
      wallMat: matWallCream,
      roofMat: matRoofCoralRed,
      roofStyle: 'hip',
      floors: 3,
      rotY: Math.PI / 2,
      skipFrontWindows: { floor: 2, minX: -5.0, maxX: 5.0 },
      skipBackWindows: { floor: 2, minX: -5.0, maxX: 5.0 },
    });
    attachBuildingSignboard(pariBuilding, 'parichat-building', textures.parichatSign, {
      width: 9.1,
      height: 1.54,
      y: 5.2,
      depth: 6.4,
      sides: ['front', 'back'],
    });
  }

  // โรงอาหาร · ห้องสมุด · หอประชุมปัญญานันทะ (Canteen 4-story right building)
  {
    const canteen = createAcademicBuilding({
      id: 'canteen-library',
      w: 24,
      h: 9.2,
      d: 10.5,
      x: 46,
      z: 8,
      wallMat: matWallLightGrey,
      roofMat: matRoofSkyMetal,
      roofStyle: 'hip',
      floors: 4,
      winMat: matWindowCool,
      skipFrontWindows: { floor: 3, minX: -7.0, maxX: 7.0 },
      skipBackWindows: { floor: 3, minX: -7.0, maxX: 7.0 },
    });
    attachBuildingSignboard(canteen, 'canteen-library', textures.canteenSign, {
      width: 12.6,
      height: 1.94,
      y: 8.42,
      depth: 10.5,
      sides: ['front', 'back'],
    });
    // Cute colorful outdoor canteen umbrella tables on south patio
    const tableColors = [0xf97316, 0x0ea5e9, 0x10b981, 0xf59e0b];
    tableColors.forEach((col, i) => {
      const umb = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.1, 0.6, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })),
      );
      umb.position.set(-7 + i * 4.5, 1.9, 6.8);
      umb.castShadow = true;
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6)), matSteel);
      pole.position.set(-7 + i * 4.5, 0.9, 6.8);
      canteen.add(umb, pole);
    });
  }

  // Small Restrooms below Canteen & near North Road
  createAcademicBuilding({
    id: 'canteen-library',
    w: 7,
    h: 2.8,
    d: 4.5,
    x: 46,
    z: 21,
    wallMat: matWallWhite,
    roofMat: matRoofTerracotta,
    roofStyle: 'hip',
    floors: 1,
  });
  createAcademicBuilding({
    id: 'civil-architecture-hall',
    w: 8,
    h: 2.8,
    d: 4.5,
    x: -6,
    z: -40,
    wallMat: matWallWhite,
    roofMat: matRoofCoralRed,
    roofStyle: 'hip',
    floors: 1,
  });

  // อาคารช่างกล / ช่างเชื่อม / ช่างยนต์ (Huge 3-bay light-blue industrial hall)
  {
    const workshop = new THREE.Group();
    const w = 50;
    const h = 5.6;
    const d = 13.5;
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.8, 0.3, d + 0.8)), matSidewalk);
    plinth.position.y = 0.15;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), matWallLightGrey);
    body.position.y = 0.3 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    // 3 Corrugated gable bays side-by-side + 3 front roof bay signboards
    const bayW = w / 3;
    const baySignFrameGeo = trackGeo(new THREE.BoxGeometry(9.16, 1.56, 0.16));
    const baySignFaceGeo = trackGeo(new THREE.PlaneGeometry(8.96, 1.42));
    for (let b = -1; b <= 1; b++) {
      const bayRoof = createGableRoof(bayW + 0.4, 2.3, d + 0.9, matRoofSkyMetal);
      trackGeo(bayRoof.geometry);
      bayRoof.position.set(b * bayW, 0.3 + h, 0);
      workshop.add(bayRoof);

      // Large roll-up industrial bay door on front
      const door = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(5.5, 3.4, 0.18)),
        matRoofSlateBlue,
      );
      door.position.set(b * bayW, 2.0, d / 2 + 0.05);
      workshop.add(door);

      // Front roof bay signboard (Left: ช่างกลโรงงาน, Center: ช่างเชื่อมโลหะ, Right: ช่างยนต์ - ยานยนต์ไฟฟ้า)
      const bayTex = textures.workshopBaySigns[b + 1];
      const baySignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: bayTex,
          roughness: 0.4,
          metalness: 0.08,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: bayTex,
          emissiveIntensity: 0,
        }),
      );
      signGlowMaterials.push(baySignMat);

      const signFrame = new THREE.Mesh(baySignFrameGeo, matDarkSteel);
      signFrame.position.set(b * bayW, 6.18, d / 2 + 0.52);
      const signFace = new THREE.Mesh(baySignFaceGeo, baySignMat);
      signFace.position.set(b * bayW, 6.18, d / 2 + 0.61);
      workshop.add(signFrame, signFace);
    }

    // Clerestory windows
    const winStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 2, 0.9, 0.12)), matWindowCool);
    winStrip.position.set(0, 4.9, d / 2 + 0.04);
    const winStripB = winStrip.clone();
    winStripB.position.z = -d / 2 - 0.04;

    workshop.add(plinth, body, winStrip, winStripB);
    workshop.position.set(15.5, 0, -13);
    campusGroup.add(workshop);
    addContactShadow(w, d, 15.5, -13);
    tagClickable(workshop, 'mechanical-auto-hall', clickableObjects);
  }

  // แผนกวิชาช่างก่อสร้าง โยธา และสถาปัตยกรรม (ขยายใหญ่และขยับชิดติดอาคารคอมพิวเตอร์ - อิเล็กฯ)
  {
    const civilHall = createAcademicBuilding({
      id: 'civil-architecture-hall',
      w: 45.2,
      h: 6.2,
      d: 14.2,
      x: 24.3,
      z: -32.8,
      wallMat: matWallLightGrey,
      roofMat: matRoofSkyMetal,
      roofStyle: 'gable',
      floors: 2,
      winMat: matWindowCool,
      skipFrontWindows: { floor: 1, minX: -7.2, maxX: 7.2 },
      skipBackWindows: { floor: 1, minX: -7.2, maxX: 7.2 },
    });
    attachBuildingSignboard(civilHall, 'civil-architecture-hall', textures.civilArchitectureSign, {
      width: 12.6,
      height: 1.92,
      y: 5.02,
      depth: 14.2,
      sides: ['front', 'back'],
    });
  }
  createAcademicBuilding({
    id: 'civil-architecture-hall',
    w: 12.8,
    h: 5.2,
    d: 11.6,
    x: -4.2,
    z: -32.2,
    wallMat: matWallCream,
    roofMat: matRoofSkyMetal,
    roofStyle: 'flat-slant',
    floors: 2,
  });

  // อาคารเทคโนโลยีคอมพิวเตอร์ · อิเล็กทรอนิกส์ · เมคคาทรอนิกส์ (ทางเข้าและบันไดขึ้นอาคารอยู่ด้านข้างฝั่งโดมสูง)
  {
    const compGroup = createAcademicBuilding({
      id: 'computer-electronics',
      w: 28,
      h: 10.2,
      d: 10.5,
      x: 53,
      z: -26.0,
      wallMat: matWallWhite,
      roofMat: matRoofSlateBlue,
      roofStyle: 'flat-slant',
      floors: 4,
      winMat: matWindowCool,
      rotY: Math.PI / 2,
      skipFrontWindows: { floor: 3, minX: -7.0, maxX: 7.0 },
      skipBackWindows: { floor: 3, minX: -7.0, maxX: 7.0 },
    });
    attachBuildingSignboard(compGroup, 'computer-electronics', textures.computerElectronicsSign, {
      width: 12.4,
      height: 2.1,
      y: 9.28,
      depth: 10.5,
      sides: ['front', 'back'],
    });

    // Side entrance & exterior stairwell tower on the South end (x_local = -14.0, facing Tall Dome)
    // Note: rotY = +PI/2 maps local -X to world +Z (South toward Tall Dome)
    const stairTower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.0, 10.6, 4.4)),
      matWallLightGrey,
    );
    stairTower.position.set(-15.5, 5.3, -2.0);
    stairTower.castShadow = true;
    stairTower.receiveShadow = true;

    const stairRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 0.42, 4.8)),
      matRoofSlateBlue,
    );
    stairRoof.position.set(-15.5, 10.75, -2.0);
    stairRoof.castShadow = true;

    // Vertical stairwell landing glass bands on all 4 floors (South Dome side + West campus side)
    for (let sf = 0; sf < 4; sf++) {
      const sy = 1.65 + sf * 2.45;
      const stairWinS = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 1.45, 2.2)),
        matWindowCool,
      );
      stairWinS.position.set(-17.02, sy, -2.0);
      const stairWinW = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 1.45, 0.14)),
        matWindowCool,
      );
      stairWinW.position.set(-15.5, sy, -4.22);
      compGroup.add(stairWinS, stairWinW);
    }

    // Covered entrance canopy, glass double doors & steps on the South Dome-side end
    const sideDoorFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 2.75, 3.2)),
      matSteel,
    );
    sideDoorFrame.position.set(-14.04, 1.72, 2.2);
    const sideGlassDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 2.45, 2.75)),
      matWindowCool,
    );
    sideGlassDoor.position.set(-14.06, 1.6, 2.2);

    const sideCanopy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.4, 0.28, 4.2)),
      matRoofSlateBlue,
    );
    sideCanopy.position.set(-15.2, 3.25, 2.2);
    sideCanopy.castShadow = true;

    const sideColGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.14, 2.9, 8));
    const sideColL = new THREE.Mesh(sideColGeo, matWhitePaint);
    sideColL.position.set(-16.15, 1.75, 0.45);
    const sideColR = new THREE.Mesh(sideColGeo, matWhitePaint);
    sideColR.position.set(-16.15, 1.75, 3.95);

    const sideSteps = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.34, 4.4)),
      matCourtyard,
    );
    sideSteps.position.set(-15.3, 0.17, 2.2);
    sideSteps.receiveShadow = true;

    // Paved walkway connecting Dome-side entrance directly to Tall Dome apron
    const domeLinkWalk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.4, 0.14, 5.4)),
      matCourtyard,
    );
    domeLinkWalk.position.set(-16.0, 0.07, 1.8);
    domeLinkWalk.receiveShadow = true;

    compGroup.add(
      stairTower,
      stairRoof,
      sideDoorFrame,
      sideGlassDoor,
      sideCanopy,
      sideColL,
      sideColR,
      sideSteps,
      domeLinkWalk,
    );
    tagClickable(compGroup, 'computer-electronics', clickableObjects);
  }

  // โดมสูง (Tall Covered Dome between Computer Tower, Canteen, and Workshops)
  {
    const tallDome = new THREE.Group();
    const domeW = 15.6;
    const domeD = 10.2;
    const colH = 7.4;

    // Concrete base apron & sports court
    const dFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(domeW, 0.28, domeD)),
      matCourtyard,
    );
    dFloor.position.y = 0.14;
    dFloor.receiveShadow = true;

    const dCourt = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(domeW - 2.4, domeD - 2.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.72 })),
    );
    dCourt.rotation.x = -Math.PI / 2;
    dCourt.position.y = 0.29;
    dCourt.receiveShadow = true;

    // Crisp white court boundary lines
    const lineBorder = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(domeW - 2.6, 0.02, 0.14)),
      matWhitePaint,
    );
    const lineN = lineBorder.clone();
    lineN.position.set(0, 0.3, -(domeD - 2.8) / 2);
    const lineS = lineBorder.clone();
    lineS.position.set(0, 0.3, (domeD - 2.8) / 2);
    const lineMid = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.02, domeD - 2.7)),
      matWhitePaint,
    );
    lineMid.position.set(0, 0.3, 0);
    tallDome.add(dFloor, dCourt, lineN, lineS, lineMid);

    // Tall steel columns with concrete pedestals (4 bays)
    const pedGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.75, 0.68));
    const tColGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.26, colH, 8));
    for (let cx = -6.6; cx <= 6.6; cx += 4.4) {
      for (const cz of [-4.45, 4.45]) {
        const ped = new THREE.Mesh(pedGeo, matWallLightGrey);
        ped.position.set(cx, 0.55, cz);
        ped.castShadow = true;
        const col = new THREE.Mesh(tColGeo, matSteel);
        col.position.set(cx, colH / 2 + 0.2, cz);
        col.castShadow = true;
        tallDome.add(ped, col);
      }
    }

    // Solid extruded tall barrel-vault arched roof
    const archSpan = 5.6; // half-depth (11.2m overhang)
    const archPeak = 3.5; // total apex ~ 11.1m high!
    const roofThick = 0.42;
    const segs = 12;
    const tArchShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak;
      if (i === 0) tArchShape.moveTo(x2d, y2d);
      else tArchShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - roofThick;
      tArchShape.lineTo(x2d, y2d);
    }
    tArchShape.closePath();

    const tRoofGeo = trackGeo(
      new THREE.ExtrudeGeometry(tArchShape, {
        depth: domeW + 0.8,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 1,
      }),
    );
    tRoofGeo.translate(0, 0, -(domeW + 0.8) / 2);
    tRoofGeo.rotateY(Math.PI / 2);
    tRoofGeo.computeVertexNormals();

    const tRoof = new THREE.Mesh(tRoofGeo, matRoofTerracotta);
    tRoof.position.y = colH + 0.15;
    tRoof.castShadow = true;
    tRoof.receiveShadow = true;

    // Eave fascia beams & end-gable panels
    const tEaveGeo = trackGeo(new THREE.BoxGeometry(domeW + 0.8, 0.36, 0.32));
    const tEaveF = new THREE.Mesh(tEaveGeo, matWhitePaint);
    tEaveF.position.set(0, colH + 0.02, 4.95);
    const tEaveB = tEaveF.clone();
    tEaveB.position.set(0, colH + 0.02, -4.95);
    tallDome.add(tEaveF, tEaveB);

    const tEndShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak;
      if (i === 0) tEndShape.moveTo(x2d, y2d);
      else tEndShape.lineTo(x2d, y2d);
    }
    tEndShape.closePath();
    const tEndGeo = trackGeo(
      new THREE.ExtrudeGeometry(tEndShape, { depth: 0.24, bevelEnabled: false }),
    );
    tEndGeo.rotateY(Math.PI / 2);
    const tEndL = new THREE.Mesh(tEndGeo, matWallCream);
    tEndL.position.set(-domeW / 2 - 0.15, colH, 0);
    const tEndR = new THREE.Mesh(tEndGeo, matWallCream);
    tEndR.position.set(domeW / 2 - 0.09, colH, 0);

    // Transverse steel ribs + under-dome night lamps
    const tRibShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak + 0.12;
      if (i === 0) tRibShape.moveTo(x2d, y2d);
      else tRibShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archSpan + t * archSpan * 2;
      const y2d = Math.sin(t * Math.PI) * archPeak - 0.1;
      tRibShape.lineTo(x2d, y2d);
    }
    tRibShape.closePath();
    const tRibGeo = trackGeo(
      new THREE.ExtrudeGeometry(tRibShape, { depth: 0.28, bevelEnabled: false }),
    );
    tRibGeo.rotateY(Math.PI / 2);
    for (let rx = -6.6; rx <= 6.6; rx += 4.4) {
      const rib = new THREE.Mesh(tRibGeo, matWhitePaint);
      rib.position.set(rx - 0.14, colH + 0.15, 0);
      tallDome.add(rib);
    }

    const domeBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(domeBulbMat);
    [-3.5, 3.5].forEach((lx) => {
      const fixture = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 8)), domeBulbMat);
      fixture.position.set(lx, colH + 2.5, 0);
      tallDome.add(fixture);
    });

    tallDome.add(tRoof, tEndL, tEndR);
    tallDome.position.set(54.0, 0, -3.8);
    campusGroup.add(tallDome);
    addContactShadow(domeW, domeD, 54.0, -3.8);
    tagClickable(tallDome, 'tall-dome', clickableObjects);

    const tallDomeLight = new THREE.PointLight(0xffb84d, 0, 26, 1.5);
    tallDomeLight.position.set(54.0, colH + 1.5, -3.8);
    campusGroup.add(tallDomeLight);
    nightLights.push(tallDomeLight);
  }

  // =========================================================
  // 8. COVERED WALKWAY (ทางเดินโคฟเวอเวย์ ด้านซ้ายถนนหลัก)
  // =========================================================
  {
    const walkwayGroup = new THREE.Group();
    const walkLen = 35.0; // Spans z = 9.3 (Dome) to z = 44.3 (Main Entrance Gate)
    const walkW = 2.6;

    // 1. Concrete walkway slab
    const slab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(walkW, 0.18, walkLen)),
      matSidewalk,
    );
    slab.position.y = 0.09;
    slab.receiveShadow = true;
    slab.castShadow = true;
    walkwayGroup.add(slab);

    // 2. Curved cantilevered arch roof (cream-silver canopy + signature royal-blue trim)
    const matCanopySilver = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.42 }),
    );
    const matCanopyBlueTrim = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.25 }),
    );

    const archW = 1.65; // half-width (total 3.3m canopy)
    const archRise = 0.85;
    const roofThick = 0.13;
    const segs = 12;

    const canopyShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archW + t * archW * 2;
      const y2d = Math.sin(t * Math.PI) * archRise;
      if (i === 0) canopyShape.moveTo(x2d, y2d);
      else canopyShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archW + t * archW * 2;
      const y2d = Math.sin(t * Math.PI) * archRise - roofThick;
      canopyShape.lineTo(x2d, y2d);
    }
    canopyShape.closePath();

    const canopyGeo = trackGeo(
      new THREE.ExtrudeGeometry(canopyShape, {
        depth: walkLen + 0.6,
        bevelEnabled: false,
      }),
    );
    canopyGeo.translate(0, 0, -(walkLen + 0.6) / 2);
    canopyGeo.computeVertexNormals();
    const canopyMesh = new THREE.Mesh(canopyGeo, matCanopySilver);
    canopyMesh.position.set(0.15, 2.75, 0);
    canopyMesh.castShadow = true;
    canopyMesh.receiveShadow = true;
    walkwayGroup.add(canopyMesh);

    // Royal-blue edge fascia along both sides of the curved roof (matching photo)
    const fasciaGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.2, walkLen + 0.65));
    const fasciaL = new THREE.Mesh(fasciaGeo, matCanopyBlueTrim);
    fasciaL.position.set(0.15 - archW - 0.02, 2.68, 0);
    fasciaL.rotation.z = 0.35;
    const fasciaR = new THREE.Mesh(fasciaGeo, matCanopyBlueTrim);
    fasciaR.position.set(0.15 + archW + 0.02, 2.68, 0);
    fasciaR.rotation.z = -0.35;
    walkwayGroup.add(fasciaL, fasciaR);

    // Royal-blue curved front/back arch fascia caps
    const archTrimShape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x2d = -archW - 0.06 + t * (archW * 2 + 0.12);
      const y2d = Math.sin(t * Math.PI) * (archRise + 0.06);
      if (i === 0) archTrimShape.moveTo(x2d, y2d);
      else archTrimShape.lineTo(x2d, y2d);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const x2d = -archW - 0.06 + t * (archW * 2 + 0.12);
      const y2d = Math.sin(t * Math.PI) * (archRise + 0.06) - 0.18;
      archTrimShape.lineTo(x2d, y2d);
    }
    archTrimShape.closePath();
    const archTrimGeo = trackGeo(
      new THREE.ExtrudeGeometry(archTrimShape, { depth: 0.16, bevelEnabled: false }),
    );
    const frontCap = new THREE.Mesh(archTrimGeo, matCanopyBlueTrim);
    frontCap.position.set(0.15, 2.75, (walkLen + 0.5) / 2);
    const backCap = new THREE.Mesh(archTrimGeo, matCanopyBlueTrim);
    backCap.position.set(0.15, 2.75, -(walkLen + 0.65) / 2);
    walkwayGroup.add(frontCap, backCap);

    // 3. Double-post ladder-frame steel columns + footing pads + curved ribs (9 bays)
    const footingGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.16, 0.45));
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.68, 6));
    const rungGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.055, 0.055));
    const ribGeo = trackGeo(
      new THREE.ExtrudeGeometry(canopyShape, { depth: 0.1, bevelEnabled: false }),
    );
    ribGeo.translate(0, 0, -0.05);

    const walkBulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(walkBulbMat);
    const walkBulbGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.6));

    const bayCount = 9;
    for (let i = 0; i < bayCount; i++) {
      const bz = -walkLen / 2 + 1.0 + (i / (bayCount - 1)) * (walkLen - 2.0);
      const colX = -0.82;

      const footing = new THREE.Mesh(footingGeo, matParking);
      footing.position.set(colX, 0.24, bz);
      walkwayGroup.add(footing);

      const postOuter = new THREE.Mesh(postGeo, matSteel);
      postOuter.position.set(colX - 0.16, 1.5, bz);
      postOuter.castShadow = true;
      const postInner = new THREE.Mesh(postGeo, matSteel);
      postInner.position.set(colX + 0.16, 1.5, bz);
      postInner.castShadow = true;
      walkwayGroup.add(postOuter, postInner);

      // Horizontal ladder rungs
      [0.65, 1.2, 1.75, 2.3].forEach((ry) => {
        const rung = new THREE.Mesh(rungGeo, matSteel);
        rung.position.set(colX, ry, bz);
        walkwayGroup.add(rung);
      });

      // Steel support rib under canopy
      const rib = new THREE.Mesh(ribGeo, matSteel);
      rib.position.set(0.15, 2.66, bz);
      walkwayGroup.add(rib);

      // Under-canopy warm ceiling lights on alternating bays
      if (i % 2 === 1) {
        const bulb = new THREE.Mesh(walkBulbGeo, walkBulbMat);
        bulb.position.set(0.15, 3.35, bz);
        walkwayGroup.add(bulb);
      }
    }

    // Add 2 warm point lights along walkway for night mode
    [17, 36].forEach((wz) => {
      const wLight = new THREE.PointLight(0xffb84d, 0, 20, 1.6);
      wLight.position.set(-18.8, 3.1, wz);
      campusGroup.add(wLight);
      nightLights.push(wLight);
    });

    walkwayGroup.position.set(-19.0, 0, 26.8);
    campusGroup.add(walkwayGroup);
    addContactShadow(walkW, walkLen, -19.0, 26.8);
    tagClickable(walkwayGroup, 'covered-walkway', clickableObjects);
  }

  // =========================================================
  // 9. STREETLIGHTS (เสาไฟถนน) & NIGHT ILLUMINATION
  // =========================================================
  const lampPostCoords: { x: number; z: number; rotY: number; hasPointLight?: boolean }[] = [
    // Front main road
    { x: -45, z: 48.8, rotY: 0 },
    { x: -25, z: 48.8, rotY: 0, hasPointLight: true },
    { x: -14, z: 44.5, rotY: Math.PI / 2, hasPointLight: true }, // Gate illumination
    { x: -2, z: 48.8, rotY: 0 },
    { x: 18, z: 48.8, rotY: 0, hasPointLight: true }, // Norah Ville front
    { x: 42, z: 48.8, rotY: 0 },
    // Central Avenue (placed on east side where walkway is on west side)
    { x: -10.2, z: 32, rotY: -Math.PI / 2 },
    { x: -10.2, z: 16, rotY: -Math.PI / 2, hasPointLight: true },
    { x: -30.5, z: -7.4, rotY: 0, hasPointLight: true }, // Flagpole between Dome & Teptaro
    { x: -10.2, z: 2, rotY: -Math.PI / 2, hasPointLight: true }, // Ratchaphruek & Shrine
    { x: -10.2, z: -14, rotY: -Math.PI / 2 },
    { x: -10.2, z: -30, rotY: -Math.PI / 2, hasPointLight: true }, // Workshops
    // Campus Zones
    { x: -41, z: 10.5, rotY: 0, hasPointLight: true }, // Football Field & Admin
    { x: -2.2, z: 13.5, rotY: 0, hasPointLight: true }, // Shrine Plaza
    { x: 35, z: 12, rotY: 0, hasPointLight: true }, // Canteen & Parichat
    { x: 42, z: -22, rotY: 0, hasPointLight: true }, // Computer Tower & Workshops
    { x: -41.5, z: -33.2, rotY: 0, hasPointLight: true }, // Electrical & Food road
  ];

  lampPostCoords.forEach((lp) => {
    const lg = new THREE.Group();
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 6)), matDarkSteel);
    pole.position.y = 2.2;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 1.1)), matDarkSteel);
    arm.position.set(0, 4.35, 0.45);
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3c4,
        roughness: 0.3,
        emissive: new THREE.Color(0xffbe42),
        emissiveIntensity: 0,
      }),
    );
    lampBulbMaterials.push(bulbMat);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), bulbMat);
    bulb.position.set(0, 4.2, 0.95);

    lg.add(pole, arm, bulb);
    lg.position.set(lp.x, 0, lp.z);
    lg.rotation.y = lp.rotY;
    campusGroup.add(lg);

    if (lp.hasPointLight) {
      const pLight = new THREE.PointLight(0xffb84d, 0, 28, 1.5);
      pLight.position.set(lp.x, 4.8, lp.z);
      campusGroup.add(pLight);
      nightLights.push(pLight);
    }
  });

  // =========================================================
  // 10. ANIMATED LOW-POLY CARS ON FRONT ROAD
  // =========================================================
  const carColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xffffff];
  for (let i = 0; i < 5; i++) {
    const cg = new THREE.Group();
    const cMat = trackMat(
      new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.35, metalness: 0.25 }),
    );
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.8, 1.35)), cMat);
    body.position.y = 0.52;
    body.castShadow = true;
    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.65, 1.15)), matWhitePaint);
    cabin.position.set(-0.1, 1.15, 0);
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8));
    wheelGeo.rotateX(Math.PI / 2);
    [
      [-0.75, 0.28, 0.65],
      [0.75, 0.28, 0.65],
      [-0.75, 0.28, -0.65],
      [0.75, 0.28, -0.65],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, matDarkSteel);
      w.position.set(wx, wy, wz);
      cg.add(w);
    });
    cg.add(body, cabin);

    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const laneZ = dir === 1 ? 55.2 : 51.8;
    cg.position.set(-60 + i * 28, 0.06, laneZ);
    if (dir === -1) cg.rotation.y = Math.PI;
    campusGroup.add(cg);
    cars.push({
      group: cg,
      axis: 'x',
      min: -78,
      max: 78,
      speed: 5.5 + (i % 3) * 1.8,
      dir,
    });
  }

  // =========================================================
  // 11. SKY ELEMENTS: LOW-POLY CLOUDS, SUN DISC, MOON, STARS
  // =========================================================
  for (let i = 0; i < 8; i++) {
    const cloudG = new THREE.Group();
    const cMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.95,
        transparent: true,
        opacity: 0.92,
        flatShading: true,
      }),
    );
    cloudMaterials.push(cMat);
    const p1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(3.5, 0)), cMat);
    const p2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.6, 0)), cMat);
    p2.position.set(2.8, -0.4, 0.4);
    const p3 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.4, 0)), cMat);
    p3.position.set(-2.6, -0.5, -0.3);
    cloudG.add(p1, p2, p3);
    cloudG.scale.set(1.2, 0.7, 1.0);
    cloudG.position.set(-90 + i * 26, 46 + (i % 3) * 7, -65 + (i % 4) * 32);
    scene.add(cloudG);
    clouds.push({
      group: cloudG,
      speed: 1.4 + (i % 3) * 0.45,
      minX: -125,
      maxX: 125,
    });
  }

  // Stars for Night mode
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 175;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 15;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMaterial = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.6,
      transparent: true,
      opacity: 0,
      sizeAttenuation: true,
    }),
  );
  const starsPoints = new THREE.Points(starGeo, starsMaterial);
  scene.add(starsPoints);

  const sunDisc = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(5.5, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xffe484 })),
  );
  scene.add(sunDisc);

  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.2, 16, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })),
  );
  scene.add(moonMesh);

  return {
    campusGroup,
    windowMaterials,
    lampBulbMaterials,
    signGlowMaterials,
    nightLights,
    clickableObjects,
    flagMesh,
    flagOriginalPositions,
    cars,
    clouds,
    cloudMaterials,
    starsPoints,
    starsMaterial,
    moonMesh,
    sunDisc,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
