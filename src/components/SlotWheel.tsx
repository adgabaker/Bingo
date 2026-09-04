import { useEffect, useRef, useState } from 'react'

const ITEM_HEIGHT = 200

interface SlotWheelProps {
  sequence: number[]
  target: number | null
  spinToken: number
  accent: string
  onSettled?: () => void
  /** Continuous free-spin — loops indefinitely until `spinToken` changes to settle it. */
  rolling?: boolean
}

// A single slot-machine reel. While `rolling` is true it spins continuously
// (seamless CSS loop, no target yet). Every time `spinToken` changes it snaps
// back to the top (no transition), then spins forward through a random number
// of loops over a random duration before easing to a stop on `target`.
export default function SlotWheel({ sequence, target, spinToken, accent, onSettled, rolling = false }: SlotWheelProps) {
  const [offsetIndex, setOffsetIndex] = useState(0)
  const [duration, setDuration] = useState(3)
  const [transitionOn, setTransitionOn] = useState(false)
  const [stripLen, setStripLen] = useState(sequence.length)
  const [spinning, setSpinning] = useState(false)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isFirstRun = useRef(true)

  useEffect(() => {
    if (isFirstRun.current) { isFirstRun.current = false; return }
    if (target === null) return
    if (settleTimer.current) clearTimeout(settleTimer.current)

    setTransitionOn(false)
    setSpinning(true)
    setOffsetIndex(0)

    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const loops = 14 + Math.floor(Math.random() * 10) // 14-23 full loops
        const dur = 2.6 + Math.random() * 2.4 // 2.6s-5.0s — different per wheel
        const targetIdx = sequence.indexOf(target)
        const idx = loops * sequence.length + targetIdx
        setStripLen(idx + 1)
        setDuration(dur)
        setTransitionOn(true)
        setOffsetIndex(idx)
        settleTimer.current = setTimeout(() => {
          setSpinning(false)
          onSettled?.()
        }, dur * 1000)
      })
    })
    return () => cancelAnimationFrame(raf1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinToken])

  useEffect(() => () => { if (settleTimer.current) clearTimeout(settleTimer.current) }, [])

  const strip = Array.from({ length: stripLen }, (_, i) => sequence[i % sequence.length])

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      style={{
        width: 'clamp(160px, 16vw, 240px)',
        height: ITEM_HEIGHT,
        background: 'linear-gradient(180deg, #0a0a0a 0%, #232323 50%, #0a0a0a 100%)',
        border: `5px solid ${accent}`,
        boxShadow: `0 0 30px 4px ${accent}66, inset 0 0 45px rgba(0,0,0,0.75)`,
      }}
    >
      <div
        style={{
          transform: rolling ? undefined : `translateY(-${offsetIndex * ITEM_HEIGHT}px)`,
          transition: rolling ? 'none' : (transitionOn ? `transform ${duration}s cubic-bezier(0.12, 0.72, 0.29, 1)` : 'none'),
          animation: rolling ? 'slotFreeSpin 0.6s linear infinite' : undefined,
          filter: (spinning || rolling) ? 'blur(3px)' : 'blur(0px)',
        }}
      >
        {strip.map((n, i) => (
          <div
            key={i}
            className="flex items-center justify-center font-black tabular-nums select-none"
            style={{
              height: ITEM_HEIGHT,
              fontSize: 'clamp(4.5rem, 9vw, 7.5rem)',
              color: '#fff',
              textShadow: `0 0 20px ${accent}, 0 4px 6px rgba(0,0,0,0.6)`,
              WebkitTextStroke: '2px rgba(0,0,0,0.35)',
            }}
          >
            {n}
          </div>
        ))}
      </div>

      {/* Depth mask top/bottom so numbers fade in/out of the window */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.88) 100%)' }}
      />
      {/* Centre payline */}
      <div
        className="pointer-events-none absolute left-0 right-0"
        style={{ top: '50%', height: 2, transform: 'translateY(-1px)', background: `${accent}aa`, boxShadow: `0 0 10px 2px ${accent}` }}
      />
    </div>
  )
}
