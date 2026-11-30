import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  applyCraft,
  asset,
  completedIds,
  fmt,
  sortMaterials,
} from '../craft'
import { useGame, useSave } from '../store'

export function Board({ needs, pulse }: { needs: Map<string, number>; pulse: number }) {
  const { materials, chains } = useGame()
  const { save, setOwned } = useSave()
  const chainList = useMemo(() => Object.values(chains), [chains])
  const remaining = useMemo(
    () => applyCraft(needs, save.inventory, chainList),
    [needs, save.inventory, chainList],
  )
  const active = useMemo(
    () => sortMaterials([...remaining.keys()], materials),
    [remaining, materials],
  )
  const ghosts = useLeaving(active)
  const done = completedIds(needs, remaining).filter((id) => !ghosts.includes(id))
  const shown = sortMaterials([...new Set([...active, ...ghosts])], materials)
  const groups = new Map<string, string[]>()
  for (const id of shown) {
    const category = materials[id]?.category ?? 'mora'
    const list = groups.get(category) ?? []
    list.push(id)
    groups.set(category, list)
  }

  if (needs.size === 0) return null

  return (
    <div className="board" key={pulse}>
      {remaining.size === 0 && ghosts.length === 0 ? <div className="clear">✓</div> : null}
      {CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => (
        <section className="group" key={category}>
          <h3>{CATEGORY_LABEL[category]}</h3>
          <div className="grid">
            {groups.get(category)!.map((id, index) => (
              <Tile
                key={id}
                id={id}
                remaining={remaining.get(id) ?? 0}
                owned={save.inventory[id] ?? 0}
                out={ghosts.includes(id)}
                delay={index * 28}
                onOwned={(count) => setOwned(id, count)}
              />
            ))}
          </div>
        </section>
      ))}
      {done.length > 0 ? (
        <details className="done">
          <summary>{done.length}</summary>
          <div className="grid">
            {sortMaterials(done, materials).map((id) => (
              <Tile
                key={id}
                id={id}
                remaining={0}
                owned={save.inventory[id] ?? 0}
                out={false}
                delay={0}
                onOwned={(count) => setOwned(id, count)}
              />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}

function Tile({
  id,
  remaining,
  owned,
  out,
  delay,
  onOwned,
}: {
  id: string
  remaining: number
  owned: number
  out: boolean
  delay: number
  onOwned: (count: number) => void
}) {
  const { materials } = useGame()
  const material = materials[id]
  return (
    <article
      className={`tile ${material?.category ?? ''} ${out ? 'out' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <img src={asset(material?.icon ?? '')} alt="" />
      <strong>{fmt(remaining)}</strong>
      <input
        aria-label={material?.name ?? id}
        inputMode="numeric"
        value={owned ? String(owned) : ''}
        placeholder="0"
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '')
          onOwned(digits ? Number(digits) : 0)
        }}
      />
      <em>{material?.name ?? id}</em>
    </article>
  )
}

function useLeaving(ids: string[]) {
  const key = ids.join('|')
  const previous = useRef<string[] | null>(null)
  const [ghosts, setGhosts] = useState<string[]>([])

  useEffect(() => {
    const prior = previous.current
    previous.current = ids
    if (!prior) return
    const current = new Set(ids)
    const gone = prior.filter((id) => !current.has(id))
    if (!gone.length) {
      setGhosts((old) => old.filter((id) => !current.has(id)))
      return
    }
    setGhosts((old) => [...new Set([...old.filter((id) => !current.has(id)), ...gone])])
    const timer = window.setTimeout(() => {
      setGhosts((old) => old.filter((id) => !gone.includes(id)))
    }, 560)
    return () => window.clearTimeout(timer)
  }, [key])

  return ghosts
}
