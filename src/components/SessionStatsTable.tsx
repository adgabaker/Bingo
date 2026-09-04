import type { House } from '../types'

interface Props {
  pastHouses: House[]
  currentHouse: House | null
}

const ALL_HOUSES = Array.from({ length: 11 }, (_, i) => i + 1)

export default function SessionStatsTable({ pastHouses, currentHouse }: Props) {
  const completedWithLine = pastHouses.filter((h) => h.number <= 10 && h.lineWonAtBall !== null)
  const completedWithHouse = pastHouses.filter((h) => h.winnerCalledAtBall !== null)

  const avgLine =
    completedWithLine.length > 0
      ? Math.round(completedWithLine.reduce((s, h) => s + h.lineWonAtBall!, 0) / completedWithLine.length)
      : null
  const avgHouse =
    completedWithHouse.length > 0
      ? Math.round(completedWithHouse.reduce((s, h) => s + h.winnerCalledAtBall!, 0) / completedWithHouse.length)
      : null
  // No "Avg" for the Next row — it's a random ball number, not a speed metric,
  // so averaging it wouldn't mean anything.

  // Build lookup maps for quick access
  const pastByNumber = new Map(pastHouses.map((h) => [h.number, h]))

  return (
    <div className="rounded-xl px-3 py-2 shrink-0 w-full"
      style={{ background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.12)' }}>
      <table className="text-xs border-collapse w-full">
        <thead>
          <tr>
            <th className="text-left pr-3 pb-1 font-semibold text-green-200/60 w-10" />
            {ALL_HOUSES.map((n) => {
              const isCurrent = currentHouse?.number === n
              const isPast = pastByNumber.has(n)
              return (
                <th
                  key={n}
                  className={`text-center px-1.5 pb-1 font-semibold tabular-nums
                    ${isCurrent ? 'text-white' : isPast ? 'text-green-200/50' : 'text-green-200/25'}`}
                  style={{ minWidth: '1.8rem' }}
                >
                  #{n}
                </th>
              )
            })}
            <th className="text-center px-2 pb-1 font-semibold text-yellow-300/70 text-[10px] uppercase tracking-wide"
              style={{ borderLeft: '1px solid rgba(255,255,255,0.12)' }}>
              Avg
            </th>
          </tr>
        </thead>
        <tbody>
          {/* Line row */}
          <tr>
            <td className="pr-3 py-0.5 font-semibold text-blue-300 text-[10px] uppercase tracking-wide">Line</td>
            {ALL_HOUSES.map((n) => {
              const isCurrent = currentHouse?.number === n
              const past = pastByNumber.get(n)
              let val: string | number = '·'
              let cls = 'text-green-200/20'

              if (n > 10) {
                val = 'N/A'; cls = 'text-green-200/20'
              } else if (past) {
                val = past.lineWonAtBall ?? '—'
                cls = 'text-blue-300 opacity-70'
              } else if (isCurrent) {
                const gp = currentHouse!.gamePhase
                if (gp === 'line' || gp === 'line-checking') {
                  val = '…'
                } else {
                  // Line is done for this house — read the confirmed ball count directly
                  // rather than waiting for the whole house to finish and land in pastHouses.
                  val = currentHouse!.lineWonAtBall ?? '—'
                }
                cls = 'text-blue-300 font-bold'
              }

              return (
                <td key={n} className={`text-center tabular-nums px-1.5 py-0.5 ${cls}`}>{val}</td>
              )
            })}
            <td className="text-center tabular-nums px-2 py-0.5 text-blue-200 font-bold"
              style={{ borderLeft: '1px solid rgba(255,255,255,0.12)' }}>
              {avgLine ?? '—'}
            </td>
          </tr>
          {/* House row */}
          <tr>
            <td className="pr-3 py-0.5 font-semibold text-amber-300 text-[10px] uppercase tracking-wide">House</td>
            {ALL_HOUSES.map((n) => {
              const isCurrent = currentHouse?.number === n
              const past = pastByNumber.get(n)
              let val: string | number = '·'
              let cls = 'text-green-200/20'

              if (past) {
                val = past.winnerCalledAtBall ?? '—'
                cls = 'text-amber-300 opacity-70'
              } else if (isCurrent) {
                val = '…'
                cls = 'text-amber-300 font-bold'
              }

              return (
                <td key={n} className={`text-center tabular-nums px-1.5 py-0.5 ${cls}`}>{val}</td>
              )
            })}
            <td className="text-center tabular-nums px-2 py-0.5 text-amber-200 font-bold"
              style={{ borderLeft: '1px solid rgba(255,255,255,0.12)' }}>
              {avgHouse ?? '—'}
            </td>
          </tr>
          {/* Next row — "what would the next ball have been?", caller-only trivia */}
          <tr>
            <td className="pr-3 py-0.5 font-semibold text-purple-300 text-[10px] uppercase tracking-wide">Next</td>
            {ALL_HOUSES.map((n) => {
              const isCurrent = currentHouse?.number === n
              const past = pastByNumber.get(n)
              let val: string | number = '·'
              let cls = 'text-green-200/20'

              if (past) {
                val = past.previewNextBall ?? '—'
                cls = 'text-purple-300 opacity-70'
              } else if (isCurrent) {
                val = '—'
                cls = 'text-purple-300 font-bold'
              }

              return (
                <td key={n} className={`text-center tabular-nums px-1.5 py-0.5 ${cls}`}>{val}</td>
              )
            })}
            <td className="text-center tabular-nums px-2 py-0.5 text-purple-200/40"
              style={{ borderLeft: '1px solid rgba(255,255,255,0.12)' }}>
              —
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
