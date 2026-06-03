import type { GameTeamState, Player, Position } from '../types'
import { allPlayers } from '../data/players/index'

const pm = new Map(allPlayers.map(p => [p.id, p]))

interface Props {
  teamState: GameTeamState
  pitchCounts: Record<string, number>
  onSubstitute: (outId: string, inId: string) => void
  onChangePitcher: (newId: string) => void
  onClose: () => void
}

function pitchFatigueLabel(pitches: number): string {
  if (pitches > 120) return '⚠️重疲労'
  if (pitches > 100) return '⚠️疲労'
  if (pitches > 80)  return '△やや疲労'
  return ''
}

export function SubstitutionModal({ teamState, pitchCounts, onSubstitute, onChangePitcher, onClose }: Props) {
  // Only reliever-fit pitchers from the bullpen (starters cannot come in as relievers)
  const bullpenPitchers: Player[] = teamState.bullpen
    .filter(id => !teamState.usedPitchers.includes(id))
    .map(id => pm.get(id)!)
    .filter(Boolean)
    .filter(p => (p.pitcherStats?.starterFit ?? 100) < 70)

  const benchPlayers: Player[] = teamState.bench
    .filter(id => !teamState.usedPlayers.includes(id))
    .map(id => pm.get(id)!)
    .filter(Boolean)

  const currentPitcherPitches = pitchCounts[teamState.currentPitcherId] ?? 0

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span>選手交代</span>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        {/* Current pitcher pitch count */}
        {currentPitcherPitches > 0 && (
          <div className="sub-current-pitcher">
            現在の投手: {pm.get(teamState.currentPitcherId)?.name ?? '—'}
            <span className="sub-pitch-count"> {currentPitcherPitches}球</span>
            {pitchFatigueLabel(currentPitcherPitches) && (
              <span className="sub-fatigue-badge">{pitchFatigueLabel(currentPitcherPitches)}</span>
            )}
          </div>
        )}

        {bullpenPitchers.length > 0 && (
          <section className="modal-section">
            <h3>投手交代（中継ぎ専用）</h3>
            {bullpenPitchers.map(p => {
              const pitches = pitchCounts[p.id] ?? 0
              return (
                <div key={p.id} className="modal-player-row">
                  <span>{p.name}</span>
                  <span className="muted">ERA {p.pitcherStats?.era.toFixed(2)}</span>
                  {pitches > 0 && <span className="sub-pitch-count">{pitches}球</span>}
                  <button className="btn btn-sm" onClick={() => { onChangePitcher(p.id); onClose() }}>
                    登板
                  </button>
                </div>
              )
            })}
          </section>
        )}

        {benchPlayers.length > 0 && (
          <section className="modal-section">
            <h3>代打 / 守備交代</h3>
            {teamState.lineup.map(slot => {
              const out = pm.get(slot.playerId)
              if (!out) return null
              // Filter bench: players who can play the slot's position, or DH-eligible
              const compatible = benchPlayers.filter(bp =>
                bp.positions.some((p: Position) => p === slot.position || p === 'DH')
              )
              const others = benchPlayers.filter(bp => !compatible.includes(bp))
              return (
                <div key={slot.playerId} className="modal-lineup-row">
                  <span className="muted">{slot.battingOrder}番 {slot.position}</span>
                  <span>{out.name}</span>
                  <span>→</span>
                  <select
                    defaultValue=""
                    onChange={e => {
                      if (e.target.value) { onSubstitute(slot.playerId, e.target.value); onClose() }
                    }}
                  >
                    <option value="">選手選択</option>
                    {compatible.length > 0 && (
                      <optgroup label="適正あり">
                        {compatible.map(bp => (
                          <option key={bp.id} value={bp.id}>
                            {bp.name}（{bp.positions.join('/')}）
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {others.length > 0 && (
                      <optgroup label="他ポジション">
                        {others.map(bp => (
                          <option key={bp.id} value={bp.id}>
                            {bp.name}（{bp.positions.join('/')}）
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              )
            })}
          </section>
        )}

        {benchPlayers.length === 0 && bullpenPitchers.length === 0 && (
          <p className="muted center">交代可能な選手がいません</p>
        )}
      </div>
    </div>
  )
}
