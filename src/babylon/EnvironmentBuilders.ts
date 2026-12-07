import * as BABYLON from '@babylonjs/core';
import { MissionId, SkyTheme, TaskTargetKey } from '../types/game';
import { CasualtyVisualVariant } from './CharacterAndKit';
import {
  createAlpineGroundTexture,
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createCamoTexture,
  createConcreteTexture,
  createContainerTexture,
  createDesertDirtTexture,
  createDustParticleTexture,
  createGravelBallastTexture,
  createHazardStripeTexture,
  createHelipadTexture,
  createMedCrossTexture,
  createSkyThemeTexture,
  createWoodPlankTexture,
} from './ProceduralTextures';

export interface MissionEnvironmentHandle {
  root: BABYLON.TransformNode;
  startPos: BABYLON.Vector3;
  lookTarget: BABYLON.Vector3;
  casualtyPos: BABYLON.Vector3;
  casualtyVariant: CasualtyVisualVariant;
  casualtyBetaPos: BABYLON.Vector3;
  patrolRoute?: BABYLON.Vector3[];
  targets: Record<TaskTargetKey, BABYLON.Vector3>;
  pickupNode: BABYLON.TransformNode;
  deviceNode: BABYLON.TransformNode;
  activateDeviceVisual: () => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function makeMat(
  scene: BABYLON.Scene,
  name: string,
  hex: string,
  emissiveScale = 0
): BABYLON.StandardMaterial {
  const m = new BABYLON.StandardMaterial(name, scene);
  m.diffuseColor = BABYLON.Color3.FromHexString(hex);
  m.emissiveColor = BABYLON.Color3.FromHexString(hex).scale(emissiveScale);
  m.specularColor = new BABYLON.Color3(0.08, 0.09, 0.1);
  return m;
}

function addWall(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  name: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: BABYLON.Material,
  collision = true
): BABYLON.Mesh {
  const m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
  m.parent = parent;
  m.position = new BABYLON.Vector3(x, y, z);
  m.material = mat;
  m.checkCollisions = collision;
  m.receiveShadows = true;
  return m;
}

function buildSkyAndLights(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  theme: SkyTheme,
  sun: BABYLON.DirectionalLight,
  shadowGenerator: BABYLON.ShadowGenerator,
  lightsOut: BABYLON.Light[]
) {
  const skyDome = BABYLON.MeshBuilder.CreateSphere(
    `skyDome_${theme}`,
    { diameter: 240, segments: 16 },
    scene
  );
  skyDome.parent = parent;
  const skyMat = new BABYLON.StandardMaterial(`skyMat_${theme}`, scene);
  skyMat.emissiveTexture = createSkyThemeTexture(scene, theme);
  skyMat.disableLighting = true;
  skyMat.backFaceCulling = false;
  skyDome.material = skyMat;
  skyDome.isPickable = false;

  const hemi = new BABYLON.HemisphericLight(
    `hemi_${theme}`,
    new BABYLON.Vector3(0, 1, 0),
    scene
  );

  if (theme === 'night_camp') {
    scene.clearColor = new BABYLON.Color4(0.04, 0.05, 0.09, 1);
    scene.fogColor = new BABYLON.Color3(0.11, 0.09, 0.1);
    scene.fogDensity = 0.009;
    hemi.intensity = 0.48;
    hemi.diffuse = new BABYLON.Color3(0.62, 0.56, 0.48);
    sun.intensity = 0.85;
    sun.diffuse = new BABYLON.Color3(0.9, 0.78, 0.62);
  } else if (theme === 'overcast_dawn') {
    scene.clearColor = new BABYLON.Color4(0.12, 0.16, 0.2, 1);
    scene.fogColor = new BABYLON.Color3(0.22, 0.28, 0.33);
    scene.fogDensity = 0.015;
    hemi.intensity = 0.72;
    hemi.diffuse = new BABYLON.Color3(0.75, 0.84, 0.92);
    sun.intensity = 0.95;
    sun.diffuse = new BABYLON.Color3(0.84, 0.9, 0.95);
  } else if (theme === 'alpine_twilight') {
    scene.clearColor = new BABYLON.Color4(0.06, 0.08, 0.16, 1);
    scene.fogColor = new BABYLON.Color3(0.13, 0.16, 0.26);
    scene.fogDensity = 0.013;
    hemi.intensity = 0.55;
    hemi.diffuse = new BABYLON.Color3(0.62, 0.68, 0.92);
    sun.intensity = 0.9;
    sun.diffuse = new BABYLON.Color3(0.74, 0.82, 1.0);
  } else if (theme === 'harbor_alert') {
    scene.clearColor = new BABYLON.Color4(0.05, 0.03, 0.04, 1);
    scene.fogColor = new BABYLON.Color3(0.15, 0.08, 0.08);
    scene.fogDensity = 0.012;
    hemi.intensity = 0.42;
    hemi.diffuse = new BABYLON.Color3(0.68, 0.42, 0.38);
    sun.intensity = 0.95;
    sun.diffuse = new BABYLON.Color3(0.95, 0.6, 0.48);
  } else if (theme === 'rail_amber') {
    scene.clearColor = new BABYLON.Color4(0.08, 0.07, 0.06, 1);
    scene.fogColor = new BABYLON.Color3(0.2, 0.16, 0.12);
    scene.fogDensity = 0.0125;
    hemi.intensity = 0.56;
    hemi.diffuse = new BABYLON.Color3(0.82, 0.68, 0.52);
    sun.intensity = 0.95;
    sun.diffuse = new BABYLON.Color3(1.0, 0.78, 0.52);
  } else {
    scene.clearColor = new BABYLON.Color4(0.035, 0.06, 0.085, 1);
    scene.fogColor = new BABYLON.Color3(0.06, 0.1, 0.14);
    scene.fogDensity = 0.011;
    hemi.intensity = 0.44;
    hemi.diffuse = new BABYLON.Color3(0.42, 0.58, 0.74);
    sun.intensity = 1.05;
    sun.diffuse = new BABYLON.Color3(0.62, 0.8, 0.98);
  }

  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  lightsOut.push(hemi);
  shadowGenerator.getShadowMap()?.renderList?.splice(0);
}

function buildPickupProp(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  pos: BABYLON.Vector3,
  kind: 'trauma_pack' | 'aed_pack' | 'iv_case' | 'med_locker',
  lightsOut: BABYLON.Light[]
): BABYLON.TransformNode {
  const node = new BABYLON.TransformNode(`pickup_${kind}`, scene);
  node.parent = parent;
  node.position = pos.clone();

  const medMat = new BABYLON.StandardMaterial(`pickupMed_${kind}`, scene);
  medMat.diffuseTexture = createMedCrossTexture(scene);
  const accentMat = makeMat(
    scene,
    `pickupAccent_${kind}`,
    kind === 'aed_pack' ? '#ef4444' : kind === 'iv_case' ? '#38bdf8' : '#22d3ee',
    0.55
  );

  // Pedestal crate/table
  const table = BABYLON.MeshBuilder.CreateBox(
    `pickupBase_${kind}`,
    { width: 1.0, height: 0.72, depth: 0.72 },
    scene
  );
  table.parent = node;
  table.position.y = 0.36;
  table.material = makeMat(scene, `pickupTable_${kind}`, '#2d3740');

  // Actual interactable item sitting on top
  const item = BABYLON.MeshBuilder.CreateBox(
    `pickupItem_${kind}`,
    { width: 0.58, height: 0.28, depth: 0.44 },
    scene
  );
  item.parent = node;
  item.position.y = 0.86;
  item.material = medMat;

  const beaconRing = BABYLON.MeshBuilder.CreateTorus(
    `pickupRing_${kind}`,
    { diameter: 1.15, thickness: 0.04, tessellation: 20 },
    scene
  );
  beaconRing.parent = node;
  beaconRing.position.y = 0.04;
  beaconRing.material = accentMat;

  const light = new BABYLON.PointLight(
    `pickupLight_${kind}`,
    pos.add(new BABYLON.Vector3(0, 1.8, 0)),
    scene
  );
  light.diffuse = BABYLON.Color3.FromHexString(
    kind === 'aed_pack' ? '#ff6b6b' : '#4be3f0'
  );
  light.intensity = 1.6;
  light.range = 8;
  lightsOut.push(light);

  return node;
}

function buildDeviceProp(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  pos: BABYLON.Vector3,
  kind: 'flare_crate' | 'aed_cart' | 'vital_monitor' | 'o2_tank',
  lightsOut: BABYLON.Light[]
): { node: BABYLON.TransformNode; activate: () => void } {
  const node = new BABYLON.TransformNode(`device_${kind}`, scene);
  node.parent = parent;
  node.position = pos.clone();

  const bodyMat = makeMat(
    scene,
    `devBody_${kind}`,
    kind === 'o2_tank' ? '#1e6e58' : '#2a3640'
  );
  const screenMat = makeMat(scene, `devScreen_${kind}`, '#f59e0b', 0.65);

  if (kind === 'o2_tank') {
    const cyl = BABYLON.MeshBuilder.CreateCylinder(
      'o2TankCyl',
      { diameter: 0.36, height: 1.25, tessellation: 14 },
      scene
    );
    cyl.parent = node;
    cyl.position.y = 0.63;
    cyl.material = bodyMat;
  } else {
    const stand = BABYLON.MeshBuilder.CreateBox(
      `devStand_${kind}`,
      { width: 0.72, height: 0.95, depth: 0.52 },
      scene
    );
    stand.parent = node;
    stand.position.y = 0.48;
    stand.material = bodyMat;
  }

  const indicator = BABYLON.MeshBuilder.CreateBox(
    `devInd_${kind}`,
    { width: 0.44, height: 0.24, depth: 0.14 },
    scene
  );
  indicator.parent = node;
  indicator.position.y = kind === 'o2_tank' ? 1.32 : 1.08;
  indicator.material = screenMat;

  const light = new BABYLON.PointLight(
    `devLight_${kind}`,
    pos.add(new BABYLON.Vector3(0, 1.8, 0)),
    scene
  );
  light.diffuse = new BABYLON.Color3(1, 0.72, 0.25);
  light.intensity = 1.4;
  light.range = 8;
  lightsOut.push(light);

  let smokeRef: BABYLON.ParticleSystem | null = null;

  const activate = () => {
    screenMat.diffuseColor = new BABYLON.Color3(0.2, 0.95, 0.65);
    screenMat.emissiveColor = new BABYLON.Color3(0.15, 0.85, 0.55);
    light.diffuse = new BABYLON.Color3(0.25, 0.95, 0.68);
    light.intensity = 2.1;

    if (kind === 'flare_crate' && !smokeRef) {
      const smoke = new BABYLON.ParticleSystem('lzSignalSmoke', 60, scene);
      smoke.particleTexture = createDustParticleTexture(scene);
      smoke.emitter = pos.add(new BABYLON.Vector3(0, 1.1, 0));
      smoke.color1 = new BABYLON.Color4(0.25, 0.95, 0.68, 0.35);
      smoke.color2 = new BABYLON.Color4(0.35, 0.9, 0.75, 0.08);
      smoke.minSize = 0.35;
      smoke.maxSize = 1.25;
      smoke.minLifeTime = 1.6;
      smoke.maxLifeTime = 3.2;
      smoke.emitRate = 18;
      smoke.direction1 = new BABYLON.Vector3(-0.2, 1.2, -0.2);
      smoke.direction2 = new BABYLON.Vector3(0.3, 1.8, 0.2);
      smoke.minEmitPower = 0.8;
      smoke.maxEmitPower = 1.5;
      smoke.start();
      smokeRef = smoke;
    }
  };

  return { node, activate };
}

function buildHelicopterAndPad(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  padPos: BABYLON.Vector3,
  heliOffset: BABYLON.Vector3,
  shadowGenerator: BABYLON.ShadowGenerator,
  lightsOut: BABYLON.Light[]
): { update: (dt: number, elapsed: number) => void } {
  const padMat = new BABYLON.StandardMaterial('sharedPadMat', scene);
  padMat.diffuseTexture = createHelipadTexture(scene);
  const pad = BABYLON.MeshBuilder.CreateCylinder(
    'evacPadMesh',
    { diameter: 9.0, height: 0.08, tessellation: 28 },
    scene
  );
  pad.parent = parent;
  pad.position = padPos.add(new BABYLON.Vector3(0, 0.04, 0));
  pad.material = padMat;
  pad.receiveShadows = true;

  const beaconMat = makeMat(scene, 'lzBeaconGreen', '#4ee8b8', 0.85);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const b = BABYLON.MeshBuilder.CreateCylinder(
      `lzStrobe_${i}`,
      { diameter: 0.28, height: 0.2, tessellation: 10 },
      scene
    );
    b.parent = parent;
    b.position = new BABYLON.Vector3(
      padPos.x + Math.cos(ang) * 4.2,
      0.14,
      padPos.z + Math.sin(ang) * 4.2
    );
    b.material = beaconMat;
  }

