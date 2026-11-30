import { useEffect, useState } from 'react'
import { asset } from '../craft'
import type { Character } from '../types'

export function Portrait({ character }: { character: Character }) {
  const preferred = asset(character.portrait || character.icon)
  const fallback = asset(character.icon)
  const [src, setSrc] = useState(preferred)

  useEffect(() => {
    setSrc(preferred)
  }, [preferred])

  return (
    <img
      src={src}
      alt=""
      onError={() => setSrc((current) => (current === fallback ? current : fallback))}
    />
  )
}

export function Stars({ count }: { count: number }) {
  return <span className="stars">{'★'.repeat(count)}</span>
}
