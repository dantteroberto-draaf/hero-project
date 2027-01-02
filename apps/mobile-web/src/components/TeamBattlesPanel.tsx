import {
  isHeroEligibleForTeamBattle,
  type Team,
  type TeamBattle,
  type TeamRankingEntry,
} from '@hero/shared';
import { useEffect, useState } from 'react';
import { useCountdown } from '../hooks/useCountdown';
import {
  useCancelTeamBattleCheckIn,
  useCheckInTeamBattle,
  useResolveTeamBattle,
  useScheduleTeamBattle,
} from '../hooks/useGameData';
import { TeamBattleViewer } from './TeamBattleViewer';
import { UiIcon } from './UiIcon';

interface TeamBattlesPanelProps {
  team: Team;
  battles: readonly TeamBattle[];
  opponents: readonly TeamRankingEntry[];
  isOfficer: boolean;
  myHeroId: string;
  myJoinedAt: string | null;
  onFeedback: (kind: 'ok' | 'err', text: string) => void;
}

/** Aba Combates: ataque e defesa marcados lado a lado e o histórico com replay embaixo. */
export function TeamBattlesPanel({
  team,
  battles,
  opponents,
  isOfficer,
  myHeroId,
  myJoinedAt,
  onFeedback,
}: TeamBattlesPanelProps) {
  const [replayId, setReplayId] = useState<string | null>(null);
  const scheduled = battles.filter((b) => b.status === 'scheduled');
  const attack = scheduled.find((b) => b.attackerTeamId === team.id) ?? null;
  const defense = scheduled.find((b) => b.defenderTeamId === team.id) ?? null;
  const history = battles.filter((b) => b.status === 'resolved');
  const shared = { team, myHeroId, myJoinedAt, onFeedback };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl border-[2.5px] border-slate-950 bg-slate-950/85 p-2.5">
      <div className="grid grid-cols-2 gap-2">
        {attack ? (
          <ScheduledBattle key={attack.id} battle={attack} side="attack" {...shared} />
        ) : (
          <DeclareAttack opponents={opponents} isOfficer={isOfficer} onFeedback={onFeedback} />
        )}
        {defense ? (
          <ScheduledBattle key={defense.id} battle={defense} side="defense" {...shared} />
        ) : (
          <EmptySlot
            icon="shield"
            title="Defesa"
            text="Nenhum ataque a caminho. Quando alguém desafiar seu time, o aviso aparece aqui e no Correio."
          />
        )}
      </div>

      <h2 className="hq-title mt-1 text-sm text-yellow-300 xl:text-lg">Histórico de combates</h2>
      {history.length === 0 ? (
        <p className="py-4 text-center text-xs font-bold text-slate-300 xl:text-base">
          Seu time ainda não lutou. O primeiro resultado aparece aqui, com replay.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {history.map((battle) => (
            <HistoryRow key={battle.id} battle={battle} myTeamId={team.id} onWatch={() => setReplayId(battle.id)} />
          ))}
        </ul>
      )}

      {replayId && (
        <TeamBattleViewer battleId={replayId} myTeamId={team.id} onClose={() => setReplayId(null)} />
      )}
    </div>
  );
}

function EmptySlot({ icon, title, text }: { icon: 'shield' | 'swords'; title: string; text: string }) {
  return (
    <section className="flex items-center gap-3 rounded-lg border-2 border-dashed border-white/25 p-3">
      <UiIcon name={icon} className="h-8 w-8 opacity-60 xl:h-12 xl:w-12" />
      <div>
        <h3 className="text-sm font-extrabold text-white xl:text-lg">{title}</h3>
        <p className="text-xs font-semibold text-slate-300 xl:text-sm">{text}</p>
      </div>
    </section>
  );
}

