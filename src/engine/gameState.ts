import type { GameState, GameTeamState, LineupSlot, PlayerGameStats, InningScore } from '../types'
import { nanoid } from '../utils/nanoid'

export function createEmptyPlayerStats(playerId: string): PlayerGameStats {
  return {
    playerId, atBats: 0, hits: 0, doubles: 0, triples: 0,
    homeRuns: 0, rbi: 0, runs: 0, walks: 0, strikeouts: 0,
    stolenBases: 0, inningsPitched: 0, earnedRuns: 0,
    pitcherHits: 0, pitcherWalks: 0, pitcherStrikeouts: 0, pitcherOuts: 0,
  }
}

// Weighted random: 10% ±2, 20% ±1, 40% normal
// 調子の補正が大きくなったため極端な状態の発生率を7%に抑える
export function rollCondition(): number {
  const r = Math.random()
  if (r < 0.07) return -2   // 絶不調: 7%
  if (r < 0.27) return -1   // 不調: 20%
  if (r < 0.73) return 0    // 普通: 46%
  if (r < 0.93) return 1    // 好調: 20%
  return 2                   // 絶好調: 7%
}

export function createTeamState(
  teamId: string,
  lineup: LineupSlot[],
  bench: string[],
  bullpen: string[],
  startingPitcherId: string,
): GameTeamState {
  return {
    teamId,
    lineup,
    bench,
    bullpen,
    currentPitcherId: startingPitcherId,
    usedPlayers: [startingPitcherId],
    batterIndex: 0,
    usedPitchers: [startingPitcherId],
  }
}

export function createInningScores(): InningScore[] {
  return Array.from({ length: 9 }, (_, i) => ({ inning: i + 1, home: null, away: null }))
}

export function createGameState(
  homeTeam: GameTeamState,
  awayTeam: GameTeamState,
  preConditions?: Record<string, number>,
): GameState {
  const allPlayerIds = [
    ...homeTeam.lineup.map(s => s.playerId),
    ...homeTeam.bench,
    ...homeTeam.bullpen,
    ...awayTeam.lineup.map(s => s.playerId),
    ...awayTeam.bench,
    ...awayTeam.bullpen,
  ]
  const playerStats: Record<string, PlayerGameStats> = {}
  const playerConditions: Record<string, number> = { ...preConditions }
  for (const id of allPlayerIds) {
    playerStats[id] = createEmptyPlayerStats(id)
    if (!(id in playerConditions)) playerConditions[id] = rollCondition()
  }

  return {
    id: nanoid(),
    inning: 1,
    isTop: true,
    outs: 0,
    runners: {},
    score: { home: 0, away: 0 },
    inningScores: createInningScores(),
    homeTeam,
    awayTeam,
    logs: [],
    playerStats,
    playerConditions,
    pitchCounts: {},
    history: [],
    isFinished: false,
    winner: null,
  }
}

export function getCurrentTeam(state: GameState): GameTeamState {
  return state.isTop ? state.awayTeam : state.homeTeam
}

export function getDefendingTeam(state: GameState): GameTeamState {
  return state.isTop ? state.homeTeam : state.awayTeam
}

export function getCurrentBatterId(state: GameState): string {
  const team = getCurrentTeam(state)
  return team.lineup[team.batterIndex].playerId
}

export function getCurrentPitcherId(state: GameState): string {
  return getDefendingTeam(state).currentPitcherId
}

/** Deep clone a GameState (excluding nested history to avoid exponential growth) */
export function cloneState(state: GameState): Omit<GameState, 'history'> {
  return JSON.parse(JSON.stringify({
    ...state,
    history: [],
  })) as Omit<GameState, 'history'>
}
