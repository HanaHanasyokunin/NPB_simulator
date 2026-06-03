import { hanshin, giants, baystars, dragons, carp, swallows } from './central'
import { hawks, eagles, lions, fighters, marines, buffaloes } from './pacific'
import type { Player } from '../../types'

export const allPlayers: Player[] = [
  ...hanshin, ...giants, ...baystars, ...dragons, ...carp, ...swallows,
  ...hawks, ...eagles, ...lions, ...fighters, ...marines, ...buffaloes,
]

export function getPlayersByTeam(teamId: string): Player[] {
  return allPlayers.filter(p => p.teamId === teamId)
}

export function getBatters(teamId: string): Player[] {
  return getPlayersByTeam(teamId).filter(p => p.batterStats && !p.positions.every(pos => pos === 'P'))
}

export function getPitchers(teamId: string): Player[] {
  return getPlayersByTeam(teamId).filter(p => p.pitcherStats)
}

export function getStarters(teamId: string): Player[] {
  return getPitchers(teamId).filter(p => (p.pitcherStats?.starterFit ?? 0) >= 70)
}

export function getRelievers(teamId: string): Player[] {
  return getPitchers(teamId).filter(p => (p.pitcherStats?.starterFit ?? 0) < 70)
}
