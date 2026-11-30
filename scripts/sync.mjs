import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public', 'data')
const LANGS = ['fr', 'en']
const ICON = (name) => `https://gi.yatta.moe/assets/UI/${name}.png`
const LEVEL_MORA = 1_672_530
const CROWN_ID = '104319'
const MORA_ID = '202'

const ELEMENTS = {
  Ice: 'Cryo',
  Electric: 'Électro',
  Wind: 'Anemo',
  Rock: 'Géo',
  Fire: 'Pyro',
  Water: 'Hydro',
  Grass: 'Dendro',
}

const WEAPONS = {
  WEAPON_SWORD_ONE_HAND: 'Épée',
  WEAPON_CLAYMORE: 'Claymore',
  WEAPON_BOW: 'Arc',
  WEAPON_POLE: 'Lance',
  WEAPON_CATALYST: 'Catalyseur',
}

const ASCENSION_CURVE = [
  { mora: 20000, gem: [1, 0, 0, 0], specialty: 3, mob: [3, 0, 0], boss: 0 },
  { mora: 40000, gem: [0, 3, 0, 0], specialty: 10, mob: [15, 0, 0], boss: 2 },
  { mora: 60000, gem: [0, 6, 0, 0], specialty: 20, mob: [0, 12, 0], boss: 4 },
  { mora: 80000, gem: [0, 0, 3, 0], specialty: 30, mob: [0, 18, 0], boss: 8 },
  { mora: 100000, gem: [0, 0, 6, 0], specialty: 45, mob: [0, 0, 12], boss: 12 },
  { mora: 120000, gem: [0, 0, 0, 6], specialty: 60, mob: [0, 0, 24], boss: 20 },
]

const TALENT_CURVE = [
  { level: 2, mora: 12500, book: [3, 0, 0], mob: [6, 0, 0], weekly: 0, crown: 0 },
  { level: 3, mora: 17500, book: [0, 2, 0], mob: [0, 3, 0], weekly: 0, crown: 0 },
  { level: 4, mora: 25000, book: [0, 4, 0], mob: [0, 4, 0], weekly: 0, crown: 0 },
  { level: 5, mora: 30000, book: [0, 6, 0], mob: [0, 6, 0], weekly: 0, crown: 0 },
  { level: 6, mora: 37500, book: [0, 9, 0], mob: [0, 9, 0], weekly: 0, crown: 0 },
  { level: 7, mora: 120000, book: [0, 0, 4], mob: [0, 0, 4], weekly: 1, crown: 0 },
  { level: 8, mora: 260000, book: [0, 0, 6], mob: [0, 0, 6], weekly: 1, crown: 0 },
  { level: 9, mora: 450000, book: [0, 0, 12], mob: [0, 0, 9], weekly: 2, crown: 0 },
  { level: 10, mora: 700000, book: [0, 0, 16], mob: [0, 0, 12], weekly: 2, crown: 1 },
]

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms))
}

async function getJson(url) {
  let last = 'échec'
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.status === 429) {
        await sleep(1200 * (attempt + 1))
        continue
      }
      if (!response.ok) throw new Error(String(response.status))
      return await response.json()
    } catch (error) {
      last = error instanceof Error ? error.message : String(error)
      await sleep(350 * (attempt + 1))
    }
  }
  throw new Error(`${url} ${last}`)
}

