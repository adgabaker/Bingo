interface Props {
  numbers: number[]
  size?: 'normal' | 'large'
}

export default function CallHistoryStrip({ numbers, size = 'normal' }: Props) {
  if (numbers.length === 0) {
    return <div className="text-green-200/60 italic px-2 py-3">No numbers called yet.</div>
  }
  const reversed = [...numbers].reverse()
  const isLarge = size === 'large'
  return (
    <div className="flex gap-2 overflow-x-auto py-1 px-1">
      {reversed.map((n, idx) => {
        const isLatest = idx === 0
        return (
          <div
            key={`${n}-${reversed.length - idx}`}
            className={`flex-none rounded-lg border flex items-center justify-center tabular-nums ${
              isLatest
                ? 'bg-amber-400 text-green-900 border-amber-300'
                : 'border-white/10 text-white'
            }`}
            style={{
              ...(isLatest ? {} : { background: 'rgba(0,0,0,0.35)' }),
              ...(isLarge
                ? { width: 'clamp(3rem, 7vh, 5.5rem)', height: 'clamp(3rem, 7vh, 5.5rem)', fontSize: 'clamp(1.5rem, 3.5vh, 2.75rem)' }
                : { width: '2.75rem', height: '2.75rem', fontSize: '1rem' }),
            }}
          >
            {n}
          </div>
        )
      })}
    </div>
  )
}
