import type { GameState } from '../types'
import { teamMap } from '../data/teams'

interface Props {
  state: GameState
}

export function ScoreBoard({ state }: Props) {
  const home = teamMap.get(state.homeTeam.teamId)
  const away = teamMap.get(state.awayTeam.teamId)

  const innings = state.inningScores

  return (
    <div className="scoreboard">
      <div className="scoreboard-header">
        <span className="sb-label">チーム</span>
        {innings.map(i => (
          <span key={i.inning} className="sb-cell">{i.inning}</span>
        ))}
        <span className="sb-cell sb-total">R</span>
        <span className="sb-cell">H</span>
      </div>

      {/* Away row */}
      <div className="scoreboard-row">
        <span
          className="sb-label sb-team"
          style={{ borderLeft: `4px solid ${away?.color ?? '#888'}` }}
        >
          {away?.shortName ?? '客'}
        </span>
        {innings.map(i => (
          <span key={i.inning} className="sb-cell">
            {i.away !== null ? i.away : ''}
          </span>
        ))}
        <span className="sb-cell sb-total">{state.score.away}</span>
        <span className="sb-cell">
          {Object.values(state.playerStats)
            .filter(s => state.awayTeam.lineup.some(l => l.playerId === s.playerId))
            .reduce((sum, s) => sum + s.hits, 0)}
        </span>
      </div>

      {/* Home row */}
      <div className="scoreboard-row">
        <span
          className="sb-label sb-team"
          style={{ borderLeft: `4px solid ${home?.color ?? '#888'}` }}
        >
          {home?.shortName ?? '主'}
        </span>
        {innings.map(i => (
          <span key={i.inning} className="sb-cell">
            {i.home !== null ? i.home : ''}
          </span>
        ))}
        <span className="sb-cell sb-total">{state.score.home}</span>
        <span className="sb-cell">
          {Object.values(state.playerStats)
            .filter(s => state.homeTeam.lineup.some(l => l.playerId === s.playerId))
            .reduce((sum, s) => sum + s.hits, 0)}
        </span>
      </div>
    </div>
  )
}
