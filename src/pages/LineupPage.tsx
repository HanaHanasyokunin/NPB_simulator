import { useState } from 'react'
import type { PageName, LineupSlot, Position, Player } from '../types'
import { teamMap } from '../data/teams'
import { getBatters, getPitchers, getStarters, getRelievers } from '../data/players/index'
import { rollCondition } from '../engine/gameState'

interface TeamConfig {
  lineup: LineupSlot[]
  bench: string[]
  bullpen: string[]
  starterId: string
  conditions: Record<string, number>
}

interface Props {
  homeTeamId: string
  awayTeamId: string
  onStartGame: (
    homeLineup: LineupSlot[], awayLineup: LineupSlot[],
    homeBench: string[], awayBench: string[],
    homeBullpen: string[], awayBullpen: string[],
    homeStarterId: string, awayStarterId: string,
    preConditions: Record<string, number>,
  ) => void
  onNavigate: (page: PageName) => void
}

function condLabel(c: number) {
  if (c >= 2) return { text: '絶好調', cls: 'cond-2' }
  if (c === 1) return { text: '好調', cls: 'cond-1' }
  if (c === 0) return { text: '普通', cls: 'cond-0' }
  if (c === -1) return { text: '不調', cls: 'cond-m1' }
  return { text: '絶不調', cls: 'cond-m2' }
}

function buildDefaultLineup(teamId: string): TeamConfig {
  const batters = getBatters(teamId)
  const pitchers = getPitchers(teamId)
  const starters = getStarters(teamId)
  const relievers = getRelievers(teamId)

  // Assign field positions: sort by number of eligible players ascending so that
  // positions with only one candidate are filled before versatile players block them.
  const fieldPositions: Position[] = ['C', 'SS', 'CF', '2B', '3B', '1B', 'LF', 'RF']
  const sortedByEligibility = [...fieldPositions].sort(
    (a, b) =>
      batters.filter(p => p.positions.includes(a)).length -
      batters.filter(p => p.positions.includes(b)).length
  )
  const placed = new Set<string>()
  const posMap = new Map<string, Position>()

  for (const pos of sortedByEligibility) {
    const eligible = batters.filter(p => p.positions.includes(pos) && !placed.has(p.id))
    if (eligible.length === 0) continue
    // Pick most specialized (fewest positions); on tie, prefer player for whom
    // this position is primary (earliest in their positions array)
    const chosen = eligible.reduce((best, p) => {
      if (p.positions.length !== best.positions.length)
        return p.positions.length < best.positions.length ? p : best
      return p.positions.indexOf(pos) < best.positions.indexOf(pos) ? p : best
    })
    placed.add(chosen.id)
    posMap.set(chosen.id, pos)
  }

  // Fill remaining slots with best unplaced batters as DH
  const dhCandidates = batters
    .filter(p => !placed.has(p.id))
    .sort((a, b) => (b.batterStats?.ops ?? 0) - (a.batterStats?.ops ?? 0))

  for (const candidate of dhCandidates) {
    if (posMap.size >= 9) break
    placed.add(candidate.id)
    posMap.set(candidate.id, 'DH')
  }

  // Build batting order: leadoff (OBP + speed), then OPS desc, C bats 8th, DH bats 9th
  const all = Array.from(posMap.entries()).map(([playerId, position]) => ({ playerId, position }))
  const catchers = all.filter(a => a.position === 'C')
  const dhs = all.filter(a => a.position === 'DH')
  const others = all.filter(a => a.position !== 'C' && a.position !== 'DH')

  const getStats = (id: string) => batters.find(p => p.id === id)?.batterStats

  let leadoffIdx = 0
  let bestLeadoff = -1
  others.forEach((a, i) => {
    const s = getStats(a.playerId)
    if (!s) return
    // Weight OBP heavily; boost by raw stolen base count to favor speedsters
    const score = s.obp + s.stolenBases * 0.005
    if (score > bestLeadoff) { bestLeadoff = score; leadoffIdx = i }
  })

  const rest = [...others]
  const [leadoff] = rest.splice(leadoffIdx, 1)
  rest.sort((a, b) => (getStats(b.playerId)?.ops ?? 0) - (getStats(a.playerId)?.ops ?? 0))

  const ordered = leadoff
    ? [leadoff, ...rest, ...catchers, ...dhs]
    : [...rest, ...catchers, ...dhs]

  const lineup: LineupSlot[] = ordered.map((a, idx) => ({
    playerId: a.playerId, position: a.position, battingOrder: idx + 1,
  }))

  const starterId = starters[0]?.id ?? pitchers[0]?.id ?? ''

  // 控え野手: スタメン以外の全野手（OPS上位順）
  const bench = batters
    .filter(p => !placed.has(p.id))
    .sort((a, b) => (b.batterStats?.ops ?? 0) - (a.batterStats?.ops ?? 0))
    .map(p => p.id)

  // ブルペン: 先発以外の全投手（リリーフ適性上位順）
  const bullpen = relievers
    .filter(p => p.id !== starterId)
    .sort((a, b) => (b.pitcherStats?.reliefFit ?? 0) - (a.pitcherStats?.reliefFit ?? 0))
    .map(p => p.id)

  // Generate today's conditions for all players on this team
  const conditions: Record<string, number> = {}
  for (const p of [...batters, ...pitchers]) conditions[p.id] = rollCondition()

  return { lineup, bench, bullpen, starterId, conditions }
}

