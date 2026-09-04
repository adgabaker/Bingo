import { useGameStore } from '../store/useGameStore'
import { callPhrases } from '../data/callPhrases'
import { callResponses } from '../data/callResponses'

export default function CallsScreen() {
  const customPhrases = useGameStore((s) => s.customPhrases)
  const updateCustomPhrase = useGameStore((s) => s.updateCustomPhrase)
  const resetCustomPhrase = useGameStore((s) => s.resetCustomPhrase)
  const resetCustomPhrases = useGameStore((s) => s.resetCustomPhrases)

  const customResponses = useGameStore((s) => s.customResponses)
  const updateCustomResponse = useGameStore((s) => s.updateCustomResponse)
  const resetCustomResponse = useGameStore((s) => s.resetCustomResponse)
  const resetCustomResponses = useGameStore((s) => s.resetCustomResponses)

  const customCount = Object.keys(customPhrases).length + Object.keys(customResponses).length

  return (
    <div className="w-screen min-h-[100dvh] flex flex-col p-4 max-w-[1200px] mx-auto pb-10">
      <div className="flex justify-end items-center gap-2 mb-3 pb-3 border-b border-white/10">
        <button onClick={() => window.electronAPI?.openScreen('/jackpots')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(120,53,15,0.45)', border: '1px solid rgba(217,119,6,0.55)', color: '#fcd34d' }}>
          ⚙️ Setup →
        </button>
        <button onClick={() => window.electronAPI?.openScreen('/caller')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(88,28,135,0.40)', border: '1px solid rgba(168,85,247,0.55)', color: '#d8b4fe' }}>
          🎙 Caller Screen →
        </button>
        <button onClick={() => window.electronAPI?.openScreen('/player')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(30,58,138,0.45)', border: '1px solid rgba(99,102,241,0.55)', color: '#a5b4fc' }}>
          👁 Player Screen →
        </button>
      </div>

      <header className="flex items-baseline justify-between mb-2 shrink-0">
        <h1 className="text-3xl font-bold text-amber-300">Call Phrases</h1>
        {customCount > 0 && (
          <button
            onClick={() => { if (confirm('Reset all phrases and responses back to the defaults?')) { resetCustomPhrases(); resetCustomResponses() } }}
            className="px-4 py-2 rounded text-white font-semibold text-sm"
            style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.15)' }}
          >
            Reset all to defaults
          </button>
        )}
      </header>

      <p className="text-sm text-green-200/70 mb-1">
        <strong className="text-gray-300">Phrase</strong> is what the caller reads out on the Caller Screen.{' '}
        <strong className="text-gray-300">Response</strong> is what shows on the Player Screen instead, once that number's called.
        Changes save automatically and sync to all open windows.
      </p>
      {customCount > 0 && (
        <p className="text-xs text-amber-400 mb-4">{customCount} custom {customCount === 1 ? 'edit' : 'edits'} — highlighted in gold below.</p>
      )}
      {customCount === 0 && <div className="mb-4" />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
        {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
          const isCustomPhrase = n in customPhrases
          const isCustomResponse = n in customResponses
          const phraseValue = customPhrases[n] ?? callPhrases[n] ?? ''
          const responseValue = customResponses[n] ?? callResponses[n] ?? ''
          return (
            <div
              key={n}
              className="flex items-start gap-3 rounded-lg px-3 py-2"
              style={{
                background: (isCustomPhrase || isCustomResponse) ? 'rgba(120,53,15,0.25)' : 'rgba(0,0,0,0.20)',
                border: (isCustomPhrase || isCustomResponse) ? '1px solid rgba(217,119,6,0.45)' : '1px solid rgba(255,255,255,0.10)',
              }}
            >
              <span className={`tabular-nums w-7 text-right shrink-0 text-base pt-1.5 ${(isCustomPhrase || isCustomResponse) ? 'text-amber-300' : 'text-green-200/60'}`}>
                {n}
              </span>
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wide text-purple-300/70 w-16 shrink-0">Phrase</span>
                  <input
                    type="text"
                    value={phraseValue}
                    onChange={(e) => updateCustomPhrase(n, e.target.value)}
                    className="flex-1 rounded px-2 py-1.5 text-white text-sm focus:border-amber-400 outline-none min-w-0"
                    style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.12)' }}
                  />
                  {isCustomPhrase && (
                    <button
                      onClick={() => resetCustomPhrase(n)}
                      title="Reset phrase to default"
                      className="shrink-0 text-green-200/40 hover:text-amber-400 transition-colors text-sm px-1"
                    >
                      ↺
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wide text-blue-300/70 w-16 shrink-0">Response</span>
                  <input
                    type="text"
                    value={responseValue}
                    onChange={(e) => updateCustomResponse(n, e.target.value)}
                    className="flex-1 rounded px-2 py-1.5 text-white text-sm focus:border-blue-400 outline-none min-w-0"
                    style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.12)' }}
                  />
                  {isCustomResponse && (
                    <button
                      onClick={() => resetCustomResponse(n)}
                      title="Reset response to default"
                      className="shrink-0 text-green-200/40 hover:text-blue-400 transition-colors text-sm px-1"
                    >
                      ↺
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
