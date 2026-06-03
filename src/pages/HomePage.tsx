import type { Team, UserSettings, PageName } from '../types'
import { teams } from '../data/teams'

interface Props {
  settings: UserSettings
  onSelectTeams: (homeId: string, awayId: string) => void
  onNavigate: (page: PageName) => void
  onToggleFavorite: (teamId: string) => void
}

export function HomePage({ settings, onSelectTeams, onNavigate, onToggleFavorite }: Props) {
  const favIds = new Set(settings.favoriteTeamIds)

  const sorted = [...teams].sort((a, b) => {
    const af = favIds.has(a.id) ? 0 : 1
    const bf = favIds.has(b.id) ? 0 : 1
    return af - bf
  })

  const central = sorted.filter(t => t.league === 'central')
  const pacific = sorted.filter(t => t.league === 'pacific')

  function quickStart(home: Team, away: Team) {
    onSelectTeams(home.id, away.id)
    onNavigate('lineup')
  }

  return (
    <div className="page home-page">
      <div className="home-hero">
        <h1>NPB 試合シミュレーター</h1>
        <p>現実の成績データをもとにした試合シミュレーション</p>
      </div>

      {settings.favoriteTeamIds.length > 0 && (
        <section className="home-section">
          <h2>お気に入り球団</h2>
          <div className="team-grid">
            {sorted.filter(t => favIds.has(t.id)).map(t => (
              <TeamCard key={t.id} team={t} isFav={true} onFav={onToggleFavorite}
                onQuickStart={opp => quickStart(t, opp)} teams={teams} />
            ))}
          </div>
        </section>
      )}

      <section className="home-section">
        <h2>セ・リーグ</h2>
        <div className="team-grid">
          {central.map(t => (
            <TeamCard key={t.id} team={t} isFav={favIds.has(t.id)}
              onFav={onToggleFavorite} onQuickStart={opp => quickStart(t, opp)} teams={teams} />
          ))}
        </div>
      </section>

      <section className="home-section">
        <h2>パ・リーグ</h2>
        <div className="team-grid">
          {pacific.map(t => (
            <TeamCard key={t.id} team={t} isFav={favIds.has(t.id)}
              onFav={onToggleFavorite} onQuickStart={opp => quickStart(t, opp)} teams={teams} />
          ))}
        </div>
      </section>

      <div className="home-links">
        <button className="btn btn-secondary" onClick={() => onNavigate('savedGames')}>
          保存済み試合一覧
        </button>
        <button className="btn btn-secondary" onClick={() => onNavigate('settings')}>
          設定
        </button>
      </div>
    </div>
  )
}

interface CardProps {
  team: Team
  isFav: boolean
  onFav: (id: string) => void
  onQuickStart: (opponent: Team) => void
  teams: Team[]
}

function TeamCard({ team, isFav, onFav, onQuickStart, teams }: CardProps) {
  const opponents = teams.filter(t => t.id !== team.id)
  return (
    <div className="team-card" style={{ borderTop: `4px solid ${team.color}` }}>
      <div className="team-card-header">
        <span className="team-short" style={{ color: team.color }}>{team.shortName}</span>
        <button
          className={`btn-fav ${isFav ? 'active' : ''}`}
          onClick={() => onFav(team.id)}
          title={isFav ? 'お気に入り解除' : 'お気に入り追加'}
        >
          {isFav ? '★' : '☆'}
        </button>
      </div>
      <div className="team-name">{team.name}</div>
      <div className="team-card-actions">
        <select
          defaultValue=""
          onChange={e => {
            const opp = teams.find(t => t.id === e.target.value)
            if (opp) onQuickStart(opp)
          }}
        >
          <option value="" disabled>対戦相手を選択</option>
          {opponents.map(t => (
            <option key={t.id} value={t.id}>{t.shortName}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
