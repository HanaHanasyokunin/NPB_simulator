export type Position = 'P' | 'C' | '1B' | '2B' | '3B' | 'SS' | 'LF' | 'CF' | 'RF' | 'DH'
export type HandBat = 'R' | 'L' | 'S'
export type HandPitch = 'R' | 'L'
export type PlayerRole = 'starter' | 'relief' | 'closer'

export interface BatterStats {
  avg: number
  avgVsRight: number
  avgVsLeft: number
  obp: number
  slg: number
  ops: number
  hr: number
  rbi: number
  hits: number
  strikeoutRate: number
  walkRate: number
  runnersInScoringPositionAvg: number
  stolenBaseAttempts: number
  stolenBases: number
  stolenBaseRate: number
  sacrificeHits: number
  sacrificeFlies: number
  doublePlays: number
}

export interface PitcherStats {
  era: number
  battingAverageAgainst: number
  bavVsRight: number
  bavVsLeft: number
  strikeoutsPer9: number
  walksPer9: number
  hrPer9: number
  inningsPitched: number
  whip: number
  kBB: number
  starterFit: number
  reliefFit: number
  closerFit: number
}

export interface Player {
  id: string
  name: string
  teamId: string
  number: number
  positions: Position[]
  handBat: HandBat
  handPitch: HandPitch
  isActive: boolean
  batterStats?: BatterStats
  pitcherStats?: PitcherStats
}
