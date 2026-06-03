import type { GameState } from '../types'
import { allPlayers } from '../data/players/index'
import { teamMap } from '../data/teams'

const pm = new Map(allPlayers.map(p => [p.id, p]))

interface Props {
  state: GameState
  pitchCounts?: Record<string, number>
}

export function GameStatus({ state, pitchCounts }: Props) {
  if (state.isFinished) {
    const home = teamMap.get(state.homeTeam.teamId)
    const away = teamMap.get(state.awayTeam.teamId)
    const winnerLabel =
      state.winner === 'home' ? `${home?.shortName} 勝利` :
      state.winner === 'away' ? `${away?.shortName} 勝利` : '引き分け'
    return (
      <div className="game-status game-over">
        <span className="gs-inning">試合終了</span>
        <span className="gs-winner">{winnerLabel}</span>
      </div>
    )
  }

  const offTeam = state.isTop ? state.awayTeam : state.homeTeam
  const defTeam = state.isTop ? state.homeTeam : state.awayTeam
  const batter = pm.get(offTeam.lineup[offTeam.batterIndex].playerId)
  const pitcher = pm.get(defTeam.currentPitcherId)
  const pitches = (pitchCounts ?? state.pitchCounts ?? {})[defTeam.currentPitcherId] ?? 0

  const runnerLabels: string[] = []
  if (state.runners[1]) runnerLabels.push('1塁')
  if (state.runners[2]) runnerLabels.push('2塁')
  if (state.runners[3]) runnerLabels.push('3塁')

  return (
    <div className="game-status">
      <div className="gs-row">
        <span className="gs-inning">
          {state.inning}回{state.isTop ? '表' : '裏'}
        </span>
        <span className="gs-outs">{state.outs}アウト</span>
        <span className="gs-runners">
          {runnerLabels.length > 0 ? `ランナー: ${runnerLabels.join('・')}` : 'ランナーなし'}
        </span>
      </div>
      <div className="gs-row">
        <span className="gs-batter">打者: {batter?.name ?? '—'}</span>
        <span className="gs-pitcher">
          投手: {pitcher?.name ?? '—'}
          {pitches > 0 && (
            <span className={`gs-pitches ${pitches > 100 ? 'gs-pitches-warn' : ''}`}>
              {pitches}球
            </span>
          )}
        </span>
      </div>
    </div>
  )
}