function DeclareAttack({
  opponents,
  isOfficer,
  onFeedback,
}: Pick<TeamBattlesPanelProps, 'opponents' | 'isOfficer' | 'onFeedback'>) {
  const schedule = useScheduleTeamBattle();
  const [opponentId, setOpponentId] = useState('');
  const [minutes, setMinutes] = useState('5');
  const target = opponentId || opponents[0]?.id || '';

  if (!isOfficer) {
    return (
      <EmptySlot icon="swords" title="Ataque" text="Só o Líder e os Comandantes declaram ataque. Peça um no chat do time." />
    );
  }
  if (!target) {
    return <EmptySlot icon="swords" title="Ataque" text="Ainda não existe outro time para desafiar." />;
  }

  const fieldClass =
    'min-w-0 rounded border-2 border-slate-600 bg-slate-900 px-2 py-1 text-xs font-bold text-white focus:border-yellow-400 focus:outline-none xl:text-base';
  return (
    <section className="space-y-2 rounded-lg border-2 border-rose-400/60 bg-rose-950/50 p-3">
      <h3 className="flex items-center gap-2 text-sm font-extrabold text-rose-100 xl:text-lg">
        <UiIcon name="swords" className="h-6 w-6 xl:h-8 xl:w-8" /> Declarar ataque
      </h3>
      <div className="flex gap-2">
        <select aria-label="Time adversário" value={target} onChange={(e) => setOpponentId(e.target.value)} className={`${fieldClass} flex-1`}>
          {opponents.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.honor} Honra)
            </option>
          ))}
        </select>
        <select aria-label="Início" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={fieldClass}>
          {[1, 5, 10, 30, 60].map((m) => (
            <option key={m} value={m}>
              Em {m} min
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        disabled={schedule.isPending}
        onClick={() =>
          schedule.mutate(
            { defenderTeamId: target, startsInMinutes: Number(minutes) },
            {
              onSuccess: () => onFeedback('ok', 'Ataque marcado! Você já está na lista; o time foi avisado no Correio.'),
              onError: (e) => onFeedback('err', e.message),
            },
          )
        }
        className="hq-button w-full cursor-pointer bg-rose-500 py-1.5 text-xs text-white disabled:opacity-60 xl:text-base"
      >
        {schedule.isPending ? 'Marcando...' : 'Atacar!'}
      </button>
    </section>
  );
}

function ScheduledBattle({
  battle,
  side,
  team,
  myHeroId,
  myJoinedAt,
  onFeedback,
}: { battle: TeamBattle; side: 'attack' | 'defense' } & Pick<
  TeamBattlesPanelProps,
  'team' | 'myHeroId' | 'myJoinedAt' | 'onFeedback'
>) {
  const checkIn = useCheckInTeamBattle();
  const cancel = useCancelTeamBattleCheckIn();
  const resolve = useResolveTeamBattle();
  const countdown = useCountdown(battle.startsAt);
  const enemyName = side === 'attack' ? battle.defenderTeamName : battle.attackerTeamName;
  const enemyId = side === 'attack' ? battle.defenderTeamId : battle.attackerTeamId;
  const present = battle.participants.some((p) => p.heroId === myHeroId);
  const eligible = Boolean(myJoinedAt && isHeroEligibleForTeamBattle(myJoinedAt, battle.scheduledAt));
  const busy = checkIn.isPending || cancel.isPending;
  const onError = (e: Error) => onFeedback('err', e.message);

  // Zerou o relógio com a tela aberta: busca o resultado sozinho
  const { mutate: resolveNow } = resolve;
  useEffect(() => {
    if (!countdown.isFinished) return;
    const timer = window.setTimeout(() => resolveNow(battle.id), 1200);
    return () => window.clearTimeout(timer);
  }, [countdown.isFinished, battle.id, resolveNow]);

  return (
    <section
      className={`flex flex-col gap-2 rounded-lg border-2 p-3 ${
        side === 'attack' ? 'border-rose-400 bg-rose-950/60' : 'border-sky-400 bg-sky-950/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className={`text-xs font-extrabold xl:text-sm ${side === 'attack' ? 'text-rose-200' : 'text-sky-200'}`}>
            {side === 'attack' ? 'Ataque em andamento' : 'Defesa em andamento'}
          </h3>
          <p className="truncate text-sm font-extrabold text-white xl:text-lg">contra {enemyName}</p>
        </div>
        <div className="text-right">
          <div className="hud-value text-xl text-yellow-300 xl:text-3xl">
            {countdown.isFinished ? 'Lutando!' : countdown.formatted}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Roster title="Seu time" battle={battle} teamId={team.id} myHeroId={myHeroId} />
        <Roster title="Adversário" battle={battle} teamId={enemyId} myHeroId={myHeroId} />
      </div>

      {!eligible ? (
        <p className="rounded bg-slate-950/70 px-2 py-1.5 text-xs font-bold text-amber-200 xl:text-sm">
          Você entrou no time depois deste combate ser marcado, então fica de fora desta vez.
        </p>
      ) : (
        <button
          type="button"
          disabled={busy || countdown.isFinished}
          onClick={() =>
            present
              ? cancel.mutate(battle.id, { onSuccess: () => onFeedback('ok', 'Você saiu da lista deste combate.'), onError })
              : checkIn.mutate(battle.id, { onSuccess: () => onFeedback('ok', 'Você está na lista. Boa luta!'), onError })
          }
          className={`hq-button w-full cursor-pointer py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60 xl:text-lg ${
            present ? 'bg-slate-600 text-white' : 'bg-emerald-500 text-white'
          }`}
        >
          {present ? 'Sair da lista' : 'Apresentar-se!'}
        </button>
      )}
    </section>
  );
}

function Roster({
  title,
  battle,
  teamId,
  myHeroId,
}: {
  title: string;
  battle: TeamBattle;
  teamId: string;
  myHeroId: string;
}) {
  const list = battle.participants.filter((p) => p.teamId === teamId);
  return (
    <div className="rounded bg-slate-950/70 p-2">
      <div className="text-xs font-extrabold text-slate-200 xl:text-sm">
        {title}: {list.length}
      </div>
      <ul className="max-h-20 overflow-y-auto text-xs font-semibold text-white xl:text-sm">
        {list.map((p) => (
          <li key={p.heroId} className={`truncate ${p.heroId === myHeroId ? 'text-yellow-300' : ''}`}>
            {p.heroName} <span className="text-slate-400">Nv. {p.heroLevel}</span>
          </li>
        ))}
        {list.length === 0 && <li className="text-slate-400">Ninguém ainda</li>}
      </ul>
    </div>
  );
}

function HistoryRow({ battle, myTeamId, onWatch }: { battle: TeamBattle; myTeamId: string; onWatch: () => void }) {
  const attacking = battle.attackerTeamId === myTeamId;
  const won = battle.winnerTeamId === myTeamId;
  const enemyName = attacking ? battle.defenderTeamName : battle.attackerTeamName;
  const delta = attacking ? battle.attackerHonorDelta : battle.defenderHonorDelta;
  const log = battle.battleLog;
  const attackerKos = log?.rounds.filter((r) => r.winnerHeroId === r.attackerHeroId).length ?? 0;
  const defenderKos = (log?.rounds.length ?? 0) - attackerKos;
  const [ours, theirs] = attacking ? [attackerKos, defenderKos] : [defenderKos, attackerKos];

  return (
    <li className="flex items-center gap-3 rounded-lg border-2 border-white/15 bg-slate-900/90 px-3 py-1.5">
      <span
        className={`w-16 shrink-0 rounded py-0.5 text-center text-xs font-black xl:w-20 xl:text-sm ${
          won ? 'bg-emerald-400 text-slate-950' : 'bg-rose-600 text-white'
        }`}
      >
        {won ? 'Vitória' : 'Derrota'}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-extrabold text-white xl:text-base">
          {attacking ? 'Ataque a' : 'Defesa contra'} {enemyName}
        </div>
        <div className="truncate text-xs font-semibold text-slate-300 xl:text-sm">
          {log?.winReason === 'combat'
            ? `Nocautes: ${ours} a ${theirs}${log.mvp ? `, destaque para ${log.mvp.name}` : ''}`
            : log?.winReason === 'walkover'
              ? 'Decidido por W.O.'
              : 'Ninguém apareceu'}
        </div>
      </div>
      <span className={`hud-value text-sm xl:text-lg ${delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
        {delta >= 0 ? '+' : ''}
        {delta} Honra
      </span>
      {log?.winReason === 'combat' && (
        <button
          type="button"
          onClick={onWatch}
          className="hq-button flex shrink-0 cursor-pointer items-center gap-1 bg-sky-400 px-3 py-1 text-xs text-slate-950 xl:text-sm"
        >
          <UiIcon name="play" /> Assistir
        </button>
      )}
    </li>
  );
}

