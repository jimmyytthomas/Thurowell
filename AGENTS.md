# AGENTS.md — Thurowell Build Spec

This is the single source of truth for building out Thurowell's interactive session
experience. Read this file fully before writing any code. Work through tasks in the
exact order listed. Do not skip ahead. When each task is complete, say so before
moving to the next one.

---

## Project Overview

Thurowell is a mental performance web app for athletes who care about recovery. People pick
a breathing exercise from the practice page and follow a guided session with an orb, a timer and
soft breath sounds. Everything runs on the device. There are no accounts.

**Current state of the repo:**
- A one-screen home page, and a practice page with four breathing exercises: box, 4-7-8, cyclic sighing and power breath
- Guided sessions with sound, pause, and ending early
- Bellows breath works by direct link only
- The body scan, check-in form and recommendation engine exist but no screen uses them

---

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- localStorage (via existing `lib/storage.ts`)
- No new npm packages unless absolutely necessary

---

## Visual Design System

Thurowell looks like deep, quiet water. Calm, premium and confident, never loud. Every
screen uses this system, including errors and loading.

**One source of truth:** all colors and shared styles live in `app/globals.css`.
`tailwind.config.ts` turns the colors into class names. Never write a hex color in a
component. The only exceptions are the drawn ocean and orb in `components/ocean/`, and the
phase label tints in `lib/breathPhases.ts`.

**Colors:**

| Name | Class | Hex | Use |
|---|---|---|---|
| Deep | `bg-deep` | `#03080e` | Page background, under the ocean |
| Panel | `bg-panel` | `#071521` | Cards |
| Foam | `text-foam` | `#e3edf1` | Text. 80% for secondary text, 65% for fine print |
| Light | `bg-light` | `#a9cfd8` | The one accent: main buttons, chosen options, thin lines |
| Light bright | `bg-light-bright` | `#c3dfe5` | Main button on hover |
| Ink | `text-ink` | `#04111b` | Text on the accent |

**Shared classes:** `title`, `muted`, `fine-print`, `button-main` (one per screen),
`button-line`, `button-quiet`, `card`, `card-row`, `choice`.

**Ocean:** `OceanStage` sits in the root layout and stays alive behind every page. Do not add
a second background. It gets darker with depth, pauses when hidden, and shows a still picture
for reduced motion or devices without WebGL. Fish only swim on the home page, in the gap between
the name and the headline, and stay away when that gap is too small.

**Orb:** use `OrbLight` or `SessionOrb`. The home and practice pages have no orb. Full-screen moments use `OceanScreen`
or `MessageScreen`, which keep the orb in the same place so screens flow into each other.
During a session it rests at `scale(1.0)` and is full at `scale(1.35)`, moving for exactly as
long as the phase lasts.

**Typography:** Albert Sans everywhere, regular and medium only. Medium-size headings, sentence
case. No all-caps, no thin weights.

**Movement:** slow fades. Two moments are faster: sinking from the home page to the practice
page (`useDepthMove`), and the dive from an exercise into a session (`dive.ts`). Each takes less
than a second. Everything must respect reduced motion.

**Avoid:** neon, harsh contrast, busy patterns, emojis, a second accent color.

---

## File Structure

```
thurowell/
├── app/
│ ├── globals.css — All colors and shared styles
│ ├── layout.tsx — Font and the ocean behind every page
│ ├── page.tsx — Home: welcome (first visit), then one screen with no scrolling
│ ├── practice/page.tsx — The list of exercises
│ ├── session/page.tsx — Starting screen and session
│ ├── complete/page.tsx — Session complete
│ ├── history/page.tsx — Older saved sessions
│ ├── result/page.tsx — Sends old links to the starting screen
│ ├── not-found.tsx, error.tsx, global-error.tsx — Error screens
├── components/
│ ├── ocean/ — Background, orb, screen layouts and the dive
│ ├── BreathingSession.tsx — Starting screen, countdown, breathing, paused
│ ├── useBreathingClock.ts — One clock for the guide, timer and sound
│ ├── SessionComplete.tsx, WelcomeInstructions.tsx, AppNav.tsx
│ ├── MeditationSession.tsx, CheckInForm.tsx — Not used at the moment
├── lib/
│ ├── protocols.ts — DO NOT MODIFY
│ ├── recommend.ts — DO NOT MODIFY
│ ├── storage.ts — DO NOT MODIFY
│ ├── practices.ts — What the practice page shows for each exercise
│ ├── breathPhases.ts — Breathing patterns and session lengths
│ ├── sessionClock.ts — Timing math
│ └── breathAudio.ts — Breath sounds, made live
└── types/
 └── index.ts — Extend only, do not remove existing types
```

---

## Session Length and Timing

- Choices are 5, 7, 10, 15 and 20 minutes. 5 is the default. The last choice is remembered on
  the device (`lib/sessionLength.ts`).
- Power breath and bellows breath are always 5 minutes and show the safety note. Add any new
  fast or forceful exercise to `FIVE_MINUTES_ONLY` in `lib/breathPhases.ts`.
- A session is always a whole number of breaths, so it can end a few seconds before or after
  the chosen length. Never cut a breath short to hit the minute.
- Breath sounds are made live for each inhale and exhale. There is no recording, so they work
  for any length.
- The guide, timer and sound share one clock (`components/useBreathingClock.ts`). Every phase
  is placed from the first inhale, so delays never add up.
- Never change the breathing patterns when changing lengths or looks.

---

## Task List — Done, Kept for History

Tasks 1 to 8 describe the first version of the app. They are finished. Where they mention
colors, layout or files, the sections above win.

---

### Task 1 — Extend types/index.ts

