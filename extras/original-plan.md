# Bingo Web App — Plan

## Context

Build a UK 90-ball bingo web app with three screens — **Caller**, **Player** (audience-facing), and **Jackpots** (caller-controlled config). Designed for a single laptop with an extended HDMI display: the player screen runs full-screen on the external display in its own browser window; the caller works in a second browser window on the laptop, tabbing between the caller and jackpots screens. All three screens share state in real time via the browser's `BroadcastChannel` API — no server, no internet required.

The session model reflects how a real bingo night runs: a session contains multiple **houses** (games). The caller may designate up to 3 of the night's houses as jackpot games. A jackpot is won if the player who calls "house" did so within a pre-set ball-count threshold (e.g. £200 in ≤45 calls). Unwon jackpots roll over to the next session.

## Recommended stack

- **Vite + React + TypeScript** — fast HMR, single static bundle, can be served via `npm run dev` or built to a static folder and opened from `file://`.
- **Tailwind CSS** — easy to make numbers huge and high-contrast for the player screen.
- **Zustand** with `persist` middleware — small store, automatic localStorage persistence (so a refresh restores the in-progress game), trivial to wire up to `BroadcastChannel` for cross-tab sync.
- **React Router** — three routes: `/caller`, `/player`, `/jackpots`.
- No backend. No external services.

## Data model

```ts
type Phrase = string;             // e.g. "Two fat ladies"
type BingoNumber = 1..90;

type Jackpot = {
  id: 'A' | 'B' | 'C';
  label: string;                  // free text, default "Jackpot 1/2/3"
  amount: number;                 // £, includes any rollover from prior session
  rolloverFrom: number;           // £ carried in (display-only)
  maxBalls: number;               // win in N or fewer calls
  assignedHouse: number | null;   // which game # in the session
  status: 'pending' | 'won' | 'lost-rolled-over';
};

type House = {                    // one game of bingo
  number: number;                 // 1, 2, 3...
  startedAt: number;
  endedAt: number | null;
  callsInOrder: BingoNumber[];    // order drawn
  winnerCalledAtBall: number | null;  // count when "house" was called
};

type SessionState = {
  sessionId: string;
  currentHouse: House | null;
  pastHouses: House[];
  jackpots: [Jackpot, Jackpot, Jackpot];
  // Rollover bank persists across sessions in localStorage:
  pendingRollovers: { label: string; amount: number }[];
};
```

The grid resets at the start of each new house. The session as a whole tracks the running list of houses and the three jackpots.

## Screens

### 1. `/caller` — caller console (laptop screen)

- Big **DRAW NEXT** button (also bound to `Spacebar`).
- Current number — large display with the call phrase underneath ("88 — Two Fat Ladies").
- **10×9 grid** (1–90), called squares highlighted; current number flashes briefly.
- **Sequential history strip** — small chips showing every number in draw order (newest on the left); horizontally scrollable when full. This is the "small grid for reference" from the brief.
- **Call count** ("Calls: 23 / 90") prominently displayed.
- **Undo** button (also `U`) — pops the last call, un-highlights the square, decrements the count, broadcasts.
- **HOUSE CALLED** button (also `H`) — ends the current house, captures `winnerCalledAtBall = callsInOrder.length`, evaluates any jackpot assigned to this house, prompts to start the next house.
- **Jackpot indicator banner** — if the current house has a jackpot, shows "🎯 JACKPOT THIS GAME — £200 in ≤45 balls (current call: 23)" and turns red once `count > maxBalls`.
- **Start new house** / **Reset session** controls.

### 2. `/player` — audience screen (extended display)

Read-only. Designed for legibility from across a room.

- **Current number** — full-width, very large, with call phrase ("TWO FAT LADIES — 88").
- **Last 5 calls strip** under the current number.
- **10×9 grid** — same layout as caller, large squares.
- **Call count** — "Numbers called: 23".
- **Jackpots panel** — three cards side by side, each showing:
  - Amount (£), with rollover badge if applicable
  - "Win in ≤N balls"
  - **Status:** "ON THIS HOUSE", "House #X", "Not assigned", or the win/rollover outcome
  - Visual emphasis on the card whose `assignedHouse === currentHouse.number`.
- House number indicator ("House 2 of the night").

### 3. `/jackpots` — caller's jackpot control (laptop screen, second tab)

- Three editable jackpot cards. For each:
  - Label (text)
  - Amount (£) and Rollover-from (£, optional, just for display)
  - Max balls (number)
  - Assigned house # (dropdown: 1, 2, 3, ..., none)
  - Status badge + manual override buttons: **Mark won**, **Mark lost / roll over**
- A small **Rollover bank** section showing carry-overs from previous sessions (read from localStorage) and a button to apply one to a jackpot.
- A **Reset jackpots** button for the next session.

## Cross-tab sync

Single Zustand store, wrapped in two middlewares:

1. **persist** → localStorage key `bingo-session`. Restores on refresh.
2. **broadcast** → custom middleware that listens on a `BroadcastChannel('bingo-sync')` and dispatches incoming actions; outgoing state changes are mirrored to the channel.

Only the caller and jackpots screens dispatch actions. The player screen subscribes read-only.

A small `pendingRollovers` slice persists in a separate localStorage key (`bingo-rollovers`) so it survives a session reset and is available next week.

## File structure

