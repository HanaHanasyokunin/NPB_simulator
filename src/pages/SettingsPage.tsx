import type { PageName, UserSettings } from '../types'
import { teams } from '../data/teams'

interface Props {
  settings: UserSettings
  onNavigate: (page: PageName) => void
  onToggleFavorite: (teamId: string) => void
}

export function SettingsPage({ settings, onNavigate, onToggleFavorite }: Props) {
  const favSet = new Set(settings.favoriteTeamIds)
  const central = teams.filter(t => t.league === 'central')
  const pacific = teams.filter(t => t.league === 'pacific')

  return (
    <div className="page settings-page">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => onNavigate('home')}>← ホーム</button>
        <h2>設定</h2>
      </div>

      <section className="settings-section">
        <h3>お気に入り球団</h3>
        <p className="muted">複数の球団をお気に入りに設定できます。</p>

        <div className="settings-league">
          <h4>セ・リーグ</h4>
          <div className="team-toggles">
            {central.map(t => (
              <button
                key={t.id}
                className={`team-toggle ${favSet.has(t.id) ? 'active' : ''}`}
                style={{ '--team-color': t.color } as React.CSSProperties}
                onClick={() => onToggleFavorite(t.id)}
              >
                {favSet.has(t.id) ? '★' : '☆'} {t.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-league">
          <h4>パ・リーグ</h4>
          <div className="team-toggles">
            {pacific.map(t => (
              <button
                key={t.id}
                className={`team-toggle ${favSet.has(t.id) ? 'active' : ''}`}
                style={{ '--team-color': t.color } as React.CSSProperties}
                onClick={() => onToggleFavorite(t.id)}
              >
                {favSet.has(t.id) ? '★' : '☆'} {t.shortName}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
