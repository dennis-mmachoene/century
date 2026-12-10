# Century design system

Bright, warm and confident. Big friendly numbers, generous space, one brand colour.
This file is the reference for every new screen. If something here doesn't fit a new
feature, change this file first, then the code.

## 1. Themes

- Exactly two themes: **Light (default)** and **Dark**. There is no "system" option and
  `prefers-color-scheme` is ignored.
- Powered by `next-themes` (`src/components/theme-provider.tsx`) with `attribute="class"`,
  `defaultTheme="light"`, `enableSystem={false}`. The choice is saved in `localStorage`
  under `century-theme`. A tiny inline script sets `class="dark"` before first paint, so
  there is no flash of the wrong theme.
- Switch themes only through `useThemeSwitch()` (from `theme-toggle.tsx`). It adds
  `.theme-transition` to `<html>` for ~300ms so colours fade smoothly. The first page load
  never animates.

## 2. Colour tokens

All colours are CSS variables in `src/app/globals.css`, exposed to Tailwind in `@theme`.
**Never write a hex value in a component.** Use the Tailwind names below.
(The only exception is the Google "G" logo, which must keep Google's brand colours.)

| Tailwind name                        | Light     | Dark      | Use for                                  |
| ------------------------------------ | --------- | --------- | ---------------------------------------- |
| `bg`                                 | `#FFF8F0` | `#0F0E0D` | Page background                          |
| `surface`                            | `#FFFFFF` | `#1A1816` | Cards                                    |
| `surface-2`                          | `#FDF3E8` | `#221F1C` | Fills inside cards, ring track, skeleton |
| `line`                               | `#F0E6DA` | `#2A2622` | 1px borders, dividers                    |
| `ink`                                | `#16130F` | `#F7F2EA` | Main text                                |
| `muted`                              | `#6F665C` | `#A39A8E` | Secondary text                           |
| `primary`                            | `#FF5A1F` | `#FF6B33` | Brand: ring, main buttons, focus ring    |
| `primary-strong`                     | `#C2410C` | `#FF8A5C` | Orange **text** (passes AA on cream)     |
| `on-primary`                         | `#16130F` | `#16130F` | Text on orange/yellow/lime (always ink)  |
| `sun`                                | `#FFC83D` | `#FFD25C` | Streaks, highlights                      |
| `lime`                               | `#B6F23C` | `#C2F55A` | Success, "target hit"                    |
| `violet`                             | `#7B5CFF` | `#9580FF` | Supporting accent                        |
| `pink`                               | `#FF6FA8` | `#FF85B6` | Sparingly: charts, heatmap               |
| `*-strong` (sun/lime/violet/pink)    | darker    | brighter  | Icons and small text in that colour      |
| `*-tint` (primary/sun/lime/...)      | mixed     | mixed     | Soft card and chip backgrounds           |
| `toast` / `on-toast`                 | dark      | dark      | Toasts (always a dark chip)              |
| `danger` / `danger-strong` / `-tint` | red       | red       | Destructive actions                      |

Rules:

- **Orange dominates.** Other colours support it; never two loud accents side by side.
- **Ink on bright colours, never white.** White on `#FF5A1F` is only 3.1:1. Ink is 5.9:1.
- Orange text uses `primary-strong`, not `primary` (bright orange on cream is 3.0:1).
- Ring: orange → yellow gradient while in progress; lime with a soft glow once hit.
- Tints are mixed from the accents with `color-mix`, so they follow the theme automatically.

## 3. Type

- Font: Geist Sans (Geist Mono for code). All counts use `tabular` (tabular numerals).
- Daily count: `text-display` (72px phone → 120px desktop, bold, tight tracking).
- Page title: `text-3xl sm:text-4xl font-bold tracking-tight`.
- Card title: `text-base font-semibold tracking-tight`.
- Body: `text-base` / `text-lg leading-relaxed` with `text-muted` for secondary copy.
- Eyebrow: `text-sm font-bold uppercase tracking-widest text-primary-strong`.

## 4. Shape and spacing

- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 px (Tailwind `1 2 3 4 6 8 12`).
- Cards: `rounded-[24px]`, 1px `line` border, `shadow-card`. Big bands: 32px.
- Buttons: `rounded-2xl` (16px) or `pill`. Minimum height 44px (`size="sm"`).
- Page width: `max-w-[1100px] mx-auto`, padding `px-4 sm:px-6`.
- Every tap target is at least 44 × 44px. (Calendar day cells are about 42px on a 360px
  phone, 44px+ from 375px up; the selected-day panel gives the same info as a backup.)

## 5. Components (`src/components/ui`)

| Component                    | Notes                                                                                                                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                     | `variant` primary/secondary/ghost/danger, `size` sm/md/lg, `pill`. Use `buttonClasses()` to style a `Link`.                                                                                                                  |
| `IconButton`                 | 44px square; `aria-label` is required.                                                                                                                                                                                       |
| `Card`                       | `tone` plain/primary/sun/lime/violet/pink; `as="section"` for landmarks.                                                                                                                                                     |
| `ProgressRing`               | Activity ring: `value`, `target`, `label`; children render in the centre. Sweep gradient, start arrow, and past 100% it laps over itself with a shadowed end cap. `MiniRing` for the Mon–Sun week strip (future days faded). |
| `AnimatedNumber`             | Spring count-up. Hidden from screen readers; pair with a live region.                                                                                                                                                        |
| `StatTile`                   | Tinted card with icon, big number, label.                                                                                                                                                                                    |
| `ToastProvider` / `useToast` | `toast.show("+10 logged", { label: "Undo", onClick })`. One toast at a time.                                                                                                                                                 |
| `Modal`                      | Native `<dialog>`: focus trap, Escape and backdrop click close it.                                                                                                                                                           |
| `NumberStepper`              | − [input] +, clamps to min/max, Enter can submit.                                                                                                                                                                            |
| `ThemeToggle`                | Sun/Moon morph, label "Switch to dark/light mode".                                                                                                                                                                           |
| `Skeleton`                   | Pulse block for loading states; match the real layout.                                                                                                                                                                       |
| `TimelineItem`               | Dot + "Set 4 · +10 · 2:14 PM" + edit/delete (hover on desktop, always on touch).                                                                                                                                             |
| `SegmentedControl`           | Two or three exclusive choices as pills (theme switch). Arrow keys move between them.                                                                                                                                        |
| `Heatmap`                    | Month grid coloured by volume against each day's own target; every cell has a text label.                                                                                                                                    |

Decoration (`src/components/decor.tsx`): `Blob` (radial-gradient colour glow, cheap to paint)
and `Dots` (faint dotted texture). Always `aria-hidden`, never behind body text at full strength.
Used on the landing and sign-in pages only. Inside the app, colour carries information, so
there's no decoration.

Status messages: errors (`FormAlert`, error toasts) stay until dismissed; good news
(`FormNotice`, success toasts) is polite and success toasts pause while hovered or focused.
The offline banner sits under the header on every signed-in page.

## 6. Motion

- Interactions use springs: `{ type: "spring", stiffness: 300, damping: 20 }`.
- Fades: 200–300ms. Nothing blocks input while it animates.
- Press feedback: scale to 0.95 (`whileTap` or `active:scale-95`).
- Big ring fill uses a softer spring so the arc glides.
- Celebration (100/100): confetti in brand colours, once per day, never again above 100.
- **Reduced motion:** every animated component checks `useReducedMotion()` or uses
  `motion-reduce:` classes. Movement becomes a simple fade; confetti becomes a gentle glow.

## 7. Accessibility checklist

- Text contrast AA in both themes (check new colour pairs before using them).
- Visible orange focus ring on everything (`:focus-visible` in `globals.css`).
- Landmarks: `header`, `main`, `nav`, `footer`; each card section has a heading.
- Progress changes are announced: "{n} of {target} push-ups" in a polite live region.
- Icon-only buttons always have an `aria-label`. Decorative icons are `aria-hidden`.

## 8. Mock data

Pages load real data through `src/features/*/loader.ts`. `src/lib/mock` produces the same
types (e.g. `DashboardData`) for tests and design previews only; pages never import it.

## 9. Over-target ring

Past the target the ring keeps going round like a fitness-watch ring: each new lap overlaps
the full ring, and the end cap's soft shadow (`--ring-shadow`) shows the overlap. The start
arrow uses `--on-primary`, switching to `--on-deep` (white) on the deepest greens.
`ringThickness()` also thickens the ring inwards: 1.25× at double the target, capped at 1.5×
so the centre number always fits.

## 10. Over-target green

Past the target, greens deepen with how far over you are: `limeForOver(value, target)` in
`src/lib/design/over-target.ts` mixes `--lime` towards `--lime-deep`, reaching the deepest
shade at double the target. Use `maxDepth = 0.75` wherever ink text sits on the green
(calendar cells, week rings) so contrast stays at 4.5:1 or better.
