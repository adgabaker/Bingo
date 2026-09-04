import type { LastWinEvent } from '../types'

interface Props {
  event: LastWinEvent
}

export default function WinOverlay({ event }: Props) {
  const wonJackpots = event.jackpotResults.filter((r) => r.outcome === 'won')
  const lostJackpots = event.jackpotResults.filter((r) => r.outcome === 'lost-rolled-over')
  const wasJackpotGame = event.jackpotResults.length > 0
  const wonAny = wonJackpots.length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-[3vw] py-[3vh]"
      style={{
        background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.97) 0%, rgba(2,6,23,0.99) 70%)',
        animation: 'overlayFade 280ms ease-out',
      }}
      role="status"
      aria-live="polite"
    >
      {/* HOUSE! Hero */}
      <div
        className="font-black text-yellow-300 tabular-nums"
        style={{
          fontSize: 'clamp(6rem, 22vh, 18rem)',
          lineHeight: 0.85,
          letterSpacing: '0.04em',
          animation: 'houseStamp 540ms cubic-bezier(.34,1.56,.64,1), houseHeartbeat 2400ms ease-in-out 700ms infinite',
          textShadow: '0 0 60px rgba(253, 224, 71, 0.55), 0 0 120px rgba(253, 224, 71, 0.25)',
        }}
      >
        HOUSE!
      </div>

      <div
        className="text-gray-100 mt-1 font-semibold uppercase tracking-widest"
        style={{ fontSize: 'clamp(2.5rem, 7vh, 5rem)' }}
      >
        Won on ball <span className="text-yellow-300 font-black tabular-nums">{event.ballCount}</span>
        {' · '}
        House #{event.houseNumber}
      </div>

      {/* JACKPOT OUTCOME — three explicit states */}
      <div
        className="mt-[3vh] w-[min(72vw,1100px)]"
        style={{ animation: 'jackpotIn 700ms cubic-bezier(.34,1.56,.64,1) 280ms backwards' }}
      >
        {wonAny && (
          <div className="rounded-2xl px-[3vw] py-[3vh] text-center bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-600 text-gray-900 shadow-2xl shadow-amber-500/50">
            <div
              className="font-black uppercase tracking-widest"
              style={{ fontSize: 'clamp(1.5rem, 4vh, 3rem)', textShadow: '0 2px 0 rgba(255,255,255,0.25)' }}
            >
              🏆 JACKPOT WON
            </div>
            {wonJackpots.map((j) => (
              <div key={j.id} className="mt-1">
                <div className="font-bold opacity-75 uppercase tracking-wide" style={{ fontSize: 'clamp(0.95rem, 2vh, 1.4rem)' }}>
                  {j.label}
                </div>
                <div
                  className="font-black tabular-nums"
                  style={{ fontSize: 'clamp(3rem, 10vh, 8rem)', lineHeight: 1, textShadow: '0 4px 0 rgba(0,0,0,0.15)' }}
                >
                  £{j.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {!wonAny && lostJackpots.length > 0 && (
          <div className="rounded-2xl px-[3vw] py-[2.5vh] text-center bg-rose-950/80 ring-2 ring-rose-700">
            <div
              className="font-black uppercase tracking-widest text-rose-300"
              style={{ fontSize: 'clamp(1.5rem, 4vh, 3rem)' }}
            >
              ✗ Jackpot not won
            </div>
            <div
              className="text-rose-100 mt-2"
              style={{ fontSize: 'clamp(1rem, 2.4vh, 1.7rem)' }}
            >
              House was won at ball <span className="font-bold tabular-nums text-white">{event.ballCount}</span>
              {' — over the threshold for the jackpot.'}
            </div>
            <div className="mt-3 flex flex-col items-center gap-2">
              {lostJackpots.map((j) => (
                <div
                  key={j.id}
                  className="rounded-lg bg-rose-900/60 px-5 py-2.5"
                  style={{ fontSize: 'clamp(0.95rem, 2vh, 1.4rem)' }}
                >
                  <span className="font-bold text-rose-100">{j.label}</span>
                  <span className="text-rose-300/80"> · needed in </span>
                  <span className="font-bold text-rose-100 tabular-nums">≤{j.maxBalls}</span>
                  <span className="text-rose-300/80"> balls · </span>
                  <span className="font-black tabular-nums text-white">£{j.amount.toLocaleString()}</span>
                  <span className="text-rose-300/80"> rolls over</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!wasJackpotGame && (
          <div className="rounded-xl px-6 py-3 text-center bg-gray-800/60 ring-1 ring-gray-700">
            <div
              className="text-gray-300 uppercase tracking-widest font-semibold"
              style={{ fontSize: 'clamp(1.9rem, 4.4vh, 3rem)' }}
            >
              No jackpot on this house
            </div>
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div
        className="mt-[3vh] text-gray-500 uppercase tracking-widest"
        style={{ fontSize: 'clamp(0.7rem, 1.4vh, 1rem)' }}
      >
        Awaiting next house
      </div>
    </div>
  )
}
