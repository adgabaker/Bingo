export type JackpotId = 'A' | 'B' | 'C'

export type JackpotStatus = 'pending' | 'won' | 'lost-rolled-over'

export interface Jackpot {
  id: JackpotId
  label: string
  amount: number
  rolloverFrom: number
  status: JackpotStatus
}

export interface HousePrize {
  linePrize: number
  housePrize: number
  jackpotAmount: number   // £0 = no jackpot on this house
  jackpotMaxBalls: number // ignored when jackpotAmount === 0
  jackpotSlot: number | null // which of the 3 Jackpot History columns (0/1/2) this came from; null = not from a draw
}

export type GamePhase = 'line' | 'line-checking' | 'full-house' | 'house-checking'

export interface House {
  number: number
  startedAt: number
  endedAt: number | null
  callsInOrder: number[]
  lineWonAtBall: number | null
  winnerCalledAtBall: number | null
  gamePhase: GamePhase
  /** One extra ball drawn purely to answer "what would the next ball have
   *  been?" after the house is confirmed — never added to callsInOrder, never
   *  shown on the Player Screen. Set on confirmHouseChecked(); null until then. */
  previewNextBall: number | null
}

export interface JackpotHistoryEntry {
  id: string
  sessionDate: number
  sessionTitle: string
  jackpotId: JackpotId
  jackpotLabel: string
  amount: number
  maxBalls: number
  ballsAtResolution: number
  outcome: 'won' | 'lost-rolled-over'
}

export interface PendingRollover {
  label: string
  amount: number
  fromSessionAt: number
}

export interface JackpotResult {
  id: JackpotId
  label: string
  amount: number
  maxBalls: number
  outcome: 'won' | 'lost-rolled-over'
}

export interface LastWinEvent {
  id: string
  houseNumber: number
  ballCount: number
  endedAt: number
  jackpotResults: JackpotResult[]
  previewNextBall: number | null
}

export interface SessionState {
  sessionId: string
  currentHouse: House | null
  pastHouses: House[]
  jackpots: [Jackpot, Jackpot, Jackpot]
  lastWinEvent: LastWinEvent | null
  sessionTitle: string
  housePrizes: HousePrize[]
}
