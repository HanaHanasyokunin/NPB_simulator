import { useEffect, useRef } from 'react'
import type { GameLog as GameLogType } from '../types'
import { teamMap } from '../data/teams'

interface Props {
  logs: GameLogType[]
  homeTeamId: string
  awayTeamId: string
}

export function GameLog({ logs, homeTeamId, awayTeamId }: Props) {
  const entriesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = entriesRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs.length])

  const homeTeam = teamMap.get(homeTeamId)
  const awayTeam = teamMap.get(awayTeamId)

  return (
    <div className="game-log">
      <div className="game-log-header">試合ログ</div>
      <div className="game-log-entries" ref={entriesRef}>
        {logs.map((log, i) => {
          const team = log.isTop ? awayTeam : homeTeam
          const color = team?.color ?? '#888'
          return (
            <div
              key={i}
              className={`log-entry ${isScore(log) ? 'log-score' : ''}`}
              style={{ borderLeft: `3px solid ${color}` }}
            >
              <span className="log-inn">{log.inning}回{log.isTop ? '表' : '裏'}</span>
              <span className="log-outs">{log.outs}死</span>
              <span className="log-team" style={{ color }}>{team?.shortName}</span>
              <span className="log-text">{log.result.log}</span>
              {log.result.runnersScored.length > 0 && (
                <span className="log-run">+{log.result.runnersScored.length}点</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function isScore(log: GameLogType) {
  return log.result.runnersScored.length > 0
}
