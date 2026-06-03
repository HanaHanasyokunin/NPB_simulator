import { useState, useCallback } from 'react'
import type { GameState, LineupSlot, GameSign } from '../types'
import { createGameState, createTeamState } from '../engine/gameState'
import { stepAtBat, stepInning, simulateGame, rewindOneAtBat, rewindToInningStart, tryStolenBase, tryIntentionalWalk } from '../engine/gameEngine'
import { saveGame as persistSave } from '../repository/gameSaveRepository'
import { saveFinishedGame } from '../repository/gameResultRepository'

export function useGameEngine() {
  const [gameState, setGameState] = useState<GameState | null>(null)

  const startGame = useCallback((
    homeTeamId: string,
    awayTeamId: string,
    homeLineup: LineupSlot[],
    awayLineup: LineupSlot[],
    homeBench: string[],
    awayBench: string[],
    homeBullpen: string[],
    awayBullpen: string[],
    homeStarterId: string,
    awayStarterId: string,
    preConditions?: Record<string, number>,
  ) => {
    const homeTeam = createTeamState(homeTeamId, homeLineup, homeBench, homeBullpen, homeStarterId)
    const awayTeam = createTeamState(awayTeamId, awayLineup, awayBench, awayBullpen, awayStarterId)
    const state = createGameState(homeTeam, awayTeam, preConditions)
    setGameState(state)
    return state
  }, [])

  const nextAtBat = useCallback((sign: GameSign = 'none') => {
    setGameState(prev => {
      if (!prev || prev.isFinished) return prev
      const next = stepAtBat(prev, sign)
      if (next.isFinished) saveFinishedGame(next)
      return next
    })
  }, [])

  const stealBase = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.isFinished) return prev
      return tryStolenBase(prev)
    })
  }, [])

  const intentionalWalk = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.isFinished) return prev
      const next = tryIntentionalWalk(prev)
      if (next.isFinished) saveFinishedGame(next)
      return next
    })
  }, [])

  const nextInning = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.isFinished) return prev
      const next = stepInning(prev)
      if (next.isFinished) saveFinishedGame(next)
      return next
    })
  }, [])

  const skipToEnd = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.isFinished) return prev
      const next = simulateGame(prev)
      saveFinishedGame(next)
      return next
    })
  }, [])

  const rewindAtBat = useCallback(() => {
    setGameState(prev => prev ? rewindOneAtBat(prev) : null)
  }, [])

  const rewindInning = useCallback(() => {
    setGameState(prev => prev ? rewindToInningStart(prev) : null)
  }, [])

  const saveCurrentGame = useCallback((label?: string) => {
    if (!gameState) return null
    return persistSave(gameState, label)
  }, [gameState])

  const substitutePlayer = useCallback((
    teamSide: 'home' | 'away',
    outPlayerId: string,
    inPlayerId: string,
    newPosition?: import('../types').Position,
  ) => {
    setGameState(prev => {
      if (!prev) return null
      const team = teamSide === 'home' ? prev.homeTeam : prev.awayTeam
      const lineupIdx = team.lineup.findIndex(s => s.playerId === outPlayerId)

      const newLineup = team.lineup.map(slot =>
        slot.playerId === outPlayerId
          ? { ...slot, playerId: inPlayerId, position: newPosition ?? slot.position }
          : slot,
      )
      const newBench = team.bench.filter(id => id !== inPlayerId)
      const newBullpen = team.bullpen.filter(id => id !== inPlayerId)
      const updatedTeam = {
        ...team,
        lineup: newLineup,
        bench: lineupIdx >= 0 ? [...newBench] : newBench,
        bullpen: lineupIdx < 0 ? [...newBullpen] : newBullpen,
        usedPlayers: [...team.usedPlayers, outPlayerId],
      }
      return teamSide === 'home'
        ? { ...prev, homeTeam: updatedTeam }
        : { ...prev, awayTeam: updatedTeam }
    })
  }, [])

  const changePitcher = useCallback((teamSide: 'home' | 'away', newPitcherId: string) => {
    setGameState(prev => {
      if (!prev) return null
      const team = teamSide === 'home' ? prev.homeTeam : prev.awayTeam
      const updatedTeam = {
        ...team,
        currentPitcherId: newPitcherId,
        bullpen: team.bullpen.filter(id => id !== newPitcherId),
        usedPitchers: [...team.usedPitchers, newPitcherId],
      }
      return teamSide === 'home'
        ? { ...prev, homeTeam: updatedTeam }
        : { ...prev, awayTeam: updatedTeam }
    })
  }, [])

  return {
    gameState,
    startGame,
    nextAtBat,
    stealBase,
    intentionalWalk,
    nextInning,
    skipToEnd,
    rewindAtBat,
    rewindInning,
    saveCurrentGame,
    substitutePlayer,
    changePitcher,
  }
}
