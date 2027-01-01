# Zinok — Architecture & Engineering Standards

> **Version:** v3.0 — *replaces v2.0, which described a stack that was never installed.*
> **Scope:** Zinok workspace — a client-only React SPA, bilingual (Arabic RTL / English LTR).
> **Code language:** identifiers, comments and JSDoc in English. Arabic is a *data* concern
> (i18n resources, seed content), never a code concern.

---

## 0. Why this document changed

`v2.0` listed `react-router`, `@lobehub/ui`, `@base-ui/react`, `@stylexjs/stylex`, `swr`,
`@trpc/client`, `zod`, `lexical`, `@xyflow/react`, `react-virtuoso` and `@dnd-kit/react` as the
"verified stack". None of them are in `package.json` or `node_modules`. The document was a plan
presented as a fact, which made every later review disagree with reality. **v3.0 documents only
what is actually installed and running.** Anything aspirational lives in the roadmap section and
is labelled as such.

---

## 1. Architectural principles (as actually implemented)

1. **Client-only, no server.** All state lives in the browser. There is no API layer, no server
   render and no AI provider call: replies come from the deterministic `generateContextualReply`
   in `src/utils/workspaceLogic.ts`.
2. **Per-user local isolation.** Persisted workspace state is namespaced by the signed-in user.
   Device-level records (the local credential registry and the active session) are stored
   separately and are never mixed with workspace data. See §4.
3. **Feature-sliced modules.** Each domain owns its types, pure logic, i18n bundle and components
   under `src/features/<domain>/`. Import direction is one-way: `features/* → utils|types|store`,
   never `features/a → features/b` internals.
4. **Pure logic is separable and tested.** Anything with a decision in it lives in a
   `*Logic.ts` file with no React and no DOM, and has a sibling `*Logic.test.ts`.
5. **Bidirectional by design.** `dir` and `lang` are driven from one place (`src/App.tsx`), and
   layout uses CSS logical properties (`ms-*`, `me-*`, `start-*`, `end-*`) rather than
   left/right.
6. **Motion respects the user.** `MotionConfig reducedMotion="user"` plus a global
   `prefers-reduced-motion` rule in `src/index.css`.

---

## 2. Verified stack

Everything below is installed in `node_modules` at the version shown. Verified by reading
`node_modules/<pkg>/package.json`.

| Layer | Package | Installed version | Notes |
| :--- | :--- | :--- | :--- |
| UI runtime | `react` / `react-dom` | `19.3.1` | `createRoot`, no `StrictMode` |
| Language | `typescript` | `7.1.2` | `tsc --noEmit` is the only "lint"; `strict` is **not** enabled (see §7) |
| Build | `vite` | `8.4.6` | Plugins: `@vitejs/plugin-react` + `@tailwindcss/vite` only |
| Styling | `tailwindcss` | `4.3.5` | v4 CSS-first config; tokens in `src/index.css` `@theme` + `:root` |
| Class utils | `clsx` + `tailwind-merge` | `2.1.1` / `3.7.3` | Wrapped by `cn()` in `src/utils/cn.ts` |
| Icons | `lucide-react` | `0.546.0` | Only icon source; brand marks are hand-written SVG in `BrandMarks.tsx` |
| Animation | `framer-motion` | `15.0.3` | Imported as `motion` in 47 files (see §6) |
| Client state | `zustand` | `5.1.1` | `persist` middleware; two stores (workspace, inbox) |
| i18n | `i18next` / `react-i18next` | `27.2.17` / `18.0.5` | One `translation` namespace, bundles registered per feature |
| Dates | `date-fns` / `@date-fns/tz` | `4.4.0` / `1.5.0` | Tasks calendar + timezone-aware scheduling |
| Auth | `firebase` | `13.5.1` | Google popup sign-in + `users/{uid}` profile mirror only |

**Deliberately absent:** router (view switching is a `switch` in `App.tsx`), form library,
data-fetching library (there is no remote data), component library, CSS-in-JS.

---

## 3. Layering rules

```
src/
  App.tsx            top-level view switch + global effects (theme, dir, hotkeys, toast)
  index.css          design tokens + base layer + surface classes
  components/        workspace-level views (Sidebar, Home, Agent, Tasks, …)
  features/<domain>/ types.ts · <domain>Logic.ts · i18n.ts · seed.ts · components/
  store/             zustand stores + persistence scoping
  lib/               firebase.ts (auth only)
  utils/             cn.ts + pure workspace helpers
  types/             cross-feature domain types
```

