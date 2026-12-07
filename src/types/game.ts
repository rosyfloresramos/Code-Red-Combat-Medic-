export type MissionId =
  | 'mission-01'
  | 'mission-02'
  | 'mission-03'
  | 'mission-04'
  | 'mission-05'
  | 'mission-06';

export type GameScreenState = 'menu' | 'playing' | 'modal' | 'paused' | 'debrief';

export type MissionStage = 'locate' | 'treat' | 'treat_secondary' | 'evac';

export type DifficultyMode = 'standard' | 'realistic';

export type EquipmentTool = 'bleeding' | 'suture' | 'iv' | 'cpr' | 'epinephrine' | 'calm';

export type HandTaskPose =
  | 'idle'
  | 'grab'
  | 'restrain'
  | 'assess'
  | 'device'
  | 'kit_open'
  | 'apply_bleeding'
  | 'apply_cpr'
  | 'apply_iv'
  | 'apply_epinephrine'
  | 'apply_suture'
  | 'apply_calm'
  | 'evac';

export type TaskTargetKey =
  | 'pickup'
  | 'casualty'
  | 'casualty_beta'
  | 'device'
  | 'evac';

export type TaskType = 'pickup' | 'capture' | 'assess' | 'medkit' | 'device' | 'evac';

export interface MissionTaskStep {
  id: string;
  shortTitle: string;
  objective: string;
  type: TaskType;
  targetKey: TaskTargetKey;
  waypointLabel: string;
  waypointSublabel: string;
  interactionPrompt: string;
  radioMessage?: string;
}

export type SkyTheme =
  | 'blue_hour'
  | 'night_camp'
  | 'overcast_dawn'
  | 'alpine_twilight'
  | 'harbor_alert'
  | 'rail_amber';

export type ConsciousnessState =
  | 'Alert & Anxious'
  | 'Lethargic / Pale'
  | 'Confused / Agitated'
  | 'Distressed / Wheezing'
  | 'Unresponsive';

export type ShockSeverity = 'None' | 'Compensated' | 'Decompensated' | 'Critical';

export type AirwayStatus = 'Patent' | 'Tachypneic' | 'Narrowed / Stridor' | 'Compromised';

export interface TreatmentRecord {
  timestampSec: number;
  action: string;
  appropriate: boolean;
  note: string;
}

export interface PatientState {
  bloodVolumePercent: number;
  heartRate: number;
  systolicBP: number;
  diastolicBP: number;
  respiratoryRate: number;
  oxygenSaturation: number;
  consciousnessState: ConsciousnessState;
  externalBleedingRate: number;
  shockSeverity: ShockSeverity;
  airwayStatus: AirwayStatus;
  perfusionScore: number;
  treatmentHistory: TreatmentRecord[];
  assessed: boolean;
  bleedingControlled: boolean;
  cprProgress: number;
  ivFluidProgress: number;
  airwayStabilized: boolean;
  secondaryWoundClosed: boolean;
  restrained: boolean;
  agitationStabilized: boolean;
  alive: boolean;
}

export interface WaypointProjection {
  id: TaskTargetKey;
  label: string;
  sublabel: string;
  distanceMeters: number;
  screenX: number;
  screenY: number;
  inFront: boolean;
  onScreen: boolean;
  clampedX: number;
  clampedY: number;
  angleRad: number;
  urgent: boolean;
}

export interface RadioSubtitle {
  speaker: string;
  message: string;
  expiresAt: number;
  priority: 'command' | 'medic' | 'alert';
}

export interface ActionModalData {
  tag: string;
  title: string;
  description: string;
  physiologyInsight?: string;
  buttons: {
    label: string;
    primary?: boolean;
    variant?: 'default' | 'danger';
    action: () => void;
  }[];
}

export interface DebriefReport {
  missionId: MissionId;
  missionTitle: string;
  success: boolean;
  score: number;
  missionTimeSec: number;
  errors: number;
  finalBloodVolume: number;
  finalHeartRate: number;
  finalSystolicBP: number;
  finalDiastolicBP: number;
  finalPerfusionScore: number;
  treatmentHistory: TreatmentRecord[];
  summary: string;
  takeaways: string[];
}

export interface MissionDefinition {
  id: MissionId;
  number: string;
  title: string;
  subtitle: string;
  location: string;
  environmentName: string;
  skyTheme: SkyTheme;
  briefing: string;
  playable: boolean;
  statusLabel: string;
  learningFocus: string[];
  debriefTakeaways: string[];
  tasks: MissionTaskStep[];
}

export interface GameSettings {
  mouseSensitivity: number;
  moveSpeedMultiplier: number;
  cameraFovDeg: number;
  viewDistanceScale: number;
  audioEnabled: boolean;
  audioVolume: number;
  headBobEnabled: boolean;
  explainPhysiology: boolean;
  difficulty: DifficultyMode;
}
