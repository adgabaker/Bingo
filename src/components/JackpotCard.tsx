import type { Jackpot } from '../types'

function statusBadge(status: Jackpot['status'], extraClasses = '') {
  const base = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-semibold uppercase tracking-wide ${extraClasses}`
  switch (status) {
    case 'won':
      return <span className={`${base} bg-emerald-500/30 text-emerald-300`}>✓ Won</span>
    case 'lost-rolled-over':
      return <span className={`${base} bg-rose-500/30 text-rose-300`}>↻ Rolled over</span>
    default:
      return <span className={`${base} bg-gray-700 text-gray-300`}>● Pending</span>
  }
}

interface DisplayProps {
  jackpot: Jackpot
}

export function JackpotCardDisplay({ jackpot }: DisplayProps) {
  return (
    <div className="rounded-xl ring-1 ring-white/10" style={{ padding: 'clamp(0.6rem, 1.5vh, 1rem)', background: 'rgba(0,0,0,0.25)' }}>
      <div className="flex items-center justify-between mb-1">
        <div className="text-amber-300 uppercase tracking-wider font-bold" style={{ fontSize: 'clamp(0.85rem, 1.7vh, 1.15rem)' }}>
          {jackpot.label}
        </div>
        {statusBadge(jackpot.status)}
      </div>
      <div className="text-white font-black tabular-nums leading-none" style={{ fontSize: 'clamp(1.5rem, 3.5vh, 2.5rem)' }}>
        £{jackpot.amount.toLocaleString()}
      </div>
      {jackpot.rolloverFrom > 0 && (
        <div className="mt-1 text-amber-300/70 text-xs">
          Includes £{jackpot.rolloverFrom.toLocaleString()} rollover
        </div>
      )}
    </div>
  )
}

interface EditableProps {
  jackpot: Jackpot
  onChange: (partial: Partial<Jackpot>) => void
}

export function JackpotCardEditable({ jackpot, onChange }: EditableProps) {
  return (
    <div className="rounded-xl p-5 flex flex-col gap-3" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.12)' }}>
      <div className="flex items-center justify-between">
        <input
          type="text"
          value={jackpot.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="bg-transparent text-amber-300 uppercase tracking-wider font-bold text-xl border-b border-gray-600 focus:border-amber-400 outline-none flex-1"
        />
        {statusBadge(jackpot.status, 'ml-2')}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm text-gray-400 uppercase tracking-wide">Prize pool amount (£)</span>
        <input
          type="number"
          min={0}
          value={jackpot.amount}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange({ amount: Number(e.target.value) || 0 })}
          className="bg-gray-900 border border-gray-700 rounded px-3 py-2 text-2xl font-bold text-white tabular-nums"
        />
      </label>

      {jackpot.rolloverFrom > 0 && (
        <div className="text-xs text-amber-300/80">
          Includes £{jackpot.rolloverFrom.toLocaleString()} rollover from previous session
        </div>
      )}
    </div>
  )
}
