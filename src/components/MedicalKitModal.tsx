import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, HeartPulse, X } from 'lucide-react';
import {
  EquipmentTool,
  HandTaskPose,
  MissionId,
  MissionStage,
} from '../types/game';

interface MedicalKitModalProps {
  missionId: MissionId;
  stage: MissionStage;
  onSelectWrongTool: (tool: EquipmentTool) => void;
  onCompleteHemorrhageControl: () => void;
  onCprCompression: (quality01: number, done: boolean) => void;
  onCompleteIvSupport: () => void;
  onCompleteEmergencyMedication: () => void;
  onCompleteSutureClosure: () => void;
  onCompleteCalmingProtocol: () => void;
  onHoverTool: (tool: EquipmentTool | null) => void;
  onSetHandPose: (pose: HandTaskPose) => void;
  onHandPulse: () => void;
  onClose: () => void;
}

interface ToolOption {
  tool: EquipmentTool;
  kicker: string;
  title: string;
  desc: string;
  correct: boolean;
}

function getOptionsForScenario(
  missionId: MissionId,
  stage: MissionStage
): ToolOption[] {
  if (missionId === 'mission-02') {
    return [
      {
        tool: 'cpr',
        kicker: '01 · Resuscitation',
        title: 'CPR & AED Support',
        desc: 'Initiate rhythmic chest compressions and AED rhythm support.',
        correct: true,
      },
      {
        tool: 'suture',
        kicker: '02 · Wound Care',
        title: 'Suture Closure Kit',
        desc: 'Surface closure does not restore absent cardiac output.',
        correct: false,
      },
      {
        tool: 'iv',
        kicker: '03 · Circulation',
        title: 'IV Access & Fluids',
        desc: 'Fluids alone do not circulate without chest compressions.',
        correct: false,
      },
    ];
  }

  if (missionId === 'mission-03') {
    return [
      {
        tool: 'iv',
        kicker: '01 · Circulation',
        title: 'IV Access & Fluids',
        desc: 'Support intravascular volume after bleeding is already controlled.',
        correct: true,
      },
      {
        tool: 'bleeding',
        kicker: '02 · Hemorrhage',
        title: 'Extra Tourniquet',
        desc: 'External bleeding is already controlled; volume deficit remains.',
        correct: false,
      },
      {
        tool: 'suture',
        kicker: '03 · Wound Care',
        title: 'Suture Closure Kit',
        desc: 'Wound closure does not correct hypovolemic hypotension.',
        correct: false,
      },
    ];
  }

  if (missionId === 'mission-04') {
    return [
      {
        tool: 'epinephrine',
        kicker: '01 · Emergency Rx',
        title: 'Emergency Medication',
        desc: 'Prescribed emergency response for severe systemic allergic crisis.',
        correct: true,
      },
      {
        tool: 'bleeding',
        kicker: '02 · Hemorrhage',
        title: 'Tourniquet & Gauze',
        desc: 'No active extremity hemorrhage; airway constriction is the threat.',
        correct: false,
      },
      {
        tool: 'iv',
        kicker: '03 · Circulation',
        title: 'IV Access Only',
        desc: 'Fluids alone do not rapidly reverse acute airway constriction.',
        correct: false,
      },
    ];
  }

  if (missionId === 'mission-05' && stage === 'treat_secondary') {
    return [
      {
        tool: 'suture',
        kicker: '01 · Wound Care',
        title: 'Wound Closure Kit',
        desc: 'Simplified closure for stable Casualty Beta after Alpha is safe.',
        correct: true,
      },
      {
        tool: 'bleeding',
        kicker: '02 · Hemorrhage',
        title: 'Windlass Tourniquet',
        desc: 'Minor stable laceration does not require arterial tourniquet.',
        correct: false,
      },
      {
        tool: 'iv',
        kicker: '03 · Circulation',
        title: 'IV Access & Fluids',
        desc: 'Casualty Beta has normal vitals and no volume depletion.',
        correct: false,
      },
    ];
  }

  if (missionId === 'mission-06') {
    return [
      {
        tool: 'calm',
        kicker: '01 · De-escalation & O₂',
        title: 'Calm & Oxygenate Kit',
        desc: 'Non-rebreather O₂ mask & calming protocol for hypoxic agitated delirium.',
        correct: true,
      },
      {
        tool: 'bleeding',
        kicker: '02 · Hemorrhage',
        title: 'Windlass Tourniquet',
        desc: 'No active arterial limb bleed; agitation is driven by hypoxia & stress.',
        correct: false,
      },
      {
        tool: 'cpr',
        kicker: '03 · Resuscitation',
        title: 'Chest Compressions',
        desc: 'Patient has a rapid palpable pulse (148 bpm); compressions are contraindicated.',
        correct: false,
      },
    ];
  }

  return [
    {
      tool: 'bleeding',
      kicker: '01 · Hemorrhage',
      title: 'Hemorrhage Control',
      desc: 'Tourniquet & pressure dressing for severe arterial limb bleeding.',
      correct: true,
    },
    {
      tool: 'suture',
      kicker: '02 · Wound Care',
      title: 'Suture Closure Kit',
      desc: 'Attempt primary wound closure before stabilizing hemorrhage.',
      correct: false,
    },
    {
      tool: 'iv',
      kicker: '03 · Circulation',
      title: 'IV Access & Fluids',
      desc: 'Establish vascular access without stopping external bleeding first.',
      correct: false,
    },
  ];
}

