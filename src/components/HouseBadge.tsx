const COLOUR_MAP: Record<string, string> = {
  orange:        '#fb923c',
  grey:          '#9ca3af',
  gray:          '#9ca3af',
  blue:          '#38bdf8',   // house 3 — sky blue shade
  'sky blue':    '#38bdf8',   // legacy alias
  peach:         '#fdba74',
  yellow:        '#fde047',
  red:           '#f87171',
  lilac:         '#c084fc',
  brown:         '#c2855a',
  pink:          '#f472b6',
  green:         '#4ade80',
  'medium blue': '#60a5fa',   // house 11 — deeper blue
}

export function resolveColour(name?: string): string {
  if (!name) return '#ffffff'
  return COLOUR_MAP[name.toLowerCase()] ?? '#ffffff'
}

interface Props {
  houseNumber: number | null
  houseColour?: string   // e.g. "Sky Blue", "Orange"
  size?: 'normal' | 'large'
}

export default function HouseBadge({ houseNumber, houseColour, size = 'normal' }: Props) {
  const isLarge = size === 'large'
  const labelStyle = isLarge
    ? { fontSize: 'clamp(1.1rem, 2.2vh, 1.7rem)' }
    : { fontSize: '0.95rem' }
  const valueStyle = isLarge
    ? { fontSize: 'clamp(2rem, 5vh, 4rem)', lineHeight: 1 }
    : { fontSize: '2.25rem', lineHeight: 1 }

  const colour = resolveColour(houseColour)

  return (
    <div className="flex flex-col items-center">
      <div className="uppercase tracking-wider text-green-200 font-semibold text-center" style={labelStyle}>
        {houseColour ?? 'House'}
      </div>
      <div className="font-black tabular-nums" style={{ ...valueStyle, color: colour }}>
        {houseNumber === null ? <span style={{ color: '#ffffff' }}>–</span> : `#${houseNumber}`}
      </div>
    </div>
  )
}
