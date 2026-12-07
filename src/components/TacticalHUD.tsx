import React, { useMemo } from 'react';
import {
  Activity,
  CheckCircle2,
  Compass,
  Crosshair,
  Maximize2,
  Minimize2,
  Pause,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import {
  MissionId,
  MissionTaskStep,
  PatientState,
  RadioSubtitle,
  WaypointProjection,
} from '../types/game';

interface TacticalHUDProps {
  missionNumber: string;
  missionTitle: string;
  missionId: MissionId;
  environmentName: string;
  missionClockSec: number;
  tasks: MissionTaskStep[];
  activeTaskIndex: number;
  objectiveText: string;
  patient: PatientState;
  waypoint: WaypointProjection | null;
  playerHeadingDeg: number;
  interactionPrompt: string | null;
  radio: RadioSubtitle | null;
  notice: string | null;
  explainPhysiology: boolean;
  physiologyText: string;
  vitalsMinimized: boolean;
  onToggleVitalsMinimized: () => void;
  onPauseClick: () => void;
  onOpenMedKitClick: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function headingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export const TacticalHUD: React.FC<TacticalHUDProps> = ({
  missionNumber,
  missionTitle,
  missionId,
  environmentName,
  missionClockSec,
  tasks,
  activeTaskIndex,
  objectiveText,
  patient,
  waypoint,
  playerHeadingDeg,
  interactionPrompt,
  radio,
  notice,
  explainPhysiology,
  physiologyText,
  vitalsMinimized,
  onToggleVitalsMinimized,
  onPauseClick,
  onOpenMedKitClick,
}) => {
  const ecgDurationSec = useMemo(() => {
    if (patient.heartRate <= 0) return '0';
    const hr = Math.max(45, Math.min(180, patient.heartRate));
    return (60 / hr).toFixed(2);
  }, [patient.heartRate]);

  const hrDanger = patient.assessed && (patient.heartRate > 120 || patient.heartRate === 0);
  const bpDanger = patient.assessed && patient.systolicBP < 90;
  const volDanger = patient.assessed && patient.bloodVolumePercent < 65;

  const stepLabel = `Step ${Math.min(activeTaskIndex + 1, tasks.length)}/${tasks.length}`;

  const statusLabel = (() => {
    if (missionId === 'mission-02') {
      return patient.cprProgress >= 100 ? 'Pulse Restored' : 'No Pulse · Arrest';
    }
    if (missionId === 'mission-03') {
      return patient.ivFluidProgress >= 100
        ? 'Volume Supported'
        : 'Hypovolemic Shock';
    }
    if (missionId === 'mission-04') {
      return patient.airwayStabilized ? 'Airway Patent' : 'Airway Narrowed';
    }
    if (missionId === 'mission-06') {
      if (!patient.restrained) return 'Fleeing · Combative';
      return patient.agitationStabilized
        ? 'Calmed & Oxygenated'
        : 'Restrained · Agitated';
    }
    return patient.bleedingControlled
      ? 'Hemorrhage Controlled'
      : `${patient.shockSeverity} Shock`;
  })();

  const statusHealthy =
    (missionId === 'mission-01' && patient.bleedingControlled) ||
    (missionId === 'mission-02' && patient.cprProgress >= 100) ||
    (missionId === 'mission-03' && patient.ivFluidProgress >= 100) ||
    (missionId === 'mission-04' && patient.airwayStabilized) ||
    (missionId === 'mission-05' && patient.bleedingControlled) ||
    (missionId === 'mission-06' && patient.agitationStabilized);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 62%, rgba(4, 9, 14, 0.52) 100%)',
        }}
      />

      {/* 3D-Projected Objective Waypoint Marker */}
      {waypoint && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
          style={{
            left: `${waypoint.clampedX * 100}%`,
            top: `${waypoint.clampedY * 100}%`,
          }}
        >
          <div className="flex flex-col items-center gap-1">
            <div
              className={`relative flex h-8 w-8 items-center justify-center rounded-sm border backdrop-blur-sm ${
                waypoint.id === 'evac'
                  ? 'border-emerald-400/80 bg-emerald-950/70 text-emerald-300'
                  : waypoint.id === 'pickup' || waypoint.id === 'casualty_beta'
                  ? 'border-cyan-400/85 bg-cyan-950/75 text-cyan-300'
                  : 'border-amber-400/85 bg-amber-950/75 text-amber-300'
              }`}
              style={{
                transform: 'rotate(45deg)',
                boxShadow:
                  waypoint.id === 'evac'
                    ? '0 0 18px rgba(52, 211, 153, 0.35)'
                    : waypoint.id === 'pickup' || waypoint.id === 'casualty_beta'
                    ? '0 0 18px rgba(34, 211, 238, 0.32)'
                    : '0 0 18px rgba(251, 191, 36, 0.35)',
              }}
            >
              <span
                className="h-2 w-2 rounded-full bg-current"
                style={{ transform: 'rotate(-45deg)' }}
              />
            </div>
            <div className="mt-0.5 rounded bg-[#071018]/85 px-2 py-0.5 text-center border border-slate-700/70 shadow-lg">
              <div className="font-[var(--font-display)] text-[10px] font-semibold tracking-wider text-slate-100 whitespace-nowrap">
                {waypoint.label}
              </div>
              <div className="font-[var(--font-mono)] text-[11px] font-bold tabular-nums text-cyan-300">
                {waypoint.distanceMeters} m
              </div>
            </div>
            {!waypoint.onScreen && (
              <div
                className="text-[10px] font-semibold text-amber-300"
                style={{
                  transform: `rotate(${(waypoint.angleRad * 180) / Math.PI + 90}deg)`,
                }}
              >
                ▲
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top-Left: Mission Objective, Task Checklist & Clock */}
      <div className="pointer-events-auto absolute top-4 left-4 w-[min(365px,calc(100vw-32px))] rounded border border-slate-700/60 bg-[#08121b]/88 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 text-[11px] text-cyan-300">
          <span className="font-[var(--font-display)] font-semibold tracking-widest uppercase truncate">
            {missionNumber} · {environmentName}
          </span>
          <span className="font-[var(--font-mono)] text-slate-300 tabular-nums shrink-0">
            {stepLabel}
          </span>
        </div>

        <h2 className="mt-1 font-[var(--font-display)] text-base font-bold tracking-wide text-white">
          {missionTitle}
        </h2>

        <p className="mt-1 text-[13px] leading-snug text-slate-200">
          {objectiveText}
        </p>

        {/* Multi-Task Progression Checklist */}
        <ul className="mt-2.5 space-y-1 border-t border-slate-800/80 pt-2">
          {tasks.map((task, idx) => {
            const done = idx < activeTaskIndex;
            const current = idx === activeTaskIndex;
            return (
              <li
                key={task.id}
                className={`flex items-center gap-2 text-[11px] ${
                  done
                    ? 'text-emerald-300/85 line-through'
                    : current
                    ? 'font-semibold text-amber-200'
                    : 'text-slate-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <span
                    className={`h-2 w-2 ml-0.5 mr-1 shrink-0 rounded-full ${
                      current ? 'bg-amber-400' : 'bg-slate-600'
                    }`}
                  />
                )}
                <span className="truncate">{task.shortTitle}</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 flex items-center justify-between border-t border-slate-700/50 pt-2.5">
          <div className="font-[var(--font-mono)] text-xs font-medium tabular-nums text-amber-300">
            Clock {formatClock(missionClockSec)}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenMedKitClick}
              className="rounded border border-slate-600/70 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition hover:border-cyan-400 hover:bg-slate-700 whitespace-nowrap"
            >
              Med Kit (M)
            </button>
            <button
              type="button"
              onClick={onPauseClick}
              aria-label="Pause simulation"
              className="inline-flex items-center gap-1 rounded border border-slate-600/70 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition hover:border-cyan-400 hover:bg-slate-700 whitespace-nowrap"
            >
              <Pause className="h-3 w-3" />
              Pause
            </button>
          </div>
        </div>
      </div>

      {/* Top-Center: Tactical Compass Heading */}
      <div className="hidden md:flex absolute top-4 left-1/2 -translate-x-1/2 items-center gap-3 rounded border border-slate-700/60 bg-[#08121b]/82 px-4 py-1.5 backdrop-blur-md">
        <Compass className="h-3.5 w-3.5 text-cyan-300" />
        <div className="flex items-center gap-3 font-[var(--font-mono)] text-xs tabular-nums text-slate-300">
          <span>{Math.round(playerHeadingDeg)}°</span>
          <span className="text-slate-500">·</span>
          <span className="font-bold text-cyan-300">
            {headingToCardinal(playerHeadingDeg)}
          </span>
          {waypoint && (
            <>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">Obj {waypoint.distanceMeters}m</span>
            </>
          )}
        </div>
      </div>

      {/* Top-Right: Casualty Monitor (Minimizable) */}
      {vitalsMinimized ? (
        <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-3 rounded border border-slate-700/60 bg-[#08121b]/88 px-3.5 py-2 shadow-xl backdrop-blur-md max-md:top-auto max-md:bottom-20 max-md:right-4">
          <Activity
            className={`h-3.5 w-3.5 shrink-0 ${
              !patient.assessed
                ? 'text-slate-500'
                : statusHealthy
                ? 'text-emerald-400'
                : 'text-rose-400'
            }`}
          />
          <div className="flex items-center gap-2 text-xs">
            <span className="font-[var(--font-display)] text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
              Vitals
            </span>
            {patient.assessed ? (
              <span
                className={`font-[var(--font-mono)] text-xs font-bold tabular-nums ${
                  hrDanger ? 'text-rose-400' : 'text-slate-100'
                }`}
              >
                {patient.heartRate} bpm · {Math.round(patient.oxygenSaturation)}%
              </span>
            ) : (
              <span className="font-[var(--font-mono)] text-[11px] text-slate-400">
                Hidden
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleVitalsMinimized}
            aria-label="Expand vital signs monitor"
            title="Expand Vitals (V)"
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-200 transition hover:border-cyan-400"
          >
            <Maximize2 className="h-3 w-3" />
            <span>V</span>
          </button>
        </div>
      ) : (
      <div className="pointer-events-auto absolute top-4 right-4 w-[min(272px,calc(100vw-32px))] rounded border border-slate-700/60 bg-[#08121b]/88 p-4 shadow-2xl backdrop-blur-md max-md:top-auto max-md:bottom-20 max-md:right-4 max-md:w-[220px] max-md:p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-[var(--font-display)] text-[11px] font-semibold tracking-widest text-cyan-300 uppercase">
            Casualty Monitor
          </span>
          <div className="flex items-center gap-2">
            <Activity
              className={`h-4 w-4 ${
                !patient.assessed
                  ? 'text-slate-500'
                  : statusHealthy
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            />
            <button
              type="button"
              onClick={onToggleVitalsMinimized}
              aria-label="Minimize vital signs monitor"
              title="Minimize Vitals (V)"
              className="inline-flex items-center gap-1 rounded border border-slate-700/80 bg-slate-800/75 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 transition hover:border-cyan-400 hover:text-white"
            >
              <Minimize2 className="h-3 w-3" />
              <span>V</span>
            </button>
          </div>
        </div>

        {/* Live ECG Waveform Strip */}
        <div className="mt-2 h-8 w-full overflow-hidden rounded border border-slate-800 bg-[#040a0f] px-1">
          {patient.assessed ? (
            patient.heartRate > 0 ? (
              <svg viewBox="0 0 240 32" className="h-full w-full">
                <path
                  d="M0 18 L36 18 L44 14 L50 18 L64 18 L69 22 L75 4 L82 28 L87 18 L104 18 L113 13 L122 18 L156 18 L164 14 L170 18 L184 18 L189 22 L195 4 L202 28 L207 18 L240 18"
                  fill="none"
                  stroke={hrDanger ? '#f43f5e' : '#34d399'}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <animate
                    attributeName="stroke-dasharray"
                    values="0,300;260,40"
                    dur={`${ecgDurationSec}s`}
                    repeatCount="indefinite"
                  />
                </path>
              </svg>
            ) : (
              <svg viewBox="0 0 240 32" className="h-full w-full">
                <line
                  x1="0"
                  y1="18"
                  x2="240"
                  y2="18"
                  stroke="#f43f5e"
                  strokeWidth="1.6"
                  strokeDasharray="6 4"
                />
              </svg>
            )
          ) : (
            <div className="flex h-full items-center justify-center font-[var(--font-mono)] text-[10px] text-slate-500">
              Awaiting sensor contact
            </div>
          )}
        </div>

        <div className="mt-2.5 divide-y divide-slate-800/80 text-xs">
          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-400">Heart Rate</span>
            <span
              className={`font-[var(--font-mono)] text-base font-bold tabular-nums ${
                hrDanger ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {patient.assessed ? `${patient.heartRate} bpm` : '--'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-400">Blood Pressure</span>
            <span
              className={`font-[var(--font-mono)] text-base font-bold tabular-nums ${
                bpDanger ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {patient.assessed
                ? patient.systolicBP > 0
                  ? `${Math.round(patient.systolicBP)}/${Math.round(patient.diastolicBP)}`
                  : '0/0'
                : '--'}
            </span>
          </div>

          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-400">SpO₂ · Resp</span>
            <span className="font-[var(--font-mono)] text-sm font-semibold tabular-nums text-cyan-200">
              {patient.assessed
                ? `${Math.round(patient.oxygenSaturation)}% · ${patient.respiratoryRate}/m`
                : '--'}
            </span>
          </div>

          <div className="py-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">
                {missionId === 'mission-02' ? 'Perfusion' : 'Blood Volume'}
              </span>
              <span
                className={`font-[var(--font-mono)] text-sm font-bold tabular-nums ${
                  volDanger ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {patient.assessed
                  ? missionId === 'mission-02'
                    ? `${Math.round(patient.perfusionScore)}%`
                    : `${Math.round(patient.bloodVolumePercent)}%`
                  : '--'}
              </span>
            </div>
            {patient.assessed && (
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-200 ${
                    volDanger
                      ? 'bg-rose-500'
                      : statusHealthy
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        missionId === 'mission-02'
                          ? patient.perfusionScore
                          : patient.bloodVolumePercent
                      )
                    )}%`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-1.5 border-t border-slate-800/80 pt-2 text-[11px] leading-relaxed text-slate-300">
          {!patient.assessed ? (
            <span className="text-slate-400">
              Approach and press E to assess casualty status.
            </span>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-medium">
                <span className="text-slate-400">Status</span>
                <span className={statusHealthy ? 'text-emerald-300' : 'text-rose-300'}>
                  {statusLabel}
                </span>
              </div>
              {explainPhysiology && (
                <p className="text-[11px] leading-snug text-cyan-100/85">
                  {physiologyText}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Center Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <Crosshair
          className={`h-6 w-6 transition-transform duration-150 ${
            interactionPrompt
              ? 'scale-110 text-amber-300'
              : 'text-cyan-200/75'
          }`}
          strokeWidth={1.6}
        />
      </div>

      {/* Context Interaction Prompt */}
      {interactionPrompt && (
        <div className="absolute top-[58%] left-1/2 -translate-x-1/2 rounded border border-cyan-400/70 bg-[#081520]/92 px-4 py-2 text-center shadow-xl backdrop-blur-md animate-equip-in">
          <span className="font-[var(--font-display)] text-xs font-semibold tracking-wider text-cyan-100 uppercase">
            {interactionPrompt}
          </span>
        </div>
      )}

      {/* Transient Notice Banner */}
      {notice && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded border border-amber-400/60 bg-[#171e26]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Radio Subtitles */}
      {radio && (
        <div className="absolute bottom-14 left-4 w-[min(480px,calc(100vw-32px))] rounded border border-amber-400/45 bg-[#08121b]/90 px-4 py-3 shadow-2xl backdrop-blur-md animate-equip-in">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
            <Radio className="h-3.5 w-3.5" />
            <span>{radio.speaker}</span>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-100">
            {radio.message}
          </p>
        </div>
      )}

      {/* Bottom Keybind Strip */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-3 rounded border border-slate-800/80 bg-[#060e15]/80 px-4 py-1.5 text-[11px] text-slate-300 backdrop-blur-sm whitespace-nowrap">
        <span>WASD Move</span>
        <span className="text-slate-600">·</span>
        <span>Shift Sprint</span>
        <span className="text-slate-600">·</span>
        <span>Space Jump</span>
        <span className="text-slate-600">·</span>
        <span>Mouse Look</span>
        <span className="text-slate-600">·</span>
        <span>E Interact</span>
        <span className="text-slate-600">·</span>
        <span>M Med Kit</span>
        <span className="text-slate-600">·</span>
        <span>V Vitals</span>
        <span className="text-slate-600">·</span>
        <span>Esc Pause</span>
      </div>
    </div>
  );
};
