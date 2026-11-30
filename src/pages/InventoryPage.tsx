import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORY_LABEL, CATEGORY_ORDER, asset } from '../craft'
import { useGame, useSave } from '../store'
import type { Category } from '../types'

export function InventoryPage() {
  const { materials, characters } = useGame()
  const { save, setOwned, pin } = useSave()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [target, setTarget] = useState(save.featured[0] ?? save.pins[0] ?? characters[0]?.id ?? '')
  const items = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return Object.values(materials)
      .filter((item) => (needle ? item.name.toLowerCase().includes(needle) : !category || item.category === category))
      .filter((item) => (needle ? !category || item.category === category : true))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  }, [materials, query, category])

  return (
    <>
      <div className="filters">
        <input
          className="search"
          value={query}
          placeholder="Matériau"
          aria-label="Matériau"
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="chips">
          {CATEGORY_ORDER.map((name) => (
            <button key={name} className={category === name ? 'on' : ''} onClick={() => setCategory(category === name ? '' : name)}>
              {CATEGORY_LABEL[name]}
            </button>
          ))}
        </div>
      </div>
      <div className="toolbar">
        <select aria-label="Personnage" value={target} onChange={(event) => setTarget(event.target.value)}>
          {characters.map((character) => (
            <option key={character.id} value={character.id}>
              {character.name}
            </option>
          ))}
        </select>
        <button
          className="apply"
          onClick={() => {
            if (!target) return
            pin(target)
            navigate(`/c/${target}`)
          }}
        >
          Appliquer l'inventaire
        </button>
      </div>
      <div className="inventory">
        {items.map((item) => (
          <label className="inv-row" key={item.id}>
            <img src={asset(item.icon)} alt="" />
            <span>{item.name}</span>
            <input
              inputMode="numeric"
              value={save.inventory[item.id] ? String(save.inventory[item.id]) : ''}
              placeholder="0"
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, '')
                setOwned(item.id, digits ? Number(digits) : 0)
              }}
            />
          </label>
        ))}
      </div>
    </>
  )
}
