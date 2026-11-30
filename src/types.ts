export type Category =
  | 'specialty'
  | 'gem'
  | 'book'
  | 'mob'
  | 'boss'
  | 'weekly'
  | 'crown'
  | 'mora'

export type Material = {
  id: string
  name: string
  icon: string
  rank: number
  category: Category
  chain: string | null
  tier: number
}

export type ItemCost = {
  id: string
  count: number
}

export type StageCost = {
  level?: number
  mora: number
  items: ItemCost[]
}

export type Talent = {
  name: string
  icon: string
  levels: StageCost[]
}

export type Character = {
  id: string
  name: string
  element: string
  weapon: string
  rank: number
  icon: string
  portrait: string
  ascensions: StageCost[]
  levelMora: number
  talents: Talent[]
}

export type Banner = {
  id: string
  title: string
  start: string
  end: string | null
  featured: string[]
  rateUp: string[]
}

export type GameData = {
  characters: Character[]
  materials: Record<string, Material>
  chains: Record<string, string[]>
  banners: Banner[]
  updated: string
}

export type Progress = {
  ascension: boolean[]
  leveled: boolean
  talents: number[]
}

export type Save = {
  inventory: Record<string, number>
  pins: string[]
  featured: string[]
  progress: Record<string, Progress>
}
