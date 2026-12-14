import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Jackpot, House, PendingRollover, JackpotId, LastWinEvent, JackpotResult, GamePhase, HousePrize } from '../types'
import { drawNext as drawNextImpl } from '../lib/drawNext'
import { addJackpotHistoryEntries } from '../lib/jackpotHistory'
import { publishState, netSyncActive, startNetSync, useNetStatus } from '../lib/netSync'

function defaultHousePrizes(): HousePrize[] {
  return Array.from({ length: 11 }, () => ({ linePrize: 0, housePrize: 0, jackpotAmount: 0, jackpotMaxBalls: 45, jackpotSlot: null }))
}

const DEFAULT_TICKET_COLOURS = [
  'Orange', 'Grey', 'Blue', 'Peach', 'Yellow',
  'Red', 'Lilac', 'Brown', 'Pink', 'Green', 'Medium Blue',
]

function defaultHouseColours(): string[] {
  return DEFAULT_TICKET_COLOURS.slice()
}

interface DataSlice {
  sessionId: string
  sessionTitle: string
  currentHouse: House | null
  pastHouses: House[]
  jackpots: [Jackpot, Jackpot, Jackpot]
  pendingRollovers: PendingRollover[]
  lastWinEvent: LastWinEvent | null
  housePrizes: HousePrize[]
  houseColours: string[]
  customPhrases: Record<number, string>
  customResponses: Record<number, string>
  displayDelaySeconds: number
  // Seconds of no new draw (while playing for a line) before Line Called is
  // triggered automatically, so the caller can't forget to call it. 0 = off.
  autoLineCallSeconds: number
}

interface Actions {
  // ── Celebration preview (non-persisted) ───────────────────────
  celebrationPreview: { kind: string; id: string } | null
  previewCelebration: (kind: string) => void
  // ─────────────────────────────────────────────────────────────
  startNewHouse: () => void
  drawNext: () => void
  callLine: () => void
  cancelLine: () => void
  confirmLineChecked: () => void
  callHouse: () => void
  cancelHouse: () => void
  confirmHouseChecked: () => void
  updateJackpot: (id: JackpotId, partial: Partial<Jackpot>) => void
  markJackpotWon: (id: JackpotId) => void
  markJackpotLost: (id: JackpotId) => void
  applyRollover: (id: JackpotId, rolloverIndex: number) => void
  removeRollover: (rolloverIndex: number) => void
  resetSession: () => void
  resetJackpots: () => void
  dismissWinOverlay: () => void
  applyJackpotDraw: (assignments: { houseNum: number; amount: number; maxBalls: number; jackpotSlot: number }[]) => void
  setSessionTitle: (title: string) => void
  setDisplayDelaySeconds: (seconds: number) => void
  setAutoLineCallSeconds: (seconds: number) => void
  updateHousePrize: (houseIndex: number, partial: Partial<HousePrize>) => void
  updateHouseColour: (houseIndex: number, colour: string) => void
  updateCustomPhrase: (num: number, phrase: string) => void
  resetCustomPhrase: (num: number) => void
  resetCustomPhrases: () => void
  updateCustomResponse: (num: number, response: string) => void
  resetCustomResponse: (num: number) => void
  resetCustomResponses: () => void
}

type Store = DataSlice & Actions

function defaultJackpots(): [Jackpot, Jackpot, Jackpot] {
  return [
    { id: 'A', label: 'Jackpot 1', amount: 100, rolloverFrom: 0, status: 'pending' },
    { id: 'B', label: 'Jackpot 2', amount: 100, rolloverFrom: 0, status: 'pending' },
    { id: 'C', label: 'Jackpot 3', amount: 100, rolloverFrom: 0, status: 'pending' },
  ]
}

function newSessionId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function newHouse(number: number): House {
  const gamePhase: GamePhase = number <= 10 ? 'line' : 'full-house'
  return { number, startedAt: Date.now(), endedAt: null, callsInOrder: [], lineWonAtBall: null, winnerCalledAtBall: null, gamePhase, previewNextBall: null }
}

