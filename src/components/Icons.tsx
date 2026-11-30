type Props = { className?: string }

export function ImportIcon({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5v9" />
      <path d="m8.2 9.2 3.8 3.8 3.8-3.8" />
      <path d="M5 14.5V18a1.6 1.6 0 0 0 1.6 1.6h10.8A1.6 1.6 0 0 0 19 18v-3.5" />
    </svg>
  )
}

export function ExportIcon({ className }: Props) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 13.2V3.5" />
      <path d="m8.2 7.2 3.8-3.7 3.8 3.7" />
      <path d="M5 14.5V18a1.6 1.6 0 0 0 1.6 1.6h10.8A1.6 1.6 0 0 0 19 18v-3.5" />
    </svg>
  )
}

export function PinIcon({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 4.5h6l-.6 5.2 2.3 2.3H13v6.2l-1 .8-1-.8V12H7.3l2.3-2.3L9 4.5Z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </svg>
  )
}

export function StarIcon({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m12 3.8 2.2 4.7 5.1.6-3.8 3.5.9 5.1L12 15.4 7.6 17.7l.9-5.1L4.7 9.1l5.1-.6L12 3.8Z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </svg>
  )
}
