# Design direction

Liscet is designed in code. There is no Figma: Storybook and the running app are the design tool, and every screen ships in light and dark mode from the start.

## Reference

**Linear is the primary reference.** Liscet should feel like Linear: dense without crowding, fast, keyboard-first and restrained. When designing a screen or component, ask how Linear does it. If Linear has no direct analogue, fall back to Notion Calendar, the Stripe, Vercel and Resend dashboards, and Height.

## Look and feel

- **Restraint is the aesthetic.** No gradients and no illustrations. Borders separate things, not shadows: surfaces stop at `shadow-sm`, and only floating layers (tooltips, toasts, dialogs) go higher. Whitespace is generous.
- **High information density.** Small base type, tight line height, generous horizontal padding. Lists and tables show many rows without scrolling.
- **Two type sizes per screen, three at most.**
- **One accent colour**, a bluish indigo kept clear of every status hue. Its scale is defined once in [`packages/tailwind/src/tailwind.theme.css`](../packages/tailwind/src/tailwind.theme.css); use the semantic tokens, never raw scale values.
- **Status colours mean status.** `success`, `warning`, `info` and `destructive` appear in compact, low-chroma pills and alerts, never as decoration.
- **Hover-revealed row actions.** Edit, delete and similar controls appear on hover; default rows are quiet.

## Interaction

- **Keyboard-first.** Primary actions have shortcuts, and a command palette is the universal navigation and action surface.
- **Inline over modal.** Edit in place: `Esc` cancels and `Enter` saves. Use modals for destructive confirmations.
- **Instant feedback.** Update optimistically, and show a spinner only for operations that take longer than about 200 ms.
- **Skeletons, not spinners, for loading.** Skeletons match the final layout so the page doesn't reflow.
- **Detail in a side panel.** Drilling into a row opens a panel and keeps the list in view, rather than navigating away.

## Tokens and components

- Style only with semantic tokens (`background`, `surface`, `text-primary`, `accent`, `destructive` and so on). Light and dark values swap under `[data-theme="dark"]`, and `next-themes` drives the switch (system default, three-way toggle).
- Base UI primitives are always wrapped in `packages/ui`, never re-exported directly, so upgrades stay contained.
- Add a primitive only when a second consumer needs it. Domain-aware components live in `apps/web`, never in `packages/ui`.
