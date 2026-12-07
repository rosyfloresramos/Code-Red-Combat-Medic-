import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAMPAIGN_MISSIONS } from '../simulation/missions';
import {
  ActionModalData,
  DebriefReport,
  DifficultyMode,
  GameSettings,
  MissionId,
} from '../types/game';

interface TacticalSettingsControlsProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  compact?: boolean;
}

const TacticalSettingsControls: React.FC<TacticalSettingsControlsProps> = ({
  settings,
  onUpdateSettings,
  compact = false,
}) => {
  return (
    <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-4 text-sm`}>
      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>Movement Speed</span>
          <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
            {settings.moveSpeedMultiplier.toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.6}
          max={1.8}
          step={0.1}
          value={settings.moveSpeedMultiplier}
          onChange={(e) =>
            onUpdateSettings({ moveSpeedMultiplier: parseFloat(e.target.value) })
          }
          className="w-full accent-cyan-400"
        />
        <div className="mt-0.5 flex justify-between text-[10px] text-slate-500">
          <span>Deliberate (0.6x)</span>
          <span>Fast (1.8x)</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>Mouse Sensitivity</span>
          <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
            {settings.mouseSensitivity.toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.4}
          max={2.2}
          step={0.1}
          value={settings.mouseSensitivity}
          onChange={(e) =>
            onUpdateSettings({ mouseSensitivity: parseFloat(e.target.value) })
          }
          className="w-full accent-cyan-400"
        />
        <div className="mt-0.5 flex justify-between text-[10px] text-slate-500">
          <span>Precise (0.4x)</span>
          <span>Snappy (2.2x)</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>Camera Frame (FOV)</span>
          <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
            {Math.round(settings.cameraFovDeg)}°
          </span>
        </div>
        <input
          type="range"
          min={65}
          max={110}
          step={1}
          value={settings.cameraFovDeg}
          onChange={(e) =>
            onUpdateSettings({ cameraFovDeg: parseInt(e.target.value, 10) })
          }
          className="w-full accent-cyan-400"
        />
        <div className="mt-0.5 flex justify-between text-[10px] text-slate-500">
          <span>Tight (65°)</span>
          <span>Wide Frame (110°)</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>Background Visibility</span>
          <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
            {settings.viewDistanceScale.toFixed(1)}x
          </span>
        </div>
        <input
          type="range"
          min={0.5}
          max={2.0}
          step={0.1}
          value={settings.viewDistanceScale}
          onChange={(e) =>
            onUpdateSettings({ viewDistanceScale: parseFloat(e.target.value) })
          }
          className="w-full accent-cyan-400"
        />
        <div className="mt-0.5 flex justify-between text-[10px] text-slate-500">
          <span>Heavy Fog (0.5x)</span>
          <span>Far Horizon (2.0x)</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
          <span>Background Audio Volume</span>
          <span className="font-[var(--font-mono)] tabular-nums text-cyan-300">
            {settings.audioEnabled ? `${Math.round(settings.audioVolume * 100)}%` : 'Muted'}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ audioEnabled: !settings.audioEnabled })
            }
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#060d14] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400 shrink-0"
          >
            {settings.audioEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                On
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                Off
              </>
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            disabled={!settings.audioEnabled}
            value={settings.audioVolume}
            onChange={(e) =>
              onUpdateSettings({ audioVolume: parseFloat(e.target.value) })
            }
            className="w-full accent-cyan-400 disabled:opacity-40"
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded border border-slate-800 bg-[#060d14] px-3 py-2">
        <span className="text-xs text-slate-300">Camera Stride Motion</span>
        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ headBobEnabled: !settings.headBobEnabled })
          }
          className="rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-200 hover:border-cyan-400"
        >
          {settings.headBobEnabled ? 'On' : 'Reduced'}
        </button>
      </div>
    </div>
  );
};

interface StartMenuProps {
  settings: GameSettings;
  completedMissions: string[];
  initialMissionId?: MissionId;
  needsInitialSetup: boolean;
  onConfirmInitialSetup: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartMission: (missionId: MissionId) => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  settings,
  completedMissions,
  initialMissionId = 'mission-01',
  needsInitialSetup,
  onConfirmInitialSetup,
  onUpdateSettings,
  onStartMission,
}) => {
  const [selectedMissionId, setSelectedMissionId] =
    useState<MissionId>(initialMissionId);
  const [leftTab, setLeftTab] = useState<'briefing' | 'settings'>(
    needsInitialSetup ? 'settings' : 'briefing'
  );
  const activeMission =
    CAMPAIGN_MISSIONS.find((m) => m.id === selectedMissionId) || CAMPAIGN_MISSIONS[0];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-br from-[#04090e]/86 via-[#091824]/74 to-[#04090e]/90 p-4 md:p-8 backdrop-blur-[3px] overflow-y-auto">
      <div className="w-full max-w-5xl rounded-md border border-slate-700/70 bg-[#09131c]/92 shadow-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Hero, Briefing & Settings */}
          <div className="lg:col-span-7 p-6 md:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-medium tracking-wider text-cyan-300 uppercase font-[var(--font-display)]">
                  Tactical Medical Simulation · Operation Nightfall
                </div>

                <div className="inline-flex rounded border border-slate-700 bg-[#060d14] p-0.5">
                  <button
                    type="button"
                    onClick={() => setLeftTab('briefing')}
                    className={`rounded-sm px-2.5 py-1 text-[11px] font-medium transition ${
                      leftTab === 'briefing'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Mission Briefing
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeftTab('settings')}
                    className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-medium transition ${
                      leftTab === 'settings'
                        ? 'bg-cyan-900/80 text-cyan-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Sliders className="h-3 w-3" />
                    Settings &amp; View
                  </button>
                </div>
              </div>

              <h1 className="mt-2 font-[var(--font-display)] text-4xl sm:text-5xl font-bold tracking-tight text-white">
                CODE <span className="text-rose-500">RED</span>
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-400">
                Mission {activeMission.number} · {activeMission.title} ·{' '}
                <span className="text-cyan-300">{activeMission.environmentName}</span>
              </p>

              {leftTab === 'briefing' ? (
                <>
                  <p className="mt-5 text-[15px] leading-relaxed text-slate-200 max-w-xl">
                    {activeMission.briefing}
                  </p>

                  {/* Key Learning Focus */}
                  <div className="mt-5 space-y-1.5">
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Focus Areas
                    </div>
                    <ul className="space-y-1 text-sm text-slate-300">
                      {activeMission.learningFocus.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Quick Setup Strip */}
                  <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-800 pt-5">
                    <div>
                      <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                        Physiology Pacing
                      </div>
                      <div className="inline-flex rounded border border-slate-700 bg-[#060d14] p-0.5">
                        {(['standard', 'realistic'] as DifficultyMode[]).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => onUpdateSettings({ difficulty: mode })}
                            className={`rounded-sm px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                              settings.difficulty === mode
                                ? 'bg-slate-700 text-white'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {mode === 'standard' ? 'Standard' : 'Realistic Bleed'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                        Physiology Notes
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            explainPhysiology: !settings.explainPhysiology,
                          })
                        }
                        className={`rounded border px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                          settings.explainPhysiology
                            ? 'border-cyan-500/60 bg-cyan-950/60 text-cyan-200'
                            : 'border-slate-700 bg-[#060d14] text-slate-400'
                        }`}
                      >
                        {settings.explainPhysiology ? 'HUD Insights On' : 'HUD Insights Off'}
                      </button>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                        Ominous Ambience
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ audioEnabled: !settings.audioEnabled })
                        }
                        className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                          settings.audioEnabled
                            ? 'border-cyan-500/60 bg-cyan-950/60 text-cyan-200'
                            : 'border-slate-700 bg-[#060d14] text-slate-400'
                        }`}
                      >
                        {settings.audioEnabled ? (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            Audio On
                          </>
                        ) : (
                          <>
                            <VolumeX className="h-3.5 w-3.5" />
                            Muted
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-5 rounded border border-slate-800 bg-[#060d14]/85 p-4">
                  {needsInitialSetup && (
                    <div className="mb-3 rounded border border-cyan-500/40 bg-cyan-950/35 px-3 py-2 text-xs leading-relaxed text-cyan-100">
                      <span className="font-semibold text-cyan-300">First-Time Setup: </span>
                      Set your preferred speed, mouse sensitivity, camera frame, background
                      visibility, and audio volume. Your choices will be saved as your
                      default for future missions.
                    </div>
                  )}
                  <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-[var(--font-display)] text-xs font-semibold tracking-wider text-cyan-300 uppercase">
                      Speed, Camera Frame, Visibility &amp; Audio
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          moveSpeedMultiplier: 1.0,
                          mouseSensitivity: 1.0,
                          cameraFovDeg: 80,
                          viewDistanceScale: 1.0,
                          audioEnabled: true,
                          audioVolume: 0.55,
                          headBobEnabled: true,
                        })
                      }
                      className="text-[11px] text-slate-400 hover:text-cyan-300"
                    >
                      Reset Defaults
                    </button>
                  </div>
                  <TacticalSettingsControls
                    settings={settings}
                    onUpdateSettings={onUpdateSettings}
                  />
                  {needsInitialSetup && (
                    <div className="mt-4 flex justify-end border-t border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          onConfirmInitialSetup();
                          setLeftTab('briefing');
                        }}
                        className="rounded bg-cyan-700 px-4 py-2 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-cyan-600"
                      >
                        Save as Default &amp; View Briefing
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
              <div className="text-xs text-slate-400">
                WASD Move · Shift Sprint · Space Jump · E Interact · M Med Kit · V Vitals · Esc Pause
              </div>

              <button
                type="button"
                onClick={() => {
                  if (needsInitialSetup) {
                    onConfirmInitialSetup();
                  }
                  onStartMission(activeMission.id);
                }}
                className="inline-flex items-center gap-2 rounded bg-rose-700 px-6 py-3 font-[var(--font-display)] text-sm font-bold tracking-wider text-white uppercase shadow-lg transition hover:bg-rose-600 whitespace-nowrap"
              >
                Begin Mission {activeMission.number}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Unlocked Campaign Operations List */}
          <div className="lg:col-span-5 bg-[#060d14]/90 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-[var(--font-display)] text-sm font-semibold tracking-wider text-slate-200 uppercase">
                  Campaign Operations
                </h2>
                <span className="text-xs text-cyan-300 tabular-nums">
                  All {CAMPAIGN_MISSIONS.length} Missions Unlocked
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {CAMPAIGN_MISSIONS.map((mission) => {
                  const isSelected = mission.id === selectedMissionId;
                  const isDone = completedMissions.includes(mission.id);
                  return (
                    <button
                      key={mission.id}
                      type="button"
                      onClick={() => setSelectedMissionId(mission.id)}
                      className={`w-full rounded border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-cyan-400/80 bg-[#102230]'
                          : 'border-slate-800 bg-[#0a141d] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[var(--font-display)] text-sm font-bold text-white">
                          {mission.number}. {mission.title}
                        </span>
                        {isDone ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Cleared
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-cyan-300">
                            Playable
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="truncate">{mission.environmentName}</span>
                        <span className="font-[var(--font-mono)] text-[11px] text-slate-500 shrink-0 tabular-nums">
                          {mission.tasks.length} Tasks
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
              Educational medical simulation. Physiological trends and interventions are
              simplified for gameplay and do not constitute clinical training or medical
              advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ActionModalProps {
  modal: ActionModalData;
}

export const ActionModal: React.FC<ActionModalProps> = ({ modal }) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-start justify-center pt-16 sm:pt-20 p-4 bg-[#04090f]/40">
      <div className="w-full max-w-xl rounded-md border border-slate-700/80 bg-[#0a151f]/95 p-6 shadow-2xl backdrop-blur-md animate-equip-in">
        <div className="font-[var(--font-display)] text-xs font-semibold tracking-widest text-cyan-300 uppercase">
          {modal.tag}
        </div>
        <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold text-white">
          {modal.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">
          {modal.description}
        </p>

        {modal.physiologyInsight && (
          <div className="mt-4 rounded border border-cyan-500/30 bg-[#06121b] p-3.5 text-xs leading-relaxed text-cyan-100/90">
            <span className="font-semibold text-cyan-300">Physiology Note: </span>
            {modal.physiologyInsight}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {modal.buttons.map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              className={`rounded px-5 py-2.5 text-xs font-bold tracking-wider uppercase transition whitespace-nowrap ${
                btn.primary
                  ? 'bg-rose-700 text-white hover:bg-rose-600'
                  : 'border border-slate-600 bg-slate-800/80 text-slate-200 hover:border-cyan-400 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onExitMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onExitMenu,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#04090f]/65 p-4 backdrop-blur-[2px] overflow-y-auto">
      <div className="w-full max-w-xl rounded-md border border-slate-700/80 bg-[#0a151f]/95 p-6 shadow-2xl animate-equip-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-[var(--font-display)] text-lg font-bold text-white">
            <Sliders className="h-4 w-4 text-cyan-300" />
            <span>Simulation Paused · Controls &amp; View</span>
          </div>
          <span className="text-xs text-slate-400">Pointer Unlocked</span>
        </div>

        <div className="mt-5 border-t border-slate-800 pt-4">
          <TacticalSettingsControls
            settings={settings}
            onUpdateSettings={onUpdateSettings}
          />
        </div>

        <div className="mt-6 flex flex-col gap-2.5 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onResume}
            className="w-full rounded bg-rose-700 py-2.5 font-[var(--font-display)] text-sm font-bold tracking-wider text-white uppercase hover:bg-rose-600"
          >
            Resume Operation
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-1.5 rounded border border-slate-700 bg-slate-800 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart Mission
            </button>
            <button
              type="button"
              onClick={onExitMenu}
              className="rounded border border-slate-700 bg-slate-800 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
            >
              Exit to Briefing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DebriefModalProps {
  report: DebriefReport;
  nextMissionId: MissionId | null;
  onReplay: () => void;
  onNextMission: (nextId: MissionId) => void;
  onReturnMenu: () => void;
}

export const DebriefModal: React.FC<DebriefModalProps> = ({
  report,
  nextMissionId,
  onReplay,
  onNextMission,
  onReturnMenu,
}) => {
  const m = Math.floor(report.missionTimeSec / 60);
  const s = Math.floor(report.missionTimeSec % 60);
  const clockStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#04090f]/82 p-4 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl rounded-md border border-slate-700/80 bg-[#09131c]/95 p-6 md:p-8 shadow-2xl animate-equip-in">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="font-[var(--font-display)] text-xs font-semibold tracking-widest text-cyan-300 uppercase">
              After-Action Report · {report.missionTitle}
            </div>
            <h2 className="mt-1 font-[var(--font-display)] text-3xl sm:text-4xl font-bold text-white">
              Mission{' '}
              <span className={report.success ? 'text-emerald-400' : 'text-rose-400'}>
                {report.success ? 'Complete' : 'Failed'}
              </span>
            </h2>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400">Performance Score</div>
            <div className="font-[var(--font-mono)] text-4xl font-bold tabular-nums text-cyan-300">
              {report.score}
              <span className="text-lg text-slate-500">/100</span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-200">
          {report.summary}
        </p>

        {/* Tabular Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded border border-slate-800 bg-[#060d14] p-3">
            <div className="text-[11px] text-slate-400">Mission Clock</div>
            <div className="mt-1 font-[var(--font-mono)] text-lg font-bold tabular-nums text-white">
              {clockStr}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#060d14] p-3">
            <div className="text-[11px] text-slate-400">Perfusion Score</div>
            <div className="mt-1 font-[var(--font-mono)] text-lg font-bold tabular-nums text-cyan-300">
              {report.finalPerfusionScore}%
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#060d14] p-3">
            <div className="text-[11px] text-slate-400">Final Vitals</div>
            <div className="mt-1 font-[var(--font-mono)] text-lg font-bold tabular-nums text-white">
              {Math.round(report.finalSystolicBP)}/{Math.round(report.finalDiastolicBP)}
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#060d14] p-3">
            <div className="text-[11px] text-slate-400">Priority Errors</div>
            <div
              className={`mt-1 font-[var(--font-mono)] text-lg font-bold tabular-nums ${
                report.errors === 0 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {report.errors}
            </div>
          </div>
        </div>

        {/* Physiology Takeaways */}
        <div className="mt-5">
          <h3 className="font-[var(--font-display)] text-sm font-semibold tracking-wider text-slate-200 uppercase">
            Physiology Debrief
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
            {report.takeaways.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
          <p className="text-[11px] text-slate-500 max-w-md">
            Educational demonstration only. Modeled patient outcomes are simplified and
            do not represent validated clinical modeling or treatment instructions.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onReturnMenu}
              className="rounded border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              Return to Briefing
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="rounded border border-slate-600 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-cyan-400"
            >
              Replay Mission
            </button>
            {report.success && nextMissionId && (
              <button
                type="button"
                onClick={() => onNextMission(nextMissionId)}
                className="inline-flex items-center gap-1.5 rounded bg-rose-700 px-5 py-2.5 font-[var(--font-display)] text-sm font-bold tracking-wider text-white uppercase hover:bg-rose-600"
              >
                Next Mission
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