function renderToolSvg(tool: EquipmentTool) {
  switch (tool) {
    case 'bleeding':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <ellipse
            cx="50"
            cy="38"
            rx="28"
            ry="16"
            fill="none"
            stroke="#1e293b"
            strokeWidth="10"
          />
          <ellipse
            cx="50"
            cy="38"
            rx="28"
            ry="16"
            fill="none"
            stroke="#475569"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <rect x="32" y="14" width="36" height="8" rx="3" fill="#f97316" />
          <rect x="80" y="22" width="24" height="30" rx="4" fill="#e2e8f0" />
          <path
            d="M92 29 V45 M84 37 H100"
            stroke="#ef4444"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'cpr':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <rect
            x="22"
            y="14"
            width="76"
            height="44"
            rx="6"
            fill="#1f2937"
            stroke="#ef4444"
            strokeWidth="2"
          />
          <path
            d="M32 38 H46 L52 24 L58 48 L64 32 L70 38 H88"
            fill="none"
            stroke="#34d399"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'epinephrine':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <rect
            x="24"
            y="26"
            width="64"
            height="20"
            rx="4"
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          <rect x="82" y="25" width="16" height="22" rx="3" fill="#f97316" />
          <rect x="36" y="31" width="32" height="10" rx="2" fill="#0ea5e9" />
        </svg>
      );

    case 'suture':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <rect
            x="22"
            y="16"
            width="76"
            height="40"
            rx="4"
            fill="#1e293b"
            stroke="#64748b"
            strokeWidth="1.5"
          />
          <path
            d="M36 46 L78 26"
            stroke="#cbd5e1"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M42 26 Q60 18 72 34"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
          />
        </svg>
      );

    case 'iv':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <rect
            x="42"
            y="12"
            width="36"
            height="44"
            rx="6"
            fill="#0e7490"
            fillOpacity="0.45"
            stroke="#67e8f9"
            strokeWidth="2"
          />
          <path
            d="M44 36 H76"
            stroke="#67e8f9"
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <path d="M60 56 V66" stroke="#94a3b8" strokeWidth="2.5" />
        </svg>
      );

    case 'calm':
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24">
          <path
            d="M40 48 L50 22 H70 L80 48 Z"
            fill="#0e7490"
            fillOpacity="0.45"
            stroke="#67e8f9"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="36" r="7" fill="#22d3ee" fillOpacity="0.35" />
          <path d="M60 48 V64" stroke="#94a3b8" strokeWidth="2.5" />
          <text
            x="60"
            y="39"
            textAnchor="middle"
            fontSize="9"
            fill="#cffafe"
            fontWeight="bold"
          >
            O₂
          </text>
        </svg>
      );
  }
}

