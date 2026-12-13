import { useEffect, useMemo, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { phraseFor } from '../data/callPhrases'
import { responseFor } from '../data/callResponses'
import BingoGrid from '../components/BingoGrid'
import CurrentNumberDisplay from '../components/CurrentNumberDisplay'
import CallHistoryStrip from '../components/CallHistoryStrip'
import CallCount from '../components/CallCount'
import HouseBadge, { resolveColour } from '../components/HouseBadge'
import WinOverlay from '../components/WinOverlay'
import CelebrationOverlay from '../components/CelebrationOverlay'
import { resolveJackpotLabel } from '../lib/jackpotHistory'
import { numberPanelStyle } from '../lib/numberPanelStyle'

export default function PlayerScreen() {
  const currentHouse = useGameStore((s) => s.currentHouse)
  const jackpots = useGameStore((s) => s.jackpots)
  const lastWinEvent = useGameStore((s) => s.lastWinEvent)
  const sessionTitle = useGameStore((s) => s.sessionTitle)
  const housePrizes = useGameStore((s) => s.housePrizes)
  const houseColours = useGameStore((s) => s.houseColours)
  const customPhrases = useGameStore((s) => s.customPhrases)
  const customResponses = useGameStore((s) => s.customResponses)
  const pastHouses = useGameStore((s) => s.pastHouses)
  const displayDelaySeconds = useGameStore((s) => s.displayDelaySeconds)
  const displayDelayMs = Math.round(displayDelaySeconds * 1000)

  const actualCalls = currentHouse?.callsInOrder ?? []

  const shownCountRef = useRef(0)
  const [shownCount, setShownCount] = useState(0)

  useEffect(() => {
    const newLen = actualCalls.length
    if (newLen < shownCountRef.current || newLen === 0) {
      shownCountRef.current = newLen
      setShownCount(newLen)
      return
    }
    if (newLen === shownCountRef.current) return
    const timer = setTimeout(() => {
      shownCountRef.current = newLen
      setShownCount(newLen)
    }, displayDelayMs)
    return () => clearTimeout(timer)
  }, [actualCalls.length, displayDelayMs]) // eslint-disable-line react-hooks/exhaustive-deps

  const calls = actualCalls.slice(0, shownCount)
  const currentNumber = calls.length > 0 ? calls[calls.length - 1] : null
  // Player Screen shows the expected player response in place of the caller's
  // phrase; if no response has been set for this number yet, fall back to the
  // phrase so the screen never shows nothing.
  const response = currentNumber
    ? (responseFor(currentNumber, customResponses) || phraseFor(currentNumber, customPhrases))
    : ''
  const ballsCalled = calls.length
  const gamePhase = currentHouse?.gamePhase ?? null
  const isChecking = gamePhase === 'line-checking' || gamePhase === 'house-checking'

  const overlayVisible = lastWinEvent !== null && currentHouse === null

  // Active jackpot derived from the current house's prize settings
  const activeJackpot = useMemo(() => {
    if (!currentHouse) return null
    const p = housePrizes[currentHouse.number - 1]
    if (!p || p.jackpotAmount === 0) return null
    const label = resolveJackpotLabel(p.jackpotSlot, jackpots)
    return { amount: p.jackpotAmount, maxBalls: p.jackpotMaxBalls, label }
  }, [jackpots, currentHouse, housePrizes])

  const ballsRemainingForJackpot = activeJackpot ? activeJackpot.maxBalls - ballsCalled : 0
  const jackpotLost = activeJackpot ? ballsCalled > activeJackpot.maxBalls : false

  // Upcoming jackpots for houses after the current (shown when no active jackpot on current house)
  const upcomingJackpots = useMemo(() => {
    const fromHouse = currentHouse ? currentHouse.number : (pastHouses.length)
    return housePrizes
      .map((p, i) => ({ houseNum: i + 1, amount: p.jackpotAmount, maxBalls: p.jackpotMaxBalls }))
      .filter(h => h.houseNum > fromHouse && h.amount > 0)
  }, [housePrizes, currentHouse, pastHouses.length])

  const currentPrize = currentHouse ? housePrizes[currentHouse.number - 1] : null
  const showLinePrize = gamePhase === 'line' && currentPrize && currentPrize.linePrize > 0
  const showHousePrize =
    (gamePhase === 'full-house' || gamePhase === 'house-checking') &&
    currentPrize &&
    currentPrize.housePrize > 0

  // Heat level for jackpot panel background
  const jackpotHeat = (() => {
    if (!activeJackpot || jackpotLost) return null
    if (ballsRemainingForJackpot <= 5) return 'red'
    if (ballsRemainingForJackpot <= 10) return 'orange'
    return 'gold'
  })()

  return (
    <div
      className="h-[100dvh] w-screen overflow-hidden flex flex-col"
      style={{ padding: '1vh 1.5vw', gap: '0.8vh' }}
    >
      {/* ── Header: House Badge │ Session Title │ Call Count ── */}
      <header className="flex items-start justify-between shrink-0 gap-4">
        <HouseBadge
          houseNumber={currentHouse?.number ?? null}
          houseColour={currentHouse ? houseColours[currentHouse.number - 1] : undefined}
          size="large"
        />
        <div className="flex-1 text-center min-w-0 px-2">
          <div
            className="font-black uppercase tracking-widest text-amber-300"
            style={{ fontSize: 'clamp(2rem, 5.5vh, 5rem)', textShadow: '0 0 40px rgba(253,224,71,0.25)', lineHeight: 1.1 }}
          >
            {sessionTitle || 'Bingo'}
          </div>
        </div>
        <CallCount count={ballsCalled} size="large" />
      </header>

      {/* ── Main: Bingo Grid (left) │ Current Number (right) ── */}
      <main className="flex-1 grid grid-cols-2 gap-[2vw] min-h-0">
        <div className="flex items-center justify-center min-h-0 min-w-0 p-[0.5vh]">
          <BingoGrid called={calls} current={currentNumber} size="large" />
        </div>
        <div
          className="flex flex-col items-center justify-center min-h-0 rounded-2xl"
          style={numberPanelStyle(currentHouse?.lineWonAtBall != null)}
        >
          <CurrentNumberDisplay number={currentNumber} phrase={response} variant="player" />
        </div>
      </main>

      {/* ── Phase banner ── */}
      {currentHouse && (
        isChecking ? (
          <div
            className="rounded-2xl text-center font-black uppercase tracking-widest shrink-0 py-[1.8vh]"
            style={{
              fontSize: 'clamp(1.4rem, 3.5vh, 3rem)',
              background: 'rgba(234,179,8,0.15)',
              border: '2px solid rgb(234,179,8)',
              color: 'rgb(253,224,71)',
              animation: 'ambientGlow 1400ms ease-in-out infinite',
            }}
          >
            {gamePhase === 'line-checking' ? '⏸  Checking Line…' : '⏸  Checking House…'}
          </div>
        ) : (
          <div
            className={`rounded-2xl text-center font-black uppercase tracking-widest shrink-0 py-[1.8vh] flex items-center justify-center gap-8 ${
              gamePhase === 'line'
                ? 'bg-blue-900/60 border-2 border-blue-500 text-blue-50'
                : 'bg-emerald-900/60 border-2 border-emerald-500 text-emerald-50'
            }`}
            style={{ fontSize: 'clamp(1.4rem, 3.8vh, 3.5rem)' }}
          >
            {gamePhase === 'line' ? (
              <>
                <span>Playing for a <span className="text-white">LINE</span></span>
                {showLinePrize && (
                  <span className="text-yellow-300 font-black tabular-nums" style={{ fontSize: 'clamp(1.8rem, 5vh, 4.5rem)' }}>
                    £{currentPrize!.linePrize.toLocaleString()}
                  </span>
                )}
              </>
            ) : (
              <>
                <span>Playing for a <span className="text-white">FULL HOUSE</span></span>
                {showHousePrize && (
                  <span className="text-yellow-300 font-black tabular-nums" style={{ fontSize: 'clamp(1.8rem, 5vh, 4.5rem)' }}>
                    £{currentPrize!.housePrize.toLocaleString()}
                  </span>
                )}
              </>
            )}
          </div>
        )
      )}

      {/* ── Bottom row: Sequential History │ Jackpot info ── */}
      <div className="shrink-0 grid grid-cols-2 gap-[2vw]">
        <div>
          <div className="uppercase tracking-widest text-gray-500 mb-1 px-1" style={{ fontSize: 'clamp(0.6rem, 1.1vh, 0.8rem)' }}>
            Sequential History (Newest First)
          </div>
          <CallHistoryStrip numbers={calls} size="large" />
        </div>

        {/* Jackpot panel */}
        {(() => {
          const minH = { minHeight: 'clamp(3.5rem, 9vh, 7rem)' }

          // ── Active jackpot lost ──────────────────────────────────────────
          if (activeJackpot && jackpotLost) {
            return (
              <div className="rounded-2xl ring-2 ring-rose-700 flex flex-col items-center justify-center px-3 text-center"
                style={{ ...minH, background: 'linear-gradient(to bottom right,#881337,#4c0519,#111827)' }}>
                <div className="font-black text-rose-300 uppercase tracking-widest" style={{ fontSize: 'clamp(0.7rem, 1.4vh, 1rem)' }}>
                  {activeJackpot.label}
                </div>
                <div className="font-black text-rose-200 uppercase tracking-wide" style={{ fontSize: 'clamp(1rem, 2.8vh, 2.2rem)' }}>
                  No Longer Winnable
                </div>
                <div className="text-rose-400 tabular-nums line-through" style={{ fontSize: 'clamp(0.8rem, 1.6vh, 1.2rem)' }}>
                  £{activeJackpot.amount.toLocaleString()}
                </div>
              </div>
            )
          }

          // ── Active jackpot live & winnable — heat colours ─────────────────
          if (activeJackpot && !jackpotLost) {
            const bg =
              jackpotHeat === 'red'    ? 'linear-gradient(to bottom right,#f43f5e,#e11d48,#9f1239)'
              : jackpotHeat === 'orange' ? 'linear-gradient(to bottom right,#fb923c,#f59e0b,#b45309)'
              :                            'linear-gradient(to bottom right,#fde047,#fbbf24,#d97706)'
            const ring =
              jackpotHeat === 'red' ? 'ring-rose-300' : jackpotHeat === 'orange' ? 'ring-orange-200' : 'ring-yellow-200'
            const anim =
              jackpotHeat === 'red'
                ? 'liveJackpotPulseRed 1100ms ease-in-out infinite'
                : 'liveJackpotPulseGold 2400ms ease-in-out infinite'
            return (
              <div className={`rounded-2xl ring-4 ${ring} flex flex-col items-center justify-center px-3 text-center`}
                style={{ ...minH, background: bg, animation: anim }}>
                <div className="font-black uppercase tracking-widest text-gray-900" style={{ fontSize: 'clamp(0.65rem, 1.4vh, 1rem)' }}>
                  🎯 {activeJackpot.label}
                </div>
                <div className="font-black tabular-nums text-gray-900 leading-none"
                  style={{ fontSize: 'clamp(1.4rem, 4.5vh, 3.5rem)', textShadow: '0 2px 0 rgba(0,0,0,0.15)' }}>
                  £{activeJackpot.amount.toLocaleString()}
                </div>
                <div className="font-bold text-gray-900 tabular-nums" style={{ opacity: 0.85, fontSize: 'clamp(0.7rem, 1.5vh, 1.1rem)' }}>
                  {ballsRemainingForJackpot} {ballsRemainingForJackpot === 1 ? 'ball' : 'balls'} left to claim
                </div>
              </div>
            )
          }

          // ── No jackpot on current house — show upcoming as marquee ──────────
          if (upcomingJackpots.length > 0) {
            const bannerItems = [...upcomingJackpots, ...upcomingJackpots]
            return (
              <div className="rounded-2xl overflow-hidden flex items-center"
                style={{ ...minH, background: 'rgba(10,50,42,0.70)', border: '2px solid rgba(20,184,166,0.50)', boxShadow: '0 0 18px rgba(20,184,166,0.18)' }}>
                <div style={{ display: 'flex', width: 'max-content', animation: 'marqueeScroll 14s linear infinite' }}>
                  {bannerItems.map((j, i) => (
                    <div key={i} className="flex items-center gap-4 px-10"
                      style={{ fontSize: 'clamp(1.4rem, 3.8vh, 3.5rem)', whiteSpace: 'nowrap' }}>
                      <span className="font-semibold text-teal-400" style={{ fontSize: '0.6em' }}>JACKPOT</span>
                      <span className="font-black" style={{ color: resolveColour(houseColours[j.houseNum - 1]) }}>
                        House #{j.houseNum}
                      </span>
                      <span className="font-black tabular-nums text-white">£{j.amount.toLocaleString()}</span>
                      <span className="text-teal-200 opacity-70" style={{ fontSize: '0.75em' }}>in {j.maxBalls} balls or less</span>
                      <span className="text-teal-500 mx-4">✦</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          }

          // ── No jackpots at all ────────────────────────────────────────────
          return (
            <div className="flex items-center justify-center rounded-2xl px-4"
              style={{ ...minH, background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <span className="font-semibold text-green-200/50 uppercase tracking-wide text-center"
                style={{ fontSize: 'clamp(1.3rem, 3.5vh, 3rem)' }}>
                No Jackpot
              </span>
            </div>
          )
        })()}
      </div>

      {overlayVisible && lastWinEvent && <WinOverlay event={lastWinEvent} />}

      <CelebrationOverlay
        winId={lastWinEvent?.id ?? null}
        calledNumbers={pastHouses[pastHouses.length - 1]?.callsInOrder ?? []}
      />
    </div>
  )
}
