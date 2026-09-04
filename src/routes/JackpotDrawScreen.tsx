import { useEffect, useMemo, useRef, useState } from 'react'
import SlotWheel from '../components/SlotWheel'
import CelebrationOverlay from '../components/CelebrationOverlay'
import { useGameStore } from '../store/useGameStore'
import {
  getSessionHistory,
  findTodayRow,
  getTodayFormatted,
  parseAmountValue,
  parseBallsValue,
  tonightsSlots,
} from '../lib/sessionHistory'

const WHEEL1_SEQUENCE = [1, 2, 3, 4, 5]
const WHEEL2_SEQUENCE = [6, 7, 8, 9, 10]
const REVEAL_KINDS = ['fireworks', 'sparkleBurst', 'confetti', 'trophyShower']

const BULB_COUNT = 28

function MarqueeLights({ position }: { position: 'top' | 'bottom' }) {
  return (
    <div className={`absolute left-0 right-0 ${position === 'top' ? 'top-3' : 'bottom-3'} flex justify-between px-6 pointer-events-none`}>
      {Array.from({ length: BULB_COUNT }, (_, i) => (
        <span
          key={i}
          className="rounded-full"
          style={{
            width: 10,
            height: 10,
            background: i % 2 === 0 ? '#fde047' : '#f43f5e',
            boxShadow: `0 0 8px 2px ${i % 2 === 0 ? 'rgba(253,224,71,0.8)' : 'rgba(244,63,94,0.8)'}`,
            animation: `bulbBlink 1.1s ${(i * 0.09).toFixed(2)}s ease-in-out infinite`,
          }}
        />
      ))}
    </div>
  )
}

type Phase = 'idle' | 'rolling' | 'settling' | 'revealed'

