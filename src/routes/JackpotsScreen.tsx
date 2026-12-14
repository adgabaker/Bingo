import { useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { openScreen } from '../lib/navigation'
import TabletControlPanel from '../components/TabletControlPanel'
import CelebrationOverlay, { ALL_KINDS, KIND_LABELS } from '../components/CelebrationOverlay'
import {
  getSessionHistory,
  addSessionHistoryRow,
  updateSessionHistoryRow,
  deleteSessionHistoryRow,
  formatDateInput,
  formatAmountInput,
  type SessionHistoryRow,
} from '../lib/sessionHistory'

function useSessionHistory() {
  const [rows, setRows] = useState<SessionHistoryRow[]>(() => getSessionHistory())
  const refresh = () => setRows(getSessionHistory())
  const addRow = () => { addSessionHistoryRow(); refresh() }
  const deleteRow = (id: string) => { deleteSessionHistoryRow(id); refresh() }
  return { rows, addRow, deleteRow }
}

const cellCls =
  'w-full bg-transparent text-white text-sm tabular-nums text-center outline-none border-0 focus:bg-black/20 rounded px-1 py-0.5 placeholder-green-900'

function HistoryRow({ row, onDelete }: { row: SessionHistoryRow; onDelete: () => void }) {
  const save = (field: keyof Omit<SessionHistoryRow, 'id'>, value: string) => {
    updateSessionHistoryRow(row.id, { [field]: value })
  }
  const handleDateBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const formatted = formatDateInput(e.target.value)
    if (formatted !== e.target.value) e.target.value = formatted
    save('date', e.target.value)
  }
  const handleAmountBlur = (e: React.FocusEvent<HTMLInputElement>, field: keyof Omit<SessionHistoryRow, 'id'>) => {
    const formatted = formatAmountInput(e.target.value)
    if (formatted !== e.target.value) e.target.value = formatted
    save(field, e.target.value)
  }
  return (
    <tr className="hover:bg-black/10 group" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <td className="py-1.5 pr-2" style={{ borderRight: '1px solid rgba(255,255,255,0.08)' }}>
        <input key={row.id + '-date'} defaultValue={row.date} placeholder="ddmmyy or d/m/yy" onChange={(e) => save('date', e.target.value)} onBlur={handleDateBlur} className={`${cellCls} text-left text-green-100 w-32`} />
      </td>
      <td className="py-1.5 px-1"><input key={row.id + '-j1a'} defaultValue={row.j1Amount} onChange={(e) => save('j1Amount', e.target.value)} onBlur={(e) => handleAmountBlur(e, 'j1Amount')} className={cellCls} /></td>
      <td className="py-1.5 px-1" style={{ borderRight: '1px solid rgba(255,255,255,0.08)' }}><input key={row.id + '-j1b'} defaultValue={row.j1Balls} onChange={(e) => save('j1Balls', e.target.value)} className={cellCls} /></td>
      <td className="py-1.5 px-1"><input key={row.id + '-j2a'} defaultValue={row.j2Amount} onChange={(e) => save('j2Amount', e.target.value)} onBlur={(e) => handleAmountBlur(e, 'j2Amount')} className={cellCls} /></td>
      <td className="py-1.5 px-1" style={{ borderRight: '1px solid rgba(255,255,255,0.08)' }}><input key={row.id + '-j2b'} defaultValue={row.j2Balls} onChange={(e) => save('j2Balls', e.target.value)} className={cellCls} /></td>
      <td className="py-1.5 px-1"><input key={row.id + '-j3a'} defaultValue={row.j3Amount} onChange={(e) => save('j3Amount', e.target.value)} onBlur={(e) => handleAmountBlur(e, 'j3Amount')} className={cellCls} /></td>
      <td className="py-1.5 px-1"><input key={row.id + '-j3b'} defaultValue={row.j3Balls} onChange={(e) => save('j3Balls', e.target.value)} className={cellCls} /></td>
      <td className="py-1.5 pl-2 text-center w-6">
        <button onClick={onDelete} title="Delete row" className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-300 transition-opacity text-base leading-none">×</button>
      </td>
    </tr>
  )
}