- `features/x/components/*` may import from `features/x/{types,logic}` and from shared
  `components/`, `utils/`, `store/`. It must not import another feature's `components/`.
- `*Logic.ts` files must not import React, the store, or the DOM.
- `store/useWorkspaceStore.ts` may import feature *logic* and *types*, never feature components.
- Every feature registers its own i18n bundle via `i18n.addResourceBundle` at import time.

---

## 4. Persistence model (the part v2.0 got wrong)

`v2.0` declared cross-user `localStorage` bleed a P0 defect while the code used one global key
(`axoz-workspace-v1`) and never cleared it on sign-out — so a second user on the same browser saw
the first user's conversations, agents and memories.

**Current implementation — `src/store/persistScope.ts`:**

| Concern | Key | Contents |
| :--- | :--- | :--- |
| Workspace, per user | `zinok-workspace-v1::user:<uid>` or `::guest` | conversations, agents, tasks, library, skills, memories, settings, layouts, integrations |
| Inbox, per user | `zinok-inbox-v1::user:<uid>` or `::guest` | customers, orders, conversations, copilot threads |
| Device-level | `zinok-workspace-v1::device` | `authAccounts` (local credential registry), `authUser` (active session) |
| Scope pointer | `zinok:active-scope` | `guest` or `user:<uid>` — a pointer only, no user data |

Lifecycle:

1. **Boot** — the scope pointer is read; the store rehydrates that scope's blob.
2. **First sign-in** — if `user:<uid>` has no blob yet and `guest` does, the guest blob is
   **moved** (not copied) into the user scope, then the pointer switches and the store rehydrates.
   Existing local work is preserved and `guest` is left empty, so nothing leaks back.
3. **Sign-out** — the pointer returns to `guest`, the store rehydrates the (now empty) guest blob
   and the session record is cleared. The previous user's data stays under their own key and is
   only visible again if that same account signs back in.
4. **Legacy keys** — `axoz-workspace-v1` / `axoz-inbox-v1` are migrated once at boot by
   `migrateLegacyPersistKeys()`.

**Known limitation:** the pointer lives in `localStorage`, so a user with devtools on the same
origin can point it at another local user's key. This is a client-only app with no server-side
authority; real isolation requires authenticated server storage.

**Images:** character sheets and covers are stored as base64 data URLs inside persisted state,
which can exhaust the 5 MB `localStorage` quota. Moving them to IndexedDB is the next
persistence task (see §8).

---

## 5. i18n

- Keys: `1309` in `ar`, `1309` in `en`, perfectly balanced. Verified by script: every `t('…')`
  literal in the codebase resolves.
- Fallback: `fallbackLng: 'en'`.
- **Inline strings:** most copy lives in `.tsx` files as `isAr ? '…' : '…'` ternaries rather
  than in i18n bundles. That is the established pattern here and is fine as long as every string
  has both branches.
- **Locale-aware labels:** `ChannelBadge`, `StatusDotLabel`, the customer avatar tooltip and the
  inbox modal close label all read `labelAr`/`labelEn` from the channel and status metadata
  according to the workspace locale.
- **Shared locale hook:** `src/features/inbox/useInboxLocale.ts` exports `useInboxLocale()` and
  `useInboxIsArabic()`, so every inbox component derives the locale identically.
- **Complete:** every inbox component — including `InboxModals`' seven dialogs — now branches
  on the workspace locale via `useInboxIsArabic()`. The only Arabic literals left in the inbox
  feature are the `ar` branches of those ternaries, a `[,،]` split pattern and JSDoc comments.
  `OnboardingFlow`'s one Arabic line is a data sentinel compared against the default display
  name, not user-facing copy.

---

## 6. Motion

### Tokens — `src/lib/motion.ts`

One module holds every motion decision. It is plain data (no React, no framer-motion import)
so it can be unit tested and reused from CSS.

| Group | Values |
| :--- | :--- |
| `DURATION` | `instant` 0.09 · `fast` 0.14 · `base` 0.2 · `slow` 0.3 · `slower` 0.45 |
| `EASE` | `standard` · `decelerate` `[0.16,1,0.3,1]` · `accelerate` · `emphasized` |
| `SPRING` | `snappy` · `gentle` · `bouncy` |
| `TRANSITION` | `instant` · `fast` · `base` · `slow` · `fade` · `settle` |
| `VARIANTS` | `fadeUp` · `popover` · `dialog` · `backdrop` |

