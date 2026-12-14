import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useNetStatus } from '../lib/netSync'
import { openScreen } from '../lib/navigation'

// Everything the tablet shows on top of the normal screens (v1.7.0).
// Renders nothing in the laptop app.

/** Full-screen cover while the tablet isn't in step with the laptop, so no tap
 *  can change a stale copy of the game. Plus a small status bar with Full screen. */
export function TabletStatus() {
  const mode = useNetStatus((s) => s.mode)
  const status = useNetStatus((s) => s.status)
  const ready = useNetStatus((s) => s.ready)
  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement)
  const { pathname } = useLocation()

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  if (mode !== 'remote') return null
  const live = status === 'connected' && ready

  const goFullscreen = () => {
    document.documentElement.requestFullscreen?.().catch(() => { /* not allowed — ignore */ })
  }

  return (
    <>
      <div
        className="fixed top-1 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
        style={{ background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,255,255,0.15)' }}
      >
        <span className={live ? 'text-emerald-300' : 'text-amber-300'}>
          {live ? '● Connected to laptop' : '○ Reconnecting…'}
        </span>
        {pathname === '/player' && (
          <button onClick={() => openScreen('/caller')} className="rounded-full px-2 py-0.5 bg-white/10 hover:bg-white/20 text-gray-100">
            ← Caller
          </button>
        )}
        {!isFullscreen && (
          <button onClick={goFullscreen} className="rounded-full px-2 py-0.5 bg-white/10 hover:bg-white/20 text-gray-100">
            ⛶ Full screen
          </button>
        )}
      </div>

      {!live && (
        <div
          className="fixed inset-0 z-[55] flex flex-col items-center justify-center text-center gap-4 p-8"
          style={{ background: 'rgba(10,30,15,0.92)' }}
        >
          {status === 'bad-code' ? (
            <>
              <div className="text-4xl font-black text-rose-300">Wrong access code</div>
              <div className="text-lg text-gray-200 max-w-xl">
                This link's code doesn't match the laptop. On the laptop, open <b>Setup</b> and scan the
                <b> Tablet Control</b> QR code again.
              </div>
            </>
          ) : status === 'waiting-for-laptop' ? (
            <>
              <div className="text-4xl font-black text-amber-300">Waiting for the laptop…</div>
              <div className="text-lg text-gray-200 max-w-xl">Connected, but the laptop app hasn't sent the game yet. Make sure Bingo Caller is open on the laptop.</div>
            </>
          ) : (
            <>
              <div className="text-4xl font-black text-amber-300">Connecting to the laptop…</div>
              <div className="text-lg text-gray-200 max-w-xl">
                The tablet has lost touch with the laptop. Nothing is lost — the game is safe on the laptop, and this
                screen will carry on by itself as soon as the connection is back.
              </div>
              <div className="text-sm text-gray-400 max-w-xl">
                Check the tablet is on the same Wi-Fi as the laptop and that Bingo Caller is open on the laptop.
                You can keep calling from the laptop meanwhile.
              </div>
            </>
          )}
          <div className="flex gap-3 mt-2" aria-hidden>
            <span className="block w-3 h-3 rounded-full bg-amber-300" style={{ animation: 'ambientGlow 1500ms ease-in-out 0ms infinite' }} />
            <span className="block w-3 h-3 rounded-full bg-amber-300" style={{ animation: 'ambientGlow 1500ms ease-in-out 200ms infinite' }} />
            <span className="block w-3 h-3 rounded-full bg-amber-300" style={{ animation: 'ambientGlow 1500ms ease-in-out 400ms infinite' }} />
          </div>
        </div>
      )}
    </>
  )
}

/** Setup, Jackpot Draw and Call Phrases keep some data on the laptop only, so on
 *  the tablet they show a pointer back to the laptop instead. */
export function LaptopOnly({ name, children }: { name: string; children: ReactNode }) {
  const mode = useNetStatus((s) => s.mode)
  if (mode !== 'remote') return <>{children}</>
  return (
    <div className="h-[100dvh] w-screen flex flex-col items-center justify-center gap-5 p-8 text-center">
      <div className="text-3xl font-black text-amber-300">{name} is on the laptop</div>
      <div className="text-lg text-gray-200 max-w-xl">
        The tablet runs the Caller screen. Please use the laptop for {name}.
      </div>
      <div className="flex gap-3">
        <button onClick={() => openScreen('/caller')}
          className="px-6 py-3 rounded-xl text-lg font-bold"
          style={{ background: 'rgba(88,28,135,0.55)', border: '1px solid rgba(168,85,247,0.65)', color: '#e9d5ff' }}>
          🎙 Caller Screen
        </button>
        <button onClick={() => openScreen('/player')}
          className="px-6 py-3 rounded-xl text-lg font-bold"
          style={{ background: 'rgba(30,58,138,0.55)', border: '1px solid rgba(99,102,241,0.65)', color: '#c7d2fe' }}>
          👁 Player Screen
        </button>
      </div>
    </div>
  )
}