// Shared number input style
const numInputCls = 'rounded px-2 py-1.5 text-white font-semibold tabular-nums w-full outline-none'
const numInputStyle = { background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }

export default function JackpotsScreen() {
  const jackpots = useGameStore((s) => s.jackpots)
  const pastHousesCount = useGameStore((s) => s.pastHouses.length)
  const currentHouseNumber = useGameStore((s) => s.currentHouse?.number ?? null)
  const sessionTitle = useGameStore((s) => s.sessionTitle)
  const housePrizes = useGameStore((s) => s.housePrizes)
  const houseColours = useGameStore((s) => s.houseColours)
  const setSessionTitle = useGameStore((s) => s.setSessionTitle)
  const displayDelaySeconds = useGameStore((s) => s.displayDelaySeconds)
  const setDisplayDelaySeconds = useGameStore((s) => s.setDisplayDelaySeconds)
  const autoLineCallSeconds = useGameStore((s) => s.autoLineCallSeconds)
  const setAutoLineCallSeconds = useGameStore((s) => s.setAutoLineCallSeconds)
  const updateJackpot = useGameStore((s) => s.updateJackpot)
  const updateHousePrize = useGameStore((s) => s.updateHousePrize)
  const updateHouseColour = useGameStore((s) => s.updateHouseColour)
  const resetSession       = useGameStore((s) => s.resetSession)
  const celebrationPreview = useGameStore((s) => s.celebrationPreview)
  const previewCelebration = useGameStore((s) => s.previewCelebration)

  const { rows, addRow, deleteRow } = useSessionHistory()


  const handleEndSession = () => {
    if (confirm('End session? This will reset all session data and exit the app.')) {
      resetSession()
      window.electronAPI?.endSession()
    }
  }

  return (
    <div className="w-screen min-h-[100dvh] flex flex-col p-4 max-w-[1400px] mx-auto pb-10">
      {/* ── Nav bar ── */}
      <div className="flex justify-end items-center gap-2 mb-3 pb-3 border-b border-white/10">
        <button onClick={() => openScreen('/calls')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(15,118,110,0.40)', border: '1px solid rgba(20,184,166,0.55)', color: '#5eead4' }}>
          📝 Call Phrases →
        </button>
        <button onClick={() => openScreen('/jackpot-draw')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(146,64,14,0.40)', border: '1px solid rgba(251,191,36,0.55)', color: '#fde68a' }}>
          🎰 Jackpot Draw →
        </button>
        <button onClick={() => openScreen('/caller')}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(88,28,135,0.40)', border: '1px solid rgba(168,85,247,0.55)', color: '#d8b4fe' }}>
          🎙 Caller Screen →
        </button>
        <button onClick={handleEndSession}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:brightness-110 cursor-pointer"
          style={{ background: 'rgba(136,19,55,0.40)', border: '1px solid rgba(244,63,94,0.55)', color: '#fda4af' }}>
          ⏹ End Session
        </button>
      </div>

      <header className="flex items-baseline justify-between mb-5 shrink-0">
        <div className="flex items-baseline gap-2">
          <h1 className="text-3xl font-bold text-amber-300">Session Setup</h1>
          <span className="text-xs text-gray-500 tabular-nums">v{__APP_VERSION__}</span>
        </div>
        <div className="text-sm text-gray-500">
          {currentHouseNumber !== null ? `Currently on house #${currentHouseNumber}` : `${pastHousesCount} houses played`}
        </div>
      </header>

      {/* Session title */}
      <section className="rounded-xl p-5 mb-5 shrink-0" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider mb-3">Session Title</h2>
        <input
          type="text"
          value={sessionTitle}
          onChange={(e) => setSessionTitle(e.target.value)}
          placeholder="e.g. Friday Night Bingo — May 2026"
          className="w-full rounded-lg px-4 py-3 text-xl font-semibold text-white placeholder-green-700 focus:border-amber-400 outline-none"
          style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }}
        />
        <p className="text-xs text-green-200/60 mt-2">Displayed as a banner on the Player screen.</p>
      </section>

      {/* Caller → Player delay */}
      <section className="rounded-xl p-5 mb-5 shrink-0" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider mb-3">Caller → Player Delay</h2>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            max={3}
            step={0.1}
            value={displayDelaySeconds}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDisplayDelaySeconds(Number(e.target.value))}
            className="rounded-lg px-4 py-3 text-xl font-semibold text-white tabular-nums outline-none focus:border-amber-400 w-32"
            style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }}
          />
          <span className="text-green-200/70 text-sm">seconds (0–3)</span>
        </div>
        <p className="text-xs text-green-200/60 mt-2">How long a called number is held back before it appears on the Player screen. Set to 0 for no delay.</p>
      </section>

      {/* Automatic Line Called */}
      <section className="rounded-xl p-5 mb-5 shrink-0" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider mb-3">Automatic Line Called</h2>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            max={300}
            step={1}
            value={autoLineCallSeconds}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setAutoLineCallSeconds(Number(e.target.value))}
            className="rounded-lg px-4 py-3 text-xl font-semibold text-white tabular-nums outline-none focus:border-amber-400 w-32"
            style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }}
          />
          <span className="text-green-200/70 text-sm">seconds (0 = off)</span>
        </div>
        <p className="text-xs text-green-200/60 mt-2">While playing for a line, if no new number is drawn for this long, Line Called is switched on automatically so you can confirm it or mark it a false call. Never used for the full house.</p>
      </section>

      {/* Tablet control (laptop app only) */}
      <TabletControlPanel />

      {/* House prizes — now with jackpot columns */}
      <section className="rounded-xl p-5" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider mb-1">
          Houses — Colours, Prizes &amp; Jackpots
        </h2>
        <p className="text-xs text-green-200/60 mb-4">
          Set the ticket colour, line/house prizes and jackpot for each house.
          Editing House&nbsp;1 prizes copies the line &amp; house values to Houses&nbsp;2–10 automatically.
          Set <strong className="text-gray-300">Jackpot £</strong> to <strong className="text-gray-300">0</strong> for no jackpot on that house.
          Up to 3 jackpots can be assigned across the session.
        </p>

        {/* Column header */}
        <div className="grid items-center gap-2 mb-1 px-4 text-[10px] uppercase tracking-wider text-green-200/50"
          style={{ gridTemplateColumns: '130px 1fr 1fr 1fr 1fr' }}>
          <span>House / Colour</span>
          <span className="text-center text-blue-300/70">Line £</span>
          <span className="text-center text-amber-300/70">House £</span>
          <span className="text-center text-teal-300/70">Jackpot £</span>
          <span className="text-center text-teal-300/70">Win in N balls or fewer</span>
        </div>

        <div className="flex flex-col gap-2">
          {Array.from({ length: 10 }, (_, i) => i).map((i) => {
            const prize = housePrizes[i]
            const houseNum = i + 1
            const isCurrent = currentHouseNumber === houseNum
            const isPast = houseNum <= pastHousesCount
            return (
              <div
                key={i}
                className={`grid items-center gap-2 rounded-lg px-4 py-2 ${isPast ? 'opacity-60' : ''}`}
                style={{
                  gridTemplateColumns: '130px 1fr 1fr 1fr 1fr',
                  background: isCurrent ? 'rgba(88,28,135,0.25)' : 'rgba(0,0,0,0.20)',
                  border: isCurrent ? '1px solid rgb(168,85,247)' : '1px solid rgba(255,255,255,0.10)',
                }}
              >
                {/* Colour */}
                <div className="flex flex-col gap-1">
                  <div className="font-bold text-white text-[10px] uppercase tracking-wide">
                    House #{houseNum}{isCurrent && <span className="ml-1 text-purple-300">(live)</span>}
                  </div>
                  <input
                    type="text"
                    value={houseColours[i]}
                    onChange={(e) => updateHouseColour(i, e.target.value)}
                    placeholder="Ticket colour"
                    className="rounded px-2 py-1 text-white text-sm font-semibold focus:border-amber-400 outline-none w-full"
                    style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.15)' }}
                  />
                </div>
                {/* Line £ */}
                <input
                  type="number" min={0}
                  value={prize.linePrize}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(i, { linePrize: Number(e.target.value) || 0 })}
                  className={`${numInputCls} focus:border-blue-400`}
                  style={numInputStyle}
                />
                {/* House £ */}
                <input
                  type="number" min={0}
                  value={prize.housePrize}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(i, { housePrize: Number(e.target.value) || 0 })}
                  className={`${numInputCls} focus:border-amber-400`}
                  style={numInputStyle}
                />
                {/* Jackpot £ */}
                <input
                  type="number" min={0}
                  value={prize.jackpotAmount}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(i, { jackpotAmount: Number(e.target.value) || 0 })}
                  className={`${numInputCls} focus:border-teal-400`}
                  style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(20,184,166,0.30)' }}
                />
                {/* Win in ≤N balls */}
                <input
                  type="number" min={0} max={90}
                  value={prize.jackpotMaxBalls}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(i, { jackpotMaxBalls: Math.max(0, Math.min(90, Number(e.target.value) || 0)) })}
                  disabled={prize.jackpotAmount === 0}
                  className={`${numInputCls} focus:border-teal-400 disabled:opacity-30`}
                  style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(20,184,166,0.30)' }}
                />
              </div>
            )
          })}

          {/* House 11 — full house only, no Line col */}
          {(() => {
            const prize = housePrizes[10]
            const isCurrent = currentHouseNumber === 11
            const isPast = 11 <= pastHousesCount
            return (
              <div
                className={`grid items-center gap-2 rounded-lg px-4 py-2 ${isPast ? 'opacity-60' : ''}`}
                style={{
                  gridTemplateColumns: '130px 1fr 1fr 1fr 1fr',
                  background: isCurrent ? 'rgba(88,28,135,0.25)' : 'rgba(0,0,0,0.20)',
                  border: isCurrent ? '2px solid rgb(168,85,247)' : '2px solid rgba(251,191,36,0.35)',
                }}
              >
                <div className="flex flex-col gap-1">
                  <div className="font-bold text-amber-300 text-[10px] uppercase tracking-wide">
                    House #11{isCurrent && <span className="ml-1 text-purple-300">(live)</span>}
                    <span className="ml-1 text-amber-400/60 font-normal normal-case">Full house only</span>
                  </div>
                  <input
                    type="text"
                    value={houseColours[10]}
                    onChange={(e) => updateHouseColour(10, e.target.value)}
                    placeholder="Ticket colour"
                    className="rounded px-2 py-1 text-white text-sm font-semibold focus:border-amber-400 outline-none w-full"
                    style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(251,191,36,0.40)' }}
                  />
                </div>
                <div className="text-green-200/30 text-xs italic text-center">No line</div>
                {/* House £ */}
                <input
                  type="number" min={0}
                  value={prize.housePrize}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(10, { housePrize: Number(e.target.value) || 0 })}
                  className={`${numInputCls} focus:border-amber-400`}
                  style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(251,191,36,0.40)' }}
                />
                {/* Jackpot £ */}
                <input
                  type="number" min={0}
                  value={prize.jackpotAmount}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(10, { jackpotAmount: Number(e.target.value) || 0 })}
                  className={`${numInputCls} focus:border-teal-400`}
                  style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(20,184,166,0.30)' }}
                />
                {/* Win in ≤N balls */}
                <input
                  type="number" min={0} max={90}
                  value={prize.jackpotMaxBalls}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => updateHousePrize(10, { jackpotMaxBalls: Math.max(0, Math.min(90, Number(e.target.value) || 0)) })}
                  disabled={prize.jackpotAmount === 0}
                  className={`${numInputCls} focus:border-teal-400 disabled:opacity-30`}
                  style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(20,184,166,0.30)' }}
                />
              </div>
            )
          })()}
        </div>
      </section>

      {/* Jackpot History */}
      <section className="rounded-xl p-5 mt-5" style={{ background: 'rgba(0,0,0,0.20)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-amber-300 uppercase tracking-wider">Jackpot History</h2>
          <button onClick={addRow} className="px-3 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white font-semibold text-xs">+ Add row</button>
        </div>
        <p className="text-xs text-green-200/60 mb-4">
          Enter dates as <span className="font-mono text-gray-400">ddmmyy</span> — auto-formatted on leaving the field.
          Keeps the last 20 sessions; the oldest row is removed when a new one is added. All values are entered manually.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-gray-400 text-xs uppercase tracking-wide">
                <th rowSpan={2} className="text-left pb-1 pr-3 font-semibold border-b-2 border-r border-white/15 align-bottom min-w-[7rem]">Date</th>
                {([0, 1, 2] as const).map((i) => (
                  <th key={i} colSpan={2} className={`text-center pb-1 px-3 font-semibold border-b-2 ${i < 2 ? 'border-r' : ''} border-white/15`}>
                    <input
                      type="text"
                      value={jackpots[i].label}
                      onChange={(e) => updateJackpot(jackpots[i].id, { label: e.target.value })}
                      className="w-full bg-transparent text-center text-amber-200 font-semibold outline-none border-0 focus:bg-black/20 rounded px-1"
                    />
                  </th>
                ))}
                <th className="border-b-2 border-white/15 w-6" />
              </tr>
              <tr className="text-gray-500 text-xs">
                <th className="text-center pb-2 px-2 font-medium border-b border-white/10 w-16">Amount</th>
                <th className="text-center pb-2 px-2 font-medium border-b border-r border-white/10 w-14">Balls</th>
                <th className="text-center pb-2 px-2 font-medium border-b border-white/10 w-16">Amount</th>
                <th className="text-center pb-2 px-2 font-medium border-b border-r border-white/10 w-14">Balls</th>
                <th className="text-center pb-2 px-2 font-medium border-b border-white/10 w-16">Amount</th>
                <th className="text-center pb-2 px-2 font-medium border-b border-white/10 w-14">Balls</th>
                <th className="border-b border-white/10 w-6" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} className="py-5 text-center text-gray-500 text-sm italic">No history yet — click "+ Add row" to record a session result.</td></tr>
              ) : (
                rows.map((row) => <HistoryRow key={row.id} row={row} onDelete={() => deleteRow(row.id)} />)
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Preview Celebrations ── */}
      <section className="rounded-xl p-5 mt-5" style={{ background: 'rgba(88,28,135,0.12)', border: '1px solid rgba(168,85,247,0.28)' }}>
        <h2 className="text-lg font-bold text-purple-300 uppercase tracking-wider mb-1">🎭 Preview Celebrations</h2>
        <p className="text-xs text-green-200/60 mb-4">
          Click any effect below to preview it full-screen. During a live game a random effect plays on each house win.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {ALL_KINDS.map((k) => (
            <button
              key={k}
              onClick={() => previewCelebration(k)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-left transition-all hover:brightness-125 active:scale-95 cursor-pointer"
              style={{
                background: 'rgba(88,28,135,0.30)',
                border: '1px solid rgba(168,85,247,0.35)',
                color: '#e9d5ff',
              }}>
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </section>

      <CelebrationOverlay previewTrigger={celebrationPreview} winId={null} calledNumbers={[]} />
    </div>
  )
}
