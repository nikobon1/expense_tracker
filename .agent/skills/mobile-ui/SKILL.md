---
name: mobile-ui
description: "Mobile-first minimalist fintech UI/UX rules for the Next.js expense tracker (390x844 viewport, CSS Modules, tabular-nums, thumb-zone navigation)."
---

Mobile-First Fintech UI/UX Skill

1. Visual Direction & Anti-Patterns

Aesthetic: Minimalist, high-craft mobile fintech (inspired by Revolut, Apple Wallet, Copilot Money).

Color System: Use a disciplined palette defined as CSS variables in globals.css:

1 neutral canvas background

1 elevated surface color for cards/sheets

1 primary brand accent (used sparingly for primary CTAs and active states)

Semantic colors strictly for status (success/income, danger/expense, warning)

Strict Anti-Patterns (Zero "AI Slop"):

NO loud purple/neon gradients or decorative glowing blobs.

NO heavy, muddy drop shadows; use crisp 1px subtle borders and gentle surface contrast instead.

NO cramped layouts or wall-of-text cards.

2. Mobile Ergonomics & Layout (390x844 Baseline)

Viewport: Design and verify primarily at 390x844 (standard mobile viewport). Zero horizontal overflow (overflow-x: hidden is not a fix — fix the underlying flex/grid wrapping).

Thumb Zone: Place primary navigation and the main action (e.g., "Add Expense" / "Scan Receipt") in a fixed bottom bar or bottom-anchored FAB. Avoid hiding core navigation behind top-left hamburger menus.

Touch Targets: Every interactive element (buttons, tabs, list rows, icon buttons, inputs) MUST have a minimum hit area of 44x44px.

Safe Areas: Respect mobile notches and home indicators using env(safe-area-inset-top) and env(safe-area-inset-bottom) on fixed headers and bottom bars.

Spacing Grid: Follow a strict 4px / 8px spacing scale (8px, 12px, 16px, 24px, 32px). Maintain at least 16px horizontal screen padding.

3. Financial Typography & Data Scannability

Tabular Numbers: ALWAYS apply font-variant-numeric: tabular-nums; to all currency amounts, totals, percentages, and dates so numbers align cleanly.

Hierarchy: Make the primary balance/total spend immediately scannable (bold, larger scale), with secondary metadata (category, date, merchant) in a muted color and smaller weight.

No Wide Tables on Mobile: Convert multi-column tables into clean, tappable transaction rows or stacked summary cards (Left: category icon + merchant/date; Right: right-aligned bold amount).

Input Ergonomics: Use font-size: 16px minimum on form inputs to prevent iOS Safari from auto-zooming on focus.

4. Technical Implementation (Next.js + CSS Modules)

Tokens First: Define or update design tokens (colors, typography, spacing, radii) in globals.css before modifying component styles.

Scoped Styles: Keep all component-specific layout and responsive rules inside their respective *.module.css files. Do not bloat globals.css with component classes.

Preserve Logic: Never break existing TypeScript types, API calls, form handlers, or unit tests while refactoring UI.

5. Verification Checklist (Mandatory)

Before finishing any UI task:

Run npm run dev and inspect affected screens in the browser at 390x844 viewport.

Check for clipped text, overlapping sticky/fixed bars, horizontal scrolling, and low-contrast labels.

Verify both empty states and populated states look intentional.

Run npm run build and ensure it exits with code