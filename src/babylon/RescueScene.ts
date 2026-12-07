import * as BABYLON from '@babylonjs/core';
import {
  EquipmentTool,
  GameScreenState,
  GameSettings,
  HandTaskPose,
  MissionId,
  MissionTaskStep,
  PatientState,
  TaskTargetKey,
  WaypointProjection,
} from '../types/game';
import {
  buildCasualtyCharacter,
  buildFirstPersonMedicalView,
  CasualtyRig,
  CasualtyVisualVariant,
  FirstPersonMedicalRig,
} from './CharacterAndKit';
import { buildMissionEnvironment, MissionEnvironmentHandle } from './EnvironmentBuilders';
import { createDustParticleTexture } from './ProceduralTextures';

export interface RescueSceneFrameData {
  dt: number;
  elapsed: number;
  distances: Record<TaskTargetKey, number>;
  distanceToPatient: number;
  distanceToBeta: number;
  distanceToEvac: number;
  playerHeadingDeg: number;
  waypoint: WaypointProjection;
  moveSpeedFactor: number;
}

export interface RescueSceneCallbacks {
  getGameState: () => GameScreenState;
  getMissionId: () => MissionId;
  getActiveTask: () => MissionTaskStep;
  getPatientState: () => PatientState;
  getSettings: () => GameSettings;
  onFrame: (data: RescueSceneFrameData) => void;
  onInteract: () => void;
  onOpenMedical: () => void;
  onPointerUnlockedPause: () => void;
  onContextLost: (lost: boolean) => void;
  onCombativeShove?: () => void;
  onToggleVitals?: () => void;
}

export class RescueSceneController {
  private canvas: HTMLCanvasElement;
  private engine: BABYLON.Engine;
  private scene: BABYLON.Scene;
  private camera!: BABYLON.UniversalCamera;
  private moonLight!: BABYLON.DirectionalLight;
  private shadowGenerator!: BABYLON.ShadowGenerator;
  private casualtyRig!: CasualtyRig;
  private casualtyBetaRig!: CasualtyRig;
  private fpKitRig!: FirstPersonMedicalRig;
  private envHandle: MissionEnvironmentHandle | null = null;
  private currentEnvMissionId: MissionId | null = null;

  private activeVariant: CasualtyVisualVariant = 'hemorrhage';
  private baseFogDensity = 0.011;

  // Jump physics state
  private playerY = 2.0;
  private verticalVel = 0;
  private isGrounded = true;

  // Running combative casualty patrol state
  private patrolIdx = 0;
  private shoveCooldown = 0;

  private callbacks: RescueSceneCallbacks;
  private keys: Record<string, boolean> = {};
  private elapsed = 0;
  private isDraggingFallback = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private disposed = false;

  private handleKeyDown: (e: KeyboardEvent) => void;
  private handleKeyUp: (e: KeyboardEvent) => void;
  private handleBlur: () => void;
  private handleResize: () => void;
  private handlePointerLockChange: () => void;
  private handleMouseDown: (e: MouseEvent) => void;
  private handleMouseMove: (e: MouseEvent) => void;
  private handleMouseUp: () => void;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: RescueSceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.engine = new BABYLON.Engine(canvas, true, {
      antialias: true,
      stencil: true,
      powerPreference: 'high-performance',
    });

    this.scene = new BABYLON.Scene(this.engine);
    this.initCoreSystems();

    this.handleKeyDown = (e: KeyboardEvent) => {
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      if (this.callbacks.getGameState() === 'playing') {
        if (e.code === 'KeyE') {
          this.callbacks.onInteract();
        } else if (e.code === 'KeyM') {
          this.callbacks.onOpenMedical();
        } else if (e.code === 'KeyV') {
          this.callbacks.onToggleVitals?.();
        } else if (e.code === 'Escape') {
          this.releasePointerLock();
          this.callbacks.onPointerUnlockedPause();
        }
      }
    };

    this.handleKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    this.handleBlur = () => {
      this.keys = {};
      this.isDraggingFallback = false;
    };

    this.handleResize = () => {
      this.engine.resize();
    };

    this.handlePointerLockChange = () => {
      const locked = document.pointerLockElement === this.canvas;
      if (!locked && this.callbacks.getGameState() === 'playing') {
        this.callbacks.onPointerUnlockedPause();
      }
    };