export const MedicalKitModal: React.FC<MedicalKitModalProps> = ({
  missionId,
  stage,
  onSelectWrongTool,
  onCompleteHemorrhageControl,
  onCprCompression,
  onCompleteIvSupport,
  onCompleteEmergencyMedication,
  onCompleteSutureClosure,
  onCompleteCalmingProtocol,
  onHoverTool,
  onSetHandPose,
  onHandPulse,
  onClose,
}) => {
  const [activeTask, setActiveTask] = useState<
    null | 'bleeding' | 'cpr' | 'iv' | 'epinephrine' | 'suture' | 'calm'
  >(null);
  const [selectedTool, setSelectedTool] = useState<EquipmentTool | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);

  // CPR & Suture timing state
  const [cprProgress, setCprProgress] = useState(0);
  const [sutureStitches, setSutureStitches] = useState(0);
  const [sweepPos, setSweepPos] = useState(0); // 0..100 oscillating marker
  const [timingFeedback, setTimingFeedback] = useState<string>('Watch the target zone');

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const sweepDirRef = useRef<number>(1);
  const options = getOptionsForScenario(missionId, stage);

  // Hold-bar RAF (bleeding, iv, epinephrine, calm)
  useEffect(() => {
    if (
      !holding ||
      (activeTask !== 'bleeding' &&
        activeTask !== 'iv' &&
        activeTask !== 'epinephrine' &&
        activeTask !== 'calm')
    ) {
      return;
    }

    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      setHoldProgress((prev) => {
        const next = Math.min(100, prev + dt * 62);
        if (next >= 100) {
          setHolding(false);
          setTimeout(() => {
            if (activeTask === 'bleeding') onCompleteHemorrhageControl();
            else if (activeTask === 'iv') onCompleteIvSupport();
            else if (activeTask === 'epinephrine') onCompleteEmergencyMedication();
            else if (activeTask === 'calm') onCompleteCalmingProtocol();
          }, 120);
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [
    holding,
    activeTask,
    onCompleteHemorrhageControl,
    onCompleteIvSupport,
    onCompleteEmergencyMedication,
    onCompleteCalmingProtocol,
  ]);

  // Sweeping rhythm marker RAF (CPR & Suture)
  useEffect(() => {
    if (activeTask !== 'cpr' && activeTask !== 'suture') return;

    lastTimeRef.current = performance.now();
    const speed = activeTask === 'cpr' ? 175 : 135;
    const tick = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      setSweepPos((prev) => {
        let next = prev + sweepDirRef.current * speed * dt;
        if (next >= 100) {
          next = 100;
          sweepDirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          sweepDirRef.current = 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [activeTask]);

  const handleRhythmTrigger = useCallback(() => {
    if (activeTask !== 'cpr' && activeTask !== 'suture') return;
    onHandPulse();

    const distFromCenter = Math.abs(sweepPos - 50);
    const inTarget = distFromCenter <= 18;

    if (activeTask === 'cpr') {
      const quality = inTarget ? 1.0 : 0.45;
      setTimingFeedback(
        inTarget ? 'Effective compression cadence!' : 'Slightly off-beat — aim near center'
      );
      setCprProgress((prev) => {
        const gain = inTarget ? 18 : 9;
        const next = Math.min(100, prev + gain);
        onCprCompression(quality, next >= 100);
        return next;
      });
      return;
    }

    if (activeTask === 'suture') {
      if (inTarget) {
        setTimingFeedback('Clean stitch placed!');
        setSutureStitches((prev) => {
          const next = prev + 1;
          if (next >= 3) {
            setTimeout(() => onCompleteSutureClosure(), 160);
          }
          return next;
        });
      } else {
        setTimingFeedback('Missed alignment — press inside the green zone');
      }
    }
  }, [
    activeTask,
    sweepPos,
    onHandPulse,
    onCprCompression,
    onCompleteSutureClosure,
  ]);

  // Support Spacebar for CPR compressions and suture timing
  useEffect(() => {
    if (activeTask !== 'cpr' && activeTask !== 'suture') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleRhythmTrigger();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTask, handleRhythmTrigger]);

  const handleCardClick = (opt: ToolOption) => {
    setSelectedTool(opt.tool);
    onHoverTool(opt.tool);

    if (!opt.correct) {
      onSelectWrongTool(opt.tool);
      return;
    }

    setHoldProgress(0);
    setCprProgress(0);
    setSutureStitches(0);
    setActiveTask(opt.tool);

    if (opt.tool === 'bleeding') onSetHandPose('apply_bleeding');
    else if (opt.tool === 'cpr') onSetHandPose('apply_cpr');
    else if (opt.tool === 'iv') onSetHandPose('apply_iv');
    else if (opt.tool === 'epinephrine') onSetHandPose('apply_epinephrine');
    else if (opt.tool === 'suture') onSetHandPose('apply_suture');
    else if (opt.tool === 'calm') onSetHandPose('apply_calm');
  };

  const taskInProgress = activeTask !== null;

  return (
    <div
      className={`pointer-events-auto fixed inset-0 z-30 flex justify-center p-4 ${
        taskInProgress
          ? 'items-start pt-10 sm:pt-14 bg-[#04090f]/25'
          : 'items-start pt-16 sm:pt-20 bg-[#04090f]/45'
      }`}
    >
      <div className="relative w-full max-w-3xl rounded-md border border-slate-700/80 bg-[#0a151f]/92 p-5 sm:p-6 shadow-2xl backdrop-blur-md animate-equip-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close medical kit"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:border-cyan-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="font-[var(--font-display)] text-xs font-semibold tracking-widest text-cyan-300 uppercase">
          Field Trauma Kit · First-Person Medic Hands Active
        </div>
        <h2 className="mt-1 font-[var(--font-display)] text-xl sm:text-2xl font-bold text-white">
          {!taskInProgress
            ? 'Select Equipment Intervention'
            : activeTask === 'bleeding'
            ? 'Apply Extremity Hemorrhage Control'
            : activeTask === 'cpr'
            ? 'CPR Compressions & AED Rhythm Support'
            : activeTask === 'iv'
            ? 'Establish Vascular Access & Fluids'
            : activeTask === 'epinephrine'
            ? 'Administer Emergency Medication'
            : activeTask === 'calm'
            ? 'De-escalate & Oxygenate Patient'
            : 'Simplified Wound Closure'}
        </h2>

        {!taskInProgress ? (
          <>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300">
              Choose the priority intervention matching your casualty assessment.
              Conceptual educational gameplay — not clinical instruction.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {options.map((opt) => (
                <button
                  key={opt.tool}
                  type="button"
                  onMouseEnter={() => onHoverTool(opt.tool)}
                  onClick={() => handleCardClick(opt)}
                  className={`group flex flex-col justify-between rounded border p-3.5 text-left transition-all duration-150 ${
                    selectedTool === opt.tool
                      ? 'border-cyan-400 bg-[#122a38]'
                      : 'border-slate-700/80 bg-[#0f202c] hover:-translate-y-0.5 hover:border-cyan-400/80 hover:bg-[#132937]'
                  }`}
                >
                  <div>
                    <div className="text-[11px] font-medium text-cyan-300">
                      {opt.kicker}
                    </div>
                    <div className="my-2.5 flex h-16 items-center justify-center rounded bg-[#08131b] border border-slate-800">
                      {renderToolSvg(opt.tool)}
                    </div>
                    <div className="font-[var(--font-display)] text-sm sm:text-base font-bold text-white">
                      {opt.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {opt.desc}
                    </p>
                  </div>
                  <div className="mt-2.5 text-[11px] font-semibold text-cyan-300 group-hover:text-cyan-200">
                    Equip & Use →
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : activeTask === 'cpr' || activeTask === 'suture' ? (
          <div className="mt-3 space-y-4 animate-equip-in">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span>
                {activeTask === 'cpr'
                  ? 'Press Space or click Compress Chest as the marker crosses the center zone.'
                  : 'Press Space or click Place Stitch inside the green alignment zone (3 stitches).'}
              </span>
              <span className="font-[var(--font-mono)] font-bold text-cyan-300 tabular-nums">
                {activeTask === 'cpr'
                  ? `Perfusion ${cprProgress}%`
                  : `Stitches ${sutureStitches}/3`}
              </span>
            </div>

            {/* Sweeping Rhythm / Alignment Bar */}
            <div className="relative h-9 w-full overflow-hidden rounded border border-slate-700 bg-[#060f17]">
              {/* Target center zone (32% to 68%) */}
              <div
                className="absolute inset-y-0 bg-emerald-500/25 border-x border-emerald-400/60"
                style={{ left: '32%', width: '36%' }}
              />
              {/* Moving marker */}
              <div
                className="absolute inset-y-1 w-2.5 -translate-x-1/2 rounded-sm bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.85)]"
                style={{ left: `${sweepPos}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-amber-200">
                <HeartPulse className="h-4 w-4 text-rose-400" />
                <span>{timingFeedback}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRhythmTrigger}
                  className="rounded bg-rose-700 px-5 py-2.5 font-[var(--font-display)] text-sm font-bold tracking-wider text-white uppercase hover:bg-rose-600 active:scale-[0.98]"
                >
                  {activeTask === 'cpr' ? 'Compress Chest (Space)' : 'Place Stitch (Space)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTask(null);
                    onSetHandPose('kit_open');
                  }}
                  className="rounded border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Back
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-4 animate-equip-in">
            <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
              {activeTask === 'bleeding'
                ? 'Watch your medic hands apply tourniquet pressure in the viewport below. Hold until bleeding is secured.'
                : activeTask === 'iv'
                ? 'Hold to establish vascular access and initiate controlled fluid support.'
                : activeTask === 'calm'
                ? 'Hold to apply oxygen mask, calm agitation, and stabilize breathing & heart rate.'
                : 'Hold to deliver the prescribed emergency response and open the constricted airway.'}
            </p>

            <div className="rounded border border-slate-700/70 bg-[#061018] p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-300">
                <span>Task Progress</span>
                <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
                  {Math.round(holdProgress)}%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onMouseDown={() => setHolding(true)}
                onMouseUp={() => setHolding(false)}
                onMouseLeave={() => setHolding(false)}
                onTouchStart={() => setHolding(true)}
                onTouchEnd={() => setHolding(false)}
                className="rounded bg-rose-700 px-5 py-2.5 font-[var(--font-display)] text-sm font-bold tracking-wider text-white uppercase shadow-lg transition hover:bg-rose-600 active:scale-[0.98]"
              >
                {holding ? 'Performing Task...' : 'Hold to Apply Intervention'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setHolding(false);
                  if (activeTask === 'bleeding') onCompleteHemorrhageControl();
                  else if (activeTask === 'iv') onCompleteIvSupport();
                  else if (activeTask === 'epinephrine') onCompleteEmergencyMedication();
                  else if (activeTask === 'calm') onCompleteCalmingProtocol();
                }}
                className="inline-flex items-center gap-1.5 rounded border border-emerald-500/60 bg-emerald-950/60 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-900/70"
              >
                <CheckCircle2 className="h-4 w-4" />
                Quick Confirm
              </button>

              <button
                type="button"
                onClick={() => {
                  setHolding(false);
                  setActiveTask(null);
                  onSetHandPose('kit_open');
                }}
                className="rounded border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Back to Kit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
