interface Props {
  called: number[]
  current: number | null
  size?: 'normal' | 'large'
}

export default function BingoGrid({ called, current, size = 'normal' }: Props) {
  const calledSet = new Set(called)

  const cellTextStyle =
    size === 'large'
      ? { fontSize: 'min(4vh, 4vw)', lineHeight: 1 }
      : { fontSize: 'clamp(1.1rem, 2.8vh, 2.2rem)', lineHeight: 1 }

  return (
    <div
      className="grid grid-cols-10 grid-rows-9 gap-1.5 max-w-full max-h-full mx-auto"
      style={{ aspectRatio: '10 / 9', height: '100%' }}
    >
      {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
        const isCalled = calledSet.has(n)
        const isCurrent = n === current

        const cls = isCurrent
          ? 'border-amber-300/70 ring-4 ring-amber-300/60'
          : isCalled
            ? 'border-white/10'
            : 'border-white/10'

        const bgStyle = isCurrent
          ? { background: '#fbbf24' }
          : isCalled
            ? { background: 'rgba(0,0,0,0.40)' }
            : { background: 'rgba(0,0,0,0.25)' }

        const textColor = isCurrent
          ? { color: '#14532d' }
          : { color: '#fde68a' }

        return (
          <div
            key={isCurrent ? `cur-${n}` : `n-${n}`}
            className={`flex items-center justify-center tabular-nums rounded-md border ${cls} transition-colors`}
            style={{
              ...cellTextStyle,
              ...bgStyle,
              ...(isCalled || isCurrent ? textColor : {}),
              animation: isCurrent ? 'cellHighlight 700ms cubic-bezier(.34,1.56,.64,1)' : undefined,
            }}
          >
            {(isCalled || isCurrent) ? n : null}
          </div>
        )
      })}
    </div>
  )
}
