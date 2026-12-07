# RA-IFCE Editorial Design System — Tokens & Patterns Reference

Extracted directly from `frontend/src/pages/PublicMenuPage.css`, `frontend/src/styles/theme.css`, `HeroSection.tsx`, `CalendarioSemanal.tsx`, `FluxoCozinhaSection.tsx`, and `ModalAvaliacaoDia.tsx`.

## 1. Color Palette (Light & Dark Themes)

### Light Theme (Default)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg` | `#F4F2EA` | Unified page background (all sections) |
| `--surface` | `#FBFAF6` | Elevated modals, dialogs, popovers |
| `--text` | `#1A301E` | Primary ink (headings, body, icons) |
| `--text-muted` | `#581F0B` | Secondary ink, kickers, subtitles, weekday labels |
| `--accent` | `#C1D032` | Focus rings, active dot indicator, subtle highlights |
| `--accent-soft` | `#D7DC9A` | Text on dark green primary buttons, active accents |
| `--gold` | `#C4B25E` | Filled star ratings, warm accents |
| `--khaki` | `#C9B79B` | Subtle borders/strokes (e.g. empty stars at 60% opacity) |
| `--gray` | `#D1CCC8` | Neutral divider/light ink |
| `--cal-card` | `rgba(26, 48, 30, 0.05)` | Default tinted card background |
| `--cal-card-hover` | `rgba(26, 48, 30, 0.09)` | Flat hover background for tinted cards |
| `--fluxo-card-hover` | `rgba(26, 48, 30, 0.08)` | Flat hover background for `--bg` cards |
| `--cal-today` | `rgba(215, 220, 154, 0.55)` | Highlighted/active card tint |
| `--ed-chip-bg` | `rgba(26, 48, 30, 0.07)` | Chips, tags, list row fills inside modals |
| `--ed-faint` | `rgba(26, 48, 30, 0.34)` | Placeholders, empty dashes (`—`), loading dots |
| `--btn-text` | `#1A301E` | Button label & icon |
| `--btn-bg-idle` | `transparent` | Ghost/nav button idle background |
| `--btn-bg-accent-idle` | `rgba(26, 48, 30, 0.06)` | Soft accent button idle background |
| `--btn-bg-hover` | `rgba(26, 48, 30, 0.10)` | Button hover background |
| `--btn-border-hover` | `#1A301E` | 2px rectangular hover border |

### Dark Theme (`[data-theme="dark"]`, WCAG AA/AAA Validated)

| Token | Value | Usage |
| :--- | :--- | :--- |
| `color-scheme` | `dark` | Native date pickers, scrollbars, and form controls |
| `--bg` / `--ed-bg` | `#0E1B12` | Unified page background |
| `--surface` / `--ed-surface` | `#16291C` | Elevated modals, dialogs, popovers |
| `--text` / `--ed-ink` | `#ECEAE4` | Primary ink (>13.5:1 contrast on `#0E1B12`) |
| `--text-muted` / `--ed-muted` | `#D4C4A8` | Secondary ink, kickers, labels (>9.5:1 contrast) |
| `--accent` / `--ed-accent` | `#C1D032` | Focus rings, active dot indicator, active pills |
| `--accent-soft` / `--ed-accent-soft` | `#D7DC9A` | Highlighted headings/icons |
| `--cal-card` / `--ed-card` | `rgba(244, 242, 234, 0.06)` | Default tinted card background |
| `--cal-card-hover` / `--ed-card-hover` | `rgba(244, 242, 234, 0.11)` | Flat hover background for tinted cards |
| `--fluxo-card-hover` | `rgba(244, 242, 234, 0.08)` | Flat hover background for `--bg` cards |
| `--cal-today` / `--ed-card-accent` | `rgba(193, 208, 50, 0.22)` | Highlighted/active card tint |
| `--ed-chip-bg` | `rgba(244, 242, 234, 0.09)` | Chips, tags, list row fills |
| `--ed-faint` | `rgba(232, 228, 222, 0.56)` | Placeholders, empty state dashes (WCAG AA >= 4.5:1) |
| `--btn-text` / `--ed-btn-text` | `#F4F2EA` | Button label & icon |
| `--btn-bg-accent-idle` | `rgba(244, 242, 234, 0.09)` | Soft accent button idle background |
| `--btn-bg-hover` | `rgba(244, 242, 234, 0.14)` | Button hover background |
| `--btn-border-hover` | `#F4F2EA` | 2px rectangular hover border |