    this.handleMouseDown = (e: MouseEvent) => {
      if (this.callbacks.getGameState() !== 'playing') return;
      this.requestPointerLock();
      this.isDraggingFallback = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    this.handleMouseMove = (e: MouseEvent) => {
      if (this.callbacks.getGameState() !== 'playing') return;
      if (document.pointerLockElement !== this.canvas && this.isDraggingFallback) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        const sens = 0.0028 * this.callbacks.getSettings().mouseSensitivity;
        this.camera.rotation.y += dx * sens;
        this.camera.rotation.x = Math.max(
          -1.35,
          Math.min(1.35, this.camera.rotation.x + dy * sens)
        );
      }
    };

    this.handleMouseUp = () => {
      this.isDraggingFallback = false;
    };

    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };

    this.handleContextRestored = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.registerBeforeRender(() => this.updateFrame());
    this.engine.runRenderLoop(() => {
      if (!this.disposed) {
        this.scene.render();
      }
    });
  }

  private initCoreSystems(): void {
    const scene = this.scene;
    scene.collisionsEnabled = true;

    this.moonLight = new BABYLON.DirectionalLight(
      'mainSunLight',
      new BABYLON.Vector3(-0.48, -0.85, 0.35).normalize(),
      scene
    );
    this.moonLight.position = new BABYLON.Vector3(24, 38, -22);
    this.moonLight.intensity = 1.05;

    this.shadowGenerator = new BABYLON.ShadowGenerator(1024, this.moonLight);
    this.shadowGenerator.usePercentageCloserFiltering = true;
    this.shadowGenerator.filteringQuality = BABYLON.ShadowGenerator.QUALITY_LOW;
    this.shadowGenerator.bias = 0.0008;

    // Articulated Casualty Characters
    this.casualtyRig = buildCasualtyCharacter(
      scene,
      new BABYLON.Vector3(17, 0, 12),
      'alpha',
      true
    );
    this.casualtyBetaRig = buildCasualtyCharacter(
      scene,
      new BABYLON.Vector3(18.5, 0, 16.5),
      'beta',
      true
    );
    this.casualtyBetaRig.setVisible(false);

    // Subtle global atmospheric dust particles
    const dustTex = createDustParticleTexture(scene);
    const dust = new BABYLON.ParticleSystem('globalDust', 140, scene);
    dust.particleTexture = dustTex;
    dust.emitter = new BABYLON.Vector3(0, 2.2, 2);
    dust.minEmitBox = new BABYLON.Vector3(-32, -0.5, -26);
    dust.maxEmitBox = new BABYLON.Vector3(34, 5.0, 26);
    dust.color1 = new BABYLON.Color4(0.65, 0.72, 0.78, 0.12);
    dust.color2 = new BABYLON.Color4(0.85, 0.68, 0.5, 0.06);
    dust.minSize = 0.04;
    dust.maxSize = 0.12;
    dust.minLifeTime = 3.5;
    dust.maxLifeTime = 8.0;
    dust.emitRate = 18;
    dust.direction1 = new BABYLON.Vector3(0.15, 0.05, 0.02);
    dust.direction2 = new BABYLON.Vector3(0.32, 0.18, 0.14);
    dust.minEmitPower = 0.12;
    dust.maxEmitPower = 0.36;
    dust.start();

    // First-Person Universal Camera
    this.camera = new BABYLON.UniversalCamera(
      'FPSCamera',
      new BABYLON.Vector3(-24, 2.0, -18),
      scene
    );
    this.camera.attachControl(this.canvas, true);
    this.camera.speed = 0;
    this.camera.angularSensibility = 3800;
    this.camera.minZ = 0.12;
    this.camera.maxZ = 260;
    this.camera.checkCollisions = true;
    this.camera.applyGravity = false;
    this.camera.ellipsoid = new BABYLON.Vector3(0.45, 0.95, 0.45);
    this.camera.keysUp = [];
    this.camera.keysDown = [];
    this.camera.keysLeft = [];
    this.camera.keysRight = [];
    this.camera.inertia = 0.12;
    scene.activeCamera = this.camera;

    this.fpKitRig = buildFirstPersonMedicalView(scene, this.camera);

    // Load Mission 01 environment initially for menu backdrop
    this.configureMissionLayout('mission-01');
  }

  public requestPointerLock(): void {
    try {
      const maybePromise = this.canvas.requestPointerLock?.() as unknown as
        | Promise<void>
        | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    } catch {
      // Fallback drag-look handles restricted iframes
    }
  }

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  public resetPlayerPosition(missionId: MissionId = 'mission-01'): void {
    this.keys = {};
    this.elapsed = 0;
    this.configureMissionLayout(missionId);
  }

  public configureMissionLayout(missionId: MissionId): void {
    // Dispose prior scene geometry & rebuild the target mission's distinct 3D world
    if (this.envHandle) {
      this.envHandle.dispose();
      this.envHandle = null;
    }

    const env = buildMissionEnvironment(
      this.scene,
      missionId,
      this.moonLight,
      this.shadowGenerator
    );
    this.envHandle = env;
    this.currentEnvMissionId = missionId;
    this.activeVariant = env.casualtyVariant;
    this.baseFogDensity = this.scene.fogDensity || 0.011;

    this.casualtyRig.root.position = env.casualtyPos.clone();
    this.casualtyRig.distressLight.position = env.casualtyPos.add(
      new BABYLON.Vector3(0, 2.3, 0)
    );
    this.casualtyRig.shadowCasters.forEach((m) =>
      this.shadowGenerator.addShadowCaster(m)
    );

    if (missionId === 'mission-05') {
      this.casualtyBetaRig.setVisible(true);
      this.casualtyBetaRig.root.position = env.casualtyBetaPos.clone();
      this.casualtyBetaRig.distressLight.position = env.casualtyBetaPos.add(
        new BABYLON.Vector3(0, 2.3, 0)
      );
      this.casualtyBetaRig.shadowCasters.forEach((m) =>
        this.shadowGenerator.addShadowCaster(m)
      );
    } else {
      this.casualtyBetaRig.setVisible(false);
    }

    this.camera.position = env.startPos.clone();
    this.camera.setTarget(env.lookTarget.clone());
    this.playerY = 2.0;
    this.verticalVel = 0;
    this.isGrounded = true;
    this.patrolIdx = 0;
    this.shoveCooldown = 0;
    this.applyVisualSettings(this.callbacks.getSettings());
  }

  private applyVisualSettings(settings: GameSettings): void {
    this.camera.angularSensibility = Math.round(
      3800 / Math.max(0.3, settings.mouseSensitivity)
    );

    const width = this.engine.getRenderWidth() || 1280;
    const height = this.engine.getRenderHeight() || 720;
    const aspect = Math.max(1.0, Math.min(2.4, width / height));
    const horizDeg = Math.max(55, Math.min(115, settings.cameraFovDeg || 80));
    const horizRad = (horizDeg * Math.PI) / 180;
    const vertRad = 2 * Math.atan(Math.tan(horizRad / 2) / aspect);
    this.camera.fov = Math.max(0.48, Math.min(1.38, vertRad));

    const visScale = Math.max(0.45, Math.min(2.2, settings.viewDistanceScale || 1.0));
    this.scene.fogDensity = this.baseFogDensity / Math.pow(visScale, 1.35);
    this.camera.maxZ = 240 + visScale * 80;
  }

  public markPickupCollected(): void {
    this.envHandle?.pickupNode.setEnabled(false);
  }

  public activateDeviceProp(): void {
    this.envHandle?.activateDeviceVisual();
  }

  public setMedicalKitOpen(open: boolean): void {
    this.fpKitRig?.setOpen(open);
  }

  public previewMedicalTool(tool: EquipmentTool | null): void {
    this.fpKitRig?.setActiveTool(tool);
  }

  public setHandPose(pose: HandTaskPose): void {
    this.fpKitRig?.setTaskPose(pose);
  }

  public triggerTaskPoseTimed(pose: HandTaskPose, durationSec = 0.95): void {
    this.fpKitRig?.triggerTaskAnimation(pose, durationSec);
  }

  public triggerHandPulse(): void {
    this.fpKitRig?.triggerTaskPulse();
  }

  public triggerMedicalApply(tool: EquipmentTool): void {
    this.fpKitRig?.triggerApplyAnimation(tool);
  }

  private projectTargetWaypoint(
    worldTarget: BABYLON.Vector3,
    task: MissionTaskStep,
    dist: number
  ): WaypointProjection {
    const engine = this.engine;
    const width = engine.getRenderWidth() || 1280;
    const height = engine.getRenderHeight() || 720;

    const viewport = this.camera.viewport.toGlobal(width, height);
    const viewMatrix = this.camera.getViewMatrix(true);
    const projMatrix = this.camera.getProjectionMatrix(true);
    const transform = viewMatrix.multiply(projMatrix);

    const camPos = this.camera.position;
    const camForward = this.camera.getDirection(BABYLON.Vector3.Forward());
    const toTarget = worldTarget.subtract(camPos);
    if (toTarget.lengthSquared() > 0.0001) {
      toTarget.normalize();
    }
    const inFront = BABYLON.Vector3.Dot(camForward, toTarget) > 0.05;

    const projected = BABYLON.Vector3.Project(
      worldTarget,
      BABYLON.Matrix.Identity(),
      transform,
      viewport
    );

    let sx = projected.x / width;
    let sy = projected.y / height;

    if (!inFront) {
      sx = 1 - sx;
      sy = 0.92;
    }

    const marginX = 0.08;
    const marginY = 0.13;
    const onScreen =
      inFront && sx >= marginX && sx <= 1 - marginX && sy >= marginY && sy <= 1 - marginY;

    const clampedX = Math.max(marginX, Math.min(1 - marginX, sx));
    const clampedY = Math.max(marginY, Math.min(1 - marginY, sy));
    const angleRad = Math.atan2(sy - 0.5, sx - 0.5);

    return {
      id: task.targetKey,
      label: task.waypointLabel,
      sublabel: task.waypointSublabel,
      distanceMeters: Math.round(dist),
      screenX: sx,
      screenY: sy,
      inFront,
      onScreen,
      clampedX,
      clampedY,
      angleRad,
      urgent: task.type !== 'evac',
    };
  }

  private updateFrame(): void {
    const dt = Math.min(this.engine.getDeltaTime() / 1000, 0.05);
    const state = this.callbacks.getGameState();
    const settings = this.callbacks.getSettings();

    this.elapsed += dt;
    this.envHandle?.update(dt, this.elapsed);
    this.applyVisualSettings(settings);

    let moveSpeedFactor = 0;

    if (state === 'playing') {
      // Spacebar Jump + Vertical Gravity
      if (this.keys['Space'] && this.isGrounded) {
        this.verticalVel = 7.4;
        this.isGrounded = false;
      }
      if (!this.isGrounded) {
        this.verticalVel -= 19.5 * dt;
        this.playerY += this.verticalVel * dt;
        if (this.playerY <= 2.0) {
          this.playerY = 2.0;
          this.verticalVel = 0;
          this.isGrounded = true;
        }
      } else {
        this.playerY = 2.0;
      }

      const yaw = this.camera.rotation.y;
      const forward = new BABYLON.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const right = new BABYLON.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const moveDir = BABYLON.Vector3.Zero();

      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveDir.addInPlace(forward);
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveDir.subtractInPlace(forward);
      if (this.keys['KeyD']) moveDir.addInPlace(right);
      if (this.keys['KeyA']) moveDir.subtractInPlace(right);

      if (moveDir.lengthSquared() > 0.0001) {
        moveDir.normalize();
        const sprinting = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
        const speedMult = Math.max(0.5, Math.min(2.0, settings.moveSpeedMultiplier || 1.0));
        const speed = (sprinting ? 7.6 : 4.6) * speedMult;
        moveSpeedFactor = (sprinting ? 1.35 : 0.9) * speedMult;
        const bobOffset =
          this.isGrounded && settings.headBobEnabled
            ? Math.sin(this.elapsed * (moveSpeedFactor > 1 ? 12 : 8.5)) * 0.032
            : 0;
        this.camera.position.y = this.playerY + bobOffset;
        this.camera._collideWithWorld(moveDir.scale(speed * dt));
      } else {
        this.camera.position.y = this.playerY;
      }
    }

    const patient = this.callbacks.getPatientState();

    // Update running & combative patrol movement in Mission 06 when unrestrained
    if (
      state === 'playing' &&
      this.currentEnvMissionId === 'mission-06' &&
      !patient.restrained &&
      this.envHandle?.patrolRoute?.length
    ) {
      const route = this.envHandle.patrolRoute;
      const cPos = this.casualtyRig.root.position;
      let goal = route[this.patrolIdx % route.length];

      const toGoalX = goal.x - cPos.x;
      const toGoalZ = goal.z - cPos.z;
      const goalDist = Math.sqrt(toGoalX * toGoalX + toGoalZ * toGoalZ);

      const toPlayerX = this.camera.position.x - cPos.x;
      const toPlayerZ = this.camera.position.z - cPos.z;
      const playerDist = Math.sqrt(toPlayerX * toPlayerX + toPlayerZ * toPlayerZ);

      if (goalDist < 1.35) {
        this.patrolIdx = (this.patrolIdx + 1) % route.length;
        goal = route[this.patrolIdx];
      } else if (playerDist < 8.5 && goalDist > 1.5) {
        // Veer to next patrol waypoint if current goal leads directly into the pursuing medic
        const dot =
          (toGoalX / goalDist) * (toPlayerX / Math.max(0.1, playerDist)) +
          (toGoalZ / goalDist) * (toPlayerZ / Math.max(0.1, playerDist));
        if (dot > 0.52) {
          this.patrolIdx = (this.patrolIdx + 2) % route.length;
          goal = route[this.patrolIdx];
        }
      }

      const dx = goal.x - cPos.x;
      const dz = goal.z - cPos.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len > 0.05) {
        const runSpeed = playerDist < 9.5 ? 5.6 : 4.5;
        const step = Math.min(len, runSpeed * dt);
        cPos.x += (dx / len) * step;
        cPos.z += (dz / len) * step;

        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.casualtyRig.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.casualtyRig.root.rotation.y += diff * Math.min(1, dt * 8);
      }

      this.envHandle.targets.casualty.copyFrom(cPos);
      this.casualtyRig.distressLight.position.set(cPos.x, 2.3, cPos.z);

      if (this.shoveCooldown > 0) {
        this.shoveCooldown = Math.max(0, this.shoveCooldown - dt);
      } else if (playerDist < 1.65 && playerDist > 0.1) {
        // Combative patient swings and nudges medic slightly backward
        this.shoveCooldown = 1.8;
        const away = new BABYLON.Vector3(toPlayerX / playerDist, 0, toPlayerZ / playerDist);
        this.camera._collideWithWorld(away.scale(1.15));
        this.callbacks.onCombativeShove?.();
      }
    }

    this.casualtyRig.updateAnimation(dt, this.elapsed, patient, this.activeVariant);

    if (this.currentEnvMissionId === 'mission-05') {
      this.casualtyBetaRig.updateAnimation(dt, this.elapsed, patient, 'minor_wound');
    }

    this.fpKitRig.update(dt, this.elapsed, moveSpeedFactor);

    const targets = this.envHandle?.targets;
    const distTo = (p?: BABYLON.Vector3) => {
      if (!p) return 99;
      const dx = this.camera.position.x - p.x;
      const dz = this.camera.position.z - p.z;
      return Math.sqrt(dx * dx + dz * dz);
    };

    const distances: Record<TaskTargetKey, number> = {
      pickup: distTo(targets?.pickup),
      casualty: distTo(targets?.casualty),
      casualty_beta: distTo(targets?.casualty_beta),
      device: distTo(targets?.device),
      evac: distTo(targets?.evac),
    };

    const activeTask = this.callbacks.getActiveTask();
    const targetAnchor = targets?.[activeTask.targetKey] || new BABYLON.Vector3(0, 0, 0);
    const targetWorld = targetAnchor.add(new BABYLON.Vector3(0, 1.45, 0));
    const targetDist = distances[activeTask.targetKey];

    const waypoint = this.projectTargetWaypoint(targetWorld, activeTask, targetDist);
    const headingDeg = ((this.camera.rotation.y * 180) / Math.PI + 360) % 360;

    this.callbacks.onFrame({
      dt,
      elapsed: this.elapsed,
      distances,
      distanceToPatient: distances.casualty,
      distanceToBeta: distances.casualty_beta,
      distanceToEvac: distances.evac,
      playerHeadingDeg: headingDeg,
      waypoint,
      moveSpeedFactor,
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.releasePointerLock();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.envHandle?.dispose();
    this.envHandle = null;
    this.scene.dispose();
    this.engine.dispose();
  }
}
