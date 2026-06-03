import type { GameState } from '../types'
import { nanoid } from '../utils/nanoid'

const KEY = 'npb_game_saves'

export interface GameSaveEntry {
  id: string
  savedAt: string
  label: string
  state: Omit<GameState, 'history'>
}

function loadAll(): GameSaveEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as GameSaveEntry[]) : []
  } catch {
    return []
  }
}

function saveAll(entries: GameSaveEntry[]): void {
  localStorage.setItem(KEY, JSON.stringify(entries))
}

export function saveGame(state: GameState, label?: string): string {
  const id = nanoid()
  const entries = loadAll()
  const { history: _history, ...stateWithoutHistory } = state
  entries.push({
    id,
    savedAt: new Date().toISOString(),
    label: label ?? `${state.awayTeam.teamId} vs ${state.homeTeam.teamId}`,
    state: stateWithoutHistory,
  })
  saveAll(entries)
  return id
}

export function loadSave(id: string): GameSaveEntry | null {
  return loadAll().find(e => e.id === id) ?? null
}

export function listSaves(): GameSaveEntry[] {
  return loadAll().sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

export function deleteSave(id: string): void {
  saveAll(loadAll().filter(e => e.id !== id))
}
