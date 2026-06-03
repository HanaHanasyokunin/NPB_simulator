import type { Position } from './player'

export type Base = 1 | 2 | 3
export type Runners = { [key in Base]?: string }

export type AtBatResultType =
  | 'single' | 'double' | 'triple' | 'homeRun'
  | 'walk' | 'hitByPitch'
  | 'strikeout' | 'groundOut' | 'flyOut'
  | 'doublePlay' | 'sacrificeHit' | 'sacrificeFly'
  | 'stolenBase' | 'caughtStealing' | 'pitcherChange'
  | 'error' | 'finePlay'

export type GameSign = 'none' | 'bunt' | 'steal' | 'hitAndRun'

export interface LineupSlot {
  playerId: string
  position: Position
  battingOrder: number
}

export interface GameTeamState {
  teamId: string
  lineup: LineupSlot[]
  bench: string[]
  bullpen: string[]
  currentPitcherId: string
  usedPlayers: string[]
  batterIndex: number
  usedPitchers: string[]
}

export interface AtBatResult {
  type: AtBatResultType
  batterId: string
  pitcherId: string
  runnersScored: string[]
  newRunners: Runners
  outsAdded: number
  log: string
}

export interface GameLog {
  inning: number
  isTop: boolean
  outs: number
  result: AtBatResult
  scoreBefore: { home: number; away: number }
}

export interface PlayerGameStats {
  playerId: string
  atBats: number
  hits: number
  doubles: number
  triples: number
  homeRuns: number
  rbi: number
  runs: number
  walks: number
  strikeouts: number
  stolenBases: number
  inningsPitched: number
  earnedRuns: number
  pitcherHits: number
  pitcherWalks: number
  pitcherStrikeouts: number
  pitcherOuts: number
}

export interface InningScore {
  inning: number
  home: number | null
  away: number | null
}

export interface GameState {
  id: string
  inning: number
  isTop: boolean
  outs: number
  runners: Runners
  score: { home: number; away: number }
  inningScores: InningScore[]
  homeTeam: GameTeamState
  awayTeam: GameTeamState
  logs: GameLog[]
  playerStats: Record<string, PlayerGameStats>
  playerConditions: Record<string, number>
  pitchCounts: Record<string, number>
  history: Omit<GameState, 'history'>[]
  isFinished: boolean
  winner: 'home' | 'away' | 'draw' | null
  saveId?: string
  finishedGameId?: string
}

export interface SavedGame {
  id: string
  date: string
  homeTeamId: string
  awayTeamId: string
  score: { home: number; away: number }
  winner: 'home' | 'away' | 'draw' | null
  logs: GameLog[]
  playerStats: Record<string, PlayerGameStats>
  inningScores: InningScore[]
}

export interface UserSettings {
  favoriteTeamIds: string[]
  defaultHomeTeamId: string | null
  defaultAwayTeamId: string | null
}

export type PageName = 'home' | 'lineup' | 'game' | 'savedGames' | 'settings'