  const lzLight = new BABYLON.PointLight(
    'lzOverhead',
    padPos.add(new BABYLON.Vector3(0, 5.5, 0)),
    scene
  );
  lzLight.diffuse = new BABYLON.Color3(0.42, 0.9, 0.78);
  lzLight.intensity = 1.6;
  lzLight.range = 18;
  lightsOut.push(lzLight);

  const heliRoot = new BABYLON.TransformNode('heliRoot', scene);
  heliRoot.parent = parent;
  const baseHeliPos = padPos.add(heliOffset);
  heliRoot.position = baseHeliPos.clone();
  heliRoot.rotation.y = -2.25;

  const hullMat = makeMat(scene, 'heliBodyMat', '#25323a');
  const glassMat = makeMat(scene, 'heliGlassMat', '#1d3242', 0.2);
  const steelMat = makeMat(scene, 'heliSteelMat', '#64727c');

  const hull = BABYLON.MeshBuilder.CreateSphere(
    'heliBody',
    { diameter: 3.4, segments: 12 },
    scene
  );
  hull.parent = heliRoot;
  hull.scaling = new BABYLON.Vector3(0.85, 0.72, 1.75);
  hull.material = hullMat;
  shadowGenerator.addShadowCaster(hull);

  const cockpit = BABYLON.MeshBuilder.CreateSphere(
    'heliCockpit',
    { diameter: 2.0, segments: 10 },
    scene
  );
  cockpit.parent = heliRoot;
  cockpit.position = new BABYLON.Vector3(0, -0.14, -2.3);
  cockpit.scaling = new BABYLON.Vector3(0.95, 0.75, 1.1);
  cockpit.material = glassMat;