```
bingo-app/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx                       # router
    ├── routes/
    │   ├── CallerScreen.tsx
    │   ├── PlayerScreen.tsx
    │   └── JackpotsScreen.tsx
    ├── components/
    │   ├── BingoGrid.tsx             # 10×9, takes called[] + current
    │   ├── CurrentNumberDisplay.tsx  # number + call phrase
    │   ├── CallHistoryStrip.tsx      # newest-first chip strip
    │   ├── LastFiveStrip.tsx         # player-screen variant
    │   ├── JackpotCard.tsx           # editable + read-only modes via prop
    │   ├── CallCount.tsx
    │   └── HouseBadge.tsx
    ├── store/
    │   ├── useGameStore.ts           # Zustand store + actions
    │   └── broadcast.ts              # BroadcastChannel middleware
    ├── data/
    │   └── callPhrases.ts            # 1..90 → standard UK phrases
    ├── lib/
    │   ├── drawNext.ts               # pick uncalled random number
    │   └── keybindings.ts            # spacebar/U/H
    └── styles/
        └── index.css                 # Tailwind directives
```

## Game flow

1. Caller opens `/jackpots`, configures 3 jackpots (amount + ≤balls), and assigns each to a house number.
2. Caller opens `/caller`, clicks **Start house 1**.
3. For each house:
   - Click **Draw next** (or hit `Space`) to draw a random uncalled number → grid highlights, count increments, history updates, player screen mirrors instantly.
   - **Undo** if a misclick or wrong call.
   - When a player shouts "house", click **House called** → captures ball count, ends the house, evaluates the jackpot if one is assigned: won if `count ≤ maxBalls`, otherwise rolled over (added to `pendingRollovers` for next week).
4. Click **Start next house** → grid resets, count resets, history clears, jackpot panel updates to show the next assignment.
5. End of session → **Reset session** clears in-game state but preserves `pendingRollovers` for next week.

## Suggestions for V1.5 / V2 (deferred, listed for your awareness)

These would extend the app meaningfully but I'd recommend shipping V1 first:

1. **Keyboard shortcuts** for the caller (`Space`=draw, `U`=undo, `H`=house). Cheap, big speed win — I'd actually include this in V1.
2. **Print / export caller's record sheet** at session end (CSV of houses, calls, winners, jackpot outcomes). Useful for accountability with the hall's takings.
3. **Editable call phrases** — caller can override the default 1–90 phrases to match their hall's local variants.
4. **Sound effects** (no TTS) — a chime on each draw, applause on "house". Adds atmosphere without speech-synth voices that often sound robotic for British calls.
5. **Auto-pace mode** — optional auto-draw every N seconds with a pause button. Useful when the caller wants to focus on the room rather than the button.
6. **High-contrast / large-type mode** for the player screen — bingo halls often have older players, accessibility matters.
7. **Persistent session log** — every house and every call written to localStorage so a full night can be reviewed/exported the next morning.
8. **Session statistics** — frequency of each ball over many sessions, average balls-to-house per game type. Fun, not essential.
9. **Caller notes per house** — free-text field to record winner name, anomalies.
10. **Cast / Chromecast** the player screen — alternative to HDMI if the venue's TV is smart.

Of these, **#1 (keyboard shortcuts)** is small and useful enough that I'd fold it into V1. Everything else can wait.

## Implementation phases

1. Project scaffold: `npm create vite@latest bingo-app -- --template react-ts`, add Tailwind, Zustand, React Router. Set up routes + empty screens.
2. Data layer: `useGameStore` with all state + actions, persist middleware, broadcast middleware. Verify two tabs sync by logging.
3. Caller screen: draw button, current display, 10×9 grid, history strip, count, undo, house-called.
4. Player screen: large current number, last-5 strip, grid, count, jackpot cards (read-only).
5. Jackpots screen: editable cards, assignment dropdown, mark won/rolled over, rollover bank.
6. Wire jackpot evaluation into the "house called" action.
7. Add the 1–90 UK call phrases dictionary.
8. Keyboard shortcuts (Space/U/H).
9. Polish: large-display sizing for player screen, transitions on number change, hover/focus states for caller controls.

## Verification

- `npm run dev`. Open three tabs in the same browser: `/caller`, `/player`, `/jackpots`.
- Move the `/player` tab into its own window and drag onto the HDMI display, then full-screen it.
- In `/jackpots`, configure 3 jackpots, assigning to houses 1, 2, 3. Confirm the cards immediately appear on `/player`.
- In `/caller`, click **Start house 1**. Click **Draw next** ten times. Confirm: number, count, grid highlight, history strip, and last-5 on player all update on every click in both windows.
- Click **Undo**. Confirm everything reverts in both windows.
- Click **House called** while count is below jackpot 1's `maxBalls`. Confirm jackpot 1 status flips to "won" on `/player` and `/jackpots`.
- Start house 2; intentionally call past `maxBalls`, then call house. Confirm jackpot 2 status flips to "lost / rolled over" and an entry appears in the rollover bank on `/jackpots`.
- Refresh any tab. Confirm session state restores from localStorage.
- Reset the session. Confirm the rollover bank persists across the reset.

## Open question for later

The brief said the player screen shows "how many numbers they need to call it in or less to win" — this V1 displays the static `maxBalls` threshold from setup. If you'd rather show a *live* "balls remaining before this jackpot is unwinnable" countdown (e.g. `maxBalls - currentCount`), that's a one-line change — flag it during implementation and we'll wire it up.