export const useGameStore = create<Store>()(
  persist(
    (set, get) => ({
      // Non-persisted preview trigger
      celebrationPreview: null,
      previewCelebration: (kind) => set({ celebrationPreview: { kind, id: Date.now().toString(36) } }),

      sessionId: newSessionId(),
      sessionTitle: '',
      currentHouse: null,
      pastHouses: [],
      jackpots: defaultJackpots(),
      pendingRollovers: [],
      lastWinEvent: null,
      housePrizes: defaultHousePrizes(),
      houseColours: defaultHouseColours(),
      customPhrases: {},
      customResponses: {},
      displayDelaySeconds: 3,
      autoLineCallSeconds: 15,

      setSessionTitle: (title) => set({ sessionTitle: title }),

      setDisplayDelaySeconds: (seconds) => {
        set({ displayDelaySeconds: Math.max(0, Math.min(3, Number.isFinite(seconds) ? seconds : 3)) })
      },

      setAutoLineCallSeconds: (seconds) => {
        set({ autoLineCallSeconds: Math.max(0, Math.min(300, Number.isFinite(seconds) ? Math.round(seconds) : 15)) })
      },

      updateHouseColour: (houseIndex, colour) => {
        const colours = get().houseColours.map((c, i) => i === houseIndex ? colour : c)
        set({ houseColours: colours })
      },

      updateHousePrize: (houseIndex, partial) => {
        const prizes = get().housePrizes.map((p, i) => {
          if (i === houseIndex) return { ...p, ...partial }
          // When house 1 (index 0) line/house prizes are edited, copy to houses 2–10 (indices 1–9)
          // But NOT jackpot fields — those are set individually per house
          if (houseIndex === 0 && i >= 1 && i <= 9) {
            const nonJackpot: Partial<HousePrize> = {}
            if ('linePrize' in partial) nonJackpot.linePrize = partial.linePrize
            if ('housePrize' in partial) nonJackpot.housePrize = partial.housePrize
            return Object.keys(nonJackpot).length > 0 ? { ...p, ...nonJackpot } : p
          }
          return p
        })
        set({ housePrizes: prizes })
      },

      updateCustomPhrase: (num, phrase) => {
        set({ customPhrases: { ...get().customPhrases, [num]: phrase } })
      },

      resetCustomPhrase: (num) => {
        const current = { ...get().customPhrases }
        delete current[num]
        set({ customPhrases: current })
      },

      resetCustomPhrases: () => {
        set({ customPhrases: {} })
      },

      updateCustomResponse: (num, response) => {
        set({ customResponses: { ...get().customResponses, [num]: response } })
      },

      resetCustomResponse: (num) => {
        const current = { ...get().customResponses }
        delete current[num]
        set({ customResponses: current })
      },

      resetCustomResponses: () => {
        set({ customResponses: {} })
      },

      startNewHouse: () => {
        if (get().currentHouse) return
        const houseNumber = get().pastHouses.length + 1
        set({ currentHouse: newHouse(houseNumber), lastWinEvent: null })
      },

      drawNext: () => {
        const cur = get().currentHouse
        if (!cur) return
        if (cur.gamePhase === 'line-checking' || cur.gamePhase === 'house-checking') return
        const n = drawNextImpl(cur.callsInOrder)
        if (n === null) return
        set({ currentHouse: { ...cur, callsInOrder: [...cur.callsInOrder, n] } })
      },

      callLine: () => {
        const cur = get().currentHouse
        if (!cur || cur.gamePhase !== 'line') return
        set({ currentHouse: { ...cur, gamePhase: 'line-checking' } })
      },

      cancelLine: () => {
        const cur = get().currentHouse
        if (!cur || cur.gamePhase !== 'line-checking') return
        set({ currentHouse: { ...cur, gamePhase: 'line' } })
      },

      confirmLineChecked: () => {
        const cur = get().currentHouse
        if (!cur || cur.gamePhase !== 'line-checking') return
        set({ currentHouse: { ...cur, gamePhase: 'full-house', lineWonAtBall: cur.callsInOrder.length } })
      },

      callHouse: () => {
        const cur = get().currentHouse
        if (!cur || cur.callsInOrder.length === 0) return
        if (cur.gamePhase === 'line-checking' || cur.gamePhase === 'house-checking') return
        // A house can't be won on the same ball the line was won on — at least
        // one more ball must be drawn after the line is confirmed.
        if (cur.lineWonAtBall !== null && cur.callsInOrder.length <= cur.lineWonAtBall) return
        set({ currentHouse: { ...cur, gamePhase: 'house-checking' } })
      },

      cancelHouse: () => {
        const cur = get().currentHouse
        if (!cur || cur.gamePhase !== 'house-checking') return
        set({ currentHouse: { ...cur, gamePhase: 'full-house' } })
      },

      confirmHouseChecked: () => {
        const cur = get().currentHouse
        if (!cur || cur.gamePhase !== 'house-checking') return
        const ballCount = cur.callsInOrder.length
        const endedAt = Date.now()

        // Draw one extra ball purely to answer "what would the next ball have
        // been?" — never added to callsInOrder, never shown on the Player Screen.
        const previewNextBall = drawNextImpl(cur.callsInOrder)

        const ended: House = { ...cur, endedAt, winnerCalledAtBall: ballCount, previewNextBall }

        const jackpotResults: JackpotResult[] = []

        // Resolve jackpot from the house's own prize settings — the explicit
        // jackpotSlot recorded when the jackpot draw was applied, not a
        // recomputed position, so renames/reordering can't drift it out of sync.
        const housePrize = get().housePrizes[cur.number - 1]
        let updatedJackpots = get().jackpots

        if (housePrize && housePrize.jackpotAmount > 0) {
          const slotIndex = housePrize.jackpotSlot
          const jackpotSlot = slotIndex !== null && slotIndex >= 0 && slotIndex < 3 ? get().jackpots[slotIndex] : null

          const won = ballCount <= housePrize.jackpotMaxBalls
          const outcome: Jackpot['status'] = won ? 'won' : 'lost-rolled-over'

          jackpotResults.push({
            id: jackpotSlot?.id ?? 'A',
            label: jackpotSlot?.label ?? 'Jackpot',
            amount: housePrize.jackpotAmount,
            maxBalls: housePrize.jackpotMaxBalls,
            outcome,
          })

          // Update the jackpot slot status
          if (jackpotSlot) {
            updatedJackpots = get().jackpots.map(j =>
              j.id === jackpotSlot.id ? { ...j, status: outcome } : j
            ) as [Jackpot, Jackpot, Jackpot]
          }
        }

        // The jackpot log lives on the laptop. If the house is confirmed on the
        // tablet, the laptop records it when the result arrives (see applyRemote).
        if (useNetStatus.getState().mode !== 'remote') {
          addJackpotHistoryEntries(jackpotResults, get().sessionTitle, endedAt, ballCount)
        }

        const winEvent: LastWinEvent = {
          id: `${cur.number}-${endedAt}`,
          houseNumber: cur.number,
          ballCount,
          endedAt,
          jackpotResults,
          previewNextBall,
        }

        set({
          currentHouse: null,
          pastHouses: [...get().pastHouses, ended],
          jackpots: updatedJackpots,
          lastWinEvent: winEvent,
        })
      },

      updateJackpot: (id, partial) => {
        set({ jackpots: get().jackpots.map(j => j.id === id ? { ...j, ...partial } : j) as [Jackpot, Jackpot, Jackpot] })
      },

      markJackpotWon: (id) => { get().updateJackpot(id, { status: 'won' }) },

      markJackpotLost: (id) => {
        const j = get().jackpots.find(x => x.id === id)
        if (!j) return
        if (j.amount > 0 && j.status === 'pending') {
          set({ pendingRollovers: [...get().pendingRollovers, { label: j.label, amount: j.amount, fromSessionAt: Date.now() }] })
        }
        get().updateJackpot(id, { status: 'lost-rolled-over' })
      },

      applyRollover: (id, rolloverIndex) => {
        const ro = get().pendingRollovers[rolloverIndex]
        if (!ro) return
        const j = get().jackpots.find(x => x.id === id)
        if (!j) return
        get().updateJackpot(id, { amount: j.amount + ro.amount, rolloverFrom: j.rolloverFrom + ro.amount })
        set({ pendingRollovers: get().pendingRollovers.filter((_, i) => i !== rolloverIndex) })
      },

      removeRollover: (rolloverIndex) => {
        set({ pendingRollovers: get().pendingRollovers.filter((_, i) => i !== rolloverIndex) })
      },

      // Resets game state only — jackpot amounts carry over, prizes/names/phrases persist
      resetSession: () => {
        const carriedJackpots = get().jackpots.map(j => ({
          ...j,
          status: 'pending' as const,
          rolloverFrom: 0,
        })) as [Jackpot, Jackpot, Jackpot]
        set({ sessionId: newSessionId(), currentHouse: null, pastHouses: [], jackpots: carriedJackpots, lastWinEvent: null })
      },

      resetJackpots: () => { set({ jackpots: defaultJackpots() }) },

      // Called when the caller stops the jackpot-house roller. Clears whichever
      // jackpot amounts are currently assigned to houses, then assigns the
      // drawn houses their amount/balls-needed pulled from today's row in the
      // Jackpot History table.
      applyJackpotDraw: (assignments) => {
        const cleared: HousePrize[] = get().housePrizes.map((p) => ({ ...p, jackpotAmount: 0, jackpotMaxBalls: 45, jackpotSlot: null }))
        for (const a of assignments) {
          const idx = a.houseNum - 1
          if (cleared[idx]) cleared[idx] = { ...cleared[idx], jackpotAmount: a.amount, jackpotMaxBalls: a.maxBalls, jackpotSlot: a.jackpotSlot }
        }
        const refreshedJackpots = get().jackpots.map((j, i) =>
          assignments.some(a => a.jackpotSlot === i) ? { ...j, status: 'pending' as const } : j
        ) as [Jackpot, Jackpot, Jackpot]
        set({ housePrizes: cleared, jackpots: refreshedJackpots })
      },

      dismissWinOverlay: () => { set({ lastWinEvent: null }) },
    }),
    {
      name: 'bingo-session',
      version: 6,
      migrate: (persisted: unknown, fromVersion: number) => {
        const s = persisted as Record<string, unknown>
        if (fromVersion < 1) {
          // Rename stored colour labels: Sky Blue → Blue, Blue → Medium Blue
          if (Array.isArray(s.houseColours)) {
            s.houseColours = (s.houseColours as string[]).map((c) => {
              if (c === 'Sky Blue') return 'Blue'
              if (c === 'Blue') return 'Medium Blue'
              return c
            })
          }
          if (!s.houseColours && Array.isArray((s as Record<string, unknown>).houseNames)) {
            s.houseColours = DEFAULT_TICKET_COLOURS.slice()
          }
        }
        if (fromVersion < 2) {
          // Add jackpotAmount/jackpotMaxBalls to existing housePrizes entries
          if (Array.isArray(s.housePrizes)) {
            s.housePrizes = (s.housePrizes as Record<string, unknown>[]).map(p => ({
              ...p,
              jackpotAmount: p.jackpotAmount ?? 0,
              jackpotMaxBalls: p.jackpotMaxBalls ?? 45,
            }))
          }
          // Strip assignedHouse / maxBalls from jackpots (no longer used)
          if (Array.isArray(s.jackpots)) {
            s.jackpots = (s.jackpots as Record<string, unknown>[]).map(j => {
              // eslint-disable-next-line @typescript-eslint/no-unused-vars
              const { assignedHouse: _a, maxBalls: _m, ...rest } = j as Record<string, unknown>
              return rest
            })
          }
        }
        if (fromVersion < 3) {
          // Add explicit jackpotSlot to existing housePrizes entries (null = not from a draw)
          if (Array.isArray(s.housePrizes)) {
            s.housePrizes = (s.housePrizes as Record<string, unknown>[]).map(p => ({
              ...p,
              jackpotSlot: p.jackpotSlot ?? null,
            }))
          }
          if (!s.customResponses) s.customResponses = {}
        }
        if (fromVersion < 4) {
          // Backfill previewNextBall onto existing pastHouses/currentHouse/lastWinEvent records
          if (Array.isArray(s.pastHouses)) {
            s.pastHouses = (s.pastHouses as Record<string, unknown>[]).map(h => ({
              ...h,
              previewNextBall: h.previewNextBall ?? null,
            }))
          }
          if (s.currentHouse && typeof s.currentHouse === 'object') {
            s.currentHouse = { ...(s.currentHouse as Record<string, unknown>), previewNextBall: (s.currentHouse as Record<string, unknown>).previewNextBall ?? null }
          }
          if (s.lastWinEvent && typeof s.lastWinEvent === 'object') {
            s.lastWinEvent = { ...(s.lastWinEvent as Record<string, unknown>), previewNextBall: (s.lastWinEvent as Record<string, unknown>).previewNextBall ?? null }
          }
        }
        if (fromVersion < 5) {
          // Caller → Player delay became configurable (was a fixed 3s)
          if (typeof s.displayDelaySeconds !== 'number') s.displayDelaySeconds = 3
        }
        if (fromVersion < 6) {
          // Automatic Line Called delay became a setting
          if (typeof s.autoLineCallSeconds !== 'number') s.autoLineCallSeconds = 15
        }
        return s
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (state): DataSlice => ({
        sessionId: state.sessionId,
        sessionTitle: state.sessionTitle,
        currentHouse: state.currentHouse,
        pastHouses: state.pastHouses,
        jackpots: state.jackpots,
        pendingRollovers: state.pendingRollovers,
        lastWinEvent: state.lastWinEvent,
        housePrizes: state.housePrizes,
        houseColours: state.houseColours,
        customPhrases: state.customPhrases,
        customResponses: state.customResponses,
        displayDelaySeconds: state.displayDelaySeconds,
        autoLineCallSeconds: state.autoLineCallSeconds,
      }),
    }
  )
)

// ── Keeping every screen in step ──────────────────────────────
// Laptop windows talk to each other over BroadcastChannel (same machine) and,
// from v1.7.0, to the tablet over the network (lib/netSync.ts). When the network
// link is up it carries everything, in one agreed order; BroadcastChannel is the
// fallback if the network server isn't running.

function pickData(state: Store): DataSlice {
  return {
    sessionId: state.sessionId,
    sessionTitle: state.sessionTitle,
    currentHouse: state.currentHouse,
    pastHouses: state.pastHouses,
    jackpots: state.jackpots,
    pendingRollovers: state.pendingRollovers,
    lastWinEvent: state.lastWinEvent,
    housePrizes: state.housePrizes,
    houseColours: state.houseColours,
    customPhrases: state.customPhrases,
    customResponses: state.customResponses,
    displayDelaySeconds: state.displayDelaySeconds,
    autoLineCallSeconds: state.autoLineCallSeconds,
  }
}

const channel: BroadcastChannel | null =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('bingo-sync') : null

let isApplyingRemote = false

function applyRemote(data: DataSlice) {
  const prevWin = useGameStore.getState().lastWinEvent
  isApplyingRemote = true
  try { useGameStore.setState(data as Partial<Store>) }
  finally { isApplyingRemote = false }
  // A house finished on another screen (e.g. the tablet): make sure the laptop's
  // jackpot log has it. Duplicates are ignored, so every laptop window may do this.
  const win = data.lastWinEvent
  if (win && win.id !== prevWin?.id && useNetStatus.getState().mode !== 'remote') {
    addJackpotHistoryEntries(win.jackpotResults, data.sessionTitle, win.endedAt, win.ballCount)
  }
}

useGameStore.subscribe((state) => {
  if (isApplyingRemote) return
  const data = pickData(state)
  const sentOverNetwork = publishState(data)
  if (!sentOverNetwork && channel && useNetStatus.getState().mode !== 'remote') {
    channel.postMessage({ type: 'state', data })
  }
})

if (channel) {
  channel.onmessage = (e: MessageEvent) => {
    if (netSyncActive()) return // network link is the source of truth while it's up
    if (e.data?.type === 'state' && e.data.data) applyRemote(e.data.data as DataSlice)
  }
}

startNetSync<DataSlice>({
  getData: () => pickData(useGameStore.getState()),
  applyRemote,
})