  const boom = BABYLON.MeshBuilder.CreateCylinder(
    'heliBoom',
    { diameterTop: 0.36, diameterBottom: 0.65, height: 5.2, tessellation: 10 },
    scene
  );
  boom.parent = heliRoot;
  boom.position = new BABYLON.Vector3(0, 0.25, 4.3);
  boom.rotation.x = Math.PI / 2;
  boom.material = hullMat;

  for (const sx of [-1.2, 1.2]) {
    const skid = BABYLON.MeshBuilder.CreateCylinder(
      `heliSkid_${sx}`,
      { diameter: 0.13, height: 5.2, tessellation: 8 },
      scene
    );
    skid.parent = heliRoot;
    skid.position = new BABYLON.Vector3(sx, -1.3, 0);
    skid.rotation.x = Math.PI / 2;
    skid.material = steelMat;
  }

  const rotor = new BABYLON.TransformNode('heliRotor', scene);
  rotor.parent = heliRoot;
  rotor.position.y = 1.55;
  for (let k = 0; k < 4; k++) {
    const blade = BABYLON.MeshBuilder.CreateBox(
      `heliBlade_${k}`,
      { width: 0.2, height: 0.04, depth: 9.0 },
      scene
    );
    blade.parent = rotor;
    blade.rotation.y = (k * Math.PI) / 2;
    blade.material = steelMat;
  }

  return {
    update: (dt: number, elapsed: number) => {
      rotor.rotation.y += dt * 12;
      heliRoot.position.y = baseHeliPos.y + Math.sin(elapsed * 1.45) * 0.12;
    },
  };
}

function buildAmbulanceOrConvoyTruck(
  scene: BABYLON.Scene,
  parent: BABYLON.TransformNode,
  pos: BABYLON.Vector3,
  rotY: number,
  colorHex: string,
  isMedevac: boolean,
  lightsOut: BABYLON.Light[]
) {
  const truck = new BABYLON.TransformNode(`truck_${pos.x}`, scene);
  truck.parent = parent;
  truck.position = pos;
  truck.rotation.y = rotY;

  const bodyMat = makeMat(scene, `truckBody_${pos.x}`, colorHex);
  const darkMat = makeMat(scene, `truckDark_${pos.x}`, '#181e22');
  const medMat = new BABYLON.StandardMaterial(`truckMed_${pos.x}`, scene);
  medMat.diffuseTexture = createMedCrossTexture(scene);

  const col = BABYLON.MeshBuilder.CreateBox(
    `truckCol_${pos.x}`,
    { width: 2.7, height: 2.6, depth: 6.2 },
    scene
  );
  col.parent = truck;
  col.position.y = 1.3;
  col.isVisible = false;
  col.checkCollisions = true;

  const cab = BABYLON.MeshBuilder.CreateBox(
    `truckCab_${pos.x}`,
    { width: 2.35, height: 1.5, depth: 1.9 },
    scene
  );
  cab.parent = truck;
  cab.position = new BABYLON.Vector3(0, 1.25, 2.0);
  cab.material = bodyMat;

  const box = BABYLON.MeshBuilder.CreateBox(
    `truckBox_${pos.x}`,
    { width: 2.5, height: 1.95, depth: 3.9 },
    scene
  );
  box.parent = truck;
  box.position = new BABYLON.Vector3(0, 1.55, -0.95);
  box.material = isMedevac ? medMat : bodyMat;

  for (const [wx, wz] of [
    [-1.18, 2.0],
    [1.18, 2.0],
    [-1.18, -1.8],
    [1.18, -1.8],
  ]) {
    const w = BABYLON.MeshBuilder.CreateCylinder(
      `tWheel_${wx}_${wz}`,
      { diameter: 0.96, height: 0.36, tessellation: 12 },
      scene
    );
    w.parent = truck;
    w.position = new BABYLON.Vector3(wx, 0.48, wz);
    w.rotation.z = Math.PI / 2;
    w.material = darkMat;
  }

  if (isMedevac) {
    const strobe = new BABYLON.PointLight(
      `medevacStrobe_${pos.x}`,
      pos.add(new BABYLON.Vector3(0, 3.2, 0)),
      scene
    );
    strobe.diffuse = new BABYLON.Color3(0.35, 0.92, 0.78);
    strobe.intensity = 1.6;
    strobe.range = 14;
    lightsOut.push(strobe);
  }
}

