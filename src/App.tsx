import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/SoundEngine';
import { RescueSceneController, RescueSceneFrameData } from './babylon/RescueScene';
import { MedicalKitModal } from './components/MedicalKitModal';
import {
  ActionModal,
  DebriefModal,
  PauseModal,
  StartMenu,
} from './components/MenusAndModals';
import { TacticalHUD } from './components/TacticalHUD';
import { CAMPAIGN_MISSIONS } from './simulation/missions';
import { PhysiologyEngine } from './simulation/PhysiologyEngine';
import {
  ActionModalData,
  DebriefReport,
  EquipmentTool,
  GameScreenState,
  GameSettings,
  MissionId,
  MissionStage,
  MissionTaskStep,
  PatientState,
  RadioSubtitle,
  TaskTargetKey,
  WaypointProjection,
} from './types/game';

const DEFAULT_SETTINGS: GameSettings = {
  mouseSensitivity: 1.0,
  moveSpeedMultiplier: 1.0,
  cameraFovDeg: 80,
  viewDistanceScale: 1.0,
  audioEnabled: true,
  audioVolume: 0.55,
  headBobEnabled: true,
  explainPhysiology: true,
  difficulty: 'standard',
};

const STORAGE_SETTINGS_KEY = 'codered_settings_v1';
const STORAGE_SETTINGS_CONFIGURED_KEY = 'codered_settings_configured_v1';
const STORAGE_PROGRESS_KEY = 'codered_completed_v1';

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSettingsConfigured(): boolean {
  try {
    return localStorage.getItem(STORAGE_SETTINGS_CONFIGURED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadCompleted(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function stageFromTask(task: MissionTaskStep): MissionStage {
  if (
    task.type === 'pickup' ||
    task.type === 'capture' ||
    task.type === 'assess'
  ) {
    return 'locate';
  }
  if (task.type === 'medkit') {
    return task.targetKey === 'casualty_beta' ? 'treat_secondary' : 'treat';
  }
  return 'evac';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneCtrlRef = useRef<RescueSceneController | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const physRef = useRef<PhysiologyEngine>(new PhysiologyEngine('standard', 'mission-01'));

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [needsInitialSetup, setNeedsInitialSetup] = useState<boolean>(
    () => !loadSettingsConfigured()
  );
  const [vitalsMinimized, setVitalsMinimized] = useState(false);
  const [completedMissions, setCompletedMissions] = useState<string[]>(loadCompleted);
  const [missionId, setMissionId] = useState<MissionId>('mission-01');
  const [screenState, setScreenState] = useState<GameScreenState>('menu');
  const [taskIndex, setTaskIndex] = useState(0);
  const [stage, setStage] = useState<MissionStage>('locate');
  const [objectiveText, setObjectiveText] = useState(
    CAMPAIGN_MISSIONS[0].tasks[0].objective
  );
  const [missionClock, setMissionClock] = useState(0);
  const [patient, setPatient] = useState<PatientState>(() => physRef.current.getState());
  const [physiologyNote, setPhysiologyNote] = useState('');
  const [waypoint, setWaypoint] = useState<WaypointProjection | null>(null);
  const [playerHeading, setPlayerHeading] = useState(0);
  const [interactionPrompt, setInteractionPrompt] = useState<string | null>(null);
  const [radio, setRadio] = useState<RadioSubtitle | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [medKitOpen, setMedKitOpen] = useState(false);
  const [actionModal, setActionModal] = useState<ActionModalData | null>(null);
  const [debrief, setDebrief] = useState<DebriefReport | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const screenStateRef = useRef<GameScreenState>(screenState);
  const missionIdRef = useRef<MissionId>(missionId);
  const taskIndexRef = useRef(0);
  const stageRef = useRef<MissionStage>(stage);
  const settingsRef = useRef<GameSettings>(settings);
  const missionClockRef = useRef(0);
  const errorsRef = useRef(0);
  const distancesRef = useRef<Record<TaskTargetKey, number>>({
    pickup: 99,
    casualty: 99,
    casualty_beta: 99,
    device: 99,
    evac: 99,
  });
  const noticeUntilRef = useRef(0);
  const radioUntilRef = useRef(0);
  const hudSyncAccumRef = useRef(0);

  useEffect(() => {
    screenStateRef.current = screenState;
  }, [screenState]);

  useEffect(() => {
    missionIdRef.current = missionId;
  }, [missionId]);

  useEffect(() => {
    taskIndexRef.current = taskIndex;
  }, [taskIndex]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    settingsRef.current = settings;
    physRef.current.setDifficulty(settings.difficulty);
    soundRef.current?.setSettings(settings.audioEnabled, settings.audioVolume);
    if (settings.audioEnabled) {
      soundRef.current?.startAmbience();
    }
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const confirmInitialSetup = useCallback(() => {
    setNeedsInitialSetup(false);
    try {
      localStorage.setItem(STORAGE_SETTINGS_CONFIGURED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleVitalsMinimized = useCallback(() => {
    setVitalsMinimized((prev) => !prev);
  }, []);

  const pushRadio = useCallback(
    (
      speaker: string,
      message: string,
      durationSec = 7,
      priority: RadioSubtitle['priority'] = 'command'
    ) => {
      const expiresAt = missionClockRef.current + durationSec;
      radioUntilRef.current = expiresAt;
      setRadio({ speaker, message, expiresAt, priority });
      soundRef.current?.playRadioBeep();
    },
    []
  );

  const pushNotice = useCallback((message: string, durationSec = 3) => {
    noticeUntilRef.current = missionClockRef.current + durationSec;
    setNotice(message);
  }, []);

  const finishMission = useCallback((success: boolean) => {
    const activeMissionId = missionIdRef.current;
    const missionMeta =
      CAMPAIGN_MISSIONS.find((m) => m.id === activeMissionId) || CAMPAIGN_MISSIONS[0];
    const finalPatient = physRef.current.getState();
    const elapsed = missionClockRef.current;
    const errors = errorsRef.current;

    const score = success
      ? Math.max(
          0,
          Math.round(
            100 -
              errors * 20 -
              Math.max(0, elapsed - 95) * 0.2 -
              (100 - finalPatient.perfusionScore) * 0.12
          )
        )
      : 0;

    if (success) {
      sceneCtrlRef.current?.setHandPose('evac');
      soundRef.current?.playSuccessChime();
      setCompletedMissions((prev) => {
        if (prev.includes(activeMissionId)) return prev;
        const next = [...prev, activeMissionId];
        try {
          localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    } else {
      soundRef.current?.playWarningBuzz();
    }

    sceneCtrlRef.current?.releasePointerLock();
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    setMedKitOpen(false);
    setActionModal(null);
    setInteractionPrompt(null);
    setRadio(null);
    setNotice(null);
    setScreenState('debrief');

    setDebrief({
      missionId: activeMissionId,
      missionTitle: `Mission ${missionMeta.number} · ${missionMeta.title}`,
      success,
      score,
      missionTimeSec: elapsed,
      errors,
      finalBloodVolume: finalPatient.bloodVolumePercent,
      finalHeartRate: finalPatient.heartRate,
      finalSystolicBP: finalPatient.systolicBP,
      finalDiastolicBP: finalPatient.diastolicBP,
      finalPerfusionScore: finalPatient.perfusionScore,
      treatmentHistory: finalPatient.treatmentHistory,
      summary: success
        ? `Mission ${missionMeta.number} complete. Patient stabilized and transferred for ongoing care.`
        : `Patient condition deteriorated critically before stabilization could be completed. Review physiological priorities and retry.`,
      takeaways: missionMeta.debriefTakeaways,
    });
  }, []);

  const getActiveTaskObj = useCallback((): MissionTaskStep => {
    const missionMeta =
      CAMPAIGN_MISSIONS.find((m) => m.id === missionIdRef.current) || CAMPAIGN_MISSIONS[0];
    const idx = Math.max(0, Math.min(taskIndexRef.current, missionMeta.tasks.length - 1));
    return missionMeta.tasks[idx];
  }, []);

  const advanceToTaskIndex = useCallback((nextIdx: number) => {
    const missionMeta =
      CAMPAIGN_MISSIONS.find((m) => m.id === missionIdRef.current) || CAMPAIGN_MISSIONS[0];
    const clamped = Math.max(0, Math.min(nextIdx, missionMeta.tasks.length - 1));
    const nextTask = missionMeta.tasks[clamped];
    const derivedStage = stageFromTask(nextTask);
    taskIndexRef.current = clamped;
    stageRef.current = derivedStage;
    setTaskIndex(clamped);
    setStage(derivedStage);
    setObjectiveText(nextTask.objective);
    return nextTask;
  }, []);

  const resumeGameplay = useCallback(() => {
    setActionModal(null);
    setMedKitOpen(false);
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    sceneCtrlRef.current?.setHandPose('idle');
    setScreenState('playing');
    sceneCtrlRef.current?.requestPointerLock();
  }, []);

  const openMedicalKit = useCallback(() => {
    const activeId = missionIdRef.current;
    const currentTask = getActiveTaskObj();
    const currentStage = stageRef.current;

    if (currentTask.type === 'pickup') {
      pushNotice(`Retrieve ${currentTask.waypointLabel} first by pressing E nearby.`);
      return;
    }

    if (currentTask.type === 'capture') {
      pushNotice('Chase down and restrain the fleeing patient first by pressing E up close!');
      return;
    }

    if (currentTask.type === 'assess') {
      pushNotice('Assess the casualty first by pressing E nearby.');
      return;
    }

    if (currentTask.type === 'device') {
      pushNotice(`Activate ${currentTask.waypointLabel} by pressing E nearby.`);
      return;
    }

    if (currentTask.type === 'evac') {
      pushNotice('Treatment complete. Proceed to extraction and press E.');
      return;
    }

    if (distancesRef.current[currentTask.targetKey] > 5.0) {
      pushNotice('Move closer to the casualty to open the medical kit.');
      return;
    }

    soundRef.current?.playEquipClick();
    sceneCtrlRef.current?.releasePointerLock();
    sceneCtrlRef.current?.setMedicalKitOpen(true);
    sceneCtrlRef.current?.setHandPose('kit_open');

    const defaultTool: EquipmentTool =
      activeId === 'mission-02'
        ? 'cpr'
        : activeId === 'mission-03'
        ? 'iv'
        : activeId === 'mission-04'
        ? 'epinephrine'
        : activeId === 'mission-06'
        ? 'calm'
        : currentStage === 'treat_secondary'
        ? 'suture'
        : 'bleeding';
    sceneCtrlRef.current?.previewMedicalTool(defaultTool);

    setActionModal(null);
    setMedKitOpen(true);
    setScreenState('modal');
  }, [getActiveTaskObj, pushNotice]);

  const handleAssessCasualty = useCallback(() => {
    const activeId = missionIdRef.current;
    physRef.current.markAssessed(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    setPhysiologyNote(physRef.current.getPhysiologyExplanation());
    advanceToTaskIndex(taskIndexRef.current + 1);

    sceneCtrlRef.current?.setHandPose('assess');
    sceneCtrlRef.current?.releasePointerLock();
    setScreenState('modal');

    if (activeId === 'mission-02') {
      setObjectiveText('Open Medical Kit (M) and begin CPR compressions & AED support.');
      pushRadio(
        'Medic-1 · Assessment',
        'Patient is unresponsive with no breathing and no pulse. Starting resuscitation immediately!',
        7,
        'medic'
      );
      setActionModal({
        tag: 'Primary Assessment · Mission 02',
        title: 'Unresponsive · No Pulse Detected',
        description:
          'You check responsiveness and breathing—none are present, and no carotid pulse is detected. Immediate chest compressions and AED rhythm support are required.',
        physiologyInsight:
          'Without cardiac contractions, systemic perfusion drops critically. Rhythmic compressions supply vital conceptual blood flow until spontaneous rhythm returns.',
        buttons: [
          { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
          { label: 'Return to Scene', action: resumeGameplay },
        ],
      });
      return;
    }

    if (activeId === 'mission-03') {
      setObjectiveText('Open Medical Kit (M) to establish IV vascular access & fluid support.');
      pushRadio(
        'Medic-1 · Assessment',
        'Tourniquet is secure and bleeding has stopped, but blood pressure remains critically low.',
        7,
        'medic'
      );
      setActionModal({
        tag: 'Primary Assessment · Mission 03',
        title: 'Post-Hemorrhage Hypovolemic Shock',
        description:
          'External bleeding is controlled by an existing tourniquet, yet the casualty remains pale, tachycardic (138 bpm), and hypotensive (76/48 mmHg) from prior blood loss.',
        physiologyInsight:
          'Stopping bleeding prevents further loss, but intravascular volume remains depleted. Supporting vascular volume helps restore blood pressure.',
        buttons: [
          { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
          { label: 'Return to Scene', action: resumeGameplay },
        ],
      });
      return;
    }

    if (activeId === 'mission-04') {
      setObjectiveText('Open Medical Kit (M) and administer emergency medication.');
      pushRadio(
        'Medic-1 · Assessment',
        'Severe allergic reaction! Airway stridor and SpO2 dropping rapidly—preparing emergency response.',
        7,
        'medic'
      );
      setActionModal({
        tag: 'Primary Assessment · Mission 04',
        title: 'Severe Allergic Reaction · Airway Crisis',
        description:
          'The casualty shows acute airway narrowing with wheezing/stridor, falling SpO₂ (86%), and low blood pressure (80/48 mmHg). Immediate prescribed emergency medication is required.',
        physiologyInsight:
          'Airway constriction impairs ventilation and lowers SpO₂ while systemic vasodilation drops vascular resistance and arterial pressure.',
        buttons: [
          { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
          { label: 'Return to Scene', action: resumeGameplay },
        ],
      });
      return;
    }

    if (activeId === 'mission-05') {
      setObjectiveText(
        'Control Casualty Alpha’s arterial hemorrhage first (M), then triage Casualty Beta.'
      );
      pushRadio(
        'Medic-1 · Triage',
        'Casualty Alpha has active arterial extremity bleeding. Stabilize Alpha before treating Beta!',
        7,
        'medic'
      );
      setActionModal({
        tag: 'Triage Assessment · Casualty Alpha',
        title: 'Immediate Threat: Severe Leg Hemorrhage',
        description:
          'Casualty Alpha has active arterial extremity bleeding. Nearby Casualty Beta is alert with stable vitals and a minor laceration. Address Alpha’s life threat first.',
        physiologyInsight:
          'Triage prioritizes immediate threats to circulation and airway over minor stable wounds.',
        buttons: [
          { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
          { label: 'Return to Scene', action: resumeGameplay },
        ],
      });
      return;
    }

    if (activeId === 'mission-06') {
      setObjectiveText('Open Medical Kit (M) and calm & oxygenate the patient.');
      pushRadio(
        'Medic-1 · Assessment',
        'Patient is restrained—airway patent, SpO2 down to 85%, heart rate 148! Acute hypoxia-driven agitated delirium—starting calming O2 support!',
        7,
        'medic'
      );
      setActionModal({
        tag: 'Primary Assessment · Mission 06',
        title: 'Agitated Delirium & Hypoxia',
        description:
          'The restrained patient shows severe agitation, rapid breathing (30/min), elevated blood pressure (154/94 mmHg), and low oxygen saturation (85%) worsened by fleeing.',
        physiologyInsight:
          'Sustained exertion during agitation increases oxygen demand while hypoxia drives sympathetic surge and confusion. Calming de-escalation and oxygen support break the cycle.',
        buttons: [
          { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
          { label: 'Return to Scene', action: resumeGameplay },
        ],
      });
      return;
    }

    setObjectiveText('Open Medical Kit (M) and control the life-threatening bleed.');
    pushRadio(
      'Medic-1 · Assessment',
      'Severe extremity hemorrhage confirmed. Prioritize hemorrhage control before evacuation.',
      7,
      'medic'
    );
    setActionModal({
      tag: 'Primary Assessment · Mission 01',
      title: 'Casualty Status: Severe Leg Hemorrhage',
      description:
        'Your teammate is conscious, pale, and experiencing active, high-volume bleeding from a right extremity injury. Airway is open and breathing is rapid. Immediate bleeding control is the top priority.',
      physiologyInsight:
        'Circulating volume is dropping. Expect heart rate to climb as a compensatory response while blood pressure begins to trend downward.',
      buttons: [
        { label: 'Open Medical Kit', primary: true, action: openMedicalKit },
        { label: 'Return to Scene', action: resumeGameplay },
      ],
    });
  }, [openMedicalKit, pushRadio, resumeGameplay]);

  const handleInteract = useCallback(() => {
    const activeId = missionIdRef.current;
    const currentTask = getActiveTaskObj();
    const distances = distancesRef.current;

    if (
      activeId === 'mission-05' &&
      currentTask.targetKey !== 'casualty_beta' &&
      !physRef.current.getState().bleedingControlled &&
      distances.casualty_beta < 4.5 &&
      distances.casualty >= 4.5
    ) {
      pushNotice('Triage priority: stabilize Casualty Alpha’s severe hemorrhage first!');
      pushRadio(
        'Overwatch Command',
        'Casualty Beta is stable. Stabilize Casualty Alpha’s life-threatening hemorrhage first!',
        5,
        'alert'
      );
      return;
    }

    const threshold = currentTask.type === 'evac' ? 5.6 : 4.5;
    if (distances[currentTask.targetKey] >= threshold) {
      pushNotice('Move closer to the active objective to interact.');
      return;
    }

    if (currentTask.type === 'pickup') {
      sceneCtrlRef.current?.markPickupCollected();
      sceneCtrlRef.current?.triggerTaskPoseTimed('grab', 0.9);
      soundRef.current?.playEquipClick();
      const next = advanceToTaskIndex(taskIndexRef.current + 1);
      pushNotice(`${currentTask.shortTitle} complete`, 2.5);
      pushRadio(
        'Medic-1',
        `Equipment secured. Moving to ${next.waypointLabel.toLowerCase()} now.`,
        5,
        'medic'
      );
      return;
    }

    if (currentTask.type === 'capture') {
      physRef.current.applyRestraintCapture(missionClockRef.current);
      setPatient(physRef.current.getState());
      setPhysiologyNote(physRef.current.getPhysiologyExplanation());
      sceneCtrlRef.current?.triggerTaskPoseTimed('restrain', 1.15);
      soundRef.current?.playEquipClick();
      const next = advanceToTaskIndex(taskIndexRef.current + 1);
      pushNotice('Patient safely restrained — perform assessment now.', 2.8);
      pushRadio(
        'Medic-1',
        `Target contained and seated! Moving to ${next.shortTitle.toLowerCase()}.`,
        5,
        'medic'
      );
      return;
    }

    if (currentTask.type === 'assess') {
      handleAssessCasualty();
      return;
    }

    if (currentTask.type === 'medkit') {
      openMedicalKit();
      return;
    }

    if (currentTask.type === 'device') {
      sceneCtrlRef.current?.activateDeviceProp();
      sceneCtrlRef.current?.triggerTaskPoseTimed('device', 1.0);
      soundRef.current?.playSuccessChime();
      advanceToTaskIndex(taskIndexRef.current + 1);
      pushNotice(`${currentTask.shortTitle} complete — proceed to extraction.`, 2.8);
      pushRadio(
        'Overwatch Command',
        'Confirmation received! Extraction transport is cleared hot—move to the evac zone!',
        6,
        'command'
      );
      return;
    }

    if (currentTask.type === 'evac') {
      finishMission(true);
    }
  }, [
    advanceToTaskIndex,
    finishMission,
    getActiveTaskObj,
    handleAssessCasualty,
    openMedicalKit,
    pushNotice,
    pushRadio,
  ]);

  const handleSelectWrongTool = useCallback(
    (tool: EquipmentTool) => {
      errorsRef.current += 1;
      physRef.current.applyInappropriateIntervention(tool, missionClockRef.current);
      const updated = physRef.current.getState();
      setPatient(updated);
      setPhysiologyNote(physRef.current.getPhysiologyExplanation());
      soundRef.current?.playWarningBuzz();
      setMedKitOpen(false);
      sceneCtrlRef.current?.setMedicalKitOpen(false);
      sceneCtrlRef.current?.setHandPose('idle');

      const latestRecord =
        updated.treatmentHistory[updated.treatmentHistory.length - 1];

      setActionModal({
        tag: 'Physiology Feedback',
        title: 'Priority Mismatch',
        description:
          latestRecord?.note ||
          'That equipment does not address the immediate life-threatening condition.',
        physiologyInsight: `Perfusion score is now ${updated.perfusionScore}%. Reassess the primary threat and choose the matching intervention.`,
        buttons: [
          {
            label: 'Reassess & Open Med Kit',
            primary: true,
            action: openMedicalKit,
          },
        ],
      });
    },
    [openMedicalKit]
  );

  const handleCompleteHemorrhageControl = useCallback(() => {
    const activeId = missionIdRef.current;
    physRef.current.applyHemorrhageControl(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    setPhysiologyNote(physRef.current.getPhysiologyExplanation());
    sceneCtrlRef.current?.triggerMedicalApply('bleeding');
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    soundRef.current?.playSuccessChime();
    setMedKitOpen(false);

    const next = advanceToTaskIndex(taskIndexRef.current + 1);

    if (activeId === 'mission-05') {
      pushRadio(
        'Overwatch Command',
        'Alpha’s bleed is controlled. Proceed to Casualty Beta to close their minor wound!',
        7,
        'command'
      );
      setActionModal({
        tag: 'Alpha Stabilized · Triage Step 2',
        title: 'Hemorrhage Controlled — Tend Casualty Beta',
        description:
          'Active arterial bleeding on Casualty Alpha has stopped. Now proceed to stable Casualty Beta to complete simplified wound closure before extraction.',
        physiologyInsight: `Alpha volume stabilized at ${Math.round(
          updated.bloodVolumePercent
        )}%.`,
        buttons: [
          { label: 'Proceed to Casualty Beta', primary: true, action: resumeGameplay },
        ],
      });
      return;
    }

    pushRadio(
      'Overwatch Command',
      `Good work, Medic. Hemorrhage controlled. Next step: ${next.shortTitle}!`,
      7,
      'command'
    );

    setActionModal({
      tag: 'Intervention Complete',
      title: 'Hemorrhage Controlled',
      description:
        'Active external blood loss has stopped in this simulation. Activate the LZ signal flare beacon to guide extraction, then escort to the helipad.',
      physiologyInsight: `Volume stabilized at ${Math.round(
        updated.bloodVolumePercent
      )}%. Heart rate (${updated.heartRate} bpm) remains elevated until definitive resuscitation.`,
      buttons: [
        { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
      ],
    });
  }, [advanceToTaskIndex, pushRadio, resumeGameplay]);

  const handleCprCompression = useCallback(
    (quality01: number, done: boolean) => {
      physRef.current.applyCprCompressionStep(
        quality01,
        missionClockRef.current,
        done
      );
      const updated = physRef.current.getState();
      setPatient(updated);
      setPhysiologyNote(physRef.current.getPhysiologyExplanation());
      soundRef.current?.playEquipClick();

      if (done) {
        sceneCtrlRef.current?.setMedicalKitOpen(false);
        sceneCtrlRef.current?.setHandPose('idle');
        soundRef.current?.playSuccessChime();
        setMedKitOpen(false);
        const next = advanceToTaskIndex(taskIndexRef.current + 1);
        pushRadio(
          'Overwatch Command',
          'ROSC achieved! Verify rhythm on the AED Monitor Cart before medevac transfer!',
          7,
          'command'
        );
        setActionModal({
          tag: 'Resuscitation Complete · Mission 02',
          title: 'Spontaneous Circulation Restored',
          description:
            'Effective chest compressions maintained conceptual organ perfusion until rhythm support restored a spontaneous pulse (92 bpm, 104/66 mmHg). Verify the bedside AED cart before transfer.',
          physiologyInsight:
            'Consistent compressions generate artificial cardiac output during arrest; minimize pauses.',
          buttons: [
            { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
          ],
        });
      }
    },
    [advanceToTaskIndex, pushRadio, resumeGameplay]
  );

  const handleCompleteIvSupport = useCallback(() => {
    physRef.current.applyIvFluidResuscitation(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    setPhysiologyNote(physRef.current.getPhysiologyExplanation());
    sceneCtrlRef.current?.triggerMedicalApply('iv');
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    soundRef.current?.playSuccessChime();
    setMedKitOpen(false);
    const next = advanceToTaskIndex(taskIndexRef.current + 1);
    pushRadio(
      'Overwatch Command',
      'Fluids running. Confirm arterial pressure on the vital monitor before convoy transfer!',
      7,
      'command'
    );
    setActionModal({
      tag: 'Stabilization Complete · Mission 03',
      title: 'Fluid Resuscitation Initiated',
      description:
        'With external hemorrhage previously controlled, vascular fluid support improved circulating volume (86%) and lifted arterial pressure (106/66 mmHg). Reassess the field vital monitor next.',
      physiologyInsight:
        'Restoring intravascular volume increases venous return and cardiac output when no active bleeding persists.',
      buttons: [
        { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
      ],
    });
  }, [advanceToTaskIndex, pushRadio, resumeGameplay]);

  const handleCompleteEmergencyMedication = useCallback(() => {
    physRef.current.applyEmergencyMedication(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    setPhysiologyNote(physRef.current.getPhysiologyExplanation());
    sceneCtrlRef.current?.triggerMedicalApply('epinephrine');
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    soundRef.current?.playSuccessChime();
    setMedKitOpen(false);
    const next = advanceToTaskIndex(taskIndexRef.current + 1);
    pushRadio(
      'Overwatch Command',
      'Airway stridor resolving. Open the oxygen regulator cylinder to support SpO2 recovery!',
      7,
      'command'
    );
    setActionModal({
      tag: 'Airway Stabilized · Mission 04',
      title: 'Emergency Medication Delivered',
      description:
        'Prescribed emergency medication reversed airway constriction and distributive vasodilation. Open the portable oxygen cylinder next to assist oxygenation before extraction.',
      physiologyInsight:
        'Opening the airway restores alveolar oxygenation while restoring vascular tone defends organ perfusion pressure.',
      buttons: [
        { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
      ],
    });
  }, [advanceToTaskIndex, pushRadio, resumeGameplay]);

  const handleCompleteSutureClosure = useCallback(() => {
    physRef.current.applySecondaryWoundClosure(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    sceneCtrlRef.current?.triggerMedicalApply('suture');
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    soundRef.current?.playSuccessChime();
    setMedKitOpen(false);
    const next = advanceToTaskIndex(taskIndexRef.current + 1);
    pushRadio(
      'Overwatch Command',
      'Both casualties stabilized! Activate the pier LZ strobe beacon to guide final extraction.',
      7,
      'command'
    );
    setActionModal({
      tag: 'Triage Complete · Mission 05',
      title: 'Casualty Beta Wound Closed',
      description:
        'Simplified wound closure completed on stable Casualty Beta after securing Casualty Alpha’s arterial hemorrhage. Activate the Pier Strobe next for final helicopter evacuation.',
      buttons: [
        { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
      ],
    });
  }, [advanceToTaskIndex, pushRadio, resumeGameplay]);

  const handleCompleteCalmingProtocol = useCallback(() => {
    physRef.current.applyCalmingProtocol(missionClockRef.current);
    const updated = physRef.current.getState();
    setPatient(updated);
    setPhysiologyNote(physRef.current.getPhysiologyExplanation());
    sceneCtrlRef.current?.triggerMedicalApply('calm');
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    soundRef.current?.playSuccessChime();
    setMedKitOpen(false);
    const next = advanceToTaskIndex(taskIndexRef.current + 1);
    pushRadio(
      'Overwatch Command',
      'Patient calmed and SpO2 climbing! Activate the Medevac Gate beacon and transfer to the ambulance.',
      7,
      'command'
    );
    setActionModal({
      tag: 'De-escalation Complete · Mission 06',
      title: 'Patient Calmed & Oxygenated',
      description:
        'Verbal reassurance and supplemental oxygen relieved acute hypoxia and lowered agitation (SpO₂ rising to 97%, heart rate 98 bpm). Activate the Medevac Gate beacon next for transport.',
      physiologyInsight:
        'Correcting hypoxia calms sympathetic drive and stabilizes mentation without risking oversedation.',
      buttons: [
        { label: `Next: ${next.shortTitle}`, primary: true, action: resumeGameplay },
      ],
    });
  }, [advanceToTaskIndex, pushRadio, resumeGameplay]);

  const startMission = useCallback(
    (targetMissionId: MissionId) => {
      setMissionId(targetMissionId);
      missionIdRef.current = targetMissionId;

      physRef.current.reset(settingsRef.current.difficulty, targetMissionId);
      const fresh = physRef.current.getState();
      missionClockRef.current = 0;
      errorsRef.current = 0;
      hudSyncAccumRef.current = 0;
      noticeUntilRef.current = 0;
      radioUntilRef.current = 0;

      setPatient(fresh);
      setPhysiologyNote(physRef.current.getPhysiologyExplanation());
      const firstTask = advanceToTaskIndex(0);
      setMissionClock(0);
      setDebrief(null);
      setActionModal(null);
      setMedKitOpen(false);
      setNotice(null);
      setInteractionPrompt(null);

      soundRef.current?.startAmbience();
      soundRef.current?.setSettings(
        settingsRef.current.audioEnabled,
        settingsRef.current.audioVolume
      );

      sceneCtrlRef.current?.resetPlayerPosition(targetMissionId);
      sceneCtrlRef.current?.setMedicalKitOpen(false);
      sceneCtrlRef.current?.setHandPose('idle');
      setScreenState('playing');
      screenStateRef.current = 'playing';

      pushRadio(
        'Overwatch Command',
        firstTask.radioMessage || firstTask.objective,
        8,
        'command'
      );
      sceneCtrlRef.current?.requestPointerLock();
    },
    [advanceToTaskIndex, pushRadio]
  );

  const handleExitToMenu = useCallback(() => {
    sceneCtrlRef.current?.releasePointerLock();
    sceneCtrlRef.current?.setMedicalKitOpen(false);
    sceneCtrlRef.current?.setHandPose('idle');
    setMedKitOpen(false);
    setActionModal(null);
    setDebrief(null);
    setRadio(null);
    setNotice(null);
    setScreenState('menu');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sound = new SoundEngine();
    soundRef.current = sound;

    const controller = new RescueSceneController(canvas, {
      getGameState: () => screenStateRef.current,
      getMissionId: () => missionIdRef.current,
      getActiveTask: getActiveTaskObj,
      getPatientState: () => physRef.current.getState(),
      getSettings: () => settingsRef.current,
      onInteract: handleInteract,
      onOpenMedical: openMedicalKit,
      onToggleVitals: toggleVitalsMinimized,
      onCombativeShove: () => {
        sound.playWarningBuzz();
        pushNotice('Patient swung back! Stay close and press E to restrain!', 2.2);
      },
      onPointerUnlockedPause: () => {
        if (screenStateRef.current === 'playing') {
          setScreenState('paused');
        }
      },
      onContextLost: (lost) => setContextLost(lost),
      onFrame: (data: RescueSceneFrameData) => {
        distancesRef.current = data.distances;

        const activePlaying = screenStateRef.current === 'playing';
        sound.updateHelicopterProximity(
          data.distanceToEvac,
          activePlaying || screenStateRef.current === 'modal'
        );

        if (!activePlaying) return;

        missionClockRef.current += data.dt;
        const pState = physRef.current.step(data.dt, data.distanceToPatient);

        if (pState.assessed && pState.heartRate > 0) {
          sound.playEcgTick(
            missionClockRef.current,
            pState.heartRate,
            pState.oxygenSaturation,
            true
          );
        }

        if (!pState.alive) {
          finishMission(false);
          return;
        }

        if (radioUntilRef.current > 0 && missionClockRef.current > radioUntilRef.current) {
          radioUntilRef.current = 0;
          setRadio(null);
        }
        if (noticeUntilRef.current > 0 && missionClockRef.current > noticeUntilRef.current) {
          noticeUntilRef.current = 0;
          setNotice(null);
        }

        hudSyncAccumRef.current += data.dt;
        if (hudSyncAccumRef.current >= 0.04) {
          hudSyncAccumRef.current = 0;
          setMissionClock(missionClockRef.current);
          setPatient(pState);
          setPhysiologyNote(physRef.current.getPhysiologyExplanation());
          setWaypoint(data.waypoint);
          setPlayerHeading(data.playerHeadingDeg);

          const activeTask = getActiveTaskObj();
          const threshold = activeTask.type === 'evac' ? 5.6 : 4.5;
          if (data.distances[activeTask.targetKey] < threshold) {
            setInteractionPrompt(activeTask.interactionPrompt);
          } else {
            setInteractionPrompt(null);
          }
        }
      },
    });

    sceneCtrlRef.current = controller;

    // Attempt immediate background ambience start and unlock on first user interaction
    sound.setSettings(settingsRef.current.audioEnabled, settingsRef.current.audioVolume);
    if (settingsRef.current.audioEnabled) {
      sound.startAmbience();
    }

    const handleFirstUserGesture = () => {
      if (settingsRef.current.audioEnabled) {
        sound.startAmbience();
      }
    };
    window.addEventListener('pointerdown', handleFirstUserGesture, { passive: true });
    window.addEventListener('keydown', handleFirstUserGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstUserGesture);
      window.removeEventListener('keydown', handleFirstUserGesture);
      controller.dispose();
      sound.dispose();
      sceneCtrlRef.current = null;
      soundRef.current = null;
    };
  }, [finishMission, getActiveTaskObj, handleInteract, openMedicalKit, pushNotice, toggleVitalsMinimized]);

  const activeMissionMeta =
    CAMPAIGN_MISSIONS.find((m) => m.id === missionId) || CAMPAIGN_MISSIONS[0];
  const currentIdx = CAMPAIGN_MISSIONS.findIndex((m) => m.id === missionId);
  const nextMissionId =
    currentIdx >= 0 && currentIdx + 1 < CAMPAIGN_MISSIONS.length
      ? CAMPAIGN_MISSIONS[currentIdx + 1].id
      : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050a0f]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full outline-none"
        aria-label="CODE RED 3D Combat Medic Rescue Viewport"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050a0f]/95 p-6 text-center">
          <div className="max-w-md rounded border border-slate-700 bg-[#0b1620] p-6">
            <h2 className="font-[var(--font-display)] text-xl font-bold text-white">
              Graphics Context Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL rendering was temporarily suspended by the browser. Click below to
              reload the simulation viewport.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded bg-rose-700 px-5 py-2 text-xs font-bold uppercase text-white"
            >
              Reload Simulation
            </button>
          </div>
        </div>
      )}

      {(screenState === 'playing' || screenState === 'modal' || screenState === 'paused') && (
        <TacticalHUD
          missionNumber={activeMissionMeta.number}
          missionTitle={activeMissionMeta.title}
          missionId={missionId}
          environmentName={activeMissionMeta.environmentName}
          missionClockSec={missionClock}
          tasks={activeMissionMeta.tasks}
          activeTaskIndex={taskIndex}
          objectiveText={objectiveText}
          patient={patient}
          waypoint={waypoint}
          playerHeadingDeg={playerHeading}
          interactionPrompt={screenState === 'playing' ? interactionPrompt : null}
          radio={radio}
          notice={notice}
          explainPhysiology={settings.explainPhysiology}
          physiologyText={physiologyNote}
          vitalsMinimized={vitalsMinimized}
          onToggleVitalsMinimized={toggleVitalsMinimized}
          onPauseClick={() => {
            sceneCtrlRef.current?.releasePointerLock();
            setScreenState('paused');
          }}
          onOpenMedKitClick={openMedicalKit}
        />
      )}

      {screenState === 'menu' && (
        <StartMenu
          settings={settings}
          completedMissions={completedMissions}
          initialMissionId={missionId}
          needsInitialSetup={needsInitialSetup}
          onConfirmInitialSetup={confirmInitialSetup}
          onUpdateSettings={updateSettings}
          onStartMission={startMission}
        />
      )}

      {screenState === 'modal' && medKitOpen && (
        <MedicalKitModal
          missionId={missionId}
          stage={stage}
          onSelectWrongTool={handleSelectWrongTool}
          onCompleteHemorrhageControl={handleCompleteHemorrhageControl}
          onCprCompression={handleCprCompression}
          onCompleteIvSupport={handleCompleteIvSupport}
          onCompleteEmergencyMedication={handleCompleteEmergencyMedication}
          onCompleteSutureClosure={handleCompleteSutureClosure}
          onCompleteCalmingProtocol={handleCompleteCalmingProtocol}
          onHoverTool={(tool) => sceneCtrlRef.current?.previewMedicalTool(tool)}
          onSetHandPose={(pose) => sceneCtrlRef.current?.setHandPose(pose)}
          onHandPulse={() => sceneCtrlRef.current?.triggerHandPulse()}
          onClose={resumeGameplay}
        />
      )}

      {screenState === 'modal' && !medKitOpen && actionModal && (
        <ActionModal modal={actionModal} />
      )}

      {screenState === 'paused' && (
        <PauseModal
          settings={settings}
          onUpdateSettings={updateSettings}
          onResume={resumeGameplay}
          onRestart={() => startMission(missionId)}
          onExitMenu={handleExitToMenu}
        />
      )}

      {screenState === 'debrief' && debrief && (
        <DebriefModal
          report={debrief}
          nextMissionId={nextMissionId}
          onReplay={() => startMission(missionId)}
          onNextMission={(nextId) => startMission(nextId)}
          onReturnMenu={handleExitToMenu}
        />
      )}
    </div>
  );
}