Add the following types. Do not remove or rename anything already in this file.

```typescript
export type BreathPhase = {
  label: 'Inhale' | 'Hold' | 'Exhale' | 'Hold (empty)';
  duration: number; // seconds
  scale: number;    // circle scale target
  color: string;    // hex color
  glow: string;     // CSS box-shadow string or empty string
};

export type BreathProtocolConfig = {
  protocolId: string;
  phases: BreathPhase[];
  totalCycles: number;
};

export type SessionFeedback = {
  protocolId: string;
  completedAt: string; // ISO string
  moodBefore?: number; // 1–5
  moodAfter?: number;  // 1–5
  notes?: string;
};
```

---

### Task 2 — Create lib/breathPhases.ts

Create phase configs for all 5 breathwork protocols using the types from Task 1.
Use the color and glow values from the design system above.

**Box breathing** (`box-breathing`):
- Inhale 4s → Hold 4s → Exhale 4s → Hold (empty) 4s
- 5 cycles

**4-7-8 breathing** (`4-7-8-breathing`):
- Inhale 4s → Hold 7s → Exhale 8s
- 4 cycles

**Cyclic sighing** (`cyclic-sighing`):
- Inhale 3s → Inhale 1.5s (label: "Inhale (sip)") → Exhale 6s
- 6 cycles

**Bellows breath** (`bellows-breath`):
- Inhale 0.5s → Exhale 0.5s (rapid)
- 30 cycles, then 3 slow recovery breaths (Inhale 3s → Exhale 4s) appended

**Power breath** (`power-breath`):
- Inhale 3s → Exhale 4s
- 10 cycles

Export:
- `BREATH_CONFIGS: BreathProtocolConfig[]`
- `getBreathConfig(protocolId: string): BreathProtocolConfig | undefined`

---

### Task 3 — Create components/BreathingSession.tsx

Props:
```typescript
interface BreathingSessionProps {
  protocolId: string;
  onComplete: () => void;
}
```

Behavior:
- Import `getBreathConfig` from `lib/breathPhases.ts`
- Load config for the given protocolId on mount
- Run phases sequentially using `useEffect` and `setTimeout`
- Render a centered circle that:
  - Scales between 1.0 and 1.35 via CSS `transform: scale()`
  - Changes color and glow between phases (300ms transition)
  - Shows phase label above the circle
  - Shows countdown timer below the label
- Show cycle count below the circle (e.g. "Cycle 3 of 5")
- Show a subtle "End session early" text link at the bottom
- When all cycles complete, call `onComplete()`
- CSS transitions only — no animation libraries

---

### Task 4 — Create components/MeditationSession.tsx

Props:
```typescript
interface MeditationSessionProps {
  onComplete: () => void;
}
```

Behavior:
- Minimal dark screen, protocol name centered
- HTML `<audio>` element pointed at `/audio/body-scan.mp3`
- Play/pause button styled to match design system
- Progress bar that fills as audio plays
- Elapsed time and total duration displayed
- When audio ends naturally, call `onComplete()`
- "End session early" text link at the bottom

---

### Task 5 — Create app/session/page.tsx

- Read `protocolId` from URL search params
- If protocolId is `body-scan`, render `<MeditationSession />`
- Otherwise render `<BreathingSession protocolId={protocolId} />`
- On `onComplete`:
  - Save a partial `SessionFeedback` object to localStorage via `storage.ts`
  - Navigate to `/complete`

---

### Task 6 — Create components/SessionComplete.tsx and app/complete/page.tsx

- Dark screen with soft checkmark or completion indicator
- Heading: "Session complete"
- Subheading: protocol name
- Two mood selectors (1–5 button row, not sliders):
  - "How did you feel before?"
  - "How do you feel now?"
- Optional notes textarea (placeholder: "Any observations...")
- "Save & finish" button — saves full `SessionFeedback` to localStorage, navigates to `/`
- "Skip" text link — navigates to `/` without saving

---

### Task 7 — Update app/result/page.tsx

- Apply dark design system
- Show protocol name, description, duration cleanly
- Add a prominent "Start Session" button in the `button-main` style
- Button navigates to `/session?protocolId={id}`
- Do not change any recommendation logic

---

### Task 8 — Restyle app/page.tsx and global styles

- Apply dark design system to check-in form
- Use the shared colors and classes from the Visual Design System
- Update global styles to set body background and default text color
- Restyle AppNav to match
- Logic changes only if strictly necessary for styling — do not touch recommendation logic

---

## Session Flow

```
/ (home, one screen)
 → Start breathing → sink deeper

/practice
 → Back → rise to /
 → tap an exercise → a light grows from it and opens into the session's orb

/session?protocolId={id}
 → starting screen → Start → 3, 2, 1 → breathing
 → pause: continue restarts the interrupted breath after a new 3, 2, 1
 → end early → fade back to /practice
 → finish the last full breath → /complete

/complete
 → "Good job" → fade back to /practice
```

---

## Rules

1. Work through tasks in order — do not skip ahead
2. TypeScript strict mode — no `any` types
3. No new npm packages without asking first
4. Do not modify `lib/protocols.ts`, `lib/recommend.ts`, or `lib/storage.ts`
5. Do not remove existing exports from any file
6. All components must be default exports
7. Mobile-first — all layouts must work at 375px width and up
8. No placeholder content — graceful empty states only
9. Remove all console.log before marking a task complete
10. After each task, confirm it is done before moving to the next one

---

## What You Do Not Handle

- Generating or placing `public/audio/body-scan.mp3` (done manually via ElevenLabs)
- Supabase or user accounts (future roadmap)
- Vercel deployment (auto-deploys on git push)
