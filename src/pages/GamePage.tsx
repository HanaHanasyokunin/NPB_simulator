import { useState } from 'react'
import type { GameState, PageName, GameSign } from '../types'
import { ScoreBoard } from '../components/ScoreBoard'
import { GameStatus } from '../components/GameStatus'
import { GameLog } from '../components/GameLog'
import { LineupDisplay } from '../components/LineupDisplay'
import { SubstitutionModal } from '../components/SubstitutionModal'
import { PlayerStatsModal } from '../components/PlayerStatsModal'

interface Props {
  gameState: GameState
  onNextAtBat: (sign?: GameSign) => void
  onStealBase: () => void
  onIntentionalWalk: () => void
  onNextInning: () => void
  onSkipToEnd: () => void
  onRewindAtBat: () => void
  onRewindInning: () => void
  onSave: (label?: string) => string | null
  onSubstitute: (side: 'home' | 'away', outId: string, inId: string) => void
  onChangePitcher: (side: 'home' | 'away', newId: string) => void
  onNavigate: (page: PageName) => void
}

type SubModal = 'home' | 'away' | null

export function GamePage({
  gameState, onNextAtBat, onStealBase, onIntentionalWalk, onNextInning, onSkipToEnd,
  onRewindAtBat, onRewindInning, onSave, onSubstitute, onChangePitcher, onNavigate,
}: Props) {
  const [subModal, setSubModal] = useState<SubModal>(null)
  const [showStats, setShowStats] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string>('')
  const [sign, setSign] = useState<GameSign>('none')

  function handleSave() {
    const id = onSave()
    if (id) {
      setSaveMsg('セーブしました')
      setTimeout(() => setSaveMsg(''), 2000)
    }
  }

  return (
    <div className="page game-page">
      <div className="game-topbar">
        <button className="btn btn-ghost" onClick={() => onNavigate('home')}>← ホーム</button>
        <button className="btn btn-ghost" onClick={() => onNavigate('savedGames')}>保存済み試合</button>
      </div>

      <ScoreBoard state={gameState} />
      <GameStatus state={gameState} />

      <div className="game-controls">
        {!gameState.isFinished ? (
          <>
            {/* Sign panel */}
            {(() => {
              const hasRunner1 = !!gameState.runners[1]
              const hasRunner2 = !!gameState.runners[2]
              const canSteal = hasRunner1 || hasRunner2
              return (
                <div className="sign-panel">
                  <span className="sign-label">作戦:</span>
                  {(['none', 'bunt', 'hitAndRun'] as GameSign[]).map(s => (
                    <button key={s}
                      className={`btn btn-sm sign-btn ${sign === s ? 'sign-active' : 'btn-ghost'}`}
                      onClick={() => setSign(s === sign ? 'none' : s)}
                    >
                      {s === 'none' ? '通常' : s === 'bunt' ? 'バント' : 'エンドラン'}
                    </button>
                  ))}
                  {canSteal && (
                    <button className="btn btn-sm btn-ghost sign-btn"
                      onClick={() => { onStealBase(); setSign('none') }}
                      title={`${gameState.runners[1] ? '1塁走者が' : '2塁走者が'}盗塁を試みる`}
                    >盗塁</button>
                  )}
                  <button className="btn btn-sm btn-ghost sign-btn"
                    onClick={() => { onIntentionalWalk(); setSign('none') }}
                    title="打者を敬遠（意図的四球）"
                  >敬遠</button>
                  {sign !== 'none' && (
                    <span className="sign-active-label">
                      ★{sign === 'bunt' ? 'バント' : 'エンドラン'}サイン中
                    </span>
                  )}
                  <div className="ctrl-divider" />
                </div>
              )
            })()}
            <button className="btn btn-primary" onClick={() => { onNextAtBat(sign); setSign('none') }}>次の打席</button>
            <button className="btn btn-secondary" onClick={onNextInning}>次のイニング</button>
            <button className="btn btn-accent" onClick={onSkipToEnd}>試合終了まで</button>
            <div className="ctrl-divider" />
            <button className="btn btn-ghost" onClick={onRewindAtBat}
              disabled={gameState.history.length === 0}>↺ 1打席戻る</button>
            <button className="btn btn-ghost" onClick={onRewindInning}
              disabled={gameState.history.length === 0}>↺ 1イニング戻る</button>
            <div className="ctrl-divider" />
            <button className="btn btn-ghost" onClick={() => setSubModal('away')}>
              {gameState.awayTeam.teamId} 交代
            </button>
            <button className="btn btn-ghost" onClick={() => setSubModal('home')}>
              {gameState.homeTeam.teamId} 交代
            </button>
            <div className="ctrl-divider" />
            <button className="btn btn-secondary" onClick={() => setShowStats(true)}>選手成績</button>
            <div className="ctrl-divider" />
            <button className="btn btn-save" onClick={handleSave}>途中セーブ</button>
            {saveMsg && <span className="save-msg">{saveMsg}</span>}
          </>
        ) : (
          <>
            <span className="game-over-msg">試合終了</span>
            <button className="btn btn-secondary" onClick={() => setShowStats(true)}>選手成績</button>
            <button className="btn btn-primary" onClick={() => onNavigate('home')}>ホームへ</button>
            <button className="btn btn-secondary" onClick={() => onNavigate('savedGames')}>結果一覧</button>
          </>
        )}
      </div>

      <div className="game-main">
        <LineupDisplay
          teamState={gameState.awayTeam}
          pitchCounts={gameState.pitchCounts ?? {}}
          label={`${gameState.awayTeam.teamId}（先攻）`}
        />
        <GameLog
          logs={gameState.logs}
          homeTeamId={gameState.homeTeam.teamId}
          awayTeamId={gameState.awayTeam.teamId}
        />
        <LineupDisplay
          teamState={gameState.homeTeam}
          pitchCounts={gameState.pitchCounts ?? {}}
          label={`${gameState.homeTeam.teamId}（後攻）`}
        />
      </div>

      {showStats && (
        <PlayerStatsModal gameState={gameState} onClose={() => setShowStats(false)} />
      )}

      {subModal && (
        <SubstitutionModal
          teamState={subModal === 'home' ? gameState.homeTeam : gameState.awayTeam}
          pitchCounts={gameState.pitchCounts ?? {}}
          onSubstitute={(outId, inId) => onSubstitute(subModal, outId, inId)}
          onChangePitcher={newId => onChangePitcher(subModal, newId)}
          onClose={() => setSubModal(null)}
        />
      )}
    </div>
  )
}
