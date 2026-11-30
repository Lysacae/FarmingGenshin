import type { Character, Material, Progress, StageCost } from './types'

export const MORA_ID = '202'

export const CATEGORY_ORDER = [
  'gem',
  'specialty',
  'mob',
  'boss',
  'book',
  'weekly',
  'crown',
  'mora',
] as const

export const CATEGORY_LABEL: Record<string, string> = {
  gem: 'Gemmes',
  specialty: 'Fleurs',
  mob: 'Monstres',
  boss: 'Boss',
  book: 'Livres',
  weekly: 'Hebdo',
  crown: 'Couronnes',
  mora: 'Mora',
}

const ELEMENT_COLOR: Record<string, string> = {
  Cryo: '#8ee7ff',
  Électro: '#c9a0ff',
  Pyro: '#ff9678',
  Hydro: '#79c8ff',
  Anemo: '#7eebc8',
  Géo: '#f0c56e',
  Dendro: '#a6e08a',
}

export function elementColor(element: string) {
  return ELEMENT_COLOR[element] ?? '#d7d0ea'
}

export function emptyProgress(character: Character): Progress {
  return {
    ascension: character.ascensions.map(() => false),
    leveled: false,
    talents: character.talents.map(() => 1),
  }
}

export function normalizeProgress(character: Character, progress?: Progress): Progress {
  const blank = emptyProgress(character)
  if (!progress) return blank
  return {
    ascension: blank.ascension.map((_, i) => Boolean(progress.ascension?.[i])),
    leveled: Boolean(progress.leveled),
    talents: blank.talents.map((_, i) => {
      const level = progress.talents?.[i]
      if (typeof level !== 'number' || level < 1) return 1
      return Math.min(10, Math.floor(level))
    }),
  }
}

function addCost(need: Map<string, number>, stage: StageCost) {
  if (stage.mora) need.set(MORA_ID, (need.get(MORA_ID) ?? 0) + stage.mora)
  for (const item of stage.items) {
    need.set(item.id, (need.get(item.id) ?? 0) + item.count)
  }
}

export function characterNeeds(character: Character, progress: Progress) {
  const need = new Map<string, number>()
  character.ascensions.forEach((stage, index) => {
    if (!progress.ascension[index]) addCost(need, stage)
  })
  if (!progress.leveled && character.levelMora) {
    need.set(MORA_ID, (need.get(MORA_ID) ?? 0) + character.levelMora)
  }
  character.talents.forEach((talent, index) => {
    const current = progress.talents[index] ?? 1
    for (const stage of talent.levels) {
      if ((stage.level ?? 0) > current) addCost(need, stage)
    }
  })
  return need
}

export function sumNeeds(maps: Map<string, number>[]) {
  const total = new Map<string, number>()
  for (const map of maps) {
    for (const [id, count] of map) total.set(id, (total.get(id) ?? 0) + count)
  }
  return total
}

export function applyCraft(
  needs: Map<string, number>,
  inventory: Record<string, number>,
  chains: string[][],
) {
  const remaining = new Map<string, number>()
  const used = new Set<string>()

  for (const chain of chains) {
    const have = chain.map((id) => inventory[id] ?? 0)
    const need = chain.map((id) => needs.get(id) ?? 0)
    for (let tier = 0; tier < chain.length - 1; tier += 1) {
      const surplus = Math.max(0, have[tier] - need[tier])
      const crafted = Math.floor(surplus / 3)
      have[tier] -= crafted * 3
      have[tier + 1] += crafted
    }
    chain.forEach((id, tier) => {
      used.add(id)
      const left = Math.max(0, need[tier] - have[tier])
      if (left > 0) remaining.set(id, left)
    })
  }

  for (const [id, count] of needs) {
    if (used.has(id)) continue
    const left = Math.max(0, count - (inventory[id] ?? 0))
    if (left > 0) remaining.set(id, left)
  }

  return remaining
}

export function completedIds(needs: Map<string, number>, remaining: Map<string, number>) {
  const done: string[] = []
  for (const [id, count] of needs) {
    if (count > 0 && !remaining.has(id)) done.push(id)
  }
  return done
}

export function sortMaterials(ids: string[], materials: Record<string, Material>) {
  return [...ids].sort((a, b) => {
    const left = materials[a]
    const right = materials[b]
    const ca = CATEGORY_ORDER.indexOf((left?.category ?? 'mora') as (typeof CATEGORY_ORDER)[number])
    const cb = CATEGORY_ORDER.indexOf((right?.category ?? 'mora') as (typeof CATEGORY_ORDER)[number])
    if (ca !== cb) return ca - cb
    const chain = (left?.chain ?? '').localeCompare(right?.chain ?? '')
    if (chain !== 0) return chain
    return (left?.tier ?? 0) - (right?.tier ?? 0)
  })
}

export function fmt(value: number) {
  return new Intl.NumberFormat('fr-FR').format(value)
}

export function asset(src: string) {
  if (!src) return ''
  if (src.startsWith('http') || src.startsWith('data:')) return src
  const base = import.meta.env.BASE_URL
  return `${base}${src.replace(/^\//, '')}`
}
