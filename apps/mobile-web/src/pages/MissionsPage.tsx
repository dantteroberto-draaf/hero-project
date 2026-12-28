import { getDailyRefillCost } from '@hero/shared';
import { UiIcon } from '../components/UiIcon';
import { useState } from 'react';
import { CombatViewer } from '../components/CombatViewer';
import { useCountdown } from '../hooks/useCountdown';
import {
  useClaimMission,
  useMissions,
  useRefillResource,
  useStartMission,
} from '../hooks/useGameData';
import type { FullHeroPayload, MissionClaimResponse } from '../services/api';

interface MissionsPageProps {
  heroData: FullHeroPayload;
}

const MISSION_PIN_POSITIONS: Readonly<Record<string, { x: number; y: number }>> = {
  // Subúrbio Tranquilo (calibrado sobre suburbio_tranquilo.png)
  suburbio_fila_loterica: { x: 11, y: 69 },
  suburbio_pipa_rede: { x: 31, y: 27 },
  suburbio_churrasco_domingo: { x: 37, y: 68 },
  suburbio_busao_lotado: { x: 66, y: 76 },
  suburbio_saci_apagao: { x: 68, y: 34 },
  suburbio_boto_baile: { x: 84, y: 48 },
  suburbio_curupira_asfalto: { x: 90, y: 70 },
  // Centro Caótico (calibrado sobre centro_caotico.png)
  centro_fila_banco: { x: 22, y: 58 },
  centro_camelodromo: { x: 59, y: 80 },
  centro_cuca_lab: { x: 78, y: 31 },
  // Litoral Turístico (calibrado sobre litoral_turistico.png)
  litoral_guarda_sol: { x: 44, y: 69 },
  litoral_conta_quiosque: { x: 53, y: 36 },
  litoral_iara_boleto: { x: 82, y: 69 },
  // Sertão Escaldante (calibrado sobre sertao_escaldante.png)
  sertao_ventilador_heroi: { x: 32, y: 58 },
  sertao_caminhao_pipa: { x: 53, y: 68 },
  sertao_mula_turbo: { x: 80, y: 55 },
  // Mata Fechada (calibrado sobre mata_fechada.png)
  mata_wifi_zero: { x: 24, y: 24 },
  mata_mosquitos_titan: { x: 53, y: 71 },
  mata_mapinguari_selva: { x: 78, y: 45 },
  // Brasília Cósmica (calibrado sobre capital_cosmica.png)
  capital_carimbo_dourado: { x: 19, y: 52 },
  capital_planalto_espacial: { x: 47, y: 33 },
  capital_boitata_supremo: { x: 80, y: 42 },
};

const REGION_GRADIENTS: Readonly<Record<string, string>> = {
  centro_caotico: 'from-slate-800 via-indigo-900 to-amber-900',
  litoral_turistico: 'from-sky-500 via-cyan-600 to-amber-300',
  sertao_escaldante: 'from-orange-700 via-amber-600 to-yellow-400',
  mata_fechada: 'from-emerald-950 via-emerald-800 to-lime-700',
  capital_cosmica: 'from-indigo-950 via-purple-900 to-fuchsia-800',
};