`LEGACY_DURATION_MAP` records how the old literal durations were folded into the scale.

Before this, 90 transition objects carried eight different hardcoded durations and the curve
`[0.16, 1, 0.3, 1]` was pasted by hand 20 times. A codemod replaced 90 durations and 20
easings across 43 files with the tokens.

### Streaming replies

- `src/lib/useStreamedText.ts` reveals text progressively; `STREAM_SPEEDS.agile` ≈ 250 chars/s,
  `elegant` ≈ 77 chars/s.
- `src/lib/useStreamingMessage.ts` decides *which* message streams. Only a message that
  arrives after mount is streamed — rehydrated history renders instantly.
- `src/components/StreamingMarkdown.tsx` wires the two together around `MarkdownMessage`.
- `src/components/ThinkingIndicator.tsx` is the three-dot indicator shown during the wait. It
  replaced a static "Preparing response…" string.

### The three previously-dead settings are now live

| Setting | Effect |
| :--- | :--- |
| `appearance.responseAnimation` (`off`/`agile`/`elegant`) | streaming speed of a new reply; `off` renders instantly |
| `conversation.transitionAnimation` (`none`/`fade`/`smooth`) | view transition in `App.tsx` (instant / cross-fade / fade + rise) |
| `appearance.interfaceDensity` (`compact`/`loose`) | `<html data-density>` → `--density-stack-gap` → `.density-stack` message stacks |

### Code splitting

`App.tsx` lazy-loads eight views plus `ProjectsWorkspace` behind one `<Suspense>` boundary.
Home and the always-mounted chrome (Sidebar, modals) stay in the entry chunk.

| | Before | After |
| :--- | :--- | :--- |
| Entry JS | 2,764 kB (708 kB gzip) | 1,470 kB (443 kB gzip) |
| Per-view chunks | — | AgentView 216 kB · LibraryView 176 kB · SettingsView 171 kB · InboxView 166 kB · MarketView 111 kB · ProjectsWorkspace 89 kB · TasksView 79 kB · MemoryView 29 kB · SkillsView 23 kB |

### `LazyMotion` + `m`

`App.tsx` wraps the tree in `<LazyMotion features={domAnimation}>` and all 49 files that used
the full `motion` component now use `m` (230 call sites). `domAnimation` covers animations,
variants, exit animations and hover/tap/focus gestures — nothing in the codebase uses layout
animations or drag, so `domMax` is not needed. (The two `layout={…}` props in TasksView and
AgentScheduledView are props of the local `ScheduledTab` component, not framer-motion's
`layout` feature.)

Entry chunk: 1,522 kB → 1,470 kB (−52 kB), gzip 458 kB → 443 kB (−15 kB).

### Still open

- **`Collapse` is the only way to animate height.** `src/shared/ui/Collapse.tsx` wraps the
  `AnimatePresence` + `grid-template-rows: 0fr → 1fr` technique behind `open`,
  `className` (outer grid element: borders, margins) and `contentClassName` (padding, gap,
  flex). Padding must never sit on the grid element or the clipping wrapper or it survives
  the collapse as a visible stub — that is why the primitive has three layers. All seven
  former `animate={{ height: 'auto' }}` sites now use it.
- `MotionConfig reducedMotion="user"` is global and `src/index.css` has a
  `prefers-reduced-motion` kill-switch — both must be preserved.


---

## 7. Quality gates

| Gate | Command | Current result |
| :--- | :--- | :--- |
| Types | `npm run typecheck` | passes |
| Unit tests | `npm test` | 148 tests / 0 failures |
| Both | `npm run verify` | — |
| Bundle budget | `npm run budget` (after `build`) | entry 1,472.71 kB / 441 kB gzip |
| Everything | `npm run verify:ci` | — |

Notes:

- `tsconfig.json` does **not** enable `strict`. Turning it on is a planned change with a known
  blast radius; do not flip it without a dedicated pass.
- Tests use `node:test` + `node:assert/strict` through `tsx`. There is no Vitest, no jsdom and no
  component-level harness — logic is tested, rendering is not.
