import { useEffect, useMemo, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { openScreen, isTablet } from '../lib/navigation'
import { phraseFor } from '../data/callPhrases'
import { useKeybindings } from '../lib/keybindings'
import BingoGrid from '../components/BingoGrid'
import CurrentNumberDisplay from '../components/CurrentNumberDisplay'
import CallHistoryStrip from '../components/CallHistoryStrip'
import CallCount from '../components/CallCount'
import HouseBadge, { resolveColour } from '../components/HouseBadge'
import SessionStatsTable from '../components/SessionStatsTable'
import HouseConfirmModal from '../components/HouseConfirmModal'
import { resolveJackpotLabel } from '../lib/jackpotHistory'
import { numberPanelStyle } from '../lib/numberPanelStyle'

export default function CallerScreen() {
  const currentHouse = useGameStore((s) => s.currentHouse)
  const jackpots = useGameStore((s) => s.jackpots)
  const pastHouses = useGameStore((s) => s.pastHouses)
  const pastHousesCount = pastHouses.length
  const lastWinEvent = useGameStore((s) => s.lastWinEvent)
  const housePrizes = useGameStore((s) => s.housePrizes)
  const houseColours = useGameStore((s) => s.houseColours)
  const customPhrases = useGameStore((s) => s.customPhrases)
  const drawNext = useGameStore((s) => s.drawNext)
  const callHouse = useGameStore((s) => s.callHouse)
  const callLine = useGameStore((s) => s.callLine)
  const cancelLine = useGameStore((s) => s.cancelLine)
  const confirmLineChecked = useGameStore((s) => s.confirmLineChecked)
  const cancelHouse = useGameStore((s) => s.cancelHouse)
  const confirmHouseChecked = useGameStore((s) => s.confirmHouseChecked)
  const startNewHouse = useGameStore((s) => s.startNewHouse)
  const autoLineCallSeconds = useGameStore((s) => s.autoLineCallSeconds)

  const [drawCooldown, setDrawCooldown] = useState(false)
  const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleDrawNext = () => {
    drawNext()
    setDrawCooldown(true)
    if (cooldownTimer.current) clearTimeout(cooldownTimer.current)
    cooldownTimer.current = setTimeout(() => setDrawCooldown(false), 3000)
  }

  // House confirmation ends the game and cannot be undone, so a plain OK/Enter
  // dialog isn't enough friction — a stray keypress or reflexive click can
  // still trigger it. Typing a random one-off code forces a deliberate,
  // attentive action before the house is finalized.
  const [showHouseConfirmModal, setShowHouseConfirmModal] = useState(false)
  const handleConfirmHouse = () => setShowHouseConfirmModal(true)

  const calls = currentHouse?.callsInOrder ?? []
  const currentNumber = calls.length > 0 ? calls[calls.length - 1] : null
  const phrase = currentNumber ? phraseFor(currentNumber, customPhrases) : ''
  const gamePhase = currentHouse?.gamePhase ?? null
  const isPaused = gamePhase === 'line-checking' || gamePhase === 'house-checking'
  const inputsBlocked = isPaused || drawCooldown
  // After a line is confirmed, House Called stays disabled until another ball is drawn.
  const awaitingBallAfterLine =
    currentHouse?.lineWonAtBall != null && calls.length <= currentHouse.lineWonAtBall
  const houseCallDisabled = calls.length === 0 || inputsBlocked || gamePhase === 'line' || awaitingBallAfterLine
  const lineWon = currentHouse?.lineWonAtBall != null

  // Automatic Line Called: while playing for a line, if no new ball has been
  // drawn for `autoLineCallSeconds`, switch to line-checking so the caller can
  // confirm or reject it. Fires at most once per ball — after a false call it
  // waits for the next draw. Never applies to the full house. 0 = off.
  const autoLineFiredFor = useRef<string | null>(null)
  const houseNumber = currentHouse?.number ?? null
  useEffect(() => {
    const key = houseNumber !== null ? `${houseNumber}:${calls.length}` : null
    if (gamePhase === 'line-checking') { autoLineFiredFor.current = key; return }
    if (gamePhase !== 'line' || calls.length === 0 || key === null) return
    if (autoLineCallSeconds <= 0 || autoLineFiredFor.current === key) return
    const timer = setTimeout(() => {
      autoLineFiredFor.current = key
      callLine()
    }, autoLineCallSeconds * 1000)
    return () => clearTimeout(timer)
  }, [gamePhase, calls.length, houseNumber, autoLineCallSeconds, callLine])

  // Active jackpot derived from the current house's prize settings
  const activeJackpot = useMemo(() => {
    if (!currentHouse) return null
    const p = housePrizes[currentHouse.number - 1]
    if (!p || p.jackpotAmount === 0) return null
    const label = resolveJackpotLabel(p.jackpotSlot, jackpots)
    return { amount: p.jackpotAmount, maxBalls: p.jackpotMaxBalls, label }
  }, [jackpots, currentHouse, housePrizes])

  const ballsCalled = calls.length
  const ballsRemainingForJackpot = activeJackpot ? activeJackpot.maxBalls - ballsCalled : 0
  const jackpotLost = activeJackpot ? ballsCalled > activeJackpot.maxBalls : false

  // Upcoming jackpots — houses after current (or all if between houses) with jackpotAmount > 0
  const upcomingJackpots = useMemo(() => {
    const fromHouse = currentHouse ? currentHouse.number : (pastHousesCount)
    return housePrizes
      .map((p, i) => ({ houseNum: i + 1, amount: p.jackpotAmount, maxBalls: p.jackpotMaxBalls }))
      .filter(h => h.houseNum > fromHouse && h.amount > 0)
  }, [housePrizes, currentHouse, pastHousesCount])

  const showJustEndedNotice =
    !currentHouse && lastWinEvent !== null && Date.now() - lastWinEvent.endedAt < 12000

  const currentPrize = currentHouse ? housePrizes[currentHouse.number - 1] : null

  // Jackpot panel visual state
  const jackpotHeat = (() => {
    if (!activeJackpot || jackpotLost) return null
    if (ballsRemainingForJackpot <= 5) return 'red'
    if (ballsRemainingForJackpot <= 10) return 'orange'
    return 'gold'
  })()

  const jackpotPanelStyle = (() => {
    if (!jackpotHeat) return { background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.10)' }
    const bg =
      jackpotHeat === 'red'    ? 'linear-gradient(135deg,#9f1239,#881337,#1f0a0e)'
      : jackpotHeat === 'orange' ? 'linear-gradient(135deg,#b45309,#92400e,#1c0f02)'
      :                            'linear-gradient(135deg,#854d0e,#713f12,#1a100a)'
    const border =
      jackpotHeat === 'red'    ? '1px solid rgba(244,63,94,0.60)'
      : jackpotHeat === 'orange' ? '1px solid rgba(251,146,60,0.55)'
      :                            '1px solid rgba(253,224,71,0.45)'
    const anim =
      jackpotHeat === 'red'
        ? 'liveJackpotPulseRed 1100ms ease-in-out infinite'
        : 'liveJackpotPulseGold 2400ms ease-in-out infinite'
    return { background: bg, border, animation: anim }
  })()

  useKeybindings(
    {
      space: () => {
        if (inputsBlocked) return
        if (currentHouse) handleDrawNext()
        else startNewHouse()
      },
      h: () => { if (!houseCallDisabled) callHouse() },
      l: () => { if (!drawCooldown && gamePhase === 'line') callLine() },
      c: () => {
        if (drawCooldown) return
        if (gamePhase === 'line-checking') confirmLineChecked()
        else if (gamePhase === 'house-checking') handleConfirmHouse()
      },
      f: () => {
        if (drawCooldown) return
        if (gamePhase === 'line-checking') cancelLine()
        else if (gamePhase === 'house-checking') cancelHouse()
      },
    },
    true
  )


  return (
    <div
      className="h-[100dvh] w-screen overflow-hidden flex flex-col"
      style={{ padding: '0.4vh 1vw', gap: '0.5vh' }}
    >
      {/* ── Nav bar ── */}
      <div className="flex justify-between items-center gap-2 shrink-0">
        <span className="text-xs text-gray-500 tabular-nums">v{__APP_VERSION__}</span>
        <div className="flex items-center gap-2">
        {!isTablet() && (
        <button onClick={() => openScreen('/jackpots')}
          className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(120,53,15,0.45)', border: '1px solid rgba(217,119,6,0.55)', color: '#fcd34d' }}>
          ⚙️ Setup →
        </button>
        )}
        <button onClick={() => openScreen('/player')}
          className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(30,58,138,0.45)', border: '1px solid rgba(99,102,241,0.55)', color: '#a5b4fc' }}>
          👁 Player Screen →
        </button>
        </div>
      </div>

      {/* ── Header: House Badge │ Session Title │ Call Count ── */}
      <header
        className="flex items-start justify-between shrink-0 gap-3 border-b border-white/10"
        style={{ paddingBottom: '0.5vh' }}
      >
        <HouseBadge
          houseNumber={currentHouse?.number ?? null}
          houseColour={currentHouse ? houseColours[currentHouse.number - 1] : undefined}
        />
        <div className="flex-1 text-center min-w-0 px-2">
          <div
            className="font-bold uppercase tracking-widest text-amber-300/80"
            style={{ fontSize: 'clamp(1.2rem, 3vh, 2.5rem)', lineHeight: 1.2 }}
          >
            Caller Screen
          </div>
        </div>
        <CallCount count={ballsCalled} />
      </header>

      {/* ── Main: Bingo Grid (left) │ Current Number (right) ── */}
      <div className="flex-1 grid grid-cols-2 gap-[1.5vw] min-h-0">
        <div className="flex items-center justify-center min-h-0 min-w-0">
          <BingoGrid called={calls} current={currentNumber} />
        </div>
        <div
          className="flex items-center justify-center min-h-0 rounded-xl"
          style={numberPanelStyle(lineWon)}
        >
          <CurrentNumberDisplay number={currentNumber} phrase={phrase} />
        </div>
      </div>

      {/* ── Phase banners ── */}
      {currentHouse && (
        <>
          {gamePhase === 'line' && (
            <div className="rounded-lg px-3 py-2 text-center font-bold shrink-0 bg-blue-900/50 border border-blue-600 text-blue-100 flex items-center justify-center gap-3">
              <span>🎯 Playing for a <span className="text-white font-black">LINE</span></span>
              {currentPrize && currentPrize.linePrize > 0 && (
                <span className="text-blue-200 font-semibold tabular-nums">— £{currentPrize.linePrize.toLocaleString()}</span>
              )}
            </div>
          )}
          {gamePhase === 'line-checking' && (
            <div
              className="rounded-lg px-3 py-2.5 text-center font-bold shrink-0 border border-yellow-500 text-yellow-300 flex items-center justify-center gap-3"
              style={{ background: 'rgba(234,179,8,0.12)', animation: 'ambientGlow 1400ms ease-in-out infinite' }}
            >
              <span>⏸ LINE CALLED — Checking…</span>
              <button onClick={confirmLineChecked} className="px-3 py-1.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-black text-sm transition-colors">✓ Line confirmed (C)</button>
              <button onClick={cancelLine} className="px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-rose-700 text-gray-200 font-semibold text-sm transition-colors">✗ False call (F)</button>
            </div>
          )}
          {gamePhase === 'full-house' && (
            <div className="rounded-lg px-3 py-2 text-center font-bold shrink-0 bg-emerald-900/50 border border-emerald-600 text-emerald-100 flex items-center justify-center gap-3">
              <span>🏠 Playing for a <span className="text-white font-black">FULL HOUSE</span></span>
              {currentPrize && currentPrize.housePrize > 0 && (
                <span className="text-emerald-200 font-semibold tabular-nums">— £{currentPrize.housePrize.toLocaleString()}</span>
              )}
            </div>
          )}
          {gamePhase === 'house-checking' && (
            <div
              className="rounded-lg px-3 py-2.5 text-center font-bold shrink-0 border border-yellow-500 text-yellow-300 flex items-center justify-center gap-3"
              style={{ background: 'rgba(234,179,8,0.12)', animation: 'ambientGlow 1400ms ease-in-out infinite' }}
            >
              <span>⏸ HOUSE CALLED — Checking…</span>
              <button onClick={handleConfirmHouse} className="px-3 py-1.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-gray-900 font-black text-sm transition-colors">✓ House confirmed (C)</button>
              <button onClick={cancelHouse} className="px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-rose-700 text-gray-200 font-semibold text-sm transition-colors">✗ False call (F)</button>
            </div>
          )}
        </>
      )}

      {/* Just-ended notice */}
      {showJustEndedNotice && lastWinEvent && (
        <div className="rounded-lg px-3 py-2 text-center text-emerald-100 shrink-0 text-sm" style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }}>
          ✓ House #{lastWinEvent.houseNumber} ended at ball <span className="font-bold tabular-nums">{lastWinEvent.ballCount}</span>
          {lastWinEvent.jackpotResults.length > 0 && (
            <> · {lastWinEvent.jackpotResults.map((r, i) => (
              <span key={r.id}>{i > 0 && ' · '}
                <span className={r.outcome === 'won' ? 'text-yellow-300 font-bold' : 'text-rose-300'}>
                  {r.label} {r.outcome === 'won' ? `WON £${r.amount.toLocaleString()}` : 'rolled over'}
                </span>
              </span>
            ))}</>
          )}
          {lastWinEvent.previewNextBall !== null && (
            <> · <span className="text-purple-300">Next ball would've been <span className="font-bold tabular-nums">{lastWinEvent.previewNextBall}</span></span></>
          )}
        </div>
      )}

      {/* ── Bottom: History strip │ Controls │ Jackpot + Session Stats ── */}
      <div
        className="shrink-0 grid gap-3"
        style={{ gridTemplateColumns: '34% 1fr auto', minHeight: '22vh' }}
      >
        {/* Left: History strip */}
        <div className="flex flex-col gap-2 min-h-0 overflow-hidden">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-0.5">Sequential history (newest first)</div>
            <CallHistoryStrip numbers={calls} />
          </div>
        </div>

        {/* Middle: Controls only */}
        <div className="flex flex-col gap-2 min-h-0">
          {!currentHouse ? (
            <button
              onClick={startNewHouse}
              className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white text-xl font-black tracking-wide transition-colors"
            >
              START HOUSE #{pastHousesCount + 1}
              <span className="ml-2 text-xs font-normal opacity-70">(space)</span>
            </button>
          ) : (
            <>
              <button
                onClick={handleDrawNext}
                disabled={calls.length >= 90 || inputsBlocked}
                className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 disabled:bg-gray-800 disabled:text-gray-600 text-white text-2xl font-black tracking-wider transition-colors"
                style={{
                  animation: calls.length < 90 && !inputsBlocked ? 'drawButtonGlow 2600ms ease-in-out infinite' : undefined,
                }}
              >
                {isPaused ? '⏸ PAUSED' : drawCooldown ? '⏳ …' : 'DRAW NEXT'}
                {!isPaused && !drawCooldown && <span className="ml-2 text-sm font-normal opacity-70">(space)</span>}
              </button>
              <div className={`grid gap-2 ${gamePhase === 'line' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {gamePhase === 'line' && (
                  <button
                    onClick={callLine}
                    disabled={calls.length === 0 || drawCooldown}
                    className="py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold text-sm transition-colors"
                  >
                    LINE CALLED <span className="text-xs font-normal opacity-70">(L)</span>
                  </button>
                )}
                <button
                  onClick={callHouse}
                  disabled={houseCallDisabled}
                  className="py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold text-sm transition-colors"
                >
                  HOUSE CALLED <span className="text-xs font-normal opacity-70">(H)</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right: Jackpot panel (above) + Session stats (below) */}
        <div className="min-h-0 flex flex-col gap-2 items-stretch">
          {/* Jackpot panel */}
          {(() => {
            if (activeJackpot && jackpotLost) {
              return (
                <div className="rounded-lg py-2 px-3 text-center shrink-0" style={jackpotPanelStyle}>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className="font-black text-rose-300 text-sm">{activeJackpot.label}</span>
                    <span className="text-rose-300/70 text-xs">— No longer winnable ({activeJackpot.maxBalls} needed)</span>
                  </div>
                </div>
              )
            }
            if (activeJackpot && !jackpotLost) {
              return (
                <div className="rounded-lg py-2 px-3 text-center shrink-0" style={jackpotPanelStyle}>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <span className={`font-black text-sm ${jackpotHeat === 'red' ? 'text-rose-200' : jackpotHeat === 'orange' ? 'text-orange-200' : 'text-amber-200'}`}>
                      🎯 {activeJackpot.label}
                    </span>
                    <span className={`font-black tabular-nums text-sm ${jackpotHeat === 'red' ? 'text-rose-100' : jackpotHeat === 'orange' ? 'text-orange-100' : 'text-yellow-200'}`}>
                      £{activeJackpot.amount.toLocaleString()}
                    </span>
                    <span className={`text-xs tabular-nums ${jackpotHeat === 'red' ? 'text-rose-200' : jackpotHeat === 'orange' ? 'text-orange-200' : 'text-amber-200'}`}>
                      {ballsRemainingForJackpot} ball{ballsRemainingForJackpot === 1 ? '' : 's'} left
                    </span>
                  </div>
                </div>
              )
            }
            if (upcomingJackpots.length > 0) {
              return (
                <div className="rounded-lg shrink-0 flex items-center justify-around px-3 gap-2"
                  style={{ minHeight: '2.8rem', background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(148,163,184,0.25)' }}>
                  {upcomingJackpots.slice(0, 3).map((j) => (
                    <div key={j.houseNum} className="flex flex-col items-center leading-tight">
                      <span className="font-black tabular-nums text-white" style={{ fontSize: 'clamp(0.85rem, 2vh, 1.5rem)' }}>
                        £{j.amount.toLocaleString()}
                      </span>
                      <span className="font-bold" style={{ fontSize: 'clamp(0.7rem, 1.5vh, 1.1rem)', color: resolveColour(houseColours[j.houseNum - 1]) }}>
                        House #{j.houseNum}
                      </span>
                      <span className="text-slate-400" style={{ fontSize: 'clamp(0.6rem, 1.2vh, 0.85rem)' }}>
                        {j.maxBalls} balls
                      </span>
                    </div>
                  ))}
                </div>
              )
            }
            return (
              <div className="rounded-lg py-2 px-3 text-center shrink-0" style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.10)' }}>
                <span className="font-semibold text-green-200/50 text-sm">No Jackpot</span>
              </div>
            )
          })()}
          <div className="flex items-start">
            <SessionStatsTable pastHouses={pastHouses} currentHouse={currentHouse} />
          </div>
        </div>
      </div>

      {showHouseConfirmModal && (
        <HouseConfirmModal
          onConfirm={() => {
            setShowHouseConfirmModal(false)
            confirmHouseChecked()
          }}
          onCancel={() => setShowHouseConfirmModal(false)}
        />
      )}
    </div>
  )
}
