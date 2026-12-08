# Design: AIvalytics LMS

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape of the first page: app screen
- Theme: brand (AIvalytics Mint & Forest Charcoal)
- Axes: light/grotesk-sans/chromatic-mint · posture: restrained

## Tokens
`src/app/tokens.css` is the source of truth. Key palette and geometry roles:
```css
:root {
  --color-paper: oklch(98.3% 0.0025 165);
  --color-paper-2: oklch(99.7% 0.0015 165);
  --color-paper-3: oklch(95.8% 0.005 165);
  --color-ink: oklch(19.5% 0.0074 164);
  --color-ink-2: oklch(43.5% 0.014 165);
  --color-muted: oklch(53.5% 0.012 165);
  --color-rule: oklch(92.4% 0.006 165);
  --color-rule-2: oklch(85.5% 0.009 165);
  --color-accent: oklch(76.1% 0.1497 161.1);
  --color-accent-hover: oklch(71.4% 0.1454 160.1);
  --color-accent-soft: oklch(96.7% 0.0214 163.1);
  --color-accent-text: oklch(50.8% 0.1049 165.6);
  --color-accent-ink: oklch(19.5% 0.0074 164);
  --color-focus: oklch(68% 0.145 161);
  --font-display: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-body: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-outlier: var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, monospace;
  --radius-card: 12px;
  --radius-control: 8px;
  --radius-pill: 999px;
  --rule-hair: 1px;
  --shadow-card: none;
}
```

## Controls
- Primary: `bg-brand-mint` (`oklch(76.1% 0.1497 161.1)`) with `text-brand-dark` (`oklch(19.5% 0.0074 164)`) · `8px` radius · `36px–40px` height
- Secondary: `bg-surface` with `1px solid var(--color-rule-2)` · `8px` radius · same height
- Structural dark action: `bg-brand-dark` with `text-brand-dark-ink`

## Motion
- Character: brisk and quiet (`120ms` micro, `220ms` short); `transform`, `opacity`, `colors` only; zero ambient pulse/ping animations or blurred glows; collapses immediately under `prefers-reduced-motion: reduce`.

## Exports
`src/app/tokens.css` and `src/app/base.css`, imported in `src/app/globals.css`.
