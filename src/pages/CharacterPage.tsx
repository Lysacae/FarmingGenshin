import { useMemo, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Board } from '../components/Board'
import { PinIcon, StarIcon } from '../components/Icons'
import { Portrait, Stars } from '../components/Portrait'
import { characterNeeds, elementColor, normalizeProgress } from '../craft'
import { useGame, useSave } from '../store'
import type { Progress } from '../types'

const CAPS = [20, 40, 50, 60, 70, 80]

export function CharacterPage() {
  const { id } = useParams()
  const { characters } = useGame()
  const { save, togglePin, toggleFeatured, pin, setProgress } = useSave()
  const [pulse, setPulse] = useState(0)
  const character = characters.find((entry) => entry.id === id)

  const progress = useMemo(
    () => (character ? normalizeProgress(character, save.progress[character.id]) : null),
    [character, save.progress],
  )
  const needs = useMemo(
    () => (character && progress ? characterNeeds(character, progress) : new Map()),
    [character, progress],
  )

  if (!character || !progress) {
    return (
      <Link to="/personnages" className="back">
        Personnages
      </Link>
    )
  }

  function update(next: Progress) {
    setProgress(character!.id, next)
  }

  return (
    <article className="sheet" style={{ '--accent': elementColor(character.element) } as CSSProperties}>
      <header className="sheet-hero">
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
        <div className="panel-actions">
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
      </header>
      <div className="toolbar">
        <button
          className="apply"
          onClick={() => {
            pin(character.id)
            setPulse((value) => value + 1)
          }}
        >
          Appliquer l'inventaire
        </button>
      </div>
      <section className="evolution">
        <div className="checks">
          {character.ascensions.map((_, index) => (
            <button
              key={index}
              className={progress.ascension[index] ? 'check on' : 'check'}
              onClick={() => {
                const ascension = progress.ascension.map((done, place) =>
                  place === index ? !done : done,
                )
                update({ ...progress, ascension })
              }}
            >
              {character.ascensions.length === CAPS.length ? CAPS[index] : index + 1}
            </button>
          ))}
          <button
            className={progress.leveled ? 'check on' : 'check'}
            onClick={() => update({ ...progress, leveled: !progress.leveled })}
          >
            90
          </button>
        </div>
        {character.talents.map((talent, index) => (
          <div className="talent" key={`${talent.name}-${index}`}>
            <span>{talent.name}</span>
            <div className="pips">
              {Array.from({ length: 10 }, (_, level) => {
                const value = level + 1
                return (
                  <button
                    key={value}
                    className={value <= progress.talents[index] ? 'pip on' : 'pip'}
                    onClick={() => {
                      const talents = progress.talents.map((current, place) =>
                        place === index ? value : current,
                      )
                      update({ ...progress, talents })
                    }}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </section>
      <Board needs={needs} pulse={pulse} />
    </article>
  )
}