async function pool(items, limit, task) {
  const results = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await task(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

function costFrom(costItems, coinCost) {
  const items = []
  let mora = coinCost || 0
  for (const [id, count] of Object.entries(costItems ?? {})) {
    if (id === MORA_ID) {
      mora += count
      continue
    }
    items.push({ id: String(id), count })
  }
  return { mora, items }
}

function portraitOf(icon) {
  if (!icon) return ''
  return ICON(icon.replace('UI_AvatarIcon_', 'UI_Gacha_AvatarImg_'))
}

function mapCharacter(entry, detail) {
  const data = detail.data
  const element = ELEMENTS[data.element] ?? ''
  let name = data.name
  if (String(entry.id).startsWith('10000005-')) {
    name = element ? `Voyageur ${element}` : 'Voyageur'
  }
  const ascensions = (data.upgrade?.promote ?? [])
    .filter((row) => row.costItems || row.coinCost)
    .map((row) => costFrom(row.costItems, row.coinCost))
  const talents = []
  for (const talent of Object.values(data.talent ?? {})) {
    const levels = Object.values(talent.promote ?? {})
      .filter((row) => row.costItems || row.coinCost)
      .sort((a, b) => a.level - b.level)
      .map((row) => ({ level: row.level, ...costFrom(row.costItems, row.coinCost) }))
    if (!levels.length) continue
    talents.push({
      name: talent.name,
      icon: talent.icon ? ICON(talent.icon) : '',
      levels,
    })
  }
  if (!ascensions.length && !talents.length) return null
  return {
    id: String(entry.id),
    name,
    element,
    weapon: WEAPONS[data.weaponType] ?? '',
    rank: data.rank,
    icon: data.icon ? ICON(data.icon) : '',
    portrait: data.icon ? portraitOf(data.icon) : '',
    ascensions,
    levelMora: data.rank >= 4 ? LEVEL_MORA : 0,
    talents,
  }
}

function categoryOf(item) {
  const type = item.type ?? ''
  if (String(item.id) === MORA_ID || item.name === 'Mora') return 'mora'
  if (String(item.id) === CROWN_ID) return 'crown'
  if (type.startsWith('localSpecialty')) return 'specialty'
  if (type === 'characterAscensionMaterial') return 'gem'
  if (type === 'characterTalentMaterial') return item.rank >= 5 ? 'crown' : 'book'
  if (type === 'characterandWeaponEnhancementMaterial') return 'mob'
  if (type === 'characterLevelUpMaterial' && item.rank >= 5) return 'weekly'
  if (type === 'characterLevelUpMaterial') return 'boss'
  return null
}

function groupConsecutive(items) {
  const sorted = [...items].sort((a, b) => Number(a.id) - Number(b.id))
  const groups = []
  let current = []
  for (const item of sorted) {
    const previous = current.at(-1)
    if (!previous || (Number(item.id) === Number(previous.id) + 1 && item.rank > previous.rank)) {
      current.push(item)
    } else {
      groups.push(current)
      current = [item]
    }
  }
  if (current.length) groups.push(current)
  return groups
}

function buildMaterials(list) {
  const materials = {}
  const buckets = { gem: [], book: [], mob: [] }
  for (const item of Object.values(list)) {
    const category = categoryOf(item)
    if (!category) continue
    const record = {
      id: String(item.id),
      name: item.name,
      icon: item.icon ? ICON(item.icon) : '',
      rank: item.rank ?? 1,
      category,
      chain: null,
      tier: 0,
    }
    materials[record.id] = record
    if (buckets[category]) buckets[category].push(record)
  }
  if (!materials[MORA_ID]) {
    materials[MORA_ID] = {
      id: MORA_ID,
      name: 'Mora',
      icon: ICON('UI_ItemIcon_202'),
      rank: 3,
      category: 'mora',
      chain: null,
      tier: 0,
    }
  }
  const chains = {}
  for (const [category, items] of Object.entries(buckets)) {
    groupConsecutive(items)
      .filter((group) => group.length >= 2)
      .forEach((group) => {
        const id = `${category}-${group[0].id}`
        chains[id] = group.map((item) => item.id)
        group.forEach((item, tier) => {
          materials[item.id].chain = id
          materials[item.id].tier = tier
        })
      })
  }
  return { materials, chains }
}

function stage(mora, pairs) {
  return {
    mora,
    items: pairs.filter((pair) => pair[1] > 0).map(([id, count]) => ({ id, count })),
  }
}

function buildBeta(spec, materials) {
  const talentNames = ['Normal', 'Compétence', 'Ultime']
  return spec.characters.map((sheet) => {
    const ascensions = ASCENSION_CURVE.map((row) => {
      const pairs = []
      row.gem.forEach((count, index) => pairs.push([sheet.gem[index], count]))
      pairs.push([sheet.specialty, row.specialty])
      row.mob.forEach((count, index) => pairs.push([sheet.mob[index], count]))
      pairs.push([sheet.boss, row.boss])
      return stage(row.mora, pairs)
    })
    const levels = TALENT_CURVE.map((row) => {
      const pairs = []
      row.book.forEach((count, index) => pairs.push([sheet.books[index], count]))
      row.mob.forEach((count, index) => pairs.push([sheet.mob[index], count]))
      pairs.push([sheet.weekly, row.weekly])
      pairs.push([CROWN_ID, row.crown])
      return { level: row.level, ...stage(row.mora, pairs) }
    })
    const character = {
      id: sheet.id,
      name: sheet.name,
      element: sheet.element,
      weapon: sheet.weapon,
      rank: sheet.rank,
      icon: sheet.icon,
      portrait: sheet.portrait,
      ascensions,
      levelMora: LEVEL_MORA,
      talents: talentNames.map((name) => ({ name, icon: '', levels })),
    }
    assertSheet(character, sheet, materials)
    return character
  })
}

function assertSheet(character, sheet) {
  const totals = {}
  const add = (id, count) => {
    totals[id] = (totals[id] ?? 0) + count
  }
  for (const row of character.ascensions) {
    add(MORA_ID, row.mora)
    for (const item of row.items) add(item.id, item.count)
  }
  add(MORA_ID, character.levelMora)
  for (const talent of character.talents) {
    for (const row of talent.levels) {
      add(MORA_ID, row.mora)
      for (const item of row.items) add(item.id, item.count)
    }
  }
  const expected = {
    [sheet.gem[0]]: 1,
    [sheet.gem[1]]: 9,
    [sheet.gem[2]]: 9,
    [sheet.gem[3]]: 6,
    [sheet.specialty]: 168,
    [sheet.boss]: 46,
    [sheet.mob[0]]: 36,
    [sheet.mob[1]]: 96,
    [sheet.mob[2]]: 129,
    [sheet.books[0]]: 9,
    [sheet.books[1]]: 63,
    [sheet.books[2]]: 114,
    [sheet.weekly]: 18,
    [CROWN_ID]: 3,
    [MORA_ID]: 7_050_030,
  }
  for (const [id, count] of Object.entries(expected)) {
    if (totals[id] !== count) {
      throw new Error(`${character.name} ${id}: ${totals[id]} au lieu de ${count}`)
    }
  }
}

async function loadApi() {
  let last
  for (const lang of LANGS) {
    try {
      const base = `https://gi.yatta.moe/api/v2/${lang}`
      const [avatars, materials] = await Promise.all([
        getJson(`${base}/avatar`),
        getJson(`${base}/material`),
      ])
      return { lang, base, avatars: avatars.data.items, materials: materials.data.items }
    } catch (error) {
      last = error
      console.warn(`langue ${lang} indisponible`)
    }
  }
  throw last
}

async function fetchCharacters(base, entries) {
  const chosen = entries.filter((entry) => !String(entry.id).startsWith('10000007-'))
  const details = await pool(chosen, 8, async (entry) => {
    try {
      const detail = await getJson(`${base}/avatar/${entry.id}`)
      return mapCharacter(entry, detail)
    } catch (error) {
      console.warn(`personnage ignoré ${entry.id}: ${error.message}`)
      return null
    }
  })
  return details.filter(Boolean)
}

function seedBanners() {
  return [
    {
      id: '7.2-linnea',
      title: 'Ya-hoho! Compendium',
      start: '2026-11-24T18:00:00+01:00',
      end: '2026-12-15T14:59:00+01:00',
      featured: ['10000130'],
      rateUp: ['10000127', '10000121', '10000027'],
    },
    {
      id: '7.2-zibai',
      title: 'Harmonious Abundance',
      start: '2026-11-24T18:00:00+01:00',
      end: '2026-12-15T14:59:00+01:00',
      featured: ['10000126'],
      rateUp: ['10000127', '10000121', '10000027'],
    },
    {
      id: '7.3-anastasya',
      title: 'Anastasya',
      start: '2026-12-16T04:00:00+01:00',
      end: null,
      featured: ['beta-anastasya'],
      rateUp: [],
    },
    {
      id: '7.3-danica',
      title: 'Danica',
      start: '2026-12-16T04:00:00+01:00',
      end: null,
      featured: ['beta-danica'],
      rateUp: [],
    },
  ]
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
}

async function liveBanners(characters) {
  const queries = [
    ['fr-fr', 'os_euro'],
    ['en-us', 'os_usa'],
  ]
  const byName = [...characters].sort((a, b) => b.name.length - a.name.length)
  for (const [lang, region] of queries) {
    try {
      const listUrl =
        `https://sg-hk4e-api-static.hoyoverse.com/common/hk4e_global/announcement/api/getAnnList` +
        `?game=hk4e&game_biz=hk4e_global&lang=${lang}&bundle_id=hk4e_global&platform=pc&region=${region}&level=60&channel_id=1`
      const contentUrl = listUrl.replace('getAnnList', 'getAnnContent')
      const [list, content] = await Promise.all([getJson(listUrl), getJson(contentUrl)])
      const cards = []
      for (const group of list?.data?.list ?? []) {
        for (const item of group.list ?? []) cards.push(item)
      }
      const bodies = new Map()
      for (const group of content?.data?.list ?? []) {
        for (const item of group.list ?? []) {
          bodies.set(item.ann_id, visibleText(`${item.title ?? ''} ${item.content ?? ''}`))
        }
      }
      const parsed = []
      for (const card of cards) {
        const title = `${card.title ?? ''} ${card.subtitle ?? ''}`
        const low = title.toLowerCase()
        const wish = /vœu|voeu|wish|祈愿/.test(low)
        const weapon = /arme|weapon|épitomé|epitome|incarnation/.test(low)
        const chronicle = /chronique|chronicled|集录/.test(low)
        if (!wish || weapon || chronicle) continue
        const text = `${title} ${bodies.get(card.ann_id) ?? ''}`
        const found = []
        const seen = new Set()
        for (const character of byName) {
          if (character.name.length < 3) continue
          if (seen.has(character.id)) continue
          if (text.includes(character.name)) {
            found.push(character)
            seen.add(character.id)
          }
        }
        const featured = found.filter((character) => character.rank === 5).slice(0, 1)
        const rateUp = found.filter((character) => character.rank === 4).slice(0, 3)
        if (featured.length !== 1) continue
        const start = card.start_time ? card.start_time.replace(' ', 'T') + '+08:00' : null
        const end = card.end_time ? card.end_time.replace(' ', 'T') + '+08:00' : null
        if (!start) continue
        parsed.push({
          id: `wish-${card.ann_id}`,
          title: card.title,
          start,
          end,
          featured: featured.map((character) => character.id),
          rateUp: rateUp.map((character) => character.id),
        })
      }
      if (parsed.length) return parsed
    } catch (error) {
      console.warn(`bannières ${lang}: ${error.message}`)
    }
  }
  return null
}

function mergeBanners(live) {
  const seed = seedBanners()
  if (!live?.length) return seed
  const upcoming = seed.filter((banner) => new Date(banner.start).getTime() > Date.now())
  const known = new Set(live.flatMap((banner) => banner.featured))
  return [...live, ...upcoming.filter((banner) => !banner.featured.some((id) => known.has(id)))]
}

async function main() {
  const api = await loadApi()
  console.log(`source ${api.lang}, ${Object.keys(api.avatars).length} fiches`)
  const characters = await fetchCharacters(api.base, Object.values(api.avatars))
  const { materials, chains } = buildMaterials(api.materials)
  const beta = JSON.parse(await readFile(resolve(root, 'data', 'beta.json'), 'utf8'))
  materials[beta.material.id] = { ...beta.material, chain: null, tier: 0 }
  const names = new Set(characters.map((character) => character.name.toLowerCase()))
  const extra = buildBeta(beta, materials).filter((character) => !names.has(character.name.toLowerCase()))
  const roster = [...extra, ...characters].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const banners = mergeBanners(await liveBanners(roster))
  await mkdir(outDir, { recursive: true })
  const file = resolve(outDir, 'game.json')
  const payload = {
    characters: roster,
    materials,
    chains,
    banners,
    updated: new Date().toISOString(),
  }
  const stable = (value) => JSON.stringify({ ...value, updated: '' })
  let previous = ''
  try {
    previous = stable(JSON.parse(await readFile(file, 'utf8')))
  } catch {
    previous = ''
  }
  if (previous && previous === stable(payload)) {
    console.log('données inchangées')
    return
  }
  await writeFile(file, JSON.stringify(payload))
  console.log(
    `${roster.length} personnages, ${Object.keys(materials).length} matériaux, ${Object.keys(chains).length} chaînes, ${banners.length} bannières`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