function swapOrder(lineup: LineupSlot[], a: number, b: number): LineupSlot[] {
  return lineup
    .map(slot => {
      if (slot.battingOrder === a) return { ...slot, battingOrder: b }
      if (slot.battingOrder === b) return { ...slot, battingOrder: a }
      return slot
    })
    .sort((x, y) => x.battingOrder - y.battingOrder)
}

export function LineupPage({ homeTeamId, awayTeamId, onStartGame, onNavigate }: Props) {
  const [homeConfig, setHomeConfig] = useState(() => buildDefaultLineup(homeTeamId))
  const [awayConfig, setAwayConfig] = useState(() => buildDefaultLineup(awayTeamId))

  const homeTeam = teamMap.get(homeTeamId)
  const awayTeam = teamMap.get(awayTeamId)

  function handleStart() {
    const preConditions = { ...homeConfig.conditions, ...awayConfig.conditions }
    onStartGame(
      homeConfig.lineup, awayConfig.lineup,
      homeConfig.bench, awayConfig.bench,
      homeConfig.bullpen, awayConfig.bullpen,
      homeConfig.starterId, awayConfig.starterId,
      preConditions,
    )
    onNavigate('game')
  }

  return (
    <div className="page lineup-page">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => onNavigate('home')}>← 戻る</button>
        <h2>試合設定</h2>
      </div>

      <div className="matchup-banner">
        <TeamBanner team={awayTeam} label="ビジター" />
        <span className="vs">VS</span>
        <TeamBanner team={homeTeam} label="ホーム" />
      </div>

      <div className="lineup-columns">
        <LineupEditor
          teamId={awayTeamId}
          config={awayConfig}
          label={`${awayTeam?.shortName ?? ''}（先攻）`}
          onChange={setAwayConfig}
        />
        <LineupEditor
          teamId={homeTeamId}
          config={homeConfig}
          label={`${homeTeam?.shortName ?? ''}（後攻）`}
          onChange={setHomeConfig}
        />
      </div>

      <div className="lineup-actions">
        <button className="btn btn-primary btn-large" onClick={handleStart}>
          試合開始
        </button>
      </div>
    </div>
  )
}

function TeamBanner({ team, label }: { team: ReturnType<typeof teamMap.get>, label: string }) {
  return (
    <div className="team-banner" style={{ borderBottom: `3px solid ${team?.color ?? '#888'}` }}>
      <span className="tb-label">{label}</span>
      <span className="tb-name" style={{ color: team?.color }}>{team?.shortName}</span>
    </div>
  )
}

