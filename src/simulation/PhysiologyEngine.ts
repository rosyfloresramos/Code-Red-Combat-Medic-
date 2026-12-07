import {
  DifficultyMode,
  EquipmentTool,
  MissionId,
  PatientState,
} from '../types/game';

/**
 * Rendering-independent physiological state machine supporting Missions 01–05.
 * Integrates at a fixed 10 Hz cadence using accumulated delta time.
 * Produces believable qualitative trends for educational gameplay.
 */
export class PhysiologyEngine {
  private missionId: MissionId;
  private difficulty: DifficultyMode;
  private state: PatientState;
  private accumulator = 0;
  private readonly stepSize = 0.1; // 10 Hz update cadence
  private arrestTimer = 0;

  constructor(
    difficulty: DifficultyMode = 'standard',
    missionId: MissionId = 'mission-01'
  ) {
    this.difficulty = difficulty;
    this.missionId = missionId;
    this.state = this.createInitialState(missionId);
  }

  private createInitialState(missionId: MissionId): PatientState {
    switch (missionId) {
      case 'mission-02':
        return {
          bloodVolumePercent: 95,
          heartRate: 0,
          systolicBP: 0,
          diastolicBP: 0,
          respiratoryRate: 0,
          oxygenSaturation: 76,
          consciousnessState: 'Unresponsive',
          externalBleedingRate: 0,
          shockSeverity: 'Critical',
          airwayStatus: 'Compromised',
          perfusionScore: 14,
          treatmentHistory: [],
          assessed: false,
          bleedingControlled: true,
          cprProgress: 0,
          ivFluidProgress: 0,
          airwayStabilized: true,
          secondaryWoundClosed: true,
          restrained: true,
          agitationStabilized: true,
          alive: true,
        };

      case 'mission-03':
        return {
          bloodVolumePercent: 58,
          heartRate: 138,
          systolicBP: 76,
          diastolicBP: 48,
          respiratoryRate: 26,
          oxygenSaturation: 96,
          consciousnessState: 'Lethargic / Pale',
          externalBleedingRate: 0,
          shockSeverity: 'Decompensated',
          airwayStatus: 'Tachypneic',
          perfusionScore: 46,
          treatmentHistory: [
            {
              timestampSec: 0,
              action: 'Field Tourniquet Pre-Applied',
              appropriate: true,
              note: 'External leg hemorrhage controlled prior to arrival; hypovolemia persists.',
            },
          ],
          assessed: false,
          bleedingControlled: true,
          cprProgress: 100,
          ivFluidProgress: 0,
          airwayStabilized: true,
          secondaryWoundClosed: true,
          restrained: true,
          agitationStabilized: true,
          alive: true,
        };

      case 'mission-04':
        return {
          bloodVolumePercent: 96,
          heartRate: 132,
          systolicBP: 80,
          diastolicBP: 48,
          respiratoryRate: 29,
          oxygenSaturation: 86,
          consciousnessState: 'Distressed / Wheezing',
          externalBleedingRate: 0,
          shockSeverity: 'Decompensated',
          airwayStatus: 'Narrowed / Stridor',
          perfusionScore: 52,
          treatmentHistory: [],
          assessed: false,
          bleedingControlled: true,
          cprProgress: 100,
          ivFluidProgress: 100,
          airwayStabilized: false,
          secondaryWoundClosed: true,
          restrained: true,
          agitationStabilized: true,
          alive: true,
        };

      case 'mission-05':
        return {
          bloodVolumePercent: 96,
          heartRate: 100,
          systolicBP: 114,
          diastolicBP: 71,
          respiratoryRate: 21,
          oxygenSaturation: 97,
          consciousnessState: 'Alert & Anxious',
          externalBleedingRate: 0.34,
          shockSeverity: 'None',
          airwayStatus: 'Patent',
          perfusionScore: 92,
          treatmentHistory: [],
          assessed: false,
          bleedingControlled: false,
          cprProgress: 100,
          ivFluidProgress: 100,
          airwayStabilized: true,
          secondaryWoundClosed: false,
          restrained: true,
          agitationStabilized: true,
          alive: true,
        };

      case 'mission-06':
        return {
          bloodVolumePercent: 96,
          heartRate: 148,
          systolicBP: 154,
          diastolicBP: 94,
          respiratoryRate: 30,
          oxygenSaturation: 85,
          consciousnessState: 'Confused / Agitated',
          externalBleedingRate: 0,
          shockSeverity: 'Compensated',
          airwayStatus: 'Tachypneic',
          perfusionScore: 68,
          treatmentHistory: [],
          assessed: false,
          bleedingControlled: true,
          cprProgress: 100,
          ivFluidProgress: 100,
          airwayStabilized: true,
          secondaryWoundClosed: true,
          restrained: false,
          agitationStabilized: false,
          alive: true,
        };

      case 'mission-01':
      default:
        return {
          bloodVolumePercent: 100,
          heartRate: 96,
          systolicBP: 118,
          diastolicBP: 73,
          respiratoryRate: 20,
          oxygenSaturation: 97,
          consciousnessState: 'Alert & Anxious',
          externalBleedingRate: 0.32,
          shockSeverity: 'None',
          airwayStatus: 'Patent',
          perfusionScore: 95,
          treatmentHistory: [],
          assessed: false,
          bleedingControlled: false,
          cprProgress: 100,
          ivFluidProgress: 100,
          airwayStabilized: true,
          secondaryWoundClosed: true,
          restrained: true,
          agitationStabilized: true,
          alive: true,
        };
    }
  }