- `vite build` emits one entry chunk plus per-view chunks (see §6 "Code splitting").
- `npm run budget` is the bundle gate. It reads `dist/index.html` for the entry script and
  fails when the entry (raw or gzip), the largest lazy chunk or the total emitted JavaScript
  exceeds the budgets in `scripts/check-bundle-budget.mjs`. Sizes are 1000-based so they match
  `vite build`'s own report. `.github/workflows/ci.yml` runs verify → build → budget on every
  push and pull request.
- `dist/` is build output and is gitignored; never commit it.

---

## 8. Open work (tracked, in order)

1. Move base64 images out of `localStorage` into IndexedDB (asset ids in state, object URLs at
   render).
2. Finish the primitive layer: `Popover`, `Tooltip`, `Toast`. Done: `Modal`, `useFocusTrap`,
   `Avatar`, `AvatarGroup`, `Collapse`, `Button`, `IconButton`, `Field`, `Skeleton`,
   `SkeletonLines`, `EmptyState`. The 112 dominant icon-button class strings were migrated to
   `IconButton`; ~113 one-off variants (different size, ink or hover colour) remain hand-rolled,
   as do most of the 98 `text-center` empty blocks — both are mechanical follow-ups.
3. Accessibility: migrate the remaining dialogs to the shared `Modal`. 21 components still
   declare `aria-modal="true"` on a hand-rolled shell with no focus trap.
4. Commit a lockfile so CI can use `npm ci` instead of `npm install` (the workflow calls
   this out).
5. Surface `agent.coverImage` in the agent avatar.
6. Drop the `latin` subset of the display face if a Latin-free heading pass lands (472 kB of
   fonts are versioned; the browser only downloads the subset a page needs).

---

## 9. Design system

Everything visual resolves through `src/index.css`. There is no CSS-in-JS and no second styling
system.

### Type scale — 11 steps

| Token | px | Absorbed |
| :--- | :--- | :--- |
| `text-2xs` | 10 | 9, 9.5, 10, 10.5 |
| `text-xs` | 11 | 11, 11.5 |
| `text-sm` | 12 | 12, 12.5 |
| `text-md` | 13 | 13, 13.5 |
| `text-lg` | 14 | 14, 14.5, 15 |
| `text-xl` | 16 | 15.5, 16, 17 |
| `text-2xl` | 20 | 18, 19, 20 |
| `text-3xl` | 24 | 22, 24, 25, 26 |
| `text-4xl` | 30 | 27, 28, 30, 32 |
| `text-5xl` | 36 | 36 |
| `text-6xl` | 42 | 42 |

Each token also sets `--text-<name>--line-height: inherit`. This is deliberate: Tailwind emits a
line-height next to a font-size whenever the companion token exists, and the default theme ships
companions for `xs`/`sm`/`lg`/`xl`/`2xl`… Overriding only the size would have injected a
line-height and shifted the vertical rhythm of every component. `inherit` reproduces the previous
behaviour of `text-[13px]` exactly. An explicit `leading-*` on the same element still wins,
because Tailwind feeds it through `--tw-leading`.

### Radius — Tailwind's default 7 steps, intentionally not overridden

`xs` 2 / `sm` 4 / `md` 6 / `lg` 8 / `xl` 12 / `2xl` 16 / `3xl` 24.

The app already used `rounded-lg` (8px) 940 times as its de-facto default, so redefining the
scale would have shifted every surface at once. The 17 arbitrary radii were mapped onto the
existing scale instead.

### Elevation — 4 steps

`shadow-elevation-1…4`, declared in `@theme` and re-declared in `.dark` so the utilities are
theme-aware. `.popover-surface` is elevation 3; `.composer-surface` keeps a bespoke
`--shadow-composer` because it is a unique surface.

### Motion tokens

`--ease-standard`, `--ease-decelerate`, `--ease-accelerate`, `--ease-emphasized`. Declared here,
consumed by `src/lib/motion.ts` when the motion system lands (item 3 above).

### Primitives

`src/shared/ui/` is the only home for new presentational primitives. It exports `Modal`,
`useFocusTrap`, `Avatar`, `AvatarGroup`, `Collapse`, `Button`, `IconButton`, `Field`,
`Skeleton`, `SkeletonLines` and `EmptyState`. Components must not re-implement a dialog,
avatar, collapse or button variant locally.