export function MissionsPage({ heroData }: MissionsPageProps) {
  const { data } = useMissions();
  const startMission = useStartMission();
  const claimMission = useClaimMission();
  const refillResource = useRefillResource();

  const [selectedRegionId, setSelectedRegionId] = useState('suburbio_tranquilo');
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [lastClaim, setLastClaim] = useState<MissionClaimResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const regions = data?.regions ?? [];
  const currentRegion =
    regions.find((r) => r.id === selectedRegionId) ?? regions[0] ?? null;
  const regionMissions = (data?.missions ?? []).filter(
    (m) => m.regionId === (currentRegion?.id ?? 'suburbio_tranquilo'),
  );

  const activeMission = data?.activeMission ?? null;
  const countdown = useCountdown(activeMission?.endsAt);

  const refillCost = getDailyRefillCost(
    heroData.hero.level,
    data?.energy.dailyRefillsUsed ?? heroData.hero.dailyEnergyRefills,
  );

  const activeTemplate = data?.missions.find((m) => m.id === activeMission?.templateId);
  const selectedMission =
    data?.missions.find((m) => m.id === selectedMissionId) ?? null;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Region Map Background */}
      {currentRegion?.mapImage ? (
        <img
          src={currentRegion.mapImage}
          alt={`Mapa da região ${currentRegion.name}`}
          className="pixel-art absolute inset-0 h-full w-full object-cover select-none"
          draggable={false}
        />
      ) : (
        <div
          className={`absolute inset-0 bg-gradient-to-b ${
            REGION_GRADIENTS[currentRegion?.id ?? ''] ?? 'from-slate-800 to-slate-950'
          }`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/45" />

      {/* Locked Region Banner (for levels 10/20/30/40/50) */}
      {currentRegion && !currentRegion.unlocked && (
        <div className="pointer-events-none absolute inset-0 z-15 flex items-center justify-center">
          <div className="hq-card max-w-sm bg-slate-950/90 px-6 py-4 text-center text-white backdrop-blur-md">
            <UiIcon name="lock" className="mx-auto mb-2 h-8 w-8" />
            <h2 className="hq-title text-2xl text-yellow-300">{currentRegion.name}</h2>
            <p className="mt-1 text-xs xl:text-sm font-bold text-slate-200">{currentRegion.subtitle}</p>
            <div className="mt-2 inline-block rounded-full border-2 border-yellow-400 bg-yellow-400/20 px-3 py-1 text-xs xl:text-sm font-black text-yellow-300">
              Desbloqueia no Nível {currentRegion.unlockLevel}
            </div>
            <div className="mt-1.5 text-[10px] xl:text-[13px] font-bold text-emerald-300">
              Mais XP, mais Pilas e itens com atributos muito maiores!
            </div>
          </div>
        </div>
      )}

      {/* Interactive Mission Pins */}
      {regionMissions.map((mission, idx) => {
        const pos = MISSION_PIN_POSITIONS[mission.id] ?? {
          x: 22 + ((idx * 24) % 60),
          y: 45 + ((idx * 15) % 25),
        };
        const isRunning = activeMission?.templateId === mission.id;
        const isSelected = selectedMissionId === mission.id;

        return (
          <button
            key={mission.id}
            type="button"
            disabled={!currentRegion?.unlocked}
            onClick={() => {
              setSelectedMissionId(mission.id);
              setErrorMsg(null);
            }}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            title={mission.title}
            className={`group absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-transform ${
              currentRegion?.unlocked ? 'cursor-pointer hover:scale-115' : 'opacity-40'
            } ${isRunning ? 'animate-bounce' : isSelected ? 'scale-115' : ''}`}
          >
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-slate-950 shadow-[0_4px_0_0_rgba(2,6,23,0.9)] sm:h-12 sm:w-12 xl:h-16 xl:w-16 ${
                isRunning
                  ? 'bg-yellow-400 text-slate-950 ring-4 ring-yellow-200'
                  : !mission.unlocked
                    ? 'bg-slate-600 text-slate-200'
                    : mission.type === 'combat'
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-500 text-white'
              } ${isSelected ? 'ring-4 ring-white' : ''}`}
            >
              {!mission.unlocked ? (
                <UiIcon name="lock" className="h-6 w-6 xl:h-8 xl:w-8" />
              ) : mission.type === 'combat' ? (
                <UiIcon name="swords" className="h-8 w-8 xl:h-12 xl:w-12" />
              ) : (
                <UiIcon name="clock" className="h-8 w-8 xl:h-12 xl:w-12" />
              )}
            </div>
            <span className="mt-0.5 block max-w-[105px] xl:max-w-[170px] truncate rounded border border-slate-950 bg-slate-950/85 px-1.5 py-0.5 text-[8px] xl:text-[11px] font-extrabold text-yellow-200 shadow">
              {mission.title}
            </span>
          </button>
        );
      })}

      {/* Floating top strip: Region Switcher + Energy Refill */}
      <div className="pointer-events-none absolute inset-x-3 top-14 xl:top-[74px] z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex max-w-[75%] items-center gap-1 overflow-x-auto rounded-full border-2 border-slate-950 bg-slate-950/85 p-1 backdrop-blur-sm">
          {regions.map((region) => {
            const active = region.id === currentRegion?.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => {
                  setSelectedRegionId(region.id);
                  setSelectedMissionId(null);
                  setErrorMsg(null);
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] xl:text-[13px] font-extrabold transition-colors ${
                  active
                    ? 'bg-yellow-400 text-slate-950'
                    : region.unlocked
                      ? 'text-slate-100 hover:bg-slate-800'
                      : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {region.unlocked ? (
                  <UiIcon name="pin" />
                ) : (
                  <UiIcon name="lock" />
                )}
                <span>{region.name}</span>
                {region.unlockLevel > 1 && (
                  <span className="opacity-75">Nv.{region.unlockLevel}</span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={
            refillResource.isPending || (data?.energy.dailyRefillsRemaining ?? 0) <= 0
          }
          onClick={() => {
            setErrorMsg(null);
            refillResource.mutate('energy', { onError: (e) => setErrorMsg(e.message) });
          }}
          className="hq-button pointer-events-auto flex cursor-pointer items-center gap-1 bg-yellow-400 px-3 py-1 text-[11px] xl:text-sm text-slate-950 disabled:opacity-50"
        >
          <UiIcon name="zap" />
          Recarregar ({refillCost} Pilas • {data?.energy.dailyRefillsRemaining ?? 2}/2)
        </button>
      </div>

      {/* Active Mission Banner */}
      {activeMission && (
        <div className="absolute left-1/2 top-24 xl:top-[124px] z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border-[2.5px] border-slate-950 bg-yellow-300/95 px-4 py-1.5 text-slate-950 shadow-xl">
          <div className="min-w-0">
            <div className="text-[9px] xl:text-xs font-black uppercase text-amber-900">Em Andamento</div>
            <div className="hq-title truncate text-base leading-tight">
              {activeTemplate?.title ?? activeMission.templateId}
            </div>
          </div>
          <div className="rounded-lg border-2 border-slate-950 bg-white px-2.5 py-0.5 font-mono text-xs xl:text-sm font-extrabold">
            {countdown.isFinished ? 'PRONTA!' : countdown.formatted}
          </div>
          <button
            type="button"
            disabled={!countdown.isFinished || claimMission.isPending}
            onClick={() => {
              setErrorMsg(null);
              claimMission.mutate(undefined, {
                onSuccess: (res) => setLastClaim(res),
                onError: (e) => setErrorMsg(e.message),
              });
            }}
            className="hq-button flex cursor-pointer items-center gap-1 bg-emerald-500 px-3 py-1 text-[11px] xl:text-sm text-white disabled:opacity-50"
          >
            <UiIcon name="gift" />
            Resgatar!
          </button>
        </div>
      )}

      {lastClaim && !lastClaim.combatLog && (
        <div className="absolute bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border-2 border-emerald-400 bg-emerald-950/95 px-4 py-2 text-xs xl:text-sm font-extrabold text-emerald-100 shadow-xl">
          <span>
            Concluída! +{lastClaim.xpGained} XP • +{lastClaim.pilasGained} Pilas
            {lastClaim.levelsGained > 0 ? ` • +${lastClaim.levelsGained} Nível!` : ''}
            {lastClaim.droppedItem?.template
              ? ` • Drop: ${lastClaim.droppedItem.template.name}!`
              : ''}
          </span>
          <button
            type="button"
            onClick={() => setLastClaim(null)}
            className="cursor-pointer rounded bg-white px-2 py-0.5 text-[10px] xl:text-[13px] text-slate-950"
          >
            OK
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="absolute bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-lg border-2 border-red-400 bg-red-950/95 px-3 py-1.5 text-xs xl:text-sm font-bold text-red-100 shadow-lg">
          {errorMsg}
        </div>
      )}

      {/* Selected Pin Detail Card */}
      {selectedMission && (
        <div className="hq-card absolute bottom-20 right-4 z-25 w-72 bg-slate-950/92 p-3 text-white backdrop-blur-md">
          <div className="mb-1 flex items-start justify-between gap-2">
            <div>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] xl:text-xs font-black uppercase ${
                  selectedMission.type === 'combat'
                    ? 'bg-rose-500 text-white'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                {selectedMission.type === 'combat' ? 'Missão de Combate' : 'Missão de Tempo'}
              </span>
              <h2 className="hq-title mt-1 text-xl leading-tight text-yellow-300">
                {selectedMission.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMissionId(null)}
              className="cursor-pointer rounded p-0.5 text-slate-300 hover:bg-slate-800"
            >
              <UiIcon name="close" />
            </button>
          </div>

          <p className="text-[11px] xl:text-sm leading-snug text-slate-200">{selectedMission.description}</p>

          {selectedMission.enemyConfig && (
            <div className="mt-2 rounded border border-rose-400/50 bg-rose-950/60 px-2 py-1 text-[10px] xl:text-[13px] font-bold text-rose-200">
              Inimigo: <strong>{selectedMission.enemyConfig.name}</strong>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between rounded bg-slate-900 px-2 py-1 text-[10px] xl:text-[13px] font-bold">
            <span className="flex items-center gap-1 text-amber-300">
              <UiIcon name="zap" />
              {selectedMission.energyCost} • {selectedMission.durationSeconds}s
            </span>
            <span className="text-emerald-300">
              +{selectedMission.baseXp} XP • +{selectedMission.basePilas} Pilas
            </span>
          </div>

          <button
            type="button"
            disabled={
              !selectedMission.unlocked ||
              Boolean(activeMission) ||
              startMission.isPending
            }
            onClick={() => {
              setErrorMsg(null);
              startMission.mutate(selectedMission.id, {
                onSuccess: () => setSelectedMissionId(null),
                onError: (e) => setErrorMsg(e.message),
              });
            }}
            className="hq-button mt-2 w-full cursor-pointer bg-emerald-500 py-1.5 text-xs xl:text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!selectedMission.unlocked
              ? `Região bloqueada`
              : activeMission
                ? 'Já existe missão em andamento'
                : 'Iniciar Missão!'}
          </button>
        </div>
      )}

      {lastClaim?.combatLog && (
        <CombatViewer
          combatLog={lastClaim.combatLog}
          playerHeroId={heroData.hero.id}
          title="Combate de Missão!"
          summaryBadges={[
            `+${lastClaim.xpGained} XP`,
            `+${lastClaim.pilasGained} Pilas`,
            ...(lastClaim.levelsGained > 0 ? [`+${lastClaim.levelsGained} Nível!`] : []),
            ...(lastClaim.droppedItem?.template
              ? [`Drop: ${lastClaim.droppedItem.template.name}`]
              : []),
          ]}
          onClose={() => setLastClaim(null)}
        />
      )}
    </div>
  );
}
