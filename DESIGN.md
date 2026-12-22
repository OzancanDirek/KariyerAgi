---
name: CareerPath
description: A calm, paper-and-ink career workspace for candidates, flat and precise.
colors:
  paper: "#EEF0EC"
  surface: "#F9FAF8"
  wash: "#E4E8E2"
  ink: "#14233B"
  ink-hover: "#0C1829"
  muted: "#3F4B5C"
  soft: "#566273"
  link: "#2F4F7A"
  line: "#CFD5D0"
  line-strong: "#AEB7B1"
  saffron: "#E8A317"
  saffron-ink: "#7A4E00"
  ok: "#24694B"
  ok-bg: "#E2EFE8"
  danger: "#B3382C"
  danger-bg: "#F8E9E6"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Instrument Sans, system-ui, sans-serif"
    fontWeight: 600
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontWeight: 400
  label:
    fontFamily: "Instrument Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: "1.25rem"
rounded:
  md: "6px"
  lg: "6px"
  xl: "8px"
  "2xl": "8px"
spacing:
  control-height: "44px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "44px"
---

# Design System: CareerPath

## Overview
**Creative North Star: "The Career Ledger"**

CareerPath looks like a well-kept record: navy ink on pale sage paper, hairline rules, hard-cornered panels and almost no shadow. It is calm and exact because candidates are handing over CVs and personal history and need to trust the page. One saffron accent marks where you are or what matters, and nothing else competes for it.

It rejects, by confirmed choice: generic SaaS gradients and glass effects, heavy shadows and pill-rounded UI, and gamified or playful tone.

**Key Characteristics:**
- Flat surfaces separated by 1px rules, not elevation.
- Navy ink for text and primary actions; saffron used sparingly.
- Corners stay at 6-8px.
- Bilingual (Turkish/English) copy must fit without layout change.

## Colors
Cool sage neutrals, deep navy ink, one saffron accent, with green and red reserved for state.

### Primary
- **Ledger Ink** (#14233B): text, primary buttons, focus ring, sidebar background. Hover: **Deep Ink** (#0C1829).

### Secondary
- **Saffron Marker** (#E8A317): the active-nav square and small highlights only. **Saffron Ink** (#7A4E00) is its text-safe companion.

### Neutral
- **Sage Paper** (#EEF0EC): page background. **Card Surface** (#F9FAF8): panels. **Wash** (#E4E8E2): hover and active fills.
- **Muted** (#3F4B5C) and **Soft** (#566273): secondary text. **Link Blue** (#2F4F7A): links.
- **Line** (#CFD5D0) and **Line Strong** (#AEB7B1): borders and dividers.
- **Confirm Green** (#24694B / #E2EFE8) and **Alert Red** (#B3382C / #F8E9E6): success and error text and tint.

### Named Rules
**The One Marker Rule.** Saffron means "here" or "goal": the active-nav square, the current route stop, the current step. Never a large fill or button.

## Typography
**Display:** Bricolage Grotesque (headings h1-h3, tracking -0.012em, optical sizing auto). **Body/Label:** Instrument Sans.

### Hierarchy
- **Display** (600, Bricolage, -0.012em): screen and section titles.
- **Body** (400, Instrument Sans): reading and form text.
- **Label** (600, 0.8125rem / 1.25rem): field labels, chips, nav items.

## Layout
Dark navy sidebar on desktop, light top strip on mobile. Content sits on sage paper in bordered panels. Form controls are 44-46px tall. Page content enters once with a 320ms rise.

## Elevation & Depth
Flat by default: `--shadow-xs` and `--shadow-sm` are none. The only shadow is `0 1px 2px rgb(20 35 59 / 0.08)` for raised menus. Depth comes from borders and tonal paper/surface/wash steps.

## Shapes
Hard corners: 6px for controls, 8px for cards and dialogs (`rounded-md` and `rounded-xl` dominate). `rounded-full` only for avatars and small dots. The active-nav marker is a square, not a circle.

## Components
### Buttons
Primary: ink fill, surface text, 6px corners, 46px tall on auth, hover to Deep Ink. Secondary: surface with Line border, Wash on hover.

### Inputs
Surface fill, Line border, 44px tall, no focus glow; focus shows the 2px ink outline.

### Cards
Surface fill, 1px Line border, 8px corners, no shadow.

### Navigation
Candidates get five sections (Home, Find a job, My roadmap, My CV, My profile), each with a one-line plain hint. Sub-pages are tabs under the header, never extra sidebar rows. Phones show the same five sections in a fixed bottom bar. Legal links, sign-out and account closure live in the account menu. Sidebar items are white at 78% on ink; the active item gets 12% white and a trailing 8px saffron square.

### Route map (signature)
`shared/ui/RouteMap.jsx`, always on the ink grid panel (`MapPanel`). Walked path is a solid line, the rest is dashed; done stops are white circles with a check, the saffron square means "you are here", the saffron-outlined flag is the goal and is never shown as reached. It rises left to right on wide screens and runs top to bottom on phones.

### Focus
`:focus-visible` is a 2px ink outline with 2px offset on buttons, links and summaries.

## Do's and Don'ts
### Do:
- **Do** use Ledger Ink (#14233B) for primary actions and text.
- **Do** separate surfaces with 1px Line (#CFD5D0) borders.
- **Do** keep corners at 6px (controls) and 8px (cards).
- **Do** honor `prefers-reduced-motion` for the page-in animation.
- **Do** use the CSS variables in `src/index.css` rather than raw hex.

### Don't:
- **Don't** use gradients, glass blur or glowing cards.
- **Don't** add heavy shadows or pill-rounded buttons and cards.
- **Don't** add gamified or playful elements (confetti, mascots, streaks).
- **Don't** use saffron as a button or large fill.
- **Don't** add new hard-coded hex values; the legacy bridge in `index.css` is to be removed, not extended.