export function buildMissionEnvironment(
  scene: BABYLON.Scene,
  missionId: MissionId,
  sunLight: BABYLON.DirectionalLight,
  shadowGenerator: BABYLON.ShadowGenerator
): MissionEnvironmentHandle {
  const root = new BABYLON.TransformNode(`envRoot_${missionId}`, scene);
  const lights: BABYLON.Light[] = [];
  const particles: BABYLON.ParticleSystem[] = [];
  let updater: (dt: number, elapsed: number) => void = () => {};

  const concreteMat = new BABYLON.StandardMaterial(`concrete_${missionId}`, scene);
  concreteMat.diffuseTexture = createConcreteTexture(scene);
  const hazardMat = new BABYLON.StandardMaterial(`hazard_${missionId}`, scene);
  hazardMat.diffuseTexture = createHazardStripeTexture(scene);
  const camoMat = new BABYLON.StandardMaterial(`camo_${missionId}`, scene);
  camoMat.diffuseTexture = createCamoTexture(scene);
  const woodMat = new BABYLON.StandardMaterial(`wood_${missionId}`, scene);
  woodMat.diffuseTexture = createWoodPlankTexture(scene);

  // Common perimeter safety boundary
  const addBoundary = (wallMat: BABYLON.Material) => {
    addWall(scene, root, 'boundN', 0, 6, 36, 98, 12, 1.4, wallMat);
    addWall(scene, root, 'boundS', 0, 6, -36, 98, 12, 1.4, wallMat);
    addWall(scene, root, 'boundW', -46, 6, 0, 1.4, 12, 74, wallMat);
    addWall(scene, root, 'boundE', 46, 6, 0, 1.4, 12, 74, wallMat);
  };

  if (missionId === 'mission-02') {
    // MISSION 02: Desert Forward Medical Aid Tent Compound
    buildSkyAndLights(scene, root, 'night_camp', sunLight, shadowGenerator, lights);

    const dirtMat = new BABYLON.StandardMaterial('desertGround', scene);
    dirtMat.diffuseTexture = createDesertDirtTexture(scene);
    dirtMat.specularColor = new BABYLON.Color3(0.04, 0.04, 0.03);
    addWall(scene, root, 'desertFloor', 0, -0.4, 0, 100, 0.8, 80, dirtMat, true);

    const sandbagMat = makeMat(scene, 'sandbagCamp', '#827156');
    const tentMat = makeMat(scene, 'tentCanvas', '#4b553f');
    const frameMat = makeMat(scene, 'tentFrame', '#2e3539');
    addBoundary(sandbagMat);

    // Main Field Aid Tent spanning (0..12, 4..16) with open west/east entrances
    addWall(scene, root, 'tentRoof', 6, 4.2, 10, 14, 0.2, 11, tentMat, false);
    addWall(scene, root, 'tentWallN', 6, 2.1, 15.4, 14, 4.2, 0.25, tentMat, true);
    addWall(scene, root, 'tentWallS', 6, 2.1, 4.6, 14, 4.2, 0.25, tentMat, true);
    for (const px of [-0.5, 6, 12.5]) {
      for (const pz of [4.8, 15.2]) {
        addWall(scene, root, `tentPost_${px}_${pz}`, px, 2.1, pz, 0.22, 4.2, 0.22, frameMat);
      }
    }

    // Rubberized tent floor mat + medical cots
    const floorMat = makeMat(scene, 'tentFloorMat', '#252d30');
    addWall(scene, root, 'tentFloor', 6, 0.03, 10, 13.4, 0.06, 10.2, floorMat, false);

    // Warm interior tent surgical/triage light
    const tentLight = new BABYLON.PointLight('tentLight', new BABYLON.Vector3(6, 3.8, 10), scene);
    tentLight.diffuse = new BABYLON.Color3(1.0, 0.88, 0.68);
    tentLight.intensity = 2.4;
    tentLight.range = 18;
    lights.push(tentLight);

    // Sandbag perimeter bunkers & camp supply tents
    for (const [bx, bz, bw] of [
      [-16, -2, 6],
      [-12, 16, 7],
      [18, -6, 6],
      [18, 22, 7],
    ]) {
      addWall(scene, root, `bunker_${bx}`, bx, 0.75, bz, bw, 1.5, 1.1, sandbagMat, true);
    }

    // Exterior Guard Tower & Searchlight
    addWall(scene, root, 'watchTower', -20, 4.5, 18, 3.5, 9, 3.5, woodMat, true);
    const towerLight = new BABYLON.PointLight('towerFlood', new BABYLON.Vector3(-18, 7, 16), scene);
    towerLight.diffuse = new BABYLON.Color3(1.0, 0.72, 0.42);
    towerLight.intensity = 2.0;
    towerLight.range = 24;
    lights.push(towerLight);

    // Medevac Ambulance Truck waiting at evac zone
    buildAmbulanceOrConvoyTruck(
      scene,
      root,
      new BABYLON.Vector3(24.5, 0, 15.5),
      -0.4,
      '#d9e2e6',
      true,
      lights
    );
    const evacPadMat = makeMat(scene, 'm2EvacPad', '#1c3b38');
    addWall(scene, root, 'm2EvacZone', 20.5, 0.03, 13.5, 6.5, 0.06, 6.5, evacPadMat, false);

    const pickupPos = new BABYLON.Vector3(-3.5, 0, 3.5);
    const casualtyPos = new BABYLON.Vector3(6.5, 0, 10.0);
    const devicePos = new BABYLON.Vector3(8.5, 0, 11.4);
    const evacPos = new BABYLON.Vector3(20.5, 0, 13.5);

    const pickupNode = buildPickupProp(scene, root, pickupPos, 'aed_pack', lights);
    const device = buildDeviceProp(scene, root, devicePos, 'aed_cart', lights);

    return {
      root,
      startPos: new BABYLON.Vector3(-15, 2.0, -5),
      lookTarget: new BABYLON.Vector3(-3, 1.3, 3.5),
      casualtyPos,
      casualtyVariant: 'unresponsive',
      casualtyBetaPos: casualtyPos,
      targets: {
        pickup: pickupPos,
        casualty: casualtyPos,
        casualty_beta: casualtyPos,
        device: devicePos,
        evac: evacPos,
      },
      pickupNode,
      deviceNode: device.node,
      activateDeviceVisual: device.activate,
      update: updater,
      dispose: () => {
        particles.forEach((p) => p.dispose());
        lights.forEach((l) => l.dispose());
        root.dispose();
      },
    };
  }

  if (missionId === 'mission-03') {
    // MISSION 03: Misty Highway Overpass & Convoy
    buildSkyAndLights(scene, root, 'overcast_dawn', sunLight, shadowGenerator, lights);

    const asphaltMat = new BABYLON.StandardMaterial('m3Asphalt', scene);
    asphaltMat.diffuseTexture = createAsphaltTexture(scene);
    addWall(scene, root, 'm3Floor', 0, -0.4, 0, 100, 0.8, 80, asphaltMat, true);
    addBoundary(concreteMat);

    // Overhead Highway Overpass Bridge Deck + Massive Concrete Support Columns
    addWall(scene, root, 'overpassDeck', 4, 8.8, 10, 86, 1.4, 16, concreteMat, false);
    for (const px of [-24, -8, 8, 24]) {
      for (const pz of [3, 17]) {
        addWall(scene, root, `pillar_${px}_${pz}`, px, 4.2, pz, 1.8, 8.4, 1.8, concreteMat, true);
      }
    }

    // Highway Concrete Jersey Dividers
    for (const [bx, bz] of [
      [-18, -3],
      [-4, -3],
      [12, -3],
      [-14, 21],
      [6, 21],
    ]) {
      addWall(scene, root, `hwDiv_${bx}`, bx, 0.65, bz, 7.5, 1.3, 0.9, hazardMat, true);
    }

    // Convoy Supply Truck & Medevac Ambulance
    buildAmbulanceOrConvoyTruck(
      scene,
      root,
      new BABYLON.Vector3(-8, 0, -10),
      0.15,
      '#4f5942',
      false,
      lights
    );
    buildAmbulanceOrConvoyTruck(
      scene,
      root,
      new BABYLON.Vector3(27, 0, 12.5),
      1.2,
      '#d7e0e4',
      true,
      lights
    );

    const evacPadMat = makeMat(scene, 'm3EvacPad', '#1c3b38');
    addWall(scene, root, 'm3EvacZone', 22.5, 0.03, 11.5, 6.5, 0.06, 6.5, evacPadMat, false);

    // Overhead underpass work lights
    for (const wx of [-10, 6, 20]) {
      const wl = new BABYLON.PointLight(`underpassLight_${wx}`, new BABYLON.Vector3(wx, 7.2, 10), scene);
      wl.diffuse = new BABYLON.Color3(0.85, 0.92, 1.0);
      wl.intensity = 1.8;
      wl.range = 19;
      lights.push(wl);
    }

    const pickupPos = new BABYLON.Vector3(-4.5, 0, -4.5);
    const casualtyPos = new BABYLON.Vector3(8.5, 0, 9.5);
    const devicePos = new BABYLON.Vector3(10.5, 0, 11.0);
    const evacPos = new BABYLON.Vector3(22.5, 0, 11.5);

    const pickupNode = buildPickupProp(scene, root, pickupPos, 'iv_case', lights);
    const device = buildDeviceProp(scene, root, devicePos, 'vital_monitor', lights);

    return {
      root,
      startPos: new BABYLON.Vector3(-21, 2.0, -7),
      lookTarget: new BABYLON.Vector3(-4.5, 1.2, -4.5),
      casualtyPos,
      casualtyVariant: 'post_tourniquet',
      casualtyBetaPos: casualtyPos,
      targets: {
        pickup: pickupPos,
        casualty: casualtyPos,
        casualty_beta: casualtyPos,
        device: devicePos,
        evac: evacPos,
      },
      pickupNode,
      deviceNode: device.node,
      activateDeviceVisual: device.activate,
      update: updater,
      dispose: () => {
        particles.forEach((p) => p.dispose());
        lights.forEach((l) => l.dispose());
        root.dispose();
      },
    };
  }

  if (missionId === 'mission-04') {
    // MISSION 04: Alpine Twilight Outpost Checkpoint & Pine Ridge
    buildSkyAndLights(scene, root, 'alpine_twilight', sunLight, shadowGenerator, lights);

    const alpineMat = new BABYLON.StandardMaterial('m4AlpineFloor', scene);
    alpineMat.diffuseTexture = createAlpineGroundTexture(scene);
    addWall(scene, root, 'm4Floor', 0, -0.4, 0, 100, 0.8, 80, alpineMat, true);

    const rockMat = makeMat(scene, 'alpineRock', '#3c434a');
    const pineMat = makeMat(scene, 'alpinePine', '#1f3b2c');
    const trunkMat = makeMat(scene, 'pineTrunk', '#3f2e22');
    addBoundary(rockMat);

    // Outpost Timber Guardhouse around (-11, 0, -4) with open south/east approach
    addWall(scene, root, 'guardRoof', -11, 3.4, -4, 6.5, 0.25, 6.0, woodMat, false);
    addWall(scene, root, 'guardWallN', -11, 1.7, -1.1, 6.5, 3.4, 0.3, woodMat, true);
    addWall(scene, root, 'guardWallW', -14.1, 1.7, -4, 0.3, 3.4, 6.0, woodMat, true);
    const guardLight = new BABYLON.PointLight('guardLight', new BABYLON.Vector3(-11, 2.9, -4), scene);
    guardLight.diffuse = new BABYLON.Color3(1.0, 0.78, 0.45);
    guardLight.intensity = 2.0;
    guardLight.range = 12;
    lights.push(guardLight);

    // Tall Radio Communications Tower near casualty
    for (const [rx, rz] of [
      [0.5, 13.5],
      [2.5, 13.5],
      [1.5, 15.2],
    ]) {
      const leg = BABYLON.MeshBuilder.CreateCylinder(
        `radioLeg_${rx}`,
        { diameter: 0.16, height: 14, tessellation: 8 },
        scene
      );
      leg.parent = root;
      leg.position = new BABYLON.Vector3(rx, 7, rz);
      leg.material = makeMat(scene, `radioSteel_${rx}`, '#6c7a84');
    }
    const towerLight = new BABYLON.PointLight('radioBeacon', new BABYLON.Vector3(1.5, 14.5, 14.2), scene);
    towerLight.diffuse = new BABYLON.Color3(1.0, 0.35, 0.25);
    towerLight.intensity = 2.2;
    towerLight.range = 22;
    lights.push(towerLight);

    // Layered Low-Poly Pine Trees framing the ridge
    const treeCoords: Array<[number, number, number]> = [
      [-28, 12, 1.1],
      [-24, 22, 1.3],
      [-14, 24, 1.0],
      [10, 25, 1.2],
      [30, -14, 1.1],
      [16, -20, 1.25],
      [-4, -22, 1.1],
      [-28, -18, 1.3],
    ];
    treeCoords.forEach(([tx, tz, sc], idx) => {
      const trunk = BABYLON.MeshBuilder.CreateCylinder(
        `pineTrunk_${idx}`,
        { diameter: 0.45 * sc, height: 2.2 * sc, tessellation: 8 },
        scene
      );
      trunk.parent = root;
      trunk.position = new BABYLON.Vector3(tx, 1.1 * sc, tz);
      trunk.material = trunkMat;
      trunk.checkCollisions = true;

      for (let tier = 0; tier < 3; tier++) {
        const cone = BABYLON.MeshBuilder.CreateCylinder(
          `pineTier_${idx}_${tier}`,
          {
            diameterTop: 0.1,
            diameterBottom: (3.2 - tier * 0.7) * sc,
            height: 2.6 * sc,
            tessellation: 9,
          },
          scene
        );
        cone.parent = root;
        cone.position = new BABYLON.Vector3(tx, (2.6 + tier * 1.45) * sc, tz);
        cone.material = pineMat;
      }
    });

    const heli = buildHelicopterAndPad(
      scene,
      root,
      new BABYLON.Vector3(24, 0, 13),
      new BABYLON.Vector3(8.5, 2.75, 6.5),
      shadowGenerator,
      lights
    );
    updater = heli.update;

    const pickupPos = new BABYLON.Vector3(-10.5, 0, -4.0);
    const casualtyPos = new BABYLON.Vector3(2.0, 0, 8.0);
    const devicePos = new BABYLON.Vector3(4.0, 0, 9.5);
    const evacPos = new BABYLON.Vector3(24, 0, 13);

    const pickupNode = buildPickupProp(scene, root, pickupPos, 'med_locker', lights);
    const device = buildDeviceProp(scene, root, devicePos, 'o2_tank', lights);

    return {
      root,
      startPos: new BABYLON.Vector3(-22, 2.0, -11),
      lookTarget: new BABYLON.Vector3(-10.5, 1.4, -4.0),
      casualtyPos,
      casualtyVariant: 'allergic',
      casualtyBetaPos: casualtyPos,
      targets: {
        pickup: pickupPos,
        casualty: casualtyPos,
        casualty_beta: casualtyPos,
        device: devicePos,
        evac: evacPos,
      },
      pickupNode,
      deviceNode: device.node,
      activateDeviceVisual: device.activate,
      update: updater,
      dispose: () => {
        particles.forEach((p) => p.dispose());
        lights.forEach((l) => l.dispose());
        root.dispose();
      },
    };
  }

  if (missionId === 'mission-05') {
    // MISSION 05: Red-Alert Harbor Shipping Container Yard
    buildSkyAndLights(scene, root, 'harbor_alert', sunLight, shadowGenerator, lights);

    const dockMat = new BABYLON.StandardMaterial('m5DockFloor', scene);
    dockMat.diffuseTexture = createAsphaltTexture(scene);
    addWall(scene, root, 'm5Floor', 0, -0.4, 0, 100, 0.8, 80, dockMat, true);
    addBoundary(concreteMat);

    const redCont = new BABYLON.StandardMaterial('contRed', scene);
    redCont.diffuseTexture = createContainerTexture(scene, '#6f2924');
    const blueCont = new BABYLON.StandardMaterial('contBlue', scene);
    blueCont.diffuseTexture = createContainerTexture(scene, '#253c52');
    const oliveCont = new BABYLON.StandardMaterial('contOlive', scene);
    oliveCont.diffuseTexture = createContainerTexture(scene, '#3f4b38');

    // Stacked Shipping Containers creating tactical lanes
    const containers: Array<[number, number, number, number, BABYLON.Material]> = [
      [-18, 4, 2.6, 0, redCont],
      [-18, 4, 5.3, 0, blueCont],
      [-4, -10, 2.6, 0.2, blueCont],
      [8, -6, 2.6, -0.1, oliveCont],
      [8, -6, 5.3, -0.1, redCont],
      [-6, 19, 2.6, 0.05, oliveCont],
      [14, 24, 2.6, 0, blueCont],
    ];
    containers.forEach(([cx, cz, cy, rot, mat], i) => {
      const c = BABYLON.MeshBuilder.CreateBox(
        `shipCont_${i}`,
        { width: 6.2, height: 2.6, depth: 2.5 },
        scene
      );
      c.parent = root;
      c.position = new BABYLON.Vector3(cx, cy - 1.3, cz);
      c.rotation.y = rot;
      c.material = mat;
      c.checkCollisions = true;
      c.receiveShadows = true;
      shadowGenerator.addShadowCaster(c);
    });

    // Burning Hazard Barrel with rising embers/smoke
    const barrel = BABYLON.MeshBuilder.CreateCylinder(
      'burnBarrel',
      { diameter: 0.75, height: 1.1, tessellation: 12 },
      scene
    );
    barrel.parent = root;
    barrel.position = new BABYLON.Vector3(2, 0.55, 4);
    barrel.material = redCont;
    barrel.checkCollisions = true;

    const fireLight = new BABYLON.PointLight('barrelFire', new BABYLON.Vector3(2, 1.8, 4), scene);
    fireLight.diffuse = new BABYLON.Color3(1.0, 0.42, 0.16);
    fireLight.intensity = 2.4;
    fireLight.range = 16;
    lights.push(fireLight);

    const emberSmoke = new BABYLON.ParticleSystem('harborSmoke', 55, scene);
    emberSmoke.particleTexture = createDustParticleTexture(scene);
    emberSmoke.emitter = new BABYLON.Vector3(2, 1.15, 4);
    emberSmoke.color1 = new BABYLON.Color4(0.95, 0.45, 0.18, 0.38);
    emberSmoke.color2 = new BABYLON.Color4(0.18, 0.18, 0.2, 0.08);
    emberSmoke.minSize = 0.25;
    emberSmoke.maxSize = 0.9;
    emberSmoke.minLifeTime = 1.4;
    emberSmoke.maxLifeTime = 3.2;
    emberSmoke.emitRate = 16;
    emberSmoke.direction1 = new BABYLON.Vector3(-0.2, 0.9, -0.2);
    emberSmoke.direction2 = new BABYLON.Vector3(0.3, 1.5, 0.3);
    emberSmoke.start();
    particles.push(emberSmoke);

    const heli = buildHelicopterAndPad(
      scene,
      root,
      new BABYLON.Vector3(27, 0, 14),
      new BABYLON.Vector3(8.5, 2.75, 6.5),
      shadowGenerator,
      lights
    );
    updater = heli.update;

    const pickupPos = new BABYLON.Vector3(-12, 0, -7);
    const casualtyPos = new BABYLON.Vector3(10.5, 0, 8.5);
    const betaPos = new BABYLON.Vector3(18.5, 0, 16.5);
    const devicePos = new BABYLON.Vector3(22.5, 0, 12.0);
    const evacPos = new BABYLON.Vector3(27, 0, 14);

    const pickupNode = buildPickupProp(scene, root, pickupPos, 'trauma_pack', lights);
    const device = buildDeviceProp(scene, root, devicePos, 'flare_crate', lights);

    return {
      root,
      startPos: new BABYLON.Vector3(-22, 2.0, -14),
      lookTarget: new BABYLON.Vector3(-12, 1.2, -7),
      casualtyPos,
      casualtyVariant: 'hemorrhage',
      casualtyBetaPos: betaPos,
      targets: {
        pickup: pickupPos,
        casualty: casualtyPos,
        casualty_beta: betaPos,
        device: devicePos,
        evac: evacPos,
      },
      pickupNode,
      deviceNode: device.node,
      activateDeviceVisual: device.activate,
      update: updater,
      dispose: () => {
        particles.forEach((p) => p.dispose());
        lights.forEach((l) => l.dispose());
        root.dispose();
      },
    };
  }

  if (missionId === 'mission-06') {
    // MISSION 06: Foggy Rail Switching Yard with Tracks, Freight Boxcars & Jumpable Barriers
    buildSkyAndLights(scene, root, 'rail_amber', sunLight, shadowGenerator, lights);

    const ballastMat = new BABYLON.StandardMaterial('m6Ballast', scene);
    ballastMat.diffuseTexture = createGravelBallastTexture(scene);
    addWall(scene, root, 'm6Floor', 0, -0.4, 0, 100, 0.8, 80, ballastMat, true);
    addBoundary(concreteMat);

    const railSteel = makeMat(scene, 'm6RailSteel', '#68737d');
    const rustBoxMat = new BABYLON.StandardMaterial('m6RustBox', scene);
    rustBoxMat.diffuseTexture = createContainerTexture(scene, '#693c28');
    const slateBoxMat = new BABYLON.StandardMaterial('m6SlateBox', scene);
    slateBoxMat.diffuseTexture = createContainerTexture(scene, '#2e3c4a');

    // Parallel Railroad Tracks along Z = -10 and Z = 10
    for (const tz of [-10, 10]) {
      for (const offset of [-0.75, 0.75]) {
        addWall(scene, root, `rail_${tz}_${offset}`, 0, 0.06, tz + offset, 88, 0.1, 0.14, railSteel, false);
      }
      for (let rx = -40; rx <= 40; rx += 1.6) {
        addWall(scene, root, `tie_${tz}_${rx}`, rx, 0.02, tz, 0.32, 0.06, 2.2, woodMat, false);
      }
    }

    // Freight Boxcars on tracks framing open central chase lanes
    const boxcars: Array<[number, number, BABYLON.Material]> = [
      [-17, -10, rustBoxMat],
      [20, -10, slateBoxMat],
      [-16, 10, slateBoxMat],
      [20, 10, rustBoxMat],
    ];
    boxcars.forEach(([bx, bz, mat], idx) => {
      const car = addWall(scene, root, `boxcar_${idx}`, bx, 2.2, bz, 11, 3.3, 3.1, mat, true);
      shadowGenerator.addShadowCaster(car);
      addWall(scene, root, `bogieL_${idx}`, bx - 3.6, 0.35, bz, 2.2, 0.65, 2.4, railSteel, true);
      addWall(scene, root, `bogieR_${idx}`, bx + 3.6, 0.35, bz, 2.2, 0.65, 2.4, railSteel, true);
    });

    // Low Jumpable Track Hurdles / Concrete & Timber Barriers (height ~1.12m so Space clears them!)
    for (const [hx, hz, hw, hd] of [
      [-14, 2.0, 1.0, 4.2],
      [1.5, 1.5, 1.0, 4.4],
      [8.0, 9.5, 4.4, 1.0],
      [-8.0, 9.5, 4.4, 1.0],
      [8.0, -9.5, 4.4, 1.0],
    ]) {
      const h = addWall(scene, root, `hurdle_${hx}_${hz}`, hx, 0.54, hz, hw, 1.08, hd, hazardMat, true);
      shadowGenerator.addShadowCaster(h);
    }

    // Overhead Steel Signal Gantry Arch spanning across central corridor
    addWall(scene, root, 'gantryLegL', 0, 3.6, -5.5, 0.55, 7.2, 0.55, railSteel, true);
    addWall(scene, root, 'gantryLegR', 0, 3.6, 6.5, 0.55, 7.2, 0.55, railSteel, true);
    addWall(scene, root, 'gantryBeam', 0, 7.0, 0.5, 0.7, 0.6, 12.8, railSteel, false);
    const amberLampMat = makeMat(scene, 'm6AmberLamp', '#f59e0b', 0.9);
    addWall(scene, root, 'gantrySigA', 0, 7.0, -1.5, 0.9, 0.45, 0.45, amberLampMat, false);
    addWall(scene, root, 'gantrySigB', 0, 7.0, 2.5, 0.9, 0.45, 0.45, amberLampMat, false);

    // Sodium Yard Floodlights
    for (const [lx, lz] of [
      [-20, -2],
      [0, 0.5],
      [18, 17],
    ]) {
      const sl = new BABYLON.PointLight(`m6Sodium_${lx}`, new BABYLON.Vector3(lx, 6.5, lz), scene);
      sl.diffuse = new BABYLON.Color3(1.0, 0.74, 0.38);
      sl.intensity = 2.0;
      sl.range = 24;
      lights.push(sl);
    }

    // Waiting Medevac Gate Ambulance at East Rail Exit
    buildAmbulanceOrConvoyTruck(
      scene,
      root,
      new BABYLON.Vector3(31, 0, 18),
      -0.35,
      '#dae3e8',
      true,
      lights
    );
    const evacPadMat = makeMat(scene, 'm6EvacPad', '#1c3b38');
    addWall(scene, root, 'm6EvacZone', 26.5, 0.03, 17, 6.5, 0.06, 6.5, evacPadMat, false);

    const pickupPos = new BABYLON.Vector3(-20, 0, -3.5);
    const casualtyPos = new BABYLON.Vector3(-3.5, 0, 1.5);
    const devicePos = new BABYLON.Vector3(22.5, 0, 14.5);
    const evacPos = new BABYLON.Vector3(26.5, 0, 17);

    const pickupNode = buildPickupProp(scene, root, pickupPos, 'med_locker', lights);
    const device = buildDeviceProp(scene, root, devicePos, 'flare_crate', lights);

    const patrolRoute = [
      new BABYLON.Vector3(-2, 0, 1.5),
      new BABYLON.Vector3(8, 0, 1.5),
      new BABYLON.Vector3(8, 0, 17.5),
      new BABYLON.Vector3(-8, 0, 17.5),
      new BABYLON.Vector3(-8, 0, 2.0),
      new BABYLON.Vector3(-26, 0, 2.0),
      new BABYLON.Vector3(-26, 0, -17.5),
      new BABYLON.Vector3(8, 0, -17.5),
      new BABYLON.Vector3(8, 0, -1.5),
    ];

    return {
      root,
      startPos: new BABYLON.Vector3(-28, 2.0, -7.5),
      lookTarget: new BABYLON.Vector3(-19, 1.3, -3.5),
      casualtyPos,
      casualtyVariant: 'combative',
      casualtyBetaPos: casualtyPos,
      patrolRoute,
      targets: {
        pickup: pickupPos,
        casualty: casualtyPos,
        casualty_beta: casualtyPos,
        device: devicePos,
        evac: evacPos,
      },
      pickupNode,
      deviceNode: device.node,
      activateDeviceVisual: device.activate,
      update: updater,
      dispose: () => {
        particles.forEach((p) => p.dispose());
        lights.forEach((l) => l.dispose());
        root.dispose();
      },
    };
  }

  // MISSION 01: Damaged Urban Nightfall Block (Wet Asphalt, Buildings, Wrecks, Helipad)
  buildSkyAndLights(scene, root, 'blue_hour', sunLight, shadowGenerator, lights);

  const asphaltMat = new BABYLON.StandardMaterial('m1Asphalt', scene);
  asphaltMat.diffuseTexture = createAsphaltTexture(scene);
  asphaltMat.specularColor = new BABYLON.Color3(0.18, 0.21, 0.24);
  addWall(scene, root, 'm1Ground', 0, -0.4, 0, 100, 0.8, 80, asphaltMat, true);

  const facadeSlate = new BABYLON.StandardMaterial('m1Slate', scene);
  facadeSlate.diffuseTexture = createBuildingFacadeTexture(scene, 'slate');
  const facadeWarm = new BABYLON.StandardMaterial('m1Warm', scene);
  facadeWarm.diffuseTexture = createBuildingFacadeTexture(scene, 'warm');
  const glassDark = makeMat(scene, 'm1GlassDark', '#162530', 0.12);
  const glassLit = makeMat(scene, 'm1GlassLit', '#8f6938', 0.4);
  const steelMat = makeMat(scene, 'm1Steel', '#505c66');
  const darkMat = makeMat(scene, 'm1Dark', '#182127');

  addBoundary(facadeSlate);

  // Sidewalks & road lane stripes
  addWall(scene, root, 'sidewalkN', -6, 0.09, -15.5, 86, 0.18, 4.5, concreteMat, false);
  addWall(scene, root, 'sidewalkS', -6, 0.09, 20.5, 86, 0.18, 4.5, concreteMat, false);
  const lineMat = makeMat(scene, 'm1RoadLine', '#c2a055');
  for (let n = 0; n < 9; n++) {
    addWall(scene, root, `m1Stripe_${n}`, -28 + n * 7.5, 0.012, 4.5, 3.4, 0.02, 0.18, lineMat, false);
  }

  // Damaged Buildings
  const buildings: Array<[number, number, number, number, number]> = [
    [-34, -3, 15, 17, 19],
    [-9, -24, 16, 12, 14],
    [17, -23, 15, 12, 20],
    [40, -10, 14, 16, 24],
    [-34, 24, 16, 14, 17],
    [-6, 29, 17, 12, 21],
    [27, 29, 19, 12, 18],
  ];
  buildings.forEach(([x, z, w, d, h], idx) => {
    const b = addWall(
      scene,
      root,
      `m1Bldg_${idx}`,
      x,
      h / 2,
      z,
      w,
      h,
      d,
      idx % 2 === 0 ? facadeSlate : facadeWarm,
      true
    );
    shadowGenerator.addShadowCaster(b);
    const faceSign = z < 0 ? 1 : -1;
    for (let row = 3.2; row < h - 2; row += 3.8) {
      for (let col = -w / 2 + 2.6; col < w / 2 - 2.0; col += 3.4) {
        const lit = Math.abs(Math.sin((idx + 1) * 13 + row * 7 + col * 3)) > 0.85;
        addWall(
          scene,
          root,
          `m1Win_${idx}_${row}_${col}`,
          x + col,
          row,
          z + faceSign * (d / 2 + 0.04),
          1.6,
          1.9,
          0.12,
          lit ? glassLit : glassDark,
          false
        );
      }
    }
  });

  // Concrete Jersey Barriers
  for (const [bx, bz, bl] of [
    [-19, -6, 6.0],
    [-10, 4.5, 6.6],
    [0, -8.5, 5.2],
    [8.5, 0.5, 6.2],
    [13.5, 20.5, 6.6],
    [-24, 15.5, 5.4],
  ]) {
    addWall(scene, root, `m1BarBase_${bx}`, bx, 0.25, bz, bl, 0.5, 0.9, concreteMat, true);
    addWall(scene, root, `m1BarTop_${bx}`, bx, 0.85, bz, bl - 0.1, 0.7, 0.52, hazardMat, true);
  }

  // Armored Tactical 4x4 Wreck near (-10.5, 0, -9.8)
  const wreck = new BABYLON.TransformNode('m1Wreck', scene);
  wreck.parent = root;
  wreck.position = new BABYLON.Vector3(-10.5, 0, -9.8);
  wreck.rotation.y = 0.42;
  addWall(scene, wreck, 'm1WreckBody', 0, 0.75, 0, 2.25, 0.8, 4.6, camoMat, true);
  addWall(scene, wreck, 'm1WreckCab', 0, 1.5, -0.2, 2.05, 0.8, 2.3, camoMat, true);
  for (const [wx, wz] of [
    [-1.08, 1.4],
    [1.08, 1.4],
    [-1.08, -1.4],
    [1.08, -1.4],
  ]) {
    const wh = BABYLON.MeshBuilder.CreateCylinder(
      `m1Wheel_${wx}_${wz}`,
      { diameter: 0.9, height: 0.35, tessellation: 12 },
      scene
    );
    wh.parent = wreck;
    wh.position = new BABYLON.Vector3(wx, 0.45, wz);
    wh.rotation.z = Math.PI / 2;
    wh.material = darkMat;
  }

  // Urban Floodlights
  const lampMat = makeMat(scene, 'm1Lamp', '#ffae52', 0.8);
  for (const [lx, lz] of [
    [-21, -13],
    [-4, 3.2],
    [16, 17.5],
    [33, -15],
  ]) {
    addWall(scene, root, `m1Mast_${lx}`, lx, 3.4, lz, 0.22, 6.8, 0.22, steelMat, true);
    addWall(scene, root, `m1Lamp_${lx}`, lx, 6.85, lz, 1.1, 0.35, 0.55, lampMat, false);
    const fl = new BABYLON.PointLight(`m1Flood_${lx}`, new BABYLON.Vector3(lx, 6.0, lz), scene);
    fl.diffuse = new BABYLON.Color3(1.0, 0.68, 0.38);
    fl.intensity = 1.7;
    fl.range = 19;
    lights.push(fl);
  }

  const heli = buildHelicopterAndPad(
    scene,
    root,
    new BABYLON.Vector3(26, 0, 14),
    new BABYLON.Vector3(9, 2.75, 6.5),
    shadowGenerator,
    lights
  );
  updater = heli.update;

  const pickupPos = new BABYLON.Vector3(-9.5, 0, -6.5);
  const casualtyPos = new BABYLON.Vector3(17, 0, 12);
  const devicePos = new BABYLON.Vector3(21.5, 0, 11.5);
  const evacPos = new BABYLON.Vector3(26, 0, 14);

  const pickupNode = buildPickupProp(scene, root, pickupPos, 'trauma_pack', lights);
  const device = buildDeviceProp(scene, root, devicePos, 'flare_crate', lights);

  return {
    root,
    startPos: new BABYLON.Vector3(-24, 2.0, -18),
    lookTarget: new BABYLON.Vector3(-9.5, 1.2, -6.5),
    casualtyPos,
    casualtyVariant: 'hemorrhage',
    casualtyBetaPos: casualtyPos,
    targets: {
      pickup: pickupPos,
      casualty: casualtyPos,
      casualty_beta: casualtyPos,
      device: devicePos,
      evac: evacPos,
    },
    pickupNode,
    deviceNode: device.node,
    activateDeviceVisual: device.activate,
    update: updater,
    dispose: () => {
      particles.forEach((p) => p.dispose());
      lights.forEach((l) => l.dispose());
      root.dispose();
    },
  };
}
