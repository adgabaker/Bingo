import type { Jackpot, JackpotHistoryEntry, JackpotResult } from '../types'

/** Resolves a house's jackpot slot index (0/1/2, from HousePrize.jackpotSlot)
 *  to the current label of that jackpot, following renames everywhere the
 *  house's jackpot is displayed. Falls back to a generic label if the slot
 *  is unset or out of range. */
export function resolveJackpotLabel(
  jackpotSlot: number | null | undefined,
  jackpots: [Jackpot, Jackpot, Jackpot]
): string {
  if (jackpotSlot === null || jackpotSlot === undefined || jackpotSlot < 0 || jackpotSlot > 2) return 'Jackpot'
  return jackpots[jackpotSlot]?.label ?? 'Jackpot'
}

const STORAGE_KEY = 'bingo-jackpot-history'

export function getJackpotHistory(): JackpotHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as JackpotHistoryEntry[]
  } catch {
    return []
  }
}

function saveJackpotHistory(entries: JackpotHistoryEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
}

export function addJackpotHistoryEntries(
  results: JackpotResult[],
  sessionTitle: string,
  sessionDate: number,
  ballCount: number
): void {
  if (results.length === 0) return
  const existing = getJackpotHistory()
  const seen = new Set(existing.map((e) => e.id))
  const newEntries: JackpotHistoryEntry[] = results.map((r) => ({
    id: `${sessionDate}-${r.id}`,
    sessionDate,
    sessionTitle,
    jackpotId: r.id,
    jackpotLabel: r.label,
    amount: r.amount,
    maxBalls: r.maxBalls,
    ballsAtResolution: ballCount,
    outcome: r.outcome,
  }))
  // Skip entries already recorded (the same house win can arrive from several
  // laptop windows, or from the tablet, since v1.7.0).
  const fresh = newEntries.filter((e) => !seen.has(e.id))
  if (fresh.length > 0) saveJackpotHistory([...existing, ...fresh])
}

export function updateJackpotHistoryEntry(
  id: string,
  partial: Partial<JackpotHistoryEntry>
): void {
  const entries = getJackpotHistory()
  saveJackpotHistory(entries.map((e) => (e.id === id ? { ...e, ...partial } : e)))
}

export function deleteJackpotHistoryEntry(id: string): void {
  saveJackpotHistory(getJackpotHistory().filter((e) => e.id !== id))
}
