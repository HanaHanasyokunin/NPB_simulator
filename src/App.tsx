import { useState } from 'react'
import type { PageName, LineupSlot } from './types'
import { useGameEngine } from './hooks/useGameEngine'
import { useUserSettings } from './hooks/useUserSettings'
import { HomePage } from './pages/HomePage'
import { LineupPage } from './pages/LineupPage'
import { GamePage } from './pages/GamePage'
import { SavedGamesPage } from './pages/SavedGamesPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  const [page, setPage] = useState<PageName>('home')
  const [selectedHome, setSelectedHome] = useState<string>('hanshin')
  const [selectedAway, setSelectedAway] = useState<string>('giants')

  const { settings, toggleFavorite } = useUserSettings()
  const {
    gameState, startGame, nextAtBat, stealBase, intentionalWalk, nextInning, skipToEnd,
    rewindAtBat, rewindInning, saveCurrentGame, substitutePlayer, changePitcher,
  } = useGameEngine()

  function handleSelectTeams(homeId: string, awayId: string) {
    setSelectedHome(homeId)
    setSelectedAway(awayId)
  }

  function handleStartGame(
    homeLineup: LineupSlot[], awayLineup: LineupSlot[],
    homeBench: string[], awayBench: string[],
    homeBullpen: string[], awayBullpen: string[],
    homeStarterId: string, awayStarterId: string,
    preConditions?: Record<string, number>,
  ) {
    startGame(
      selectedHome, selectedAway,
      homeLineup, awayLineup,
      homeBench, awayBench,
      homeBullpen, awayBullpen,
      homeStarterId, awayStarterId,
      preConditions,
    )
  }

  return (
    <div className="app">
      <nav className="top-nav">
        <button className="nav-logo" onClick={() => setPage('home')}>⚾ NPB Sim</button>
        <div className="nav-links">
          <button className={page === 'home' ? 'active' : ''} onClick={() => setPage('home')}>ホーム</button>
          {gameState && (
            <button className={page === 'game' ? 'active' : ''} onClick={() => setPage('game')}>試合中</button>
          )}
          <button className={page === 'savedGames' ? 'active' : ''} onClick={() => setPage('savedGames')}>保存済み</button>
          <button className={page === 'settings' ? 'active' : ''} onClick={() => setPage('settings')}>設定</button>
        </div>
      </nav>

      <main className="main-content">
        {page === 'home' && (
          <HomePage
            settings={settings}
            onSelectTeams={handleSelectTeams}
            onNavigate={setPage}
            onToggleFavorite={toggleFavorite}
          />
        )}
        {page === 'lineup' && (
          <LineupPage
            homeTeamId={selectedHome}
            awayTeamId={selectedAway}
            onStartGame={handleStartGame}
            onNavigate={setPage}
          />
        )}
        {page === 'game' && gameState && (
          <GamePage
            gameState={gameState}
            onNextAtBat={nextAtBat}
            onStealBase={stealBase}
            onIntentionalWalk={intentionalWalk}
            onNextInning={nextInning}
            onSkipToEnd={skipToEnd}
            onRewindAtBat={rewindAtBat}
            onRewindInning={rewindInning}
            onSave={saveCurrentGame}
            onSubstitute={substitutePlayer}
            onChangePitcher={changePitcher}
            onNavigate={setPage}
          />
        )}
        {page === 'savedGames' && (
          <SavedGamesPage onNavigate={setPage} favoriteTeamIds={settings.favoriteTeamIds} />
        )}
        {page === 'settings' && (
          <SettingsPage settings={settings} onNavigate={setPage} onToggleFavorite={toggleFavorite} />
        )}
        {page === 'game' && !gameState && (
          <div className="page center">
            <p>試合が開始されていません。</p>
            <button className="btn btn-primary" onClick={() => setPage('home')}>ホームへ</button>
          </div>
        )}
      </main>
    </div>
  )
}
