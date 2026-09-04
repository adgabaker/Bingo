export interface SessionHistoryRow {
  id: string
  date: string
  j1Amount: string
  j1Balls: string
  j2Amount: string
  j2Balls: string
  j3Amount: string
  j3Balls: string
}

const STORAGE_KEY = 'bingo-session-history'
const MAX_ROWS = 20

export function getSessionHistory(): SessionHistoryRow[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as SessionHistoryRow[]
  } catch {
    return []
  }
}

function saveSessionHistory(rows: SessionHistoryRow[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
}

export function addSessionHistoryRow(): void {
  const existing = getSessionHistory()
  const newRow: SessionHistoryRow = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    date: '',
    j1Amount: '',
    j1Balls: '',
    j2Amount: '',
    j2Balls: '',
    j3Amount: '',
    j3Balls: '',
  }
  saveSessionHistory([newRow, ...existing].slice(0, MAX_ROWS))
}

export function updateSessionHistoryRow(
  id: string,
  partial: Partial<Omit<SessionHistoryRow, 'id'>>
): void {
  const rows = getSessionHistory()
  saveSessionHistory(rows.map((r) => (r.id === id ? { ...r, ...partial } : r)))
}

export function deleteSessionHistoryRow(id: string): void {
  saveSessionHistory(getSessionHistory().filter((r) => r.id !== id))
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function buildFormattedDate(ddStr: string, mmStr: string, yyStr: string, original: string): string {
  const dd = parseInt(ddStr, 10)
  const mm = parseInt(mmStr, 10) - 1 // 0-indexed
  const yyRaw = parseInt(yyStr, 10)
  const yy = yyStr.length === 4 ? yyRaw - 2000 : yyRaw
  const year = 2000 + yy
  if (dd < 1 || dd > 31 || mm < 0 || mm > 11 || yy < 0 || yy > 99) return original
  const date = new Date(year, mm, dd)
  if (isNaN(date.getTime()) || date.getMonth() !== mm || date.getDate() !== dd) return original
  return `${DAY_NAMES[date.getDay()]} ${String(dd).padStart(2, '0')} ${MONTH_NAMES[mm]} ${String(yy).padStart(2, '0')}`
}

/** Today's date, formatted exactly like the auto-formatted date column (e.g. "Fri 05 Aug 26"). */
export function getTodayFormatted(): string {
  const d = new Date()
  return `${DAY_NAMES[d.getDay()]} ${String(d.getDate()).padStart(2, '0')} ${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear() % 100).padStart(2, '0')}`
}

/** Finds the row whose (already-formatted) date matches today's date, if any. */
export function findTodayRow(rows: SessionHistoryRow[]): SessionHistoryRow | undefined {
  const today = getTodayFormatted()
  return rows.find((r) => r.date.trim() === today)
}

/** Parses a table amount cell ("£100", "100", "") into a number, defaulting to 0. */
export function parseAmountValue(value: string): number {
  const n = Number(String(value).replace(/[£,\s]/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

/** Parses a table balls-needed cell into a whole number, defaulting to 45 when blank/invalid. */
export function parseBallsValue(value: string): number {
  const n = Number(String(value).replace(/[^\d]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.min(90, n) : 45
}

export function formatDateInput(value: string): string {
  const trimmed = value.trim()
  // Pure 6 digits: ddmmyy
  if (/^\d{6}$/.test(trimmed)) {
    return buildFormattedDate(trimmed.slice(0, 2), trimmed.slice(2, 4), trimmed.slice(4, 6), value)
  }
  // d/m/yy  dd/mm/yy  d-m-yy  d.m.yy  (2 or 4 digit year)
  const m = trimmed.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/)
  if (m) {
    return buildFormattedDate(m[1], m[2], m[3], value)
  }
  return value
}

export function formatAmountInput(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('£')) return trimmed
  return `£${trimmed}`
}

export interface TonightSlot {
  slotIndex: number   // 0/1/2 — which Jackpot History column this is
  amount: string
  balls: string
}

/** Decides which 2 of tonight's 3 Jackpot History columns are actually in
 *  play. Primary signal: which 2 of the 3 amount columns are filled in for
 *  today's row — that's what the caller actually typed in, so it's trusted
 *  first. Day-name matching against the jackpot column labels (e.g. a label
 *  containing "Fri") is only a fallback for when the filled-in amounts don't
 *  cleanly resolve to exactly 2 columns. */
export function tonightsSlots(row: SessionHistoryRow, jackpotLabels: [string, string, string]): [TonightSlot, TonightSlot] | null {
  const cols: TonightSlot[] = [
    { slotIndex: 0, amount: row.j1Amount, balls: row.j1Balls },
    { slotIndex: 1, amount: row.j2Amount, balls: row.j2Balls },
    { slotIndex: 2, amount: row.j3Amount, balls: row.j3Balls },
  ]

  const filled = cols.filter((c) => parseAmountValue(c.amount) > 0)
  if (filled.length === 2) return [filled[0], filled[1]]

  const DAY_NAMES_LC = DAY_NAMES.map((d) => d.toLowerCase())
  const today = DAY_NAMES_LC[new Date().getDay()]
  const dayMatched = cols.filter((c) => jackpotLabels[c.slotIndex]?.toLowerCase().includes(today))
  if (dayMatched.length === 2) return [dayMatched[0], dayMatched[1]]

  if (filled.length >= 2) return [filled[0], filled[1]]
  return null
}
