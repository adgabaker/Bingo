# Bingo Caller — Project Handoff

A UK 90-ball bingo web/desktop app with three synchronised screens — Caller console, Player audience display, and Jackpots config. Built incrementally with Claude Code (Anthropic's CLI). This document is for whoever is picking up the project to continue iterating.

If you're using Claude Code or Claude.ai to work on this, drop the unzipped folder in front of your Claude instance and have it read `README.md` and this file before doing anything. The code is small enough (~12 files in `src/`) that any modern Claude pulls in the full picture in one pass.

---

## TL;DR — get it running in 60 seconds

```cmd
npm install
npm run dev
```

Open `http://localhost:5173/` in a browser. Click the three buttons to spawn Caller / Player / Jackpots screens. Hot keys on Caller: `Space` draws, `U` undoes, `H` calls house.

To run as the desktop app:

```cmd
npm run build
npm run electron:start
```

To produce a portable Windows app:

```cmd
npm run build
npx electron-builder --win dir
```

Output is `release/win-unpacked/Bingo Caller.exe`. Zip the folder and ship.

The full NSIS one-click installer (`npm run dist:win`) requires **Developer Mode** enabled on Windows (Settings → Privacy & security → For developers). Without that toggle, electron-builder fails extracting macOS code-sign tools because Windows blocks symlink creation for non-admins. Once Developer Mode is on, the build produces `release/Bingo Caller-Setup-1.0.0.exe`.

---

## What's done

Everything from the original brief, plus more. Concretely:

- ✅ All three screens working (Caller, Player, Jackpots)
- ✅ Cross-window real-time sync via `BroadcastChannel`
- ✅ State persistence via `localStorage` (refresh-safe)
- ✅ Persistent rollover bank across session resets
- ✅ Full UK 90-ball call dictionary (1–90 phrases)
- ✅ Auto-draw with caller pacing (Space to draw)
- ✅ Caller undo, House Called, session reset
- ✅ Live jackpot countdown with colour escalation: gold (>15 left) → orange (6–15) → red+pulse (≤5) → "NO LONGER WINNABLE" (≤0, with strike-through amount)
- ✅ Win moment full-screen overlay with three explicit states:
  - 🏆 JACKPOT WON (gold gradient, big amount)
  - ✗ Jackpot not won (rose panel: "House was won at ball N — over the threshold for the jackpot")
  - No jackpot on this house (muted neutral)
- ✅ Overlay persists until the caller starts the next house (no auto-dismiss)
- ✅ Live jackpot card with "pizazz": gold gradient, omnidirectional glow with spread, ticker-flap animation on countdown change
- ✅ Player screen filtered to only PENDING current-house jackpots (no clutter from past ones)
- ✅ Jackpot prize amount visually dominant over countdown number
- ✅ Animations: HOUSE! heartbeat pulse, cell-pop on new call, ambient glow under current number, scale-pop drumroll on draw, DRAW NEXT button ambient glow
- ✅ `prefers-reduced-motion` honoured globally
- ✅ Status colours backed by icons + labels (✓ ↻ ●) so colour-blind / older audiences read state easily
- ✅ Tabular-nums everywhere money or counts appear (no digit jitter)
- ✅ Layout fits 1920×1080, 1717×891, 1366×768, 1280×720 with no overflow at 100% zoom
- ✅ Keyboard shortcuts on caller (Space / U / H), shown on the buttons themselves
- ✅ Fitts-law-friendly hero DRAW NEXT button (top of footer, full width)
- ✅ Reset session preserves rollover bank (matches "rolls over to next week" semantics)
- ✅ Electron desktop app builds, portable zip ready to distribute

## How it was built

The project went through these phases (you'll see them in the git history if it's tracked, or in `claude.md`-style memory if you preserve the Claude session):

1. **Plan + scaffold.** Vite + React 19 + TypeScript + Tailwind v4 + Zustand + React Router. Initial three screens.
2. **Core implementation.** Store with persist + BroadcastChannel middleware. Components, screens, call phrases, keyboard shortcuts.
3. **First UX review.** A custom Claude skill ("Ada", 50 years of consumer game UI experience) reviewed the screens and pointed out: missing win moment, hierarchy too flat, DRAW button too small, etc.
4. **Round 1 polish.** Win moment overlay, drumroll on draw, hierarchy fixes, colour escalation on jackpot card, tabular-nums.
5. **Live jackpot countdown.** Replaced static "≤45 balls" with live "23 balls left" + colour escalation. NO LONGER WINNABLE state for exceeded thresholds.
6. **Layout fixes.** Iterated on viewport sizing — initial layout broke at <1080p heights because cards used `flex-basis: 0` and overflowed. Switched to content-sized cards. Reduced header current-number max from 38vh to 32vh so smaller laptops fit.
7. **Persistent overlay + clearer outcome.** Overlay no longer auto-dismisses. Three explicit states (won / not won / no jackpot). Player aside filtered to only current-house pending jackpots.
8. **Pizazz pass.** Gold gradient on live card, omnidirectional glow with spread, ticker-flap animation on countdown change, pulsing "ON THIS HOUSE" pill.
9. **Hierarchy refinement.** Prize amount made visually dominant over countdown — pensioners must not confuse the small countdown for a called number.
10. **Electron packaging.** Switched BrowserRouter → HashRouter so the bundle loads from `file://`. Configured electron-builder for Windows NSIS installer + portable variant. Documented the symlink workaround.

---

## Architecture

### State management

Single Zustand store at [src/store/useGameStore.ts](src/store/useGameStore.ts).

- `persist` middleware → `localStorage` key `bingo-session`. Survives refresh.
- Custom subscribe callback → posts the data slice (no functions) to `BroadcastChannel('bingo-sync')`. Other windows receive and apply via `setState`.
- A module-level `isApplyingRemote` flag prevents echo loops.
- Read-only on the player screen, writable on caller and jackpots.

State shape (see [src/types.ts](src/types.ts)):

```ts
SessionState = {
  sessionId: string
  currentHouse: House | null
  pastHouses: House[]
  jackpots: [Jackpot, Jackpot, Jackpot]
  pendingRollovers: PendingRollover[]
  lastWinEvent: LastWinEvent | null
}
```

### Routing

`HashRouter` with three real routes plus a launcher home page. Hash-based routing is deliberate — it's required for `file://` loading inside Electron, and works fine in dev too (URLs look like `http://localhost:5173/#/caller`).

### Window structure (Electron)

`electron/main.cjs` is the main process. On boot it:

1. Strips the application menu (no File / Edit / View bar — bingo callers don't need it).
2. Opens a single `BrowserWindow` pointing at `dist/index.html`.
3. Intercepts `target="_blank"` link clicks via `webContents.setWindowOpenHandler`. When the user clicks the launcher's "Open Caller" / "Open Player" / "Open Jackpots" buttons, it spawns a new `BrowserWindow` at the matching hash route.
4. External `http(s)://` links open in the user's default browser instead of in-app.

This means the user can drag each window to a different display independently.

### Layout strategy

The player screen uses CSS Grid + viewport-relative units (`vh`, `vw`, `clamp()`) to scale to any screen size without breakpoint cliffs. Key constants:

- Current number: `clamp(5rem, 32vh, 24rem)` — height-relative so it never breaks the layout vertically.
- Phrase: `clamp(1.25rem, 4.5vh, 4.5rem)`.
- Bingo grid: `aspectRatio: 10/9` + `height: 100%` — preserves square cells while filling available height.
- Jackpot column: `clamp(280px, 22vw, 460px)` width, content-sized cards stacked vertically.
- Outer container: `h-[100dvh] overflow-hidden` — enforces fit, no scroll.

The grid is centred via `mx-auto` because at 16:9 viewports the 10:9 grid box is narrower than the available column.

---

## Project layout

```
bingo-caller/
├── electron/
│   └── main.cjs                  # Electron main process
├── src/
│   ├── main.tsx                  # React entry
│   ├── App.tsx                   # HashRouter + Home
│   ├── index.css                 # Tailwind import + keyframes (12 of them)
│   ├── types.ts                  # All TypeScript types
│   ├── routes/
│   │   ├── CallerScreen.tsx
│   │   ├── PlayerScreen.tsx
│   │   └── JackpotsScreen.tsx
│   ├── components/
│   │   ├── BingoGrid.tsx         # 10×9 grid, square cells, current-cell pop
│   │   ├── CurrentNumberDisplay.tsx
│   │   ├── CallHistoryStrip.tsx  # caller chronological history
│   │   ├── LastFiveStrip.tsx     # player previous-5 chips
│   │   ├── CallCount.tsx
│   │   ├── HouseBadge.tsx
│   │   ├── JackpotCard.tsx       # display + editable variants in one file
│   │   └── WinOverlay.tsx        # full-screen HOUSE! celebration
│   ├── store/useGameStore.ts     # Zustand store + cross-window sync
│   ├── data/callPhrases.ts       # 1..90 → "Two fat ladies" etc.
│   └── lib/
│       ├── drawNext.ts           # random uncalled number
│       └── keybindings.ts        # global keyboard shortcut hook
├── extras/
│   ├── ux-expert-games-skill.md  # The "Ada" UX skill (Claude skill format)
│   └── original-plan.md          # The plan file approved at the start
├── package.json
├── vite.config.ts                # base: './' for relative file:// paths
├── tsconfig*.json
├── eslint.config.js
├── index.html
├── README.md                     # User-facing distribution README
└── HANDOFF.md                    # This file
```

---

## Known gotchas

1. **Windows symlink perms block NSIS build by default.** electron-builder downloads a `winCodeSign` archive that contains macOS symlinks. Windows blocks symlink creation for non-admin users. Workaround: enable Developer Mode (Settings → Privacy & security → For developers). Then `npm run dist:win` works. The portable zip path (`electron-builder --win dir`) skips the offending step entirely.

2. **`BroadcastChannel` doesn't deliver to sender.** The same-window listener doesn't receive its own messages — that's by spec. The store gets local updates from the action's own `set()` call (which fires `subscribe()`), and gets remote updates from the channel's `onmessage`. Both paths produce the same UI state.

3. **`flex-basis: 0` + `min-h-0` lets children shrink below content size.** This caused jackpot card overlap in an early iteration. Fixed by using content-sized cards (no `flex: X 1 0`) and `overflow-hidden` on the aside as a safety net.

4. **`aspect-ratio: 10/9` + `width: 100%` + `height: 100%` conflicts.** All three set explicitly = aspect-ratio gets ignored. Fixed by setting only `height: 100%` plus `max-w-full max-h-full`. Width is computed from height × 10/9.

5. **Empty current-number state used to render `–` at huge font** which read as a giant yellow rectangle. Now renders a smaller "AWAITING FIRST CALL" placeholder with three pulsing dots.

6. **HMR vs full reload.** Vite's hot module reloading sometimes fails to propagate big component changes (e.g. file-level rewrites). When state seems stale or the rendered DOM doesn't match the code, do a full page reload.

7. **The Preview-tool screenshots in the original Claude session were misleadingly tiny.** They were thumbnails that downsampled the layout into a corner, hiding overflow that was actually present. The user caught this with a real screenshot. Lesson: when reviewing layout in a tool that returns thumbnails, **always supplement with `getBoundingClientRect()` measurements** + check `document.documentElement.scrollHeight > window.innerHeight`.

---

## Suggested next steps

In rough priority order:

1. **Audio chimes.** A bingo bell on win + a soft "tick" on draw would lift the experience significantly. Keep it ≤200KB total. Don't add TTS — the user explicitly declined it for V1.
2. **Caller's record sheet export.** CSV of all houses, calls, winners, jackpot outcomes. End-of-session export. Important for hall accounting / audit trail.
3. **Editable call phrases.** Some bingo halls have local variants of the calls. Let the caller customise the 1–90 dictionary in a config screen, persisted to localStorage.
4. **Auto-pace mode.** Optional toggle: auto-draw every N seconds, with a pause button. Useful when the caller wants to focus on the room rather than the keyboard.
5. **Code-sign the .exe.** Windows SmartScreen warns the recipient on first run because the binary is unsigned. A signing certificate is ~£250/year — not worth it for personal use, essential for wide distribution.
6. **Two-row history strip on caller.** Currently single-row scrollable. Two rows would make the full history glanceable without scroll. ~44px more vertical space — there's room.
7. **Settings panel.** Surface the existing "magic numbers" (overlay duration, ball-count thresholds for colour escalation, etc.) as user-tunable values in a small settings UI.
8. **Mac and Linux builds.** electron-builder can target those, but you need to build on the platform (or use a CI matrix). Cross-platform is mostly free given everything is web-tech.

## Out of scope (don't add unless asked)

- Backend / server / database — this is purposefully a single-machine app.
- Multi-user / network play — same reason.
- Mobile builds — the player screen is designed for a TV, the caller for a laptop.
- Auth / accounts — overkill for personal use.

---

## How to continue work with Claude

The project is well-structured for AI-assisted iteration:

1. **Open the project folder.** `cd bingo-caller`.
2. **Restore deps.** `npm install`.
3. **Run dev.** `npm run dev`. Browse to `http://localhost:5173`.
4. **Open Claude.** Either Claude Code in this folder (`claude` command), or Claude.ai with the project files attached, or Cursor / Windsurf with their Claude integration.
5. **Brief Claude.** Have it read this `HANDOFF.md` and `README.md`. Then ask for whatever you need.

Examples of follow-up prompts that work well:

- "Add a bingo-bell audio chime when a number is drawn and a longer chime when 'house' is called."
- "I want to export the caller's record at end of session as a CSV."
- "The countdown number on the live jackpot card pulses red when ≤5 — make that pulse a bit stronger."

The project is small enough (~12 files in src/) that any modern Claude pulls in the full picture in one pass.

### Optional: install the UX skill

The original session used a custom Claude skill called `ux-expert-games` — channels 50 years of consumer game UI experience for design review. The skill content is bundled in this zip at `extras/ux-expert-games-skill.md`. To install it for your Claude Code instance:

1. Create the folder `~/.claude/skills/ux-expert-games/` (Mac/Linux) or `C:\Users\<you>\.claude\skills\ux-expert-games\` (Windows).
2. Copy `extras/ux-expert-games-skill.md` to that folder, renaming to `SKILL.md`.
3. In Claude Code, ask "review the player screen with the UX skill" — Claude will trigger the skill and produce specific, opinionated feedback rather than generic UX truisms.

Not required to continue the project; just useful when you want a critique pass.

### Optional: read the original plan

The plan that the user approved at the start of the build is at `extras/original-plan.md`. It captures the early architectural decisions and acts as a reference if you want to understand "why was it built this way" for any subsystem.

---

Good luck. The state of this project is solid — it works, it's tested, it ships. The remaining items in "Suggested next steps" are extensions, not fixes. Iterate from a position of strength.
