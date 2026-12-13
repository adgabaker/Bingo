import type { CSSProperties } from 'react'

// Background of the panel that shows the number just called, on both the
// Caller and Player screens. Once the line has been confirmed for the current
// house it turns burgundy, so everyone can see the game is now for the full house.
export function numberPanelStyle(lineWon: boolean): CSSProperties {
  const transition = 'background 600ms ease, border-color 600ms ease'
  return lineWon
    ? { background: 'linear-gradient(135deg, #7f1d1d, #4c0519)', border: '2px solid rgba(251,113,133,0.80)', transition }
    : { background: 'rgba(0,0,0,0.30)', border: '1px solid rgba(255,255,255,0.10)', transition }
}
