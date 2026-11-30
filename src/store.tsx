import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { GameData, Progress, Save } from './types'

const KEY = 'farm-teyvat-v1'
const HOME = ['beta-anastasya', 'beta-danica']

const DataContext = createContext<GameData | null>(null)
const SaveContext = createContext<SaveApi | null>(null)

type SaveApi = {
  save: Save
  setOwned: (id: string, count: number) => void
  togglePin: (id: string) => void
  pin: (id: string) => void
  toggleFeatured: (id: string) => void
  setProgress: (id: string, progress: Progress) => void
  replace: (save: Save) => void
}

function fresh(): Save {
  return { inventory: {}, pins: [...HOME], featured: [...HOME], progress: {} }
}

function cleanNumbers(value: unknown) {
  const inventory: Record<string, number> = {}
  if (!value || typeof value !== 'object') return inventory
  for (const [id, count] of Object.entries(value)) {
    const number = typeof count === 'number' ? count : Number(count)
    if (Number.isFinite(number) && number > 0) inventory[id] = Math.floor(number)
  }
  return inventory
}

export function sanitizeSave(value: unknown): Save | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<Save>
  if (!raw.inventory || typeof raw.inventory !== 'object') return null
  return {
    inventory: cleanNumbers(raw.inventory),
    pins: Array.isArray(raw.pins) ? raw.pins.map(String) : [],
    featured: Array.isArray(raw.featured) ? raw.featured.map(String).slice(0, 2) : [],
    progress: raw.progress && typeof raw.progress === 'object' ? raw.progress : {},
  }
}

function loadSave(): Save {
  try {
    const parsed = sanitizeSave(JSON.parse(localStorage.getItem(KEY) ?? ''))
    return parsed ?? fresh()
  } catch {
    return fresh()
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<GameData | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}data/game.json`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json()
      })
      .then((json: GameData) => {
        if (alive) setData(json)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [])

  if (!data) {
    return (
      <div className="boot">
        <i />
        {failed ? <p>Données indisponibles</p> : null}
      </div>
    )
  }

  return <DataContext.Provider value={data}>{children}</DataContext.Provider>
}

export function useGame() {
  const data = useContext(DataContext)
  if (!data) throw new Error('données absentes')
  return data
}

export function SaveProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<Save>(loadSave)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(save))
  }, [save])

  const api = useMemo<SaveApi>(
    () => ({
      save,
      setOwned: (id, count) =>
        setSave((current) => {
          const inventory = { ...current.inventory }
          if (count <= 0) delete inventory[id]
          else inventory[id] = count
          return { ...current, inventory }
        }),
      togglePin: (id) =>
        setSave((current) => ({
          ...current,
          pins: current.pins.includes(id)
            ? current.pins.filter((pin) => pin !== id)
            : [...current.pins, id],
        })),
      pin: (id) =>
        setSave((current) =>
          current.pins.includes(id) ? current : { ...current, pins: [...current.pins, id] },
        ),
      toggleFeatured: (id) =>
        setSave((current) => {
          if (current.featured.includes(id)) {
            return { ...current, featured: current.featured.filter((item) => item !== id) }
          }
          const featured = [...current.featured, id].slice(-2)
          const pins = current.pins.includes(id) ? current.pins : [...current.pins, id]
          return { ...current, featured, pins }
        }),
      setProgress: (id, progress) =>
        setSave((current) => ({
          ...current,
          progress: { ...current.progress, [id]: progress },
        })),
      replace: (next) => setSave(next),
    }),
    [save],
  )

  return <SaveContext.Provider value={api}>{children}</SaveContext.Provider>
}

export function useSave() {
  const api = useContext(SaveContext)
  if (!api) throw new Error('sauvegarde absente')
  return api
}
