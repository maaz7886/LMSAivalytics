# Design: AIvalytics LMS

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape of the first page: app screen
- Theme: brand (AIvalytics Deep Forest Emerald, Frosted Nano-Texture Glass & Vivid Mint)
- Axes: light/grotesk-sans/forest-emerald-mint · posture: restrained

## Tokens
`src/app/tokens.css` is the source of truth. Key palette and geometry roles:
```css
:root {
  --color-paper: oklch(96.6% 0.009 158);
  --color-paper-2: oklch(98.7% 0.005 158);
  --color-paper-3: oklch(93.4% 0.018 160);
  --color-ink: oklch(19.5% 0.025 164);
  --color-ink-2: oklch(39.5% 0.026 162);
  --color-muted: oklch(50.5% 0.022 162);
  --color-rule: oklch(89.2% 0.015 160);
  --color-rule-2: oklch(81.5% 0.022 160);
  --color-accent: oklch(83.5% 0.172 161);
  --color-accent-hover: oklch(77.5% 0.162 161);
  --color-accent-soft: oklch(94.2% 0.056 160);
  --color-accent-text: oklch(44.5% 0.105 162);
  --color-accent-ink: oklch(19.5% 0.025 164);
  --color-brand-dark: oklch(21.5% 0.038 163);
  --color-brand-dark-soft: oklch(28.5% 0.048 162);
  --color-focus: oklch(72% 0.16 161);
  --font-display: var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-body: var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-outlier: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  --radius-card: 12px;
  --radius-control: 8px;
  --radius-pill: 999px;
  --rule-hair: 1px;
  --shadow-card: none;
}
```

## Controls & Surfaces
- Chrome & workspace banners: `.forest-nano` deep emerald surface with fine nano-grain texture and crisp `text-brand-dark-ink`
- Frosted nano-glass: `.frosted-glass-dark` for controls/pills over dark forest chrome; `.frosted-glass` and `.frosted-mint` for sage-tinted overlays, notifications, and status pills
- Primary: `bg-brand-mint` (`oklch(83.5% 0.172 161)`) with `text-brand-dark` (`oklch(21.5% 0.038 163)`) · `8px` radius · `36px–40px` height
- Secondary: `bg-surface` with `1px solid var(--color-rule-2)` · `8px` radius · same height

## Motion
- Character: brisk and quiet (`120ms` micro, `220ms` short); `transform`, `opacity`, `colors` only; zero ambient pulse/ping animations or blurred glows; collapses immediately under `prefers-reduced-motion: reduce`.

## Exports
`src/app/tokens.css` and `src/app/base.css`, imported in `src/app/globals.css`.