### Tooltips & Nested Cards
- **Standardized Tooltip (`.has-semi-tooltip` + `data-tooltip`)**:
  - Light: `background: rgba(26, 48, 30, 0.92)`, `color: #F4F2EA`, `backdrop-filter: blur(6px)`, `border-radius: 8px`, `padding: 0.35rem 0.7rem`, `font-size: 0.75rem`, `font-weight: 600`.
  - Dark: `background: rgba(244, 242, 234, 0.95)`, `color: #0E1B12`.
- **Nested Cards / Tables**: Any `.table-wrap` or sub-card inside `.ed-panel-card` must use `background-color: transparent` (no solid/opaque nested cards).

### Semantic Status Colors (from `theme.css`)
Keep semantic feedback accessible in both themes:
- Error: `#c0392b` / `#b83227` (light), `#e57373` (dark)
- Warning: `#9a6700` (light), `#f5c542` (dark)
- Success: `#3c6b30` / `#C1D032` icon check (light), `#90be83` / `#C1D032` (dark)

---

## 2. Typography

Loaded in `frontend/src/index.css`:
- **Display font (`--font-display`)**: `'Bricolage Grotesque', 'Nunito Sans', sans-serif` (weights 500, 600, 700)
- **Body font (`--font-base`)**: `'Nunito Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif` (weights 300–800)

### Type Scale Patterns
- **Page / Hero Title (`h1`)**:
  `text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.02em] leading-[1.05]` with `fontFamily: 'var(--font-display)'`
- **Section Heading (`h2`)**:
  `text-3xl sm:text-4xl md:text-5xl font-semibold tracking-[-0.02em] leading-[1.08]` with `fontFamily: 'var(--font-display)'`
- **Modal / Card Title (`h3`)**:
  `text-xl sm:text-2xl font-semibold tracking-[-0.02em] leading-snug`
- **Editorial Eyebrow / Kicker**:
  ```tsx
  <p
    className="inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.18em]"
    style={{ color: 'var(--text-muted)' }}
  >
    <span
      aria-hidden="true"
      className="inline-block w-7 h-px"
      style={{ backgroundColor: 'var(--text-muted)', opacity: 0.55 }}
    />
    RA - IFCE Maracanaú
  </p>
  ```
- **Micro uppercase label (table header, day label, group header)**:
  `text-[0.72rem] font-semibold uppercase tracking-[0.12em]` (or `0.14em`), color `var(--text-muted)`.

---

## 3. Texture & Ambient Background Effects

### Global Paper Texture (Already Active in `theme.css`)
`body::after` renders a fixed SVG `feTurbulence` noise layer (`mix-blend-mode: multiply; opacity: 0.04` in light mode; `mix-blend-mode: screen; opacity: 0.03` in dark mode). Do not duplicate this inside individual components.

### Optional Ambient Side Glows (`.cal-lights-layer`)
Used behind spacious sections (like the weekly calendar or auth backdrop) without creating hard edges:
```css
/* Light */
--cal-lights:
  radial-gradient(circle 42vw at 0% 50%, rgba(26, 48, 30, 0.18) 0%, rgba(26, 48, 30, 0.07) 42%, transparent 72%),
  radial-gradient(circle 42vw at 100% 50%, rgba(26, 48, 30, 0.18) 0%, rgba(26, 48, 30, 0.07) 42%, transparent 72%);

/* Dark */
--cal-lights:
  radial-gradient(circle 42vw at 0% 50%, rgba(244, 242, 234, 0.18) 0%, rgba(244, 242, 234, 0.06) 42%, transparent 72%),
  radial-gradient(circle 42vw at 100% 50%, rgba(244, 242, 234, 0.18) 0%, rgba(244, 242, 234, 0.06) 42%, transparent 72%);
```

---

## 4. Spacing, Layout & Radius Scale

