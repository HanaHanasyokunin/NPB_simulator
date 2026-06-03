import type { UserSettings } from '../types'

const KEY = 'npb_user_settings'

const defaults: UserSettings = {
  favoriteTeamIds: [],
  defaultHomeTeamId: null,
  defaultAwayTeamId: null,
}

export function loadUserSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...defaults }
    return { ...defaults, ...JSON.parse(raw) }
  } catch {
    return { ...defaults }
  }
}

export function saveUserSettings(settings: UserSettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

export function addFavoriteTeam(teamId: string): UserSettings {
  const s = loadUserSettings()
  if (!s.favoriteTeamIds.includes(teamId)) {
    s.favoriteTeamIds = [...s.favoriteTeamIds, teamId]
    saveUserSettings(s)
  }
  return s
}

export function removeFavoriteTeam(teamId: string): UserSettings {
  const s = loadUserSettings()
  s.favoriteTeamIds = s.favoriteTeamIds.filter(id => id !== teamId)
  saveUserSettings(s)
  return s
}
