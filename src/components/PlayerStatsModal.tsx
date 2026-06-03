import type { GameState, GameTeamState, PlayerGameStats } from '../types'
import { allPlayers } from '../data/players/index'
import { teamMap } from '../data/teams'

const playerMap = new Map(allPlayers.map(p => [p.id, p]))

type CondInfo = { text: string; cls: string }

function condInfo(cond: number): CondInfo {
  if (cond >= 2) return { text: '絶好調', cls: 'cond-2' }
  if (cond === 1) return { text: '好調', cls: 'cond-1' }
  if (cond === 0) return { text: '普通', cls: 'cond-0' }
  if (cond === -1) return { text: '不調', cls: 'cond-m1' }
  return { text: '絶不調', cls: 'cond-m2' }
}

function formatIP(outs: number): string {
  return `${Math.floor(outs / 3)}.${outs % 3}`
}

function gameAvg(hits: number, ab: number): string {
  if (ab === 0) return '---'
  return (hits / ab).toFixed(3)
}

interface TeamSectionProps {
  teamState: GameTeamState
  playerStats: Record<string, PlayerGameStats>
  conditions: Record<string, number>
  isHome: boolean
}

function TeamSection({ teamState, playerStats, conditions, isHome }: TeamSectionProps) {
  const team = teamMap.get(teamState.teamId)
  const color = team?.color ?? '#888'

  const lineupRows = [...teamState.lineup]
    .sort((a, b) => a.battingOrder - b.battingOrder)
    .map(slot => ({
      slot,
      player: playerMap.get(slot.playerId),
      stats: playerStats[slot.playerId],
      cond: conditions[slot.playerId] ?? 0,
    }))

  // All pitchers who appeared (used + current, deduped, current first)
  const pitcherIds = [...new Set([teamState.currentPitcherId, ...teamState.usedPitchers])]
  const pitcherRows = pitcherIds.map(id => ({
    id,
    player: playerMap.get(id),
    stats: playerStats[id],
    cond: conditions[id] ?? 0,
    isCurrent: id === teamState.currentPitcherId,
  }))

  return (
    <div className="pstats-team">
      <h3 className="pstats-team-label" style={{ borderLeft: `3px solid ${color}` }}>
        {team?.shortName}（{isHome ? '後攻' : '先攻'}）
      </h3>

      <p className="pstats-section-title">打者</p>
      <table className="pstats-table">
        <thead>
          <tr>
            <th>#</th><th>守</th><th>選手</th><th>調子</th>
            <th>打数</th><th>安打</th><th>本塁打</th><th>打点</th><th>四死球</th><th>三振</th><th>打率</th>
          </tr>
        </thead>
        <tbody>
          {lineupRows.map(({ slot, player, stats, cond }) => {
            const ci = condInfo(cond)
            return (
              <tr key={slot.playerId}>
                <td className="pstats-order">{slot.battingOrder}</td>
                <td className="pstats-pos">{slot.position}</td>
                <td className="pstats-name">{player?.name ?? slot.playerId}</td>
                <td><span className={ci.cls}>{ci.text}</span></td>
                <td>{stats?.atBats ?? 0}</td>
                <td>{stats?.hits ?? 0}</td>
                <td>{stats?.homeRuns ?? 0}</td>
                <td>{stats?.rbi ?? 0}</td>
                <td>{stats?.walks ?? 0}</td>
                <td>{stats?.strikeouts ?? 0}</td>
                <td className="pstats-avg">{gameAvg(stats?.hits ?? 0, stats?.atBats ?? 0)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="pstats-section-title">投手</p>
      <table className="pstats-table">
        <thead>
          <tr>
            <th>選手</th><th>調子</th>
            <th>投球回</th><th>被安打</th><th>四死球</th><th>奪三振</th><th>自責点</th>
          </tr>
        </thead>
        <tbody>
          {pitcherRows.map(({ id, player, stats, cond, isCurrent }) => {
            const ci = condInfo(cond)
            return (
              <tr key={id}>
                <td className="pstats-name">
                  {player?.name ?? id}
                  {isCurrent && <span className="pstats-on-mound">●</span>}
                </td>
                <td><span className={ci.cls}>{ci.text}</span></td>
                <td>{formatIP(stats?.pitcherOuts ?? 0)}</td>
                <td>{stats?.pitcherHits ?? 0}</td>
                <td>{stats?.pitcherWalks ?? 0}</td>
                <td>{stats?.pitcherStrikeouts ?? 0}</td>
                <td>{stats?.earnedRuns ?? 0}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

interface Props {
  gameState: GameState
  onClose: () => void
}

export function PlayerStatsModal({ gameState, onClose }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal pstats-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span>選手成績・調子</span>
          <button className="btn-close" onClick={onClose}>×</button>
        </div>

        <TeamSection
          teamState={gameState.awayTeam}
          playerStats={gameState.playerStats}
          conditions={gameState.playerConditions}
          isHome={false}
        />
        <TeamSection
          teamState={gameState.homeTeam}
          playerStats={gameState.playerStats}
          conditions={gameState.playerConditions}
          isHome={true}
        />
      </div>
    </div>
  )
}
