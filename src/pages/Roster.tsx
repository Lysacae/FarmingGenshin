import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { PinIcon, StarIcon } from '../components/Icons'
import { Portrait, Stars } from '../components/Portrait'
import { elementColor } from '../craft'
import { useGame, useSave } from '../store'

export function Roster() {
  const { characters } = useGame()
  const { save, togglePin, toggleFeatured } = useSave()
  const [query, setQuery] = useState('')
  const [element, setElement] = useState('')
  const elements = useMemo(
    () => [...new Set(characters.map((character) => character.element).filter(Boolean))],
    [characters],
  )
  const shown = characters.filter((character) => {
    const named = character.name.toLowerCase().includes(query.trim().toLowerCase())
    return named && (!element || character.element === element)
  })

  return (
    <>
      <div className="filters">
        <input
          className="search"
          value={query}
          placeholder="Nom"
          aria-label="Nom"
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="chips">
          <button className={element === '' ? 'on' : ''} onClick={() => setElement('')}>
            Tous
          </button>
          {elements.map((name) => (
            <button
              key={name}
              className={element === name ? 'on' : ''}
              style={{ '--accent': elementColor(name) } as CSSProperties}
              onClick={() => setElement(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="roster">
        {shown.map((character) => (
          <article
            className="card"
            key={character.id}
            style={{ '--accent': elementColor(character.element) } as CSSProperties}
          >
            <Link to={`/c/${character.id}`}>
              <Portrait character={character} />
              <div className="card-shade" />
              <div className="card-meta">
                <strong>{character.name}</strong>
                <span>
                  {character.element} · {character.weapon}
                </span>
                <Stars count={character.rank} />
              </div>
            </Link>
            <div className="card-actions">
              <button
                className={save.pins.includes(character.id) ? 'on' : ''}
                aria-label="Épingler"
                onClick={() => togglePin(character.id)}
              >
                <PinIcon filled={save.pins.includes(character.id)} />
              </button>
              <button
                className={save.featured.includes(character.id) ? 'on' : ''}
                aria-label="En avant"
                onClick={() => toggleFeatured(character.id)}
              >
                <StarIcon filled={save.featured.includes(character.id)} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