- **Horizontal container padding**: `px-6 sm:px-10 lg:px-16 xl:px-24`
- **Card grid gap**: `gap-3` (12px)
- **Radii**:
  - `rounded-[8px]` — chips, meal badges, status pills
  - `rounded-[10px]` — buttons, inputs, selects, icon buttons
  - `rounded-[12px]` — list items inside modals/cards
  - `rounded-[14px]` — all cards (`cal-day-card`, `FluxoCozinhaSection` cards, KPI/summary cards)
  - `rounded-[20px]` — modals and dialogs

---

## 5. Component Patterns

### Glass / Border-on-Hover Button (Secondary & Navigation)
```css
.editorial-btn {
  font-weight: 700;
  color: var(--btn-text);
  border: 2px solid transparent;
  box-shadow: none;
  border-radius: 10px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  transition: background-color 180ms ease-out, border-color 180ms ease-out, transform 180ms ease-out;
}
.editorial-btn:hover:not(:disabled) {
  background-color: var(--btn-bg-hover);
  border-color: var(--btn-border-hover);
  transform: translateY(-1px);
}
.editorial-btn:active:not(:disabled) {
  transform: scale(0.98);
}
.editorial-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px #C1D032;
}
```

### Primary Solid Action Button
- Height: `h-[44px]`, padding `px-5`, `rounded-[10px]`, `border-0`, `text-sm font-semibold`
- Light mode: `backgroundColor: '#1A301E'`, `color: '#D7DC9A'`
- Dark mode: `backgroundColor: '#C1D032'` or `#D7DC9A`, `color: '#0E1B12'`
- Hover: `hover:-translate-y-[1px]`, active: `active:scale-[0.98]`

### Borderless Flat Card (Standard & KPI)
- Shape: `rounded-[14px] border-0 shadow-none`
- Spacing: `p-5` (KPI cards), `p-6` (chart/table/action containers), `p-4` (compact cells); grid gap `gap-3` (`12px`).
- Colors:
  - Idle: `background-color: var(--ed-card)` (`rgba(26, 48, 30, 0.05)` light / `rgba(244, 242, 234, 0.06)` dark) or `var(--bg)` for ultra-low-contrast cards.
  - Hover: `background-color: var(--ed-card-hover)` (`rgba(26, 48, 30, 0.09)` light / `rgba(244, 242, 234, 0.10)` dark) + `transform: translateY(-2px)`.
  - Semantic tints (no left border stripe): `--ed-warning-tint` (`rgba(196, 178, 94, 0.16)` light / `rgba(245, 197, 66, 0.12)` dark), `--ed-danger-tint` (`rgba(192, 57, 43, 0.10)` light / `rgba(229, 115, 115, 0.14)` dark).
- Typography:
  - Label: `font-family: var(--font-base); font-size: 0.72rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.12em; color: var(--ed-muted);`
  - Value / Title: `font-family: var(--font-display); font-weight: 600; letter-spacing: -0.02em; color: var(--ed-ink);`
  - Description: `font-family: var(--font-base); font-size: 0.875rem; line-height: 1.55; color: var(--ed-muted);`
- Transition: `transform 180ms ease-out, background-color 180ms ease-out`. Never apply gradients on hover.

### Expandable Horizontal Card Row (Framer Motion)
Used for interactive feature/action rows (`FluxoCozinhaSection`, Dashboard quick actions):
- Container: `flex flex-col md:flex-row gap-3 w-full` wrapped in `<LayoutGroup>`.
- Each card (`motion.article` / `motion.div`):
  - `layout={!shouldReduceMotion}`
  - Desktop (`min-width: 768px`): `flexBasis: 0`, `flexShrink: 1`, `flexGrow: isActive ? 1.35..1.8 : 1`.
  - Mobile: `flexBasis: 'auto'`, `flexGrow: 0`.
  - Transition: `isAnyActive ? { type: 'spring', stiffness: 220, damping: 28 } : { duration: 0.2, ease: 'easeOut' }` (or `{ duration: 0 }` when `shouldReduceMotion`).
  - Flat background transition (`200ms ease-out`) between idle and hover tint — no gradients.
  - Revealed text/icons use `<AnimatePresence>` with `opacity: 0 -> 1`, `y: 6 -> 0`, `duration: 0.22–0.24s`, `ease: 'easeOut'`.