| Primitive | Contract |
| :--- | :--- |
| `Modal` | focus trap, Escape, backdrop click, scroll lock, `aria-labelledby` |
| `useFocusTrap` | the trap alone, for dialogs that do not fit `Modal` |
| `Avatar` / `AvatarGroup` | initials from `src/lib/avatarColor.ts`, presence dot, overflow stack |
| `Collapse` | `grid-template-rows: 0fr → 1fr`; the only sanctioned height animation |
| `Button` | `primary` / `secondary` / `ghost` / `soft` / `danger` × `sm` / `md` / `lg` |
| `IconButton` | `label` is required — an icon alone is not an accessible name |
| `Field` | label + control + hint/error, wires `htmlFor` and the described-by id |
| `Skeleton` / `SkeletonLines` | `aria-hidden` placeholder; the owner announces busy |
| `EmptyState` | `card` (dashed frame) or `bare`, icon + title + description + action |

`Modal` owns: focus trap + focus restore, Escape, backdrop click, body scroll lock,
`aria-labelledby` wired to the title, optional `description`, and the elevation-3 surface.
`useFocusTrap` is also usable directly for dialogs whose layout does not fit `Modal`
(`CommandPaletteModal` is anchored to the top of the viewport rather than centred).

**Dialog migration status.** `SettingsDialog` (28 usages across 9 files) and
`InboxModalShell` (13 usages) are now thin wrappers over `Modal`, so 41 dialog instances
gained a focus trap, Escape handling and scroll lock that they previously lacked entirely.
`CommandPaletteModal` received `useFocusTrap` directly. 21 hand-rolled dialogs remain.

### Avatars

One primitive, `src/shared/ui/Avatar.tsx`, replaces the four implementations that disagreed on
size, radius, fallback colour and image handling.

| Concern | Behaviour |
| :--- | :--- |
| Sizes | `xs` 24 · `sm` 32 · `md` 36 · `lg` 48 · `xl` 64 px — one scale, no per-call `h-9 w-9 text-sm` strings |
| Shapes | `circle` (default) or `rounded` |
| Image | `width`/`height` attributes, `loading="lazy"`, `decoding="async"`, fade-in on load, automatic fall back to initials on error |
| Colour | `src/lib/avatarColor.ts` derives a hue from the name (FNV-1a → `hsl(h 52% 45%)`), so the same person is the same colour everywhere and no surface needs a palette |
| Initials | One letter for Arabic names, two for Latin names, never empty |
| Extras | `badge` (inbox channel glyph), `presence` (online/busy/offline), `ring` (who is speaking) |

`AvatarGroup` overlaps avatars with logical `-ms-2` so it stacks correctly in RTL, and collapses
the overflow into a `+N` chip.

Migrated: `CustomerAvatar` (now a thin wrapper that only adds the channel badge),
the Settings profile avatar, and the three task-assignee avatars. `ZinokLogo` stays the agent
identity — it is the brand mascot, not a fallback avatar.

### Fonts

Self-hosted since Phase 6. `src/styles/fonts.css` (imported first from `src/index.css`) declares
16 `@font-face` blocks covering only the `arabic` and `latin` subsets of the three families —
`cyrillic`, `cyrillic-ext`, `greek` and `vietnamese` were dropped as dead weight. The files live
in `src/assets/fonts/` and Vite emits them content-hashed into `dist/assets/`.

- `index.html` no longer references `fonts.googleapis.com`; the two `preconnect` hints are gone
  too, so the first paint no longer waits on a third-party origin.
- Readex Pro and JetBrains Mono are variable fonts: Google serves one file per subset for every
  requested weight, so the 16 declarations resolve to 11 unique files.
- The browser only downloads the subsets a page actually needs, because each face carries a
  `unicode-range`.

The `copy-unbundled-src-assets` Vite plugin was removed at the same time. It copied all of
`src/assets` into `dist/src/assets` so root-relative `/src/assets/...` URLs would resolve — but
no such URL exists anywhere in the source, and with the fonts in place it was duplicating
524 kB into every build.

### Rules

- No arbitrary `text-[Npx]`, `rounded-[Npx]`, `leading-[N]` or `shadow-[…]` for type, radius,
  leading or elevation. Use the tokens. (Two exceptions survive on purpose: the accent glow
  `shadow-[0_2px_8px_rgba(255,103,0,0.3)]` and the inset hairline ring.)
- Colour still uses `text-[var(--ink-*)]` / `bg-[var(--surface-*)]`; those are runtime-swappable
  role variables, not a scale.