export default function JackpotDrawScreen() {
  const applyJackpotDraw = useGameStore((s) => s.applyJackpotDraw)
  const jackpots = useGameStore((s) => s.jackpots)
  const jackpotLabels = useMemo(() => [jackpots[0].label, jackpots[1].label, jackpots[2].label] as [string, string, string], [jackpots])

  const [phase, setPhase] = useState<Phase>('idle')
  const [spinToken, setSpinToken] = useState(0)
  const [targets, setTargets] = useState<[number | null, number | null]>([null, null])
  const [celebration, setCelebration] = useState<{ kind: string; id: string } | null>(null)
  const [appliedNote, setAppliedNote] = useState<string | null>(null)
  const settledCount = useRef(0)

  // Refreshed on mount and every time the screen regains focus, so an amount
  // typed into Session Setup a moment ago is picked up without a manual reload.
  const [todayRow, setTodayRow] = useState(() => findTodayRow(getSessionHistory()))
  useEffect(() => {
    const refresh = () => setTodayRow(findTodayRow(getSessionHistory()))
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  const todayLabel = useMemo(() => getTodayFormatted(), [])
  const todaySlots = useMemo(() => (todayRow ? tonightsSlots(todayRow, jackpotLabels) : null), [todayRow, jackpotLabels])
  const canStart = (phase === 'idle' || phase === 'revealed') && !!todayRow && !!todaySlots

  const openScreen = (route: string) => window.electronAPI?.openScreen(route)

  const handleStart = () => {
    if (!canStart) return
    setPhase('rolling')
    setTargets([null, null])
    setAppliedNote(null)
    settledCount.current = 0
    setCelebration(null)
  }

  const handleStop = () => {
    if (phase !== 'rolling') return
    const t1 = 1 + Math.floor(Math.random() * WHEEL1_SEQUENCE.length)
    const t2 = 6 + Math.floor(Math.random() * WHEEL2_SEQUENCE.length)
    setTargets([t1, t2])
    settledCount.current = 0
    setPhase('settling')
    setSpinToken((s) => s + 1)
  }

  const handleWheelSettled = () => {
    settledCount.current += 1
    if (settledCount.current < 2) return

    setPhase('revealed')
    setCelebration({ kind: REVEAL_KINDS[Math.floor(Math.random() * REVEAL_KINDS.length)], id: Date.now().toString(36) })

    // Re-read fresh in case the table changed in the seconds the wheels were spinning.
    const row = findTodayRow(getSessionHistory())
    setTodayRow(row)
    const slots = row ? tonightsSlots(row, jackpotLabels) : null
    if (row && slots && targets[0] !== null && targets[1] !== null) {
      applyJackpotDraw([
        { houseNum: targets[0], amount: parseAmountValue(slots[0].amount), maxBalls: parseBallsValue(slots[0].balls), jackpotSlot: slots[0].slotIndex },
        { houseNum: targets[1], amount: parseAmountValue(slots[1].amount), maxBalls: parseBallsValue(slots[1].balls), jackpotSlot: slots[1].slotIndex },
      ])
      setAppliedNote(`Applied to House ${targets[0]} & House ${targets[1]} — previous jackpot assignments cleared.`)
    } else {
      setAppliedNote(`⚠ No row for ${todayLabel} in Jackpot History — houses drawn but amounts weren't assigned. Add today's row in Session Setup, then draw again.`)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      e.preventDefault()
      if (phase === 'rolling') handleStop()
      else handleStart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, todayRow])

  return (
    <div
      className="relative w-screen min-h-[100dvh] flex flex-col items-center justify-center overflow-hidden"
      style={{
        background: 'radial-gradient(circle at 50% 35%, #2a0f42 0%, #160826 45%, #08040f 100%)',
      }}
    >
      {/* Nav */}
      <button
        onClick={() => openScreen('/jackpots')}
        className="absolute top-6 left-6 z-10 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
        style={{ background: 'rgba(88,28,135,0.40)', border: '1px solid rgba(168,85,247,0.55)', color: '#d8b4fe' }}
      >
        ← Session Setup
      </button>

      <MarqueeLights position="top" />
      <MarqueeLights position="bottom" />

      {/* Ambient spotlight */}
      <div
        className="pointer-events-none absolute rounded-full"
        style={{
          width: '70vw', height: '70vw', top: '10%', left: '50%', transform: 'translateX(-50%)',
          background: 'radial-gradient(circle, rgba(251,191,36,0.16) 0%, rgba(251,191,36,0) 65%)',
          animation: 'ambientGlow 4s ease-in-out infinite',
        }}
      />

      <h1
        className="relative z-10 text-center font-black uppercase tracking-wider mb-2"
        style={{
          fontSize: 'clamp(1.8rem, 4.5vw, 3.5rem)',
          backgroundImage: 'linear-gradient(90deg, #fde047, #fff7cc, #fbbf24, #fff7cc, #fde047)',
          backgroundSize: '200% auto',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          animation: 'titleShimmer 3.5s linear infinite',
          textShadow: '0 0 40px rgba(251,191,36,0.35)',
        }}
      >
        🎰 Tonight&rsquo;s Jackpot Houses 🎰
      </h1>
      <p className="relative z-10 text-purple-200/60 text-sm mb-3 tracking-widest uppercase">
        One from Houses 1–5 · One from Houses 6–10
      </p>

      {/* Today's jackpot preview / missing-row warning */}
      {todayRow && todaySlots ? (
        <p className="relative z-10 text-teal-200/70 text-xs mb-7 tracking-wide text-center">
          Today ({todayLabel}) — {todaySlots[0].amount || '£0'} in ≤{todaySlots[0].balls || '?'} balls
          {' · '}{todaySlots[1].amount || '£0'} in ≤{todaySlots[1].balls || '?'} balls
        </p>
      ) : todayRow ? (
        <p className="relative z-10 text-rose-300/80 text-xs mb-7 tracking-wide text-center max-w-md">
          ⚠ Today's row ({todayLabel}) doesn't have exactly 2 of the 3 jackpot amounts filled in. Add both in{' '}
          <button onClick={() => openScreen('/jackpots')} className="underline hover:text-rose-200 cursor-pointer">
            Session Setup
          </button>{' '}
          before starting the roller.
        </p>
      ) : (
        <p className="relative z-10 text-rose-300/80 text-xs mb-7 tracking-wide text-center max-w-md">
          ⚠ No Jackpot History row for today ({todayLabel}). Add one in{' '}
          <button onClick={() => openScreen('/jackpots')} className="underline hover:text-rose-200 cursor-pointer">
            Session Setup
          </button>{' '}
          before starting the roller.
        </p>
      )}

      {/* Wheels */}
      <div className="relative z-10 flex items-center gap-8 sm:gap-14">
        <SlotWheel
          sequence={WHEEL1_SEQUENCE}
          target={targets[0]}
          spinToken={spinToken}
          accent="#fbbf24"
          onSettled={handleWheelSettled}
          rolling={phase === 'rolling'}
        />
        <div
          className="font-black text-amber-300/70"
          style={{ fontSize: 'clamp(2rem, 5vw, 4rem)', textShadow: '0 0 20px rgba(251,191,36,0.4)' }}
        >
          &amp;
        </div>
        <SlotWheel
          sequence={WHEEL2_SEQUENCE}
          target={targets[1]}
          spinToken={spinToken}
          accent="#f43f5e"
          onSettled={handleWheelSettled}
          rolling={phase === 'rolling'}
        />
      </div>

      {/* Result reveal */}
      <div className="relative z-10 h-20 flex items-center justify-center mt-8">
        {phase === 'revealed' && targets[0] !== null && targets[1] !== null && (
          <div
            className="text-center font-black uppercase tracking-wide"
            style={{
              fontSize: 'clamp(1.4rem, 3vw, 2.2rem)',
              color: '#fde047',
              textShadow: '0 0 24px rgba(253,224,71,0.7)',
              animation: 'wheelResultPop 0.5s cubic-bezier(0.2,0.9,0.3,1.3) both',
            }}
          >
            🏆 House {targets[0]} &amp; House {targets[1]} 🏆
          </div>
        )}
      </div>

      {/* Start / Stop button */}
      {phase === 'rolling' ? (
        <button
          onClick={handleStop}
          className="relative z-10 mt-4 px-12 py-5 rounded-full font-black uppercase tracking-widest text-xl transition-all active:scale-95 cursor-pointer"
          style={{
            background: 'linear-gradient(180deg, #fb7185 0%, #e11d48 55%, #9f1239 100%)',
            border: '3px solid rgba(253,224,71,0.85)',
            color: '#fff',
            animation: 'stopPulse 1.1s ease-in-out infinite',
          }}
        >
          Stop
        </button>
      ) : (
        <button
          onClick={handleStart}
          disabled={!canStart}
          className="relative z-10 mt-4 px-12 py-5 rounded-full font-black uppercase tracking-widest text-xl transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          style={{
            background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 55%, #14532d 100%)',
            border: '3px solid rgba(253,224,71,0.85)',
            color: '#fff',
            animation: canStart ? 'spinButtonGlow 1.8s ease-in-out infinite' : undefined,
          }}
        >
          {phase === 'revealed' ? 'Draw Again' : 'Start'}
        </button>
      )}
      <p className="relative z-10 text-purple-200/40 text-xs mt-3 tracking-wide">
        Press Space to {phase === 'rolling' ? 'stop' : 'start'} · leave this window running on the players' screen
      </p>

      {appliedNote && (
        <p className={`relative z-10 text-xs mt-3 tracking-wide text-center max-w-md ${appliedNote.startsWith('⚠') ? 'text-rose-300/90' : 'text-emerald-300/80'}`}>
          {appliedNote}
        </p>
      )}

      <CelebrationOverlay previewTrigger={celebration} winId={null} calledNumbers={[]} />
    </div>
  )
}
