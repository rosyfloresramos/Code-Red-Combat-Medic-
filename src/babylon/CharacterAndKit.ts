import * as BABYLON from '@babylonjs/core';
import { EquipmentTool, HandTaskPose, PatientState } from '../types/game';
import { createCamoTexture, createMedCrossTexture } from './ProceduralTextures';

export type CasualtyVisualVariant =
  | 'hemorrhage'
  | 'unresponsive'
  | 'post_tourniquet'
  | 'allergic'
  | 'minor_wound'
  | 'combative';

export interface CasualtyRig {
  root: BABYLON.TransformNode;
  torsoGroup: BABYLON.TransformNode;
  chestMesh: BABYLON.Mesh;
  headGroup: BABYLON.TransformNode;
  leftArmGroup: BABYLON.TransformNode;
  rightArmGroup: BABYLON.TransformNode;
  bloodPool: BABYLON.Mesh;
  tourniquetGroup: BABYLON.TransformNode;
  distressLight: BABYLON.PointLight;
  shadowCasters: BABYLON.AbstractMesh[];
  setVisible: (visible: boolean) => void;
  updateAnimation: (
    dt: number,
    elapsed: number,
    patient: PatientState,
    variant: CasualtyVisualVariant
  ) => void;
}

export function buildCasualtyCharacter(
  scene: BABYLON.Scene,
  position: BABYLON.Vector3,
  namePrefix = 'casualty',
  hasLight = true
): CasualtyRig {
  const root = new BABYLON.TransformNode(`${namePrefix}Root`, scene);
  root.position = position.clone();
  root.rotation.y = -Math.PI * 0.68;

  const shadowCasters: BABYLON.AbstractMesh[] = [];

  const camoTex = createCamoTexture(scene);
  const uniformMat = new BABYLON.StandardMaterial(`${namePrefix}UniformMat`, scene);
  uniformMat.diffuseTexture = camoTex;
  uniformMat.specularColor = new BABYLON.Color3(0.06, 0.07, 0.06);

  const vestMat = new BABYLON.StandardMaterial(`${namePrefix}VestMat`, scene);
  vestMat.diffuseColor = new BABYLON.Color3(0.24, 0.27, 0.21);
  vestMat.specularColor = new BABYLON.Color3(0.08, 0.09, 0.08);

  const helmetMat = new BABYLON.StandardMaterial(`${namePrefix}HelmetMat`, scene);
  helmetMat.diffuseColor = new BABYLON.Color3(0.2, 0.23, 0.19);
  helmetMat.specularColor = new BABYLON.Color3(0.14, 0.15, 0.13);

  const skinMat = new BABYLON.StandardMaterial(`${namePrefix}SkinMat`, scene);
  skinMat.diffuseColor = new BABYLON.Color3(0.72, 0.55, 0.45);
  skinMat.specularColor = new BABYLON.Color3(0.06, 0.05, 0.04);

  const bootMat = new BABYLON.StandardMaterial(`${namePrefix}BootMat`, scene);
  bootMat.diffuseColor = new BABYLON.Color3(0.14, 0.13, 0.11);

  const gloveMat = new BABYLON.StandardMaterial(`${namePrefix}GloveMat`, scene);
  gloveMat.diffuseColor = new BABYLON.Color3(0.16, 0.17, 0.15);

  const bloodMat = new BABYLON.StandardMaterial(`${namePrefix}BloodMat`, scene);
  bloodMat.diffuseColor = new BABYLON.Color3(0.42, 0.03, 0.04);
  bloodMat.emissiveColor = new BABYLON.Color3(0.14, 0.01, 0.015);
  bloodMat.specularColor = new BABYLON.Color3(0.35, 0.08, 0.08);
  bloodMat.alpha = 0.92;

  const matSurface = new BABYLON.StandardMaterial(`${namePrefix}TarpMat`, scene);
  matSurface.diffuseColor = new BABYLON.Color3(0.12, 0.15, 0.17);

  const tarp = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Tarp`,
    { width: 1.5, height: 0.03, depth: 2.3 },
    scene
  );
  tarp.parent = root;
  tarp.position = new BABYLON.Vector3(0, 0.015, 0.2);
  tarp.material = matSurface;
  tarp.receiveShadows = true;

  const caseMat = new BABYLON.StandardMaterial(`${namePrefix}CaseMat`, scene);
  caseMat.diffuseTexture = createMedCrossTexture(scene);
  const medCase = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}SideCase`,
    { width: 0.56, height: 0.24, depth: 0.42 },
    scene
  );
  medCase.parent = root;
  medCase.position = new BABYLON.Vector3(-0.78, 0.12, -0.15);
  medCase.rotation.y = 0.42;
  medCase.material = caseMat;
  medCase.receiveShadows = true;
  shadowCasters.push(medCase);

  const flareGlowMat = new BABYLON.StandardMaterial(`${namePrefix}FlareGlowMat`, scene);
  flareGlowMat.diffuseColor = new BABYLON.Color3(1, 0.2, 0.2);
  flareGlowMat.emissiveColor = new BABYLON.Color3(1, 0.18, 0.16);

  const flareTip = BABYLON.MeshBuilder.CreateSphere(
    `${namePrefix}FlareTip`,
    { diameter: 0.12, segments: 8 },
    scene
  );
  flareTip.parent = root;
  flareTip.position = new BABYLON.Vector3(0.86, 0.06, 0.42);
  flareTip.material = flareGlowMat;

  const distressLight = new BABYLON.PointLight(
    `${namePrefix}DistressLight`,
    position.add(new BABYLON.Vector3(0, 2.3, 0)),
    scene
  );
  distressLight.diffuse = new BABYLON.Color3(1, 0.28, 0.24);
  distressLight.intensity = hasLight ? 2.0 : 0;
  distressLight.range = 11;

  // Pelvis
  const pelvis = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Pelvis`,
    { width: 0.44, height: 0.24, depth: 0.3 },
    scene
  );
  pelvis.parent = root;
  pelvis.position = new BABYLON.Vector3(0, 0.18, -0.22);
  pelvis.material = uniformMat;
  shadowCasters.push(pelvis);

  // Torso group
  const torsoGroup = new BABYLON.TransformNode(`${namePrefix}TorsoGroup`, scene);
  torsoGroup.parent = root;
  torsoGroup.position = new BABYLON.Vector3(0, 0.26, -0.28);
  torsoGroup.rotation.x = -0.82;

  const chestMesh = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Chest`,
    { width: 0.48, height: 0.54, depth: 0.28 },
    scene
  );
  chestMesh.parent = torsoGroup;
  chestMesh.position = new BABYLON.Vector3(0, 0.28, 0);
  chestMesh.material = uniformMat;
  shadowCasters.push(chestMesh);

  const vest = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Vest`,
    { width: 0.51, height: 0.42, depth: 0.33 },
    scene
  );
  vest.parent = chestMesh;
  vest.position = new BABYLON.Vector3(0, 0.03, 0);
  vest.material = vestMat;
  shadowCasters.push(vest);

  for (let i = -1; i <= 1; i++) {
    const pouch = BABYLON.MeshBuilder.CreateBox(
      `${namePrefix}Pouch_${i}`,
      { width: 0.11, height: 0.15, depth: 0.07 },
      scene
    );
    pouch.parent = vest;
    pouch.position = new BABYLON.Vector3(i * 0.14, -0.09, 0.18);
    pouch.material = helmetMat;
  }

  const rucksack = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Pack`,
    { width: 0.46, height: 0.36, depth: 0.24 },
    scene
  );
  rucksack.parent = root;
  rucksack.position = new BABYLON.Vector3(0, 0.22, -0.64);
  rucksack.rotation.x = 0.22;
  rucksack.material = vestMat;
  shadowCasters.push(rucksack);

  // Head & Helmet
  const headGroup = new BABYLON.TransformNode(`${namePrefix}HeadGroup`, scene);
  headGroup.parent = torsoGroup;
  headGroup.position = new BABYLON.Vector3(0, 0.58, 0.02);
  headGroup.rotation.x = 0.55;

  const neck = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}Neck`,
    { diameter: 0.14, height: 0.12, tessellation: 10 },
    scene
  );
  neck.parent = headGroup;
  neck.position = new BABYLON.Vector3(0, 0.04, 0);
  neck.material = skinMat;

  const head = BABYLON.MeshBuilder.CreateSphere(
    `${namePrefix}Head`,
    { diameter: 0.26, segments: 12 },
    scene
  );
  head.parent = headGroup;
  head.position = new BABYLON.Vector3(0, 0.18, 0.02);
  head.scaling = new BABYLON.Vector3(0.88, 1.08, 0.96);
  head.material = skinMat;
  shadowCasters.push(head);

  const eyeGoggles = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}Goggles`,
    { width: 0.21, height: 0.06, depth: 0.08 },
    scene
  );
  eyeGoggles.parent = head;
  eyeGoggles.position = new BABYLON.Vector3(0, 0.05, 0.09);
  eyeGoggles.material = gloveMat;

  const helmet = BABYLON.MeshBuilder.CreateSphere(
    `${namePrefix}Helmet`,
    { diameter: 0.31, segments: 12, slice: 0.58 },
    scene
  );
  helmet.parent = headGroup;
  helmet.position = new BABYLON.Vector3(0, 0.21, 0);
  helmet.rotation.x = -0.18;
  helmet.material = helmetMat;
  shadowCasters.push(helmet);

  // Arms
  const leftArmGroup = new BABYLON.TransformNode(`${namePrefix}LeftArm`, scene);
  leftArmGroup.parent = torsoGroup;
  leftArmGroup.position = new BABYLON.Vector3(-0.29, 0.44, 0.02);

  const lUpper = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}LUpperArm`,
    { diameter: 0.13, height: 0.32, tessellation: 10 },
    scene
  );
  lUpper.parent = leftArmGroup;
  lUpper.position = new BABYLON.Vector3(-0.04, -0.14, 0.08);
  lUpper.rotation.x = -0.55;
  lUpper.rotation.z = -0.22;
  lUpper.material = uniformMat;

  const lForearm = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}LForearm`,
    { diameter: 0.11, height: 0.3, tessellation: 10 },
    scene
  );
  lForearm.parent = leftArmGroup;
  lForearm.position = new BABYLON.Vector3(0.08, -0.28, 0.25);
  lForearm.rotation.x = -1.2;
  lForearm.rotation.y = 0.45;
  lForearm.material = uniformMat;

  const lHand = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}LHand`,
    { width: 0.09, height: 0.06, depth: 0.12 },
    scene
  );
  lHand.parent = leftArmGroup;
  lHand.position = new BABYLON.Vector3(0.18, -0.33, 0.39);
  lHand.material = gloveMat;

  const rightArmGroup = new BABYLON.TransformNode(`${namePrefix}RightArm`, scene);
  rightArmGroup.parent = torsoGroup;
  rightArmGroup.position = new BABYLON.Vector3(0.29, 0.44, 0.02);

  const rUpper = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}RUpperArm`,
    { diameter: 0.13, height: 0.33, tessellation: 10 },
    scene
  );
  rUpper.parent = rightArmGroup;
  rUpper.position = new BABYLON.Vector3(0.09, -0.15, -0.05);
  rUpper.rotation.z = 0.35;
  rUpper.rotation.x = 0.25;
  rUpper.material = uniformMat;

  const rForearm = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}RForearm`,
    { diameter: 0.11, height: 0.31, tessellation: 10 },
    scene
  );
  rForearm.parent = rightArmGroup;
  rForearm.position = new BABYLON.Vector3(0.18, -0.37, -0.1);
  rForearm.rotation.z = 0.18;
  rForearm.material = uniformMat;

  const rHand = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}RHand`,
    { width: 0.09, height: 0.06, depth: 0.12 },
    scene
  );
  rHand.parent = rightArmGroup;
  rHand.position = new BABYLON.Vector3(0.21, -0.52, -0.1);
  rHand.material = gloveMat;

  // Legs
  const lThigh = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}LThigh`,
    { diameter: 0.19, height: 0.44, tessellation: 10 },
    scene
  );
  lThigh.parent = root;
  lThigh.position = new BABYLON.Vector3(-0.17, 0.2, 0.05);
  lThigh.rotation.x = Math.PI / 2 - 0.32;
  lThigh.rotation.y = -0.16;
  lThigh.material = uniformMat;

  const lShin = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}LShin`,
    { diameter: 0.15, height: 0.44, tessellation: 10 },
    scene
  );
  lShin.parent = root;
  lShin.position = new BABYLON.Vector3(-0.23, 0.16, 0.44);
  lShin.rotation.x = Math.PI / 2 + 0.42;
  lShin.rotation.y = -0.14;
  lShin.material = uniformMat;

  const lBoot = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}LBoot`,
    { width: 0.13, height: 0.16, depth: 0.27 },
    scene
  );
  lBoot.parent = root;
  lBoot.position = new BABYLON.Vector3(-0.26, 0.09, 0.68);
  lBoot.rotation.y = -0.14;
  lBoot.material = bootMat;

  const rThigh = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}RThigh`,
    { diameter: 0.19, height: 0.46, tessellation: 10 },
    scene
  );
  rThigh.parent = root;
  rThigh.position = new BABYLON.Vector3(0.15, 0.14, 0.06);
  rThigh.rotation.x = Math.PI / 2;
  rThigh.rotation.y = 0.08;
  rThigh.material = uniformMat;

  const rShin = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}RShin`,
    { diameter: 0.15, height: 0.45, tessellation: 10 },
    scene
  );
  rShin.parent = root;
  rShin.position = new BABYLON.Vector3(0.19, 0.12, 0.5);
  rShin.rotation.x = Math.PI / 2;
  rShin.rotation.y = 0.08;
  rShin.material = uniformMat;

  const rBoot = BABYLON.MeshBuilder.CreateBox(
    `${namePrefix}RBoot`,
    { width: 0.13, height: 0.16, depth: 0.27 },
    scene
  );
  rBoot.parent = root;
  rBoot.position = new BABYLON.Vector3(0.22, 0.11, 0.78);
  rBoot.rotation.y = 0.08;
  rBoot.rotation.z = 0.18;
  rBoot.material = bootMat;

  // Wound wrap & Blood Pool
  const woundWrap = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}WoundZone`,
    { diameter: 0.2, height: 0.16, tessellation: 12 },
    scene
  );
  woundWrap.parent = root;
  woundWrap.position = new BABYLON.Vector3(0.17, 0.14, 0.25);
  woundWrap.rotation.x = Math.PI / 2;
  woundWrap.rotation.y = 0.08;
  woundWrap.material = bloodMat;

  const bloodPool = BABYLON.MeshBuilder.CreateDisc(
    `${namePrefix}BloodPool`,
    { radius: 0.32, tessellation: 18 },
    scene
  );
  bloodPool.parent = root;
  bloodPool.position = new BABYLON.Vector3(0.22, 0.035, 0.34);
  bloodPool.rotation.x = Math.PI / 2;
  bloodPool.material = bloodMat;

  // Tourniquet & Dressing
  const tourniquetGroup = new BABYLON.TransformNode(`${namePrefix}TqGroup`, scene);
  tourniquetGroup.parent = root;
  tourniquetGroup.position = new BABYLON.Vector3(0.15, 0.15, 0.06);
  tourniquetGroup.rotation.y = 0.08;

  const tqStrapMat = new BABYLON.StandardMaterial(`${namePrefix}TqStrap`, scene);
  tqStrapMat.diffuseColor = new BABYLON.Color3(0.08, 0.09, 0.1);
  const tqOrangeMat = new BABYLON.StandardMaterial(`${namePrefix}TqOrange`, scene);
  tqOrangeMat.diffuseColor = new BABYLON.Color3(0.95, 0.42, 0.08);
  tqOrangeMat.emissiveColor = new BABYLON.Color3(0.18, 0.05, 0);
  const gauzeMat = new BABYLON.StandardMaterial(`${namePrefix}Gauze`, scene);
  gauzeMat.diffuseColor = new BABYLON.Color3(0.88, 0.9, 0.91);

  const strap = BABYLON.MeshBuilder.CreateTorus(
    `${namePrefix}TqStrapMesh`,
    { diameter: 0.21, thickness: 0.04, tessellation: 16 },
    scene
  );
  strap.parent = tourniquetGroup;
  strap.material = tqStrapMat;

  const windlass = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}TqWindlass`,
    { diameter: 0.03, height: 0.16, tessellation: 8 },
    scene
  );
  windlass.parent = tourniquetGroup;
  windlass.position = new BABYLON.Vector3(0, 0.11, 0);
  windlass.rotation.z = Math.PI / 2;
  windlass.material = tqOrangeMat;

  const dressing = BABYLON.MeshBuilder.CreateCylinder(
    `${namePrefix}Dressing`,
    { diameter: 0.205, height: 0.14, tessellation: 12 },
    scene
  );
  dressing.parent = tourniquetGroup;
  dressing.position = new BABYLON.Vector3(0.015, 0, 0.19);
  dressing.rotation.x = Math.PI / 2;
  dressing.material = gauzeMat;

  tourniquetGroup.setEnabled(false);

  let breathPhase = 0;

  const setVisible = (visible: boolean) => {
    root.setEnabled(visible);
    distressLight.setEnabled(visible && hasLight);
  };

  const resetSeatedLimbPose = () => {
    tarp.setEnabled(true);
    medCase.setEnabled(true);
    flareTip.setEnabled(true);
    pelvis.position.set(0, 0.18, -0.22);
    torsoGroup.position.set(0, 0.26, -0.28);
    lThigh.position.set(-0.17, 0.2, 0.05);
    lThigh.rotation.set(Math.PI / 2 - 0.32, -0.16, 0);
    lShin.position.set(-0.23, 0.16, 0.44);
    lShin.rotation.set(Math.PI / 2 + 0.42, -0.14, 0);
    lBoot.position.set(-0.26, 0.09, 0.68);
    lBoot.rotation.set(0, -0.14, 0);
    rThigh.position.set(0.15, 0.14, 0.06);
    rThigh.rotation.set(Math.PI / 2, 0.08, 0);
    rShin.position.set(0.19, 0.12, 0.5);
    rShin.rotation.set(Math.PI / 2, 0.08, 0);
    rBoot.position.set(0.22, 0.11, 0.78);
    rBoot.rotation.set(0, 0.08, 0.18);
    leftArmGroup.rotation.set(0, 0, 0);
    rightArmGroup.rotation.set(0, 0, 0);
  };

  const updateAnimation = (
    dt: number,
    elapsed: number,
    patient: PatientState,
    variant: CasualtyVisualVariant
  ) => {
    const isHemorrhage = variant === 'hemorrhage' || variant === 'post_tourniquet';
    woundWrap.setEnabled(isHemorrhage);
    bloodPool.setEnabled(variant === 'hemorrhage' || variant === 'post_tourniquet');
    rucksack.setEnabled(variant !== 'unresponsive' && variant !== 'combative');

    if (variant === 'combative') {
      tarp.setEnabled(patient.restrained);
      medCase.setEnabled(patient.restrained);
      flareTip.setEnabled(false);
      tourniquetGroup.setEnabled(false);

      if (!patient.restrained) {
        // Upright running & combative defensive arm-swing pose
        const stride = Math.sin(elapsed * 13.5);
        const oppStride = -stride;

        pelvis.position.set(0, 0.94 + Math.abs(stride) * 0.05, 0);
        torsoGroup.position.set(0, 1.04 + Math.abs(stride) * 0.05, 0);
        torsoGroup.rotation.x = 0.22; // Leaning forward in sprint
        chestMesh.scaling.z = 1 + Math.sin(elapsed * 9) * 0.05;

        headGroup.rotation.x = -0.15;
        headGroup.rotation.y = Math.sin(elapsed * 4.5) * 0.26;

        // Running legs
        lThigh.position.set(-0.14, 0.76, stride * 0.14);
        lThigh.rotation.set(stride * 0.65, 0, 0);
        lShin.position.set(-0.14, 0.36 + Math.max(0, stride) * 0.14, stride * 0.22 - 0.08);
        lShin.rotation.set(stride * 0.45 - 0.35, 0, 0);
        lBoot.position.set(-0.14, 0.1 + Math.max(0, stride) * 0.22, stride * 0.28 - 0.04);
        lBoot.rotation.set(0, 0, 0);

        rThigh.position.set(0.14, 0.76, oppStride * 0.14);
        rThigh.rotation.set(oppStride * 0.65, 0, 0);
        rShin.position.set(0.14, 0.36 + Math.max(0, oppStride) * 0.14, oppStride * 0.22 - 0.08);
        rShin.rotation.set(oppStride * 0.45 - 0.35, 0, 0);
        rBoot.position.set(0.14, 0.1 + Math.max(0, oppStride) * 0.22, oppStride * 0.28 - 0.04);
        rBoot.rotation.set(0, 0, 0);

        // Raised combative flailing arms
        leftArmGroup.rotation.x = -1.15 + Math.sin(elapsed * 11) * 0.45;
        leftArmGroup.rotation.z = -0.25 + Math.cos(elapsed * 8) * 0.2;
        rightArmGroup.rotation.x = -1.25 + Math.cos(elapsed * 11.5) * 0.5;
        rightArmGroup.rotation.z = 0.28 + Math.sin(elapsed * 8) * 0.22;

        distressLight.diffuse = new BABYLON.Color3(1.0, 0.45, 0.12);
        distressLight.intensity = hasLight ? 2.1 + Math.sin(elapsed * 8) * 0.5 : 0;
        return;
      }

      // Restrained seated posture on ground
      resetSeatedLimbPose();
      const breathFreq = (patient.respiratoryRate / 60) * Math.PI * 2;
      breathPhase += dt * breathFreq;
      const wave = Math.sin(breathPhase);
      torsoGroup.rotation.x = patient.agitationStabilized ? -0.45 : -0.32;
      chestMesh.scaling.z = 1 + wave * (patient.agitationStabilized ? 0.04 : 0.085);
      headGroup.rotation.x = 0.3;
      headGroup.rotation.y = patient.agitationStabilized ? 0 : Math.sin(elapsed * 4.2) * 0.22;
      if (!patient.agitationStabilized) {
        leftArmGroup.rotation.x = -0.35 + Math.sin(elapsed * 6) * 0.12;
        rightArmGroup.rotation.x = -0.35 - Math.sin(elapsed * 6) * 0.12;
      }
      distressLight.diffuse = patient.agitationStabilized
        ? new BABYLON.Color3(0.3, 0.92, 0.72)
        : new BABYLON.Color3(1.0, 0.55, 0.18);
      distressLight.intensity = hasLight ? 1.7 : 0;
      return;
    }

    resetSeatedLimbPose();

    if (variant === 'unresponsive') {
      // Lying flat supine for CPR
      const hasSpontaneous = patient.cprProgress >= 100;
      const breathFreq = hasSpontaneous ? (16 / 60) * Math.PI * 2 : 0;
      breathPhase += dt * breathFreq;
      const wave = hasSpontaneous ? Math.sin(breathPhase) : 0;

      torsoGroup.rotation.x = -1.46;
      chestMesh.scaling.z = 1 + wave * 0.045;
      headGroup.rotation.y = hasSpontaneous ? Math.sin(elapsed * 0.4) * 0.06 : 0.12;
      headGroup.rotation.x = 1.05;
      tourniquetGroup.setEnabled(false);
      distressLight.diffuse = new BABYLON.Color3(0.4, 0.85, 1.0);
      distressLight.intensity = hasLight ? 1.5 + Math.sin(elapsed * 3) * 0.3 : 0;
      return;
    }

    if (variant === 'allergic') {
      const breathFreq = (patient.respiratoryRate / 60) * Math.PI * 2;
      breathPhase += dt * breathFreq;
      const wave = Math.sin(breathPhase);
      torsoGroup.rotation.x = -0.35 + wave * 0.03; // Sitting upright leaning forward
      chestMesh.scaling.z = 1 + wave * (patient.airwayStabilized ? 0.045 : 0.095);
      headGroup.rotation.x = 0.25 + (patient.airwayStabilized ? 0 : Math.sin(elapsed * 4) * 0.06);
      headGroup.rotation.y = patient.airwayStabilized ? 0 : Math.sin(elapsed * 2.1) * 0.18;
      tourniquetGroup.setEnabled(false);
      distressLight.diffuse = patient.airwayStabilized
        ? new BABYLON.Color3(0.35, 0.9, 0.7)
        : new BABYLON.Color3(1.0, 0.55, 0.18);
      distressLight.intensity = hasLight ? 1.7 + Math.sin(elapsed * 4) * 0.35 : 0;
      return;
    }

    if (variant === 'minor_wound') {
      breathPhase += dt * ((16 / 60) * Math.PI * 2);
      const wave = Math.sin(breathPhase);
      torsoGroup.rotation.x = -0.45 + wave * 0.015;
      chestMesh.scaling.z = 1 + wave * 0.035;
      headGroup.rotation.x = 0.32;
      headGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.08;
      tourniquetGroup.setEnabled(patient.secondaryWoundClosed);
      distressLight.diffuse = new BABYLON.Color3(0.95, 0.78, 0.28);
      distressLight.intensity = hasLight ? 1.3 : 0;
      return;
    }

    // Standard Hemorrhage / Post-Tourniquet casualty
    const breathFreq = (patient.respiratoryRate / 60) * Math.PI * 2;
    breathPhase += dt * breathFreq;
    const breathAmp = patient.bleedingControlled ? 0.045 : 0.075;
    const breathWave = Math.sin(breathPhase);

    chestMesh.scaling.z = 1 + breathWave * breathAmp;
    chestMesh.scaling.x = 1 + breathWave * (breathAmp * 0.45);
    torsoGroup.rotation.x = -0.82 + breathWave * 0.025;

    if (!patient.alive) {
      headGroup.rotation.y = 0.35;
      headGroup.rotation.x = 0.85;
    } else if (!patient.bleedingControlled) {
      headGroup.rotation.y = Math.sin(elapsed * 1.6) * 0.14;
      headGroup.rotation.x = 0.55 + Math.sin(elapsed * 3.1) * 0.05;
      leftArmGroup.rotation.z = Math.sin(elapsed * 7.5) * 0.025;
    } else {
      headGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.05;
      headGroup.rotation.x = 0.48 + breathWave * 0.015;
      leftArmGroup.rotation.z = 0;
    }

    const lostFactor = Math.max(0, 100 - patient.bloodVolumePercent) / 60;
    const poolScale = 1 + Math.min(1.1, lostFactor * 1.25);
    bloodPool.scaling.set(poolScale, poolScale, 1);

    tourniquetGroup.setEnabled(patient.bleedingControlled);

    const flarePulse = 1.45 + Math.sin(elapsed * 4.8) * 0.45 + Math.sin(elapsed * 11) * 0.15;
    distressLight.diffuse = new BABYLON.Color3(1, 0.28, 0.24);
    distressLight.intensity = hasLight
      ? patient.bleedingControlled
        ? flarePulse * 0.65
        : flarePulse
      : 0;
    flareGlowMat.emissiveColor.set(0.85 + Math.sin(elapsed * 5) * 0.15, 0.14, 0.12);
  };

  return {
    root,
    torsoGroup,
    chestMesh,
    headGroup,
    leftArmGroup,
    rightArmGroup,
    bloodPool,
    tourniquetGroup,
    distressLight,
    shadowCasters,
    setVisible,
    updateAnimation,
  };
}

export interface FirstPersonMedicalRig {
  root: BABYLON.TransformNode;
  setOpen: (open: boolean) => void;
  setActiveTool: (tool: EquipmentTool | null) => void;
  setTaskPose: (pose: HandTaskPose) => void;
  triggerApplyAnimation: (tool: EquipmentTool) => void;
  triggerTaskAnimation: (pose: HandTaskPose, duration?: number) => void;
  triggerTaskPulse: () => void;
  update: (dt: number, elapsed: number, moveSpeedFactor: number) => void;
}

function createGlovedHand(
  scene: BABYLON.Scene,
  name: string,
  side: 'left' | 'right',
  sleeveMat: BABYLON.StandardMaterial,
  cuffMat: BABYLON.StandardMaterial,
  gloveMat: BABYLON.StandardMaterial,
  watchMat?: BABYLON.StandardMaterial
): BABYLON.TransformNode {
  const armRoot = new BABYLON.TransformNode(`${name}ArmRoot`, scene);
  const s = side === 'left' ? -1 : 1;

  // Forearm tactical sleeve extending back toward camera shoulder
  const forearm = BABYLON.MeshBuilder.CreateCylinder(
    `${name}Forearm`,
    { diameterTop: 0.088, diameterBottom: 0.115, height: 0.34, tessellation: 12 },
    scene
  );
  forearm.parent = armRoot;
  forearm.position = new BABYLON.Vector3(0, -0.02, -0.18);
  forearm.rotation.x = Math.PI / 2;
  forearm.material = sleeveMat;
  forearm.renderingGroupId = 1;

  // Wrist strap / cuff
  const cuff = BABYLON.MeshBuilder.CreateCylinder(
    `${name}Cuff`,
    { diameter: 0.092, height: 0.045, tessellation: 12 },
    scene
  );
  cuff.parent = armRoot;
  cuff.position = new BABYLON.Vector3(0, -0.015, -0.02);
  cuff.rotation.x = Math.PI / 2;
  cuff.material = cuffMat;
  cuff.renderingGroupId = 1;

  if (side === 'left' && watchMat) {
    const watch = BABYLON.MeshBuilder.CreateBox(
      `${name}WristMonitor`,
      { width: 0.055, height: 0.018, depth: 0.05 },
      scene
    );
    watch.parent = armRoot;
    watch.position = new BABYLON.Vector3(0.015, 0.04, -0.05);
    watch.material = watchMat;
    watch.renderingGroupId = 1;
  }

  // Nitrile-gloved palm
  const palm = BABYLON.MeshBuilder.CreateBox(
    `${name}Palm`,
    { width: 0.086, height: 0.036, depth: 0.095 },
    scene
  );
  palm.parent = armRoot;
  palm.position = new BABYLON.Vector3(0, -0.01, 0.045);
  palm.material = gloveMat;
  palm.renderingGroupId = 1;

  // Thumb
  const thumb = BABYLON.MeshBuilder.CreateBox(
    `${name}Thumb`,
    { width: 0.024, height: 0.024, depth: 0.058 },
    scene
  );
  thumb.parent = armRoot;
  thumb.position = new BABYLON.Vector3(-s * 0.048, 0.002, 0.048);
  thumb.rotation.y = -s * 0.45;
  thumb.rotation.x = 0.2;
  thumb.material = gloveMat;
  thumb.renderingGroupId = 1;

  // 4 Articulated Fingers slightly curved forward
  for (let f = 0; f < 4; f++) {
    const finger = BABYLON.MeshBuilder.CreateBox(
      `${name}Finger_${f}`,
      { width: 0.018, height: 0.022, depth: 0.068 },
      scene
    );
    finger.parent = armRoot;
    finger.position = new BABYLON.Vector3(-0.03 + f * 0.02, -0.018, 0.115);
    finger.rotation.x = 0.34;
    finger.material = gloveMat;
    finger.renderingGroupId = 1;
  }

  return armRoot;
}

export function buildFirstPersonMedicalView(
  scene: BABYLON.Scene,
  camera: BABYLON.UniversalCamera
): FirstPersonMedicalRig {
  const root = new BABYLON.TransformNode('fpHandsRoot', scene);
  root.parent = camera;
  root.position = new BABYLON.Vector3(0, 0, 0);

  const sleeveMat = new BABYLON.StandardMaterial('fpSleeveMat', scene);
  sleeveMat.diffuseTexture = createCamoTexture(scene);
  sleeveMat.specularColor = new BABYLON.Color3(0.05, 0.06, 0.05);

  const cuffMat = new BABYLON.StandardMaterial('fpCuffMat', scene);
  cuffMat.diffuseColor = new BABYLON.Color3(0.12, 0.14, 0.13);

  // Blue-slate nitrile medical gloves
  const gloveMat = new BABYLON.StandardMaterial('fpNitrileGloveMat', scene);
  gloveMat.diffuseColor = new BABYLON.Color3(0.2, 0.42, 0.56);
  gloveMat.specularColor = new BABYLON.Color3(0.25, 0.3, 0.35);

  const watchMat = new BABYLON.StandardMaterial('fpWristWatchMat', scene);
  watchMat.diffuseColor = new BABYLON.Color3(0.08, 0.12, 0.14);
  watchMat.emissiveColor = new BABYLON.Color3(0.14, 0.55, 0.62);

  const pouchMat = new BABYLON.StandardMaterial('fpPouchMat', scene);
  pouchMat.diffuseTexture = createMedCrossTexture(scene);

  const strapMat = new BABYLON.StandardMaterial('fpStrapMat', scene);
  strapMat.diffuseColor = new BABYLON.Color3(0.09, 0.1, 0.11);

  const orangeMat = new BABYLON.StandardMaterial('fpOrangeMat', scene);
  orangeMat.diffuseColor = new BABYLON.Color3(0.95, 0.42, 0.08);
  orangeMat.emissiveColor = new BABYLON.Color3(0.16, 0.04, 0);

  const gauzeMat = new BABYLON.StandardMaterial('fpGauzeMat', scene);
  gauzeMat.diffuseColor = new BABYLON.Color3(0.9, 0.93, 0.95);

  const salineMat = new BABYLON.StandardMaterial('fpSalineMat', scene);
  salineMat.diffuseColor = new BABYLON.Color3(0.45, 0.78, 0.9);
  salineMat.alpha = 0.8;

  const metalMat = new BABYLON.StandardMaterial('fpMetalMat', scene);
  metalMat.diffuseColor = new BABYLON.Color3(0.72, 0.76, 0.8);

  const aedMat = new BABYLON.StandardMaterial('fpAedMat', scene);
  aedMat.diffuseColor = new BABYLON.Color3(0.86, 0.22, 0.22);
  aedMat.emissiveColor = new BABYLON.Color3(0.12, 0.02, 0.02);

  // Build Left & Right Articulated Gloved Hands
  const leftHand = createGlovedHand(
    scene,
    'fpLeft',
    'left',
    sleeveMat,
    cuffMat,
    gloveMat,
    watchMat
  );
  leftHand.position = new BABYLON.Vector3(-0.28, -0.32, 0.44);

  const rightHand = createGlovedHand(
    scene,
    'fpRight',
    'right',
    sleeveMat,
    cuffMat,
    gloveMat
  );
  rightHand.position = new BABYLON.Vector3(0.28, -0.32, 0.44);

  // Trauma pouch held in left hand when kit is open
  const pouch = BABYLON.MeshBuilder.CreateBox(
    'fpTraumaPouch',
    { width: 0.18, height: 0.11, depth: 0.14 },
    scene
  );
  pouch.parent = leftHand;
  pouch.position = new BABYLON.Vector3(0.03, 0.04, 0.07);
  pouch.material = pouchMat;
  pouch.renderingGroupId = 1;
  pouch.setEnabled(false);

  // Equipment attached to right hand for contextual tasks
  const rightItemAnchor = new BABYLON.TransformNode('fpRightItemAnchor', scene);
  rightItemAnchor.parent = rightHand;
  rightItemAnchor.position = new BABYLON.Vector3(-0.02, 0.035, 0.08);

  // 1. Tourniquet & Gauze
  const bleedingGroup = new BABYLON.TransformNode('fpBleedingGroup', scene);
  bleedingGroup.parent = rightItemAnchor;

  const tqLoop = BABYLON.MeshBuilder.CreateTorus(
    'fpTqLoop',
    { diameter: 0.095, thickness: 0.02, tessellation: 16 },
    scene
  );
  tqLoop.parent = bleedingGroup;
  tqLoop.rotation.x = Math.PI / 2.2;
  tqLoop.material = strapMat;
  tqLoop.renderingGroupId = 1;

  const tqRod = BABYLON.MeshBuilder.CreateCylinder(
    'fpTqRod',
    { diameter: 0.016, height: 0.11, tessellation: 10 },
    scene
  );
  tqRod.parent = bleedingGroup;
  tqRod.position = new BABYLON.Vector3(0, 0.035, 0);
  tqRod.rotation.z = Math.PI / 2;
  tqRod.material = orangeMat;
  tqRod.renderingGroupId = 1;

  const gauzeRoll = BABYLON.MeshBuilder.CreateCylinder(
    'fpGauzeRoll',
    { diameter: 0.055, height: 0.065, tessellation: 12 },
    scene
  );
  gauzeRoll.parent = leftHand;
  gauzeRoll.position = new BABYLON.Vector3(0.01, -0.01, 0.08);
  gauzeRoll.material = gauzeMat;
  gauzeRoll.renderingGroupId = 1;
  gauzeRoll.setEnabled(false);

  // 2. IV Saline Bag (held in left hand during IV task)
  const ivGroup = new BABYLON.TransformNode('fpIvGroup', scene);
  ivGroup.parent = leftHand;
  ivGroup.position = new BABYLON.Vector3(0.02, 0.06, 0.08);
  ivGroup.setEnabled(false);

  const ivBag = BABYLON.MeshBuilder.CreateBox(
    'fpIvBag',
    { width: 0.09, height: 0.13, depth: 0.035 },
    scene
  );
  ivBag.parent = ivGroup;
  ivBag.material = salineMat;
  ivBag.renderingGroupId = 1;

  // 3. Suture Needle Driver (in right hand)
  const sutureGroup = new BABYLON.TransformNode('fpSutureGroup', scene);
  sutureGroup.parent = rightItemAnchor;
  sutureGroup.setEnabled(false);

  const needleDriver = BABYLON.MeshBuilder.CreateCylinder(
    'fpNeedleDriver',
    { diameter: 0.012, height: 0.13, tessellation: 8 },
    scene
  );
  needleDriver.parent = sutureGroup;
  needleDriver.rotation.x = Math.PI / 2.2;
  needleDriver.material = metalMat;
  needleDriver.renderingGroupId = 1;

  // 4. Emergency Auto-Injector (in right hand)
  const epiGroup = new BABYLON.TransformNode('fpEpiGroup', scene);
  epiGroup.parent = rightItemAnchor;
  epiGroup.setEnabled(false);

  const epiPen = BABYLON.MeshBuilder.CreateCylinder(
    'fpEpiPen',
    { diameter: 0.024, height: 0.12, tessellation: 10 },
    scene
  );
  epiPen.parent = epiGroup;
  epiPen.material = gauzeMat;
  epiPen.renderingGroupId = 1;

  const epiCap = BABYLON.MeshBuilder.CreateCylinder(
    'fpEpiCap',
    { diameter: 0.026, height: 0.035, tessellation: 10 },
    scene
  );
  epiCap.parent = epiGroup;
  epiCap.position.y = -0.055;
  epiCap.material = orangeMat;
  epiCap.renderingGroupId = 1;

  // 5. AED Pad indicator (in right hand when hovering CPR/AED)
  const aedGroup = new BABYLON.TransformNode('fpAedGroup', scene);
  aedGroup.parent = rightItemAnchor;
  aedGroup.setEnabled(false);

  const aedPad = BABYLON.MeshBuilder.CreateBox(
    'fpAedPad',
    { width: 0.08, height: 0.015, depth: 0.1 },
    scene
  );
  aedPad.parent = aedGroup;
  aedPad.material = aedMat;
  aedPad.renderingGroupId = 1;

  // 6. Oxygen & Calming Mask (held when calming combative/agitated patient)
  const calmGroup = new BABYLON.TransformNode('fpCalmGroup', scene);
  calmGroup.parent = rightItemAnchor;
  calmGroup.setEnabled(false);

  const maskCone = BABYLON.MeshBuilder.CreateCylinder(
    'fpCalmMask',
    { diameterTop: 0.04, diameterBottom: 0.09, height: 0.075, tessellation: 12 },
    scene
  );
  maskCone.parent = calmGroup;
  maskCone.rotation.x = Math.PI / 2;
  maskCone.material = salineMat;
  maskCone.renderingGroupId = 1;

  let isOpen = false;
  let activeTool: EquipmentTool | null = 'bleeding';
  let currentPose: HandTaskPose = 'idle';
  let applyAnimTimer = 0;
  let pulseTimer = 0;

  const syncEquipmentMeshes = () => {
    const showTool = isOpen || applyAnimTimer > 0 || currentPose !== 'idle';
    pouch.setEnabled(isOpen && currentPose === 'kit_open');
    gauzeRoll.setEnabled(
      currentPose === 'apply_bleeding' || currentPose === 'apply_suture'
    );

    bleedingGroup.setEnabled(
      showTool &&
        (currentPose === 'apply_bleeding' ||
          (currentPose === 'kit_open' && (!activeTool || activeTool === 'bleeding')))
    );
    ivGroup.setEnabled(
      showTool &&
        (currentPose === 'apply_iv' || (currentPose === 'kit_open' && activeTool === 'iv'))
    );
    sutureGroup.setEnabled(
      showTool &&
        (currentPose === 'apply_suture' ||
          (currentPose === 'kit_open' && activeTool === 'suture'))
    );
    epiGroup.setEnabled(
      showTool &&
        (currentPose === 'apply_epinephrine' ||
          (currentPose === 'kit_open' && activeTool === 'epinephrine'))
    );
    aedGroup.setEnabled(
      showTool && currentPose === 'kit_open' && activeTool === 'cpr'
    );
    calmGroup.setEnabled(
      showTool &&
        (currentPose === 'apply_calm' || (currentPose === 'kit_open' && activeTool === 'calm'))
    );
  };

  const setOpen = (open: boolean) => {
    isOpen = open;
    if (open) {
      currentPose = 'kit_open';
    } else if (currentPose === 'kit_open') {
      currentPose = 'idle';
    }
    syncEquipmentMeshes();
  };

  const setActiveTool = (tool: EquipmentTool | null) => {
    activeTool = tool;
    syncEquipmentMeshes();
  };

  const setTaskPose = (pose: HandTaskPose) => {
    currentPose = pose;
    syncEquipmentMeshes();
  };

  const triggerApplyAnimation = (tool: EquipmentTool) => {
    activeTool = tool;
    applyAnimTimer = 1.4;
    if (tool === 'bleeding') currentPose = 'apply_bleeding';
    else if (tool === 'cpr') currentPose = 'apply_cpr';
    else if (tool === 'iv') currentPose = 'apply_iv';
    else if (tool === 'epinephrine') currentPose = 'apply_epinephrine';
    else if (tool === 'suture') currentPose = 'apply_suture';
    else if (tool === 'calm') currentPose = 'apply_calm';
    syncEquipmentMeshes();
  };

  const triggerTaskAnimation = (pose: HandTaskPose, duration = 0.95) => {
    applyAnimTimer = duration;
    currentPose = pose;
    syncEquipmentMeshes();
  };

  const triggerTaskPulse = () => {
    pulseTimer = 0.28;
  };

  const update = (dt: number, elapsed: number, moveSpeedFactor: number) => {
    if (applyAnimTimer > 0) {
      applyAnimTimer = Math.max(0, applyAnimTimer - dt);
      if (applyAnimTimer === 0 && !isOpen && currentPose !== 'idle') {
        currentPose = 'idle';
        syncEquipmentMeshes();
      }
    }
    if (pulseTimer > 0) {
      pulseTimer = Math.max(0, pulseTimer - dt);
    }

    const pulseAmt = Math.sin((pulseTimer / 0.28) * Math.PI);

    // Target transforms for left & right hands by current task pose
    let lx = -0.27;
    let ly = -0.32;
    let lz = 0.44;
    let lrx = 0.14;
    let lry = 0.24;
    let lrz = -0.18;

    let rx = 0.27;
    let ry = -0.32;
    let rz = 0.44;
    let rrx = 0.14;
    let rry = -0.24;
    let rrz = 0.18;

    const bobX = Math.sin(elapsed * 6.5) * 0.008 * moveSpeedFactor;
    const bobY = Math.abs(Math.cos(elapsed * 6.5)) * 0.011 * moveSpeedFactor;

    switch (currentPose) {
      case 'idle':
        lx += bobX;
        ly += bobY;
        rx -= bobX;
        ry += bobY;
        break;

      case 'grab':
        // Reaches forward briskly with both gloved hands to collect field trauma/AED/IV pack
        lx = -0.14;
        ly = -0.18;
        lz = 0.62;
        lrx = -0.22;
        lry = 0.26;
        lrz = -0.08;

        rx = 0.14;
        ry = -0.18;
        rz = 0.62;
        rrx = -0.22;
        rry = -0.26;
        rrz = 0.08;
        break;

      case 'restrain':
        // Both hands shoot forward in strong grappling/containment hold to restrain fleeing patient
        lx = -0.13;
        ly = -0.14 + Math.sin(elapsed * 14) * 0.018;
        lz = 0.65;
        lrx = -0.08;
        lry = 0.42;
        lrz = -0.32;

        rx = 0.13;
        ry = -0.14 - Math.sin(elapsed * 14) * 0.018;
        rz = 0.65;
        rrx = -0.08;
        rry = -0.42;
        rrz = 0.32;
        break;

      case 'device':
        // Left hand braces, right hand extends forward toggling beacon switch / regulator valve
        lx = -0.22;
        ly = -0.25;
        lz = 0.46;
        lrx = 0.1;
        lry = 0.22;
        lrz = -0.15;

        rx = 0.12;
        ry = -0.14 + Math.sin(elapsed * 12) * 0.015;
        rz = 0.63;
        rrx = -0.12;
        rry = -0.15;
        rrz = Math.sin(elapsed * 10) * 0.18;
        break;

      case 'assess':
        lx = -0.15;
        ly = -0.17;
        lz = 0.54;
        lrx = 0.05;
        lry = 0.28;
        lrz = -0.1;

        rx = 0.16;
        ry = -0.19;
        rz = 0.52;
        rrx = 0.12;
        rry = -0.22;
        rrz = 0.1;
        break;

      case 'kit_open':
        lx = -0.2;
        ly = -0.21;
        lz = 0.5;
        lrx = 0.22;
        lry = 0.36;
        lrz = -0.14;

        rx = 0.22;
        ry = -0.2;
        rz = 0.5;
        rrx = 0.18;
        rry = -0.35;
        rrz = 0.14;
        break;

      case 'apply_bleeding':
        lx = -0.09;
        ly = -0.18 - Math.abs(Math.sin(elapsed * 5)) * 0.018;
        lz = 0.52;
        lrx = 0.34;
        lry = 0.38;
        lrz = -0.2;

        rx = 0.1;
        ry = -0.16 + Math.sin(elapsed * 7) * 0.015;
        rz = 0.52;
        rrx = 0.3;
        rry = -0.4;
        rrz = Math.sin(elapsed * 8) * 0.24;
        tqRod.rotation.y += dt * 9;
        break;

      case 'apply_cpr': {
        // Interlocked hands centered in lower foreground driving compressions
        const pushDown = pulseAmt * 0.085;
        lx = -0.03;
        ly = -0.2 - pushDown;
        lz = 0.54;
        lrx = 0.42;
        lry = 0.45;
        lrz = -0.05;

        rx = 0.02;
        ry = -0.17 - pushDown;
        rz = 0.54;
        rrx = 0.42;
        rry = -0.45;
        rrz = 0.05;
        break;
      }

      case 'apply_iv':
        lx = -0.17;
        ly = -0.17;
        lz = 0.52;
        lrx = 0.12;
        lry = 0.32;
        lrz = -0.12;

        rx = 0.14;
        ry = -0.21 + Math.sin(elapsed * 4) * 0.012;
        rz = 0.54;
        rrx = 0.28;
        rry = -0.44;
        rrz = 0.2;
        break;

      case 'apply_epinephrine':
        lx = -0.18;
        ly = -0.23;
        lz = 0.5;
        lrx = 0.2;
        lry = 0.35;
        lrz = -0.15;

        rx = 0.12;
        ry = -0.17 - Math.abs(Math.sin(elapsed * 3)) * 0.025;
        rz = 0.52;
        rrx = 0.45;
        rry = -0.25;
        rrz = 0.15;
        break;

      case 'apply_suture': {
        const stitchArc = pulseAmt * 0.28;
        lx = -0.13;
        ly = -0.2;
        lz = 0.52;
        lrx = 0.28;
        lry = 0.4;
        lrz = -0.15;

        rx = 0.12 - pulseAmt * 0.06;
        ry = -0.18 + Math.sin(elapsed * 3) * 0.01;
        rz = 0.53;
        rrx = 0.32;
        rry = -0.42 - stitchArc;
        rrz = 0.24 + stitchArc;
        break;
      }

      case 'apply_calm':
        // Left hand braces shoulder reassuringly while right hand holds oxygen/calming mask steady
        lx = -0.17;
        ly = -0.2 + Math.sin(elapsed * 2.5) * 0.01;
        lz = 0.54;
        lrx = 0.14;
        lry = 0.3;
        lrz = -0.15;

        rx = 0.12;
        ry = -0.15 + Math.sin(elapsed * 3) * 0.012;
        rz = 0.56;
        rrx = 0.1;
        rry = -0.22;
        rrz = 0.08;
        break;

      case 'evac':
        lx = -0.24;
        ly = -0.26;
        lz = 0.46;
        rx = 0.22;
        ry = -0.14 + Math.sin(elapsed * 4) * 0.03;
        rz = 0.54;
        rrx = -0.15;
        rry = -0.2;
        break;
    }

    const lerp = Math.min(1, dt * 11);
    leftHand.position.x += (lx - leftHand.position.x) * lerp;
    leftHand.position.y += (ly - leftHand.position.y) * lerp;
    leftHand.position.z += (lz - leftHand.position.z) * lerp;
    leftHand.rotation.x += (lrx - leftHand.rotation.x) * lerp;
    leftHand.rotation.y += (lry - leftHand.rotation.y) * lerp;
    leftHand.rotation.z += (lrz - leftHand.rotation.z) * lerp;

    rightHand.position.x += (rx - rightHand.position.x) * lerp;
    rightHand.position.y += (ry - rightHand.position.y) * lerp;
    rightHand.position.z += (rz - rightHand.position.z) * lerp;
    rightHand.rotation.x += (rrx - rightHand.rotation.x) * lerp;
    rightHand.rotation.y += (rry - rightHand.rotation.y) * lerp;
    rightHand.rotation.z += (rrz - rightHand.rotation.z) * lerp;
  };

  syncEquipmentMeshes();

  return {
    root,
    setOpen,
    setActiveTool,
    setTaskPose,
    triggerApplyAnimation,
    triggerTaskAnimation,
    triggerTaskPulse,
    update,
  };
}
