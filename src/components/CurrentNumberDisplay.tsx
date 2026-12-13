interface Props {
  number: number | null
  phrase?: string
  variant?: 'caller' | 'player'
}

export default function CurrentNumberDisplay({ number, phrase, variant = 'caller' }: Props) {
  const isPlayer = variant === 'player'

  // Same size on both screens (Caller was enlarged to match the Player screen in 1.6.3)
  const numberStyle = { fontSize: 'clamp(5rem, 32vh, 24rem)', lineHeight: 0.85 }

  const phraseStyle = isPlayer
    ? { fontSize: 'clamp(1.25rem, 4.5vh, 4.5rem)', letterSpacing: '0.04em' }
    : { fontSize: 'clamp(1.3rem, 3.2vh, 2.4rem)', letterSpacing: '0.04em' }

  // Empty state — no number called yet. Show a subtle waiting prompt as the focal element.
  if (number === null) {
    return (
      <div className="flex flex-col items-center justify-center text-center">
        <div
          className="font-bold uppercase text-gray-400 tracking-widest"
          style={{
            fontSize: isPlayer ? 'clamp(1.5rem, 5vh, 4.5rem)' : 'clamp(1.3rem, 3.2vh, 2.4rem)',
            letterSpacing: '0.08em',
          }}
        >
          Awaiting first call
        </div>
        {isPlayer && (
          <div
            className="mt-2 flex gap-3"
            aria-hidden
          >
            <span className="block w-3 h-3 rounded-full bg-gray-600" style={{ animation: 'ambientGlow 1500ms ease-in-out 0ms infinite' }} />
            <span className="block w-3 h-3 rounded-full bg-gray-600" style={{ animation: 'ambientGlow 1500ms ease-in-out 200ms infinite' }} />
            <span className="block w-3 h-3 rounded-full bg-gray-600" style={{ animation: 'ambientGlow 1500ms ease-in-out 400ms infinite' }} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative flex flex-col items-center justify-center text-center">
      {isPlayer && (
        <div
          aria-hidden
          className="absolute pointer-events-none"
          style={{
            inset: '-10% -20%',
            background: 'radial-gradient(ellipse at center, rgba(253, 224, 71, 0.18) 0%, rgba(253, 224, 71, 0.06) 35%, transparent 65%)',
            animation: 'ambientGlow 3200ms ease-in-out infinite',
            zIndex: 0,
          }}
        />
      )}
      <div
        key={number}
        className="relative font-normal text-yellow-300 tabular-nums"
        style={{
          ...numberStyle,
          animation: 'numberPop 380ms cubic-bezier(.34,1.56,.64,1)',
          textShadow: isPlayer
            ? '0 0 60px rgba(253, 224, 71, 0.45), 0 0 120px rgba(253, 224, 71, 0.18)'
            : '0 0 24px rgba(253, 224, 71, 0.35)',
          zIndex: 1,
        }}
      >
        {number}
      </div>
      <div
        className="relative font-semibold text-gray-200 mt-2"
        style={{ ...phraseStyle, zIndex: 1 }}
      >
        {phrase || ''}
      </div>
    </div>
  )
}