function LineupEditor({ teamId, config, label, onChange }: {
  teamId: string
  config: TeamConfig
  label: string
  onChange: (c: TeamConfig) => void
}) {
  const starters = getStarters(teamId)
  const relievers = getRelievers(teamId)
  const batters = getBatters(teamId)
  const pm = new Map<string, Player>([
    ...getPitchers(teamId).map(p => [p.id, p] as [string, Player]),
    ...batters.map(p => [p.id, p] as [string, Player]),
  ])

  const benchBatters = config.bench.map(id => pm.get(id)).filter((p): p is Player => !!p)
  const sorted = [...config.lineup].sort((a, b) => a.battingOrder - b.battingOrder)

  function moveUp(order: number) {
    if (order <= 1) return
    onChange({ ...config, lineup: swapOrder(config.lineup, order, order - 1) })
  }

  function moveDown(order: number) {
    if (order >= config.lineup.length) return
    onChange({ ...config, lineup: swapOrder(config.lineup, order, order + 1) })
  }

  function changePosition(order: number, pos: Position) {
    onChange({
      ...config,
      lineup: config.lineup.map(slot =>
        slot.battingOrder === order ? { ...slot, position: pos } : slot
      ),
    })
  }

  // Swap a lineup player with a bench player; auto-adjust position if incompatible
  function swapWithBench(order: number, newPlayerId: string) {
    const slot = config.lineup.find(s => s.battingOrder === order)!
    const outId = slot.playerId
    const inPlayer = pm.get(newPlayerId)
    const validPos = inPlayer?.positions ?? []
    const newPos: Position = validPos.includes(slot.position)
      ? slot.position
      : (validPos[0] as Position | undefined ?? 'DH')
    onChange({
      ...config,
      lineup: config.lineup.map(s =>
        s.battingOrder === order ? { ...s, playerId: newPlayerId, position: newPos } : s
      ),
      bench: [...config.bench.filter(id => id !== newPlayerId), outId],
    })
  }

  // Only starter-fit pitchers can be the starting pitcher
  function changeStarter(newStarterId: string) {
    onChange({
      ...config,
      starterId: newStarterId,
      bullpen: relievers.map(p => p.id),
    })
  }

  return (
    <div className="lineup-preview">
      <h3>{label}</h3>
      <div className="lp-starter-row">
        <span className="lp-starter-label">先発投手</span>
        <select
          className="lp-starter-select"
          value={config.starterId}
          onChange={e => changeStarter(e.target.value)}
        >
          {starters.map(p => (
            <option key={p.id} value={p.id}>
              {p.name}（ERA {p.pitcherStats?.era.toFixed(2)}）
            </option>
          ))}
        </select>
      </div>
      <table className="lp-table">
        <thead>
          <tr><th>#</th><th>守</th><th>選手</th><th>調子</th><th>投打</th><th>打率</th><th></th></tr>
        </thead>
        <tbody>
          {sorted.map(slot => {
            const player = pm.get(slot.playerId)
            const canPlay: Position[] = player
              ? (player.positions.includes('DH') ? player.positions : [...player.positions, 'DH'])
              : ['DH']
            const cond = config.conditions[slot.playerId] ?? 0
            const cl = condLabel(cond)
            return (
              <tr key={slot.battingOrder}>
                <td className="lp-order">{slot.battingOrder}</td>
                <td>
                  <select
                    className="lp-pos-select"
                    value={slot.position}
                    onChange={e => changePosition(slot.battingOrder, e.target.value as Position)}
                  >
                    {canPlay.map(pos => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="lp-player-select"
                    value={slot.playerId}
                    onChange={e => swapWithBench(slot.battingOrder, e.target.value)}
                  >
                    <option value={slot.playerId}>{player?.name ?? slot.playerId}</option>
                    {benchBatters.map(bp => (
                      <option key={bp.id} value={bp.id}>{bp.name}（{bp.positions.filter(p => p !== 'DH').join('/')}）</option>
                    ))}
                  </select>
                </td>
                <td><span className={cl.cls} style={{ fontSize: 10 }}>{cl.text}</span></td>
                <td className="lp-hand">{player ? `${player.handPitch}投${player.handBat}打` : ''}</td>
                <td>{player?.batterStats?.avg.toFixed(3) ?? ''}</td>
                <td className="lp-btns">
                  <button
                    className="btn-order"
                    onClick={() => moveUp(slot.battingOrder)}
                    disabled={slot.battingOrder === 1}
                    title="打順を上げる"
                  >▲</button>
                  <button
                    className="btn-order"
                    onClick={() => moveDown(slot.battingOrder)}
                    disabled={slot.battingOrder === sorted.length}
                    title="打順を下げる"
                  >▼</button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* 控え野手一覧 */}
      {benchBatters.length > 0 && (
        <>
          <div className="lp-sub-title">控え野手（{benchBatters.length}名）</div>
          <table className="lp-table lp-sub-table">
            <thead>
              <tr><th>選手</th><th>守備</th><th>調子</th><th>投打</th><th>打率</th><th>OPS</th></tr>
            </thead>
            <tbody>
              {benchBatters.map(bp => {
                const cond = config.conditions[bp.id] ?? 0
                const cl = condLabel(cond)
                return (
                  <tr key={bp.id}>
                    <td className="lp-sub-name">{bp.name}</td>
                    <td className="muted" style={{ fontSize: 10 }}>{bp.positions.filter(p => p !== 'DH').join('/')}</td>
                    <td><span className={cl.cls} style={{ fontSize: 10 }}>{cl.text}</span></td>
                    <td className="lp-hand">{bp.handPitch}投{bp.handBat}打</td>
                    <td>{bp.batterStats?.avg.toFixed(3)}</td>
                    <td>{bp.batterStats?.ops.toFixed(3)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}

      {/* ブルペン一覧 */}
      {config.bullpen.length > 0 && (
        <>
          <div className="lp-sub-title">ブルペン（{config.bullpen.length}名）</div>
          <table className="lp-table lp-sub-table">
            <thead>
              <tr><th>選手</th><th>調子</th><th>ERA</th><th>役割</th><th>奪K/9</th></tr>
            </thead>
            <tbody>
              {config.bullpen.map(id => {
                const p = pm.get(id)
                if (!p) return null
                const cond = config.conditions[id] ?? 0
                const cl = condLabel(cond)
                const ps = p.pitcherStats!
                const role = ps.closerFit >= 80 ? 'クローザー'
                  : ps.reliefFit >= 65 ? 'セットアップ'
                  : '中継ぎ'
                return (
                  <tr key={id}>
                    <td className="lp-sub-name">{p.name}</td>
                    <td><span className={cl.cls} style={{ fontSize: 10 }}>{cl.text}</span></td>
                    <td>{ps.era.toFixed(2)}</td>
                    <td className="muted" style={{ fontSize: 10 }}>{role}</td>
                    <td>{ps.strikeoutsPer9.toFixed(1)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
