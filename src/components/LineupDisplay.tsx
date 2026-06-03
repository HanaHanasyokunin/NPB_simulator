import type { GameTeamState } from '../types'
import { allPlayers } from '../data/players/index'
import { teamMap } from '../data/teams'

const pm = new Map(allPlayers.map(p => [p.id, p]))

interface Props {
  teamState: GameTeamState
  label?: string
  pitchCounts?: Record<string, number>
}

export function LineupDisplay({ teamState, label, pitchCounts }: Props) {
  const team = teamMap.get(teamState.teamId)
  const pitcher = pm.get(teamState.currentPitcherId)
  const pitches = (pitchCounts ?? {})[teamState.currentPitcherId] ?? 0

  return (
    <div className="lineup-display">
      <div
        className="lineup-header"
        style={{ borderBottom: `3px solid ${team?.color ?? '#888'}` }}
      >
        {label ?? team?.shortName}
      </div>
      <div className="lineup-pitcher">
        投手: {pitcher?.name ?? '—'}
        {pitches > 0 && (
          <span className={`lineup-pitches ${pitches > 100 ? 'lineup-pitches-warn' : ''}`}>
            {pitches}球
          </span>
        )}
      </div>
      <ol className="lineup-list">
        {teamState.lineup.map((slot, i) => {
          const player = pm.get(slot.playerId)
          const isActive = i === teamState.batterIndex
          return (
            <li
              key={slot.battingOrder}
              className={`lineup-item ${isActive ? 'lineup-item-active' : ''} ${
                teamState.usedPlayers.includes(slot.playerId) && !isActive ? 'lineup-item-used' : ''
              }`}
            >
              <span className="lineup-order">{slot.battingOrder}</span>
              <span className="lineup-pos">{slot.position}</span>
              <span className="lineup-name">{player?.name ?? slot.playerId}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
