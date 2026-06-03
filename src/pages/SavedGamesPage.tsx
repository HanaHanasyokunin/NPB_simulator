import { useState } from 'react'
import type { PageName } from '../types'
import { listResults, deleteResult } from '../repository/gameResultRepository'
import { teamMap } from '../data/teams'

interface Props {
  onNavigate: (page: PageName) => void
  favoriteTeamIds: string[]
}

export function SavedGamesPage({ onNavigate, favoriteTeamIds }: Props) {
  const [games, setGames] = useState(() => listResults())
  const [filterFav, setFilterFav] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const favSet = new Set(favoriteTeamIds)
  const visible = filterFav
    ? games.filter(g => favSet.has(g.homeTeamId) || favSet.has(g.awayTeamId))
    : games

  function handleDelete(id: string) {
    deleteResult(id)
    setGames(listResults())
    setConfirmId(null)
  }

  return (
    <div className="page saved-games-page">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => onNavigate('home')}>← ホーム</button>
        <h2>保存済み試合</h2>
      </div>

      <div className="sg-filters">
        {favoriteTeamIds.length > 0 && (
          <button
            className={`btn btn-sm ${filterFav ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterFav(v => !v)}
          >
            お気に入り球団のみ
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="muted center">保存済み試合はありません</p>
      ) : (
        <div className="sg-list">
          {visible.map(game => {
            const home = teamMap.get(game.homeTeamId)
            const away = teamMap.get(game.awayTeamId)
            const date = new Date(game.date).toLocaleString('ja-JP')
            return (
              <div key={game.id} className="sg-item">
                <div className="sg-score">
                  <span style={{ color: away?.color }}>{away?.shortName}</span>
                  <span className="sg-num">{game.score.away}</span>
                  <span className="sg-vs">-</span>
                  <span className="sg-num">{game.score.home}</span>
                  <span style={{ color: home?.color }}>{home?.shortName}</span>
                </div>
                <div className="sg-meta">
                  <span className="sg-date">{date}</span>
                  {game.winner && (
                    <span className="sg-winner">
                      {game.winner === 'home' ? home?.shortName :
                       game.winner === 'away' ? away?.shortName : '引分'} 勝利
                    </span>
                  )}
                </div>
                <div className="sg-actions">
                  {confirmId === game.id ? (
                    <>
                      <span className="muted">削除しますか？</span>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(game.id)}>削除</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>キャンセル</button>
                    </>
                  ) : (
                    <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(game.id)}>削除</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
