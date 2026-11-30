import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Portrait, Stars } from '../components/Portrait'
import { elementColor } from '../craft'
import { useGame, useSave } from '../store'
import type { Banner, Character } from '../types'

export function BannersPage() {
  const { banners, characters } = useGame()
  const { pin } = useSave()
  const byId = new Map(characters.map((character) => [character.id, character]))
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => tick((value) => value + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const ordered = [...banners].sort((a, b) => rank(a) - rank(b) || Date.parse(a.start) - Date.parse(b.start))

  return (
    <div className="banner-grid">
      {ordered.map((banner) => {
        const lead = byId.get(banner.featured[0] ?? '')
        const status = stateOf(banner)
        return (
          <article
            className={`banner ${status}`}
            key={banner.id}
            style={{ '--accent': elementColor(lead?.element ?? '') } as CSSProperties}
          >
            {lead ? <Portrait character={lead} /> : null}
            <div className="panel-shade" />
            <div className="banner-copy">
              <em>{status === 'running' ? 'En cours' : status === 'upcoming' ? 'À venir' : 'Terminé'}</em>
              <h2>{lead?.name ?? banner.title}</h2>
              <p>{clock(banner, status)}</p>
              <div className="rate">
                {banner.featured.map((id) => (
                  <Face key={id} character={byId.get(id)} />
                ))}
                {banner.rateUp.map((id) => (
                  <Face key={id} character={byId.get(id)} />
                ))}
              </div>
            </div>
            {lead ? (
              <Link
                className="apply slim"
                to={`/c/${lead.id}`}
                onClick={() => pin(lead.id)}
              >
                Épingler
              </Link>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

function Face({ character }: { character: Character | undefined }) {
  if (!character) return null
  return (
    <Link to={`/c/${character.id}`} title={character.name}>
      <Portrait character={character} />
      <Stars count={character.rank} />
    </Link>
  )
}

function stateOf(banner: Banner) {
  const now = Date.now()
  const start = Date.parse(banner.start)
  const end = banner.end ? Date.parse(banner.end) : null
  if (start > now) return 'upcoming'
  if (end != null && end < now) return 'ended'
  return 'running'
}

function rank(banner: Banner) {
  const status = stateOf(banner)
  if (status === 'running') return 0
  if (status === 'upcoming') return 1
  return 2
}

function clock(banner: Banner, status: string) {
  const target = status === 'upcoming' ? Date.parse(banner.start) : banner.end ? Date.parse(banner.end) : NaN
  if (!Number.isFinite(target)) return ''
  const diff = target - Date.now()
  if (diff <= 0) return ''
  const days = Math.floor(diff / 86_400_000)
  const hours = Math.floor((diff % 86_400_000) / 3_600_000)
  return days > 0 ? `${days}j ${hours}h` : `${hours}h`
}
