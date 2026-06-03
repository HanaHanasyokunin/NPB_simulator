import { useState, useCallback } from 'react'
import type { UserSettings } from '../types'
import {
  loadUserSettings, saveUserSettings,
  addFavoriteTeam, removeFavoriteTeam,
} from '../repository/userSettingsRepository'

export function useUserSettings() {
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings())

  const toggleFavorite = useCallback((teamId: string) => {
    const isFav = settings.favoriteTeamIds.includes(teamId)
    const updated = isFav ? removeFavoriteTeam(teamId) : addFavoriteTeam(teamId)
    setSettings({ ...updated })
  }, [settings.favoriteTeamIds])

  const setDefaults = useCallback((homeId: string | null, awayId: string | null) => {
    const updated: UserSettings = { ...settings, defaultHomeTeamId: homeId, defaultAwayTeamId: awayId }
    saveUserSettings(updated)
    setSettings(updated)
  }, [settings])

  return { settings, toggleFavorite, setDefaults }
}
