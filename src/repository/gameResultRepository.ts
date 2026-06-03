import type { SavedGame, GameState } from '../types'
import { nanoid } from '../utils/nanoid'

const KEY = 'npb_game_results'

function loadAll(): SavedGame[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as SavedGame[]) : []
  } catch {
    return []
  }
}

function saveAll(games: SavedGame[]): void {
  localStorage.setItem(KEY, JSON.stringify(games))
}

export function saveFinishedGame(state: GameState): string {
  const id = nanoid()
  const game: SavedGame = {
    id,
    date: new Date().toISOString(),
    homeTeamId: state.homeTeam.teamId,
    awayTeamId: state.awayTeam.teamId,
    score: state.score,
    winner: state.winner,
    logs: state.logs,
    playerStats: state.playerStats,
    inningScores: state.inningScores,
  }
  const all = loadAll()
  all.unshift(game)
  saveAll(all.slice(0, 100))
  return id
}

export function listResults(): SavedGame[] {
  return loadAll()
}

export function loadResult(id: string): SavedGame | null {
  return loadAll().find(g => g.id === id) ?? null
}

export function deleteResult(id: string): void {
  saveAll(loadAll().filter(g => g.id !== id))
}