### Modal / Dialog
- Backdrop: `backgroundColor: 'rgba(26, 48, 30, 0.45)'`, `backdropFilter: 'blur(6px)'`
- Panel: `rounded-[20px] border-0 p-6 sm:p-7`, `backgroundColor: 'var(--surface)'`, `color: 'var(--text)'`, `boxShadow: '0 12px 40px rgba(26, 48, 30, 0.18)'`
- Close button: `w-9 h-9 rounded-full border-0 bg-transparent hover:bg-black/5`
- Accessibility: `role="dialog"`, `aria-modal="true"`, `Escape` to close, focus trap, restore focus on close.

### Shared Site Footer (`SiteFooter`)
All pages must render `<SiteFooter />` from `frontend/src/components/SiteFooter.tsx` (`SiteFooter.css`). It uses a 3-column grid (`1fr auto 1fr`) with `backdrop-filter: blur(8px)`, a thin `1px` top divider matching the homepage card tone (`rgba(26, 48, 30, 0.08)` light / `rgba(244, 242, 234, 0.08)` dark), centered title (`RUI: Restaurante Universitário Integrado`) and campus address (`Av. Parque Central, 1315 - Jereissati - Setor A, Maracanaú - CE, 61939-140`), and the GitHub link on the right. In dark mode, the footer background matches the page background (`var(--ed-bg, #0E1B12)`).

### Split-Screen Auth Layout (`LoginPage`)
- Full-height `grid grid-cols-1 lg:grid-cols-2` above `<SiteFooter />`, with **no header bar** and **no brand icon** (only a discreet floating theme toggle button `w-[40px] h-[40px] rounded-[10px]` positioned `absolute top-6 left-6`, protected by `@layer components` on `.has-semi-tooltip` so the 50/50 split and carousel are never disrupted).
- **Left pane (50%)**: Centered borderless form (`max-w-[380px]`) directly on `var(--bg)`, editorial kicker (`IFCE Maracanaú`) + `Bricolage Grotesque` heading, minimal underline inputs (`border-0 border-b-[1.5px]`), full-width primary submit button (`h-[46px] rounded-[10px]`), and bottom account link.
- **Right pane (50%)**: `<AuthCarouselPane />` with low-contrast tinted surface (`rgba(26, 48, 30, 0.06)` light / `rgba(244, 242, 234, 0.05)` dark), upper blank image slot (`imageSrc: string | null`) for easy image replacement, and bottom carousel displaying the 4 homepage Fluxo items in order (`Estoquista (PEPS)`, `Nutricionista`, `Notas de Retirada`, `Aluno`) with circular prev/next buttons (`44px`).

### Motion Conventions (`framer-motion`)
- Always check `const shouldReduceMotion = useReducedMotion()`.
- Standard ease: `'easeOut'`, durations `0.18s–0.28s`.
- Theme toggle icon swap: rotate ±90° + scale `0.8 -> 1` in `0.18s`.
- Slide / modal entrance: subtle `opacity: 0 -> 1` + `scale: 0.96 -> 1` or `y: 6 -> 0`.

### Tailwind v4 Cascade Layer Safety (`position` on Helper Classes)
- In Tailwind CSS v4, utility classes (`absolute`, `fixed`, `sticky`) live in `@layer utilities`. Any unlayered CSS rule (even with `:where(...)` zero specificity) overrides `@layer utilities`.
- Therefore, shared helper classes that need a default positioning context (such as `.has-semi-tooltip`) **must** declare `position: relative` inside `@layer components`:
  ```css
  @layer components {
    :where(.has-semi-tooltip) {
      position: relative;
    }
  }
  ```
- This prevents `.has-semi-tooltip` from breaking `absolute` floating buttons inside CSS Grid layouts (such as the 50/50 split-screen auth pages).

---

## 6. Project Routes to Compatibilize

From `frontend/src/App.tsx`:
- Public / Auth (`AuthLayout`): `/login`, `/registrar`
- Authenticated (`AppLayout`): `/painel`, `/estoque`, `/pratos`, `/cardapios`, `/cardapios/novo`, `/retiradas`, `/admin/usuarios`
- Shared stylesheets: `frontend/src/styles/theme.css`, `frontend/src/styles/components.css`, `frontend/src/components/AppLayout.css`, `frontend/src/components/AuthLayout.css`