  public reset(difficulty?: DifficultyMode, missionId?: MissionId): void {
    if (difficulty) this.difficulty = difficulty;
    if (missionId) this.missionId = missionId;
    this.accumulator = 0;
    this.arrestTimer = 0;
    this.state = this.createInitialState(this.missionId);
  }

  public setDifficulty(difficulty: DifficultyMode): void {
    this.difficulty = difficulty;
  }

  public getMissionId(): MissionId {
    return this.missionId;
  }

  public getState(): PatientState {
    return {
      ...this.state,
      treatmentHistory: [...this.state.treatmentHistory],
    };
  }

  public markAssessed(missionTimeSec: number): void {
    if (this.state.assessed) return;
    this.state.assessed = true;

    const noteByMission: Record<MissionId, string> = {
      'mission-01':
        'Identified severe arterial extremity hemorrhage; patent airway and breathing present.',
      'mission-02':
        'Confirmed unresponsiveness, absent normal breathing, and pulseless cardiac arrest.',
      'mission-03':
        'Confirmed hemorrhage control intact; patient remains hypotensive from volume deficit.',
      'mission-04':
        'Identified airway stridor, falling SpO₂, and distributive hypotension consistent with severe allergic reaction.',
      'mission-05':
        'Triaged Casualty Alpha with active extremity hemorrhage ahead of stable Casualty Beta.',
      'mission-06':
        'Confirmed combative agitated delirium with hyperventilation, hypertension, and mild hypoxia (SpO₂ 85%).',
    };

    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Primary Casualty Assessment',
      appropriate: true,
      note: noteByMission[this.missionId],
    });
    this.recomputeVitals();
  }

  public applyHemorrhageControl(missionTimeSec: number): void {
    this.state.bleedingControlled = true;
    this.state.externalBleedingRate = 0;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Extremity Hemorrhage Control Applied',
      appropriate: true,
      note: 'Active external blood loss halted. Circulating volume remains depleted and requires evacuation.',
    });
    this.recomputeVitals();
  }

  public applyCprCompressionStep(
    quality01: number,
    missionTimeSec: number,
    completedCycle: boolean
  ): void {
    const gain = 10 + quality01 * 12; // ~6-8 timed compressions to complete
    this.state.cprProgress = Math.min(100, this.state.cprProgress + gain);
    this.state.perfusionScore = Math.min(
      85,
      Math.round(28 + (this.state.cprProgress / 100) * 48)
    );
    this.state.oxygenSaturation = Math.min(
      95,
      Math.round(78 + (this.state.cprProgress / 100) * 16)
    );
    // Conceptual artificial cardiac output during compressions
    this.state.heartRate = Math.round(92 + quality01 * 18);
    this.state.systolicBP = Math.round(68 + (this.state.cprProgress / 100) * 28);
    this.state.diastolicBP = Math.round(this.state.systolicBP * 0.58);

    if (completedCycle || this.state.cprProgress >= 100) {
      this.state.cprProgress = 100;
      this.state.heartRate = 92;
      this.state.systolicBP = 104;
      this.state.diastolicBP = 66;
      this.state.respiratoryRate = 16;
      this.state.oxygenSaturation = 95;
      this.state.airwayStatus = 'Patent';
      this.state.shockSeverity = 'Compensated';
      this.state.consciousnessState = 'Lethargic / Pale';
      this.state.perfusionScore = 82;
      this.state.treatmentHistory.push({
        timestampSec: missionTimeSec,
        action: 'CPR Compressions & AED Support Completed',
        appropriate: true,
        note: 'Rhythmic compressions maintained conceptual perfusion until return of spontaneous pulse.',
      });
    }
  }

  public applyIvFluidResuscitation(missionTimeSec: number): void {
    this.state.ivFluidProgress = 100;
    this.state.bloodVolumePercent = 86;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Vascular Access & Fluid Support Initiated',
      appropriate: true,
      note: 'Intravascular volume supported after prior bleeding control, improving preload and arterial pressure.',
    });
    this.recomputeVitals();
  }

  public applyEmergencyMedication(missionTimeSec: number): void {
    this.state.airwayStabilized = true;
    this.state.airwayStatus = 'Patent';
    this.state.oxygenSaturation = 97;
    this.state.systolicBP = 112;
    this.state.diastolicBP = 70;
    this.state.heartRate = 104;
    this.state.respiratoryRate = 20;
    this.state.shockSeverity = 'Compensated';
    this.state.consciousnessState = 'Alert & Anxious';
    this.state.perfusionScore = 88;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Prescribed Emergency Medication Administered',
      appropriate: true,
      note: 'Airway narrowing and distributive vasodilation reversed; oxygenation and blood pressure stabilized.',
    });
  }

  public applySecondaryWoundClosure(missionTimeSec: number): void {
    this.state.secondaryWoundClosed = true;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Casualty Beta Wound Closure Completed',
      appropriate: true,
      note: 'Performed simplified closure on stable minor laceration after Alpha life threat was resolved.',
    });
  }

  public applyRestraintCapture(missionTimeSec: number): void {
    this.state.restrained = true;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'Safe Tactical Containment Applied',
      appropriate: true,
      note: 'Intercepted fleeing combative patient and secured safe positioning for medical evaluation.',
    });
  }

  public applyCalmingProtocol(missionTimeSec: number): void {
    this.state.agitationStabilized = true;
    this.state.heartRate = 94;
    this.state.systolicBP = 122;
    this.state.diastolicBP = 76;
    this.state.respiratoryRate = 18;
    this.state.oxygenSaturation = 97;
    this.state.airwayStatus = 'Patent';
    this.state.shockSeverity = 'None';
    this.state.consciousnessState = 'Alert & Anxious';
    this.state.perfusionScore = 93;
    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: 'De-escalation, Sedation & Oxygenation Completed',
      appropriate: true,
      note: 'Sympathetic surge and hypoxia-driven agitation resolved; heart rate and oxygenation stabilized.',
    });
  }

  public applyInappropriateIntervention(
    tool: EquipmentTool,
    missionTimeSec: number
  ): void {
    const descriptions: Record<EquipmentTool, { action: string; note: string }> = {
      suture: {
        action: 'Attempted Premature Wound Closure',
        note: 'Suturing does not resolve uncontrolled internal/arterial bleeding or systemic crisis.',
      },
      iv: {
        action: 'Attempted IV Access Out of Priority',
        note: 'Vascular access alone does not stop external hemorrhage, restart cardiac output, or open a constricted airway.',
      },
      bleeding: {
        action: 'Applied Tourniquet Without Active Extremity Bleed',
        note: 'External hemorrhage was already absent or controlled; another life threat required priority.',
      },
      cpr: {
        action: 'Attempted Chest Compressions on Perfusing Patient',
        note: 'Patient has a palpable pulse; address the underlying shock or airway threat instead.',
      },
      epinephrine: {
        action: 'Selected Anaphylaxis Medication Out of Context',
        note: 'No signs of systemic allergic airway constriction; prioritize circulation control.',
      },
      calm: {
        action: 'Selected Sedation Protocol Out of Context',
        note: 'Patient is not exhibiting acute combative delirium; address primary physiological crisis first.',
      },
    };

    const chosen = descriptions[tool];

    if (this.missionId === 'mission-01' || this.missionId === 'mission-05') {
      this.state.bloodVolumePercent = Math.max(25, this.state.bloodVolumePercent - 5);
    } else if (this.missionId === 'mission-02') {
      this.state.perfusionScore = Math.max(4, this.state.perfusionScore - 4);
    } else if (this.missionId === 'mission-03') {
      this.state.bloodVolumePercent = Math.max(40, this.state.bloodVolumePercent - 3);
    } else if (this.missionId === 'mission-04') {
      this.state.oxygenSaturation = Math.max(70, this.state.oxygenSaturation - 3);
      this.state.systolicBP = Math.max(52, this.state.systolicBP - 4);
    } else if (this.missionId === 'mission-06') {
      this.state.oxygenSaturation = Math.max(66, this.state.oxygenSaturation - 3);
      this.state.heartRate = Math.min(176, this.state.heartRate + 8);
    }

    this.state.treatmentHistory.push({
      timestampSec: missionTimeSec,
      action: chosen.action,
      appropriate: false,
      note: chosen.note,
    });
    this.recomputeVitals();
  }

  public step(dtSeconds: number, distanceToPatientMeters: number): PatientState {
    if (!this.state.alive) return this.getState();

    this.accumulator += Math.min(dtSeconds, 0.1);
    while (this.accumulator >= this.stepSize) {
      this.integrateFixed(this.stepSize, distanceToPatientMeters);
      this.accumulator -= this.stepSize;
    }
    return this.getState();
  }

  private integrateFixed(dt: number, distanceToPatientMeters: number): void {
    if (!this.state.alive) return;
    const rateScale = this.difficulty === 'realistic' ? 1.25 : 1.0;

    if (this.missionId === 'mission-01' || this.missionId === 'mission-05') {
      if (this.state.assessed && !this.state.bleedingControlled) {
        this.state.externalBleedingRate = 0.6 * rateScale;
        this.state.bloodVolumePercent -= this.state.externalBleedingRate * dt;
      } else if (!this.state.assessed && distanceToPatientMeters < 15) {
        this.state.externalBleedingRate = 0.32 * rateScale;
        this.state.bloodVolumePercent -= this.state.externalBleedingRate * dt;
      } else if (this.state.bleedingControlled) {
        this.state.externalBleedingRate = 0;
      }

      this.state.bloodVolumePercent = Math.max(0, this.state.bloodVolumePercent);
      this.recomputeVitals();

      if (this.state.bloodVolumePercent < 39) {
        this.state.alive = false;
        this.state.consciousnessState = 'Unresponsive';
        this.state.shockSeverity = 'Critical';
        this.state.perfusionScore = Math.max(0, Math.round(this.state.perfusionScore * 0.4));
      }
      return;
    }

    if (this.missionId === 'mission-02') {
      if (this.state.cprProgress < 100 && this.state.assessed) {
        this.arrestTimer += dt * rateScale;
        this.state.perfusionScore = Math.max(
          2,
          this.state.perfusionScore - 0.14 * rateScale * dt
        );
        this.state.oxygenSaturation = Math.max(
          58,
          Math.round(76 - this.arrestTimer * 0.16)
        );
        if (this.arrestTimer > 95) {
          this.state.alive = false;
        }
      }
      return;
    }

    if (this.missionId === 'mission-03') {
      if (this.state.assessed && this.state.ivFluidProgress < 100) {
        this.state.bloodVolumePercent = Math.max(
          42,
          this.state.bloodVolumePercent - 0.14 * rateScale * dt
        );
        this.recomputeVitals();
        if (this.state.bloodVolumePercent <= 42.5) {
          this.state.alive = false;
          this.state.consciousnessState = 'Unresponsive';
        }
      }
      return;
    }

    if (this.missionId === 'mission-04') {
      if (this.state.assessed && !this.state.airwayStabilized) {
        this.state.oxygenSaturation = Math.max(
          60,
          this.state.oxygenSaturation - 0.26 * rateScale * dt
        );
        this.state.systolicBP = Math.max(
          46,
          this.state.systolicBP - 0.28 * rateScale * dt
        );
        this.state.diastolicBP = Math.max(30, Math.round(this.state.systolicBP * 0.6));
        this.state.perfusionScore = Math.max(
          15,
          Math.round(this.state.oxygenSaturation * 0.45 + this.state.systolicBP * 0.35)
        );
        if (this.state.oxygenSaturation <= 63 || this.state.systolicBP <= 48) {
          this.state.alive = false;
          this.state.consciousnessState = 'Unresponsive';
        }
      }
      return;
    }

    if (this.missionId === 'mission-06') {
      if (!this.state.agitationStabilized) {
        const exertionScale = this.state.restrained ? 0.55 : 1.0;
        this.state.oxygenSaturation = Math.max(
          64,
          this.state.oxygenSaturation - 0.14 * rateScale * exertionScale * dt
        );
        this.state.heartRate = Math.min(
          178,
          Math.round(148 + (85 - this.state.oxygenSaturation) * 1.1)
        );
        this.state.perfusionScore = Math.max(
          25,
          Math.round(this.state.oxygenSaturation * 0.78)
        );
        if (this.state.oxygenSaturation <= 65) {
          this.state.alive = false;
          this.state.consciousnessState = 'Unresponsive';
        }
      }
    }
  }

  private recomputeVitals(): void {
    if (
      this.missionId === 'mission-02' ||
      this.missionId === 'mission-04' ||
      this.missionId === 'mission-06'
    ) {
      return;
    }

    const vol = this.state.bloodVolumePercent;
    const lost = Math.max(0, 100 - vol);

    this.state.heartRate = Math.min(160, Math.round(96 + lost * 1.05));
    this.state.systolicBP = Math.max(45, Math.round(118 - lost * 1.05));
    this.state.diastolicBP = Math.max(30, Math.round(this.state.systolicBP * 0.62));
    this.state.respiratoryRate = Math.min(34, Math.round(20 + lost * 0.22));
    this.state.oxygenSaturation = 97;

    if (vol >= 85) {
      this.state.shockSeverity = 'None';
      this.state.consciousnessState = 'Alert & Anxious';
      this.state.airwayStatus = 'Patent';
    } else if (vol >= 68) {
      this.state.shockSeverity = 'Compensated';
      this.state.consciousnessState = 'Lethargic / Pale';
      this.state.airwayStatus = 'Tachypneic';
    } else if (vol >= 45) {
      this.state.shockSeverity = 'Decompensated';
      this.state.consciousnessState = 'Confused / Agitated';
      this.state.airwayStatus = 'Tachypneic';
    } else {
      this.state.shockSeverity = 'Critical';
      this.state.consciousnessState = 'Unresponsive';
      this.state.airwayStatus = 'Compromised';
    }

    const map = (this.state.systolicBP + 2 * this.state.diastolicBP) / 3;
    const rawPerfusion = vol * 0.65 + (Math.min(95, map) / 95) * 35;
    this.state.perfusionScore = Math.max(0, Math.min(100, Math.round(rawPerfusion)));
  }

  public getPhysiologyExplanation(): string {
    if (!this.state.assessed) {
      return 'Approach and assess the casualty to observe physiological parameters.';
    }

    if (this.missionId === 'mission-02') {
      if (this.state.cprProgress >= 100) {
        return `Spontaneous pulse restored (${this.state.heartRate} bpm, BP ${this.state.systolicBP}/${this.state.diastolicBP}). Early compressions and rhythm support protect vital organ perfusion.`;
      }
      return `No spontaneous cardiac output (HR 0). Chest compressions generate conceptual blood flow to vital organs while awaiting rhythm recovery.`;
    }

    if (this.missionId === 'mission-03') {
      if (this.state.ivFluidProgress >= 100) {
        return `Intravascular volume supported (${Math.round(this.state.bloodVolumePercent)}%). Venous return and blood pressure (${this.state.systolicBP}/${this.state.diastolicBP}) improved while tachycardia eased.`;
      }
      return `External bleeding is stopped, but depleted blood volume (${Math.round(this.state.bloodVolumePercent)}%) keeps blood pressure low (${this.state.systolicBP} mmHg) and heart rate high (${this.state.heartRate} bpm).`;
    }

    if (this.missionId === 'mission-04') {
      if (this.state.airwayStabilized) {
        return `Airway narrowing and systemic vasodilation reversed. SpO₂ recovered to ${Math.round(this.state.oxygenSaturation)}% and BP stabilized at ${Math.round(this.state.systolicBP)}/${this.state.diastolicBP}.`;
      }
      return `Airway narrowing impairs alveolar ventilation (SpO₂ ${Math.round(this.state.oxygenSaturation)}%) while vasodilation drops arterial pressure (${Math.round(this.state.systolicBP)} mmHg).`;
    }

    if (this.missionId === 'mission-06') {
      if (this.state.agitationStabilized) {
        return `Agitation controlled and oxygenation restored (SpO₂ ${Math.round(this.state.oxygenSaturation)}%, HR ${this.state.heartRate} bpm). Safe medical transport cleared.`;
      }
      return `Acute sympathetic agitation and exertion increase metabolic oxygen demand, driving tachycardia (${this.state.heartRate} bpm) and dropping SpO₂ (${Math.round(this.state.oxygenSaturation)}%).`;
    }

    const { bloodVolumePercent, heartRate, systolicBP, oxygenSaturation, bleedingControlled } =
      this.state;
    if (bleedingControlled) {
      return `Bleeding halted at ${Math.round(bloodVolumePercent)}% volume. Stopping hemorrhage prevents further loss, while heart rate (${heartRate} bpm) and BP (${systolicBP}/${this.state.diastolicBP}) require evacuation.`;
    }
    return `Active hemorrhage is reducing volume (${Math.round(bloodVolumePercent)}%). Compensatory tachycardia (${heartRate} bpm) precedes hypotension (${systolicBP} mmHg), while SpO₂ remains ${oxygenSaturation}%.`;
  }
}
