import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Board } from '../components/Board'
import { PinIcon, StarIcon } from '../components/Icons'
import { Portrait, Stars } from '../components/Portrait'
import { characterNeeds, elementColor, normalizeProgress, sumNeeds } from '../craft'
import { useGame, useSave } from '../store'

export function Home() {
  const { characters } = useGame()
  const { save, togglePin, toggleFeatured, pin } = useSave()
  const [pulse, setPulse] = useState(0)
  const byId = useMemo(() => new Map(characters.map((character) => [character.id, character])), [characters])
  const featured = save.featured.map((id) => byId.get(id)).filter((character) => character != null)
  const pinned = save.pins.map((id) => byId.get(id)).filter((character) => character != null)
  const needs = useMemo(
    () =>
      sumNeeds(
        pinned.map((character) =>
          characterNeeds(character, normalizeProgress(character, save.progress[character.id])),
        ),
      ),
    [pinned, save.progress],
  )

  return (
    <>
      <section className="split">
        {featured.map((character) => (
          <article
            className="panel"
            key={character.id}
            style={{ '--accent': elementColor(character.element) } as CSSProperties}
          >
            <Link to={`/c/${character.id}`} className="panel-hit">
              <Portrait character={character} />
              <div className="panel-shade" />
              <div className="panel-meta">
                <h2>{character.name}</h2>
                <p>
                  <span>{character.element}</span>
                  <span>{character.weapon}</span>
                  <Stars count={character.rank} />
                </p>
              </div>
            </Link>
            <div className="panel-actions">
              <button
                className={save.pins.includes(character.id) ? 'on' : ''}
                aria-label="Épingler"
                onClick={() => togglePin(character.id)}
              >
                <PinIcon filled={save.pins.includes(character.id)} />
              </button>
              <button className="on" aria-label="En avant" onClick={() => toggleFeatured(character.id)}>
                <StarIcon filled />
              </button>
            </div>
          </article>
        ))}
      </section>
      {pinned.length > 0 ? (
        <div className="pin-row">
          {pinned.map((character) => (
            <Link key={character.id} to={`/c/${character.id}`} title={character.name}>
              <Portrait character={character} />
            </Link>
          ))}
        </div>
      ) : null}
      <div className="toolbar">
        <button
          className="apply"
          onClick={() => {
            featured.forEach((character) => pin(character.id))
            setPulse((value) => value + 1)
          }}
        >
          Appliquer l'inventaire
        </button>
      </div>
      <Board needs={needs} pulse={pulse} />
    </>
  )
}
