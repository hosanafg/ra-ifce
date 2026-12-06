---
name: editorial-design-system
description: >-
  Replicates the RA-IFCE editorial homepage design system (colors, light/dark
  themes, Bricolage Grotesque & Nunito Sans typography, paper texture,
  borderless low-contrast cards, flat hover states, glass/accent buttons,
  spacing, radii, and Framer Motion patterns) across other routes, layouts, and
  components of the frontend. Use when restyling, compatibilizing, or building
  any page or component in frontend/src/ (such as AuthLayout, AppLayout,
  Dashboard, Estoque, Pratos, Cardapios, Retiradas, or AdminUsers).
---

# Editorial Design System (RA-IFCE)

Use this skill to apply the visual language established on the homepage (`PublicMenuPage`, `HeroSection`, `CalendarioSemanal`, `FluxoCozinhaSection`, `ModalAvaliacaoDia`) consistently across all other routes and layouts of `frontend/`.

For the complete catalog of CSS custom properties, color tables, component snippets, and motion presets, read [tokens-and-patterns.md](./references/tokens-and-patterns.md).

## Core Visual Principles

1. **Single unified page background**: Every page uses a single base background color (`#F4F2EA` in light mode, `#0E1B12` in dark mode) with no harsh section dividers or drop-shadowed boxes.
2. **Global paper texture**: The subtle SVG fractalNoise overlay on `body::after` (`frontend/src/styles/theme.css`) already covers the entire app. Do not add competing per-card paper image overlays.
3. **Borderless, shadowless, low-contrast cards (spacing, color, typography, motion)**:
   - **Shape & Spacing**: All cards use `rounded-[14px]`, `border: 0`, `box-shadow: none`, grid gap `gap-3` (`12px`), and sit inside containers with horizontal padding `px-6 sm:px-10 lg:px-16 xl:px-24`. Internal card padding is `p-4` (compact grid cells), `p-5` (KPI/stat cards), or `p-6` (charts, tables, action panels).
   - **Color Palette**:
     - Standard tinted cards: `--ed-card` (`rgba(26, 48, 30, 0.05)` light / `rgba(244, 242, 234, 0.06)` dark) idle → `--ed-card-hover` (`rgba(26, 48, 30, 0.09)` light / `rgba(244, 242, 234, 0.10)` dark) hover.
     - **Transparent nested cards**: Any card, table wrapper (`.table-wrap`), or sub-panel nested inside another card MUST have `background-color: transparent` (no opaque white/solid cards nested inside translucent cards).
     - Ultra-low-contrast / expandable cards: `var(--bg)` idle → `--fluxo-card-hover` (`rgba(26, 48, 30, 0.08)` light / `rgba(244, 242, 234, 0.08)` dark) hover.
     - Highlighted / semantic cards: use soft flat tints (`--ed-card-accent`, `--ed-warning-tint`, `--ed-danger-tint`) — never heavy colored left-border bars or gradients.
     - **No gradients on card hovers or backgrounds.** Use flat color transitions only.
     - Reserve soft elevation shadows (`0 12px 40px rgba(26, 48, 30, 0.18)`) strictly for floating dialogs/modals and popovers.
   - **Typography inside Cards**:
     - Eyebrow / KPI label: `var(--font-base)` (`Nunito Sans`), `0.72rem`, `font-semibold`, `uppercase`, `tracking-[0.12em]`, `color: var(--ed-muted)`.
     - Card title & KPI values: `var(--font-display)` (`Bricolage Grotesque`), `font-semibold`, `tracking-[-0.02em]`, `leading-[1.08]`, `color: var(--ed-ink)`.
     - Card body / description: `var(--font-base)`, `0.875rem–0.95rem`, `leading-[1.55]`, `color: var(--ed-muted)`.
   - **Hover & Expansion Animations**:
     - Static / clickable cards: `transition: transform 180ms ease-out, background-color 180ms ease-out` with subtle hover lift `translateY(-2px)` and flat background tint shift.
     - Expandable horizontal card groups (e.g., `FluxoCozinhaSection`, dashboard quick-action cards): wrap in Framer Motion `<LayoutGroup>` with `layout={!shouldReduceMotion}`, desktop `flexBasis: 0` and `flexGrow` expansion (`1 -> 1.35–1.8`, spring `{ type: 'spring', stiffness: 220, damping: 28 }` on expand, `{ duration: 0.2, ease: 'easeOut' }` on collapse), mobile `flex-col` with `flexBasis: 'auto'`. Secondary revealed elements use `<AnimatePresence>` (`opacity: 0 -> 1`, `y: 6 -> 0`, `0.22–0.24s easeOut`). Always respect `useReducedMotion()`.
4. **Editorial typography**:
   - Display headings (`h1`, `h2`, modal titles, KPI numbers): `var(--font-display)` (`Bricolage Grotesque`), `font-semibold`, `tracking-[-0.02em]`, `leading-[1.05]`.
   - Eyebrows / section kickers / table headers / labels: `text-[0.72rem] font-semibold uppercase tracking-[0.14em]` to `tracking-[0.18em]` in muted color (`#581F0B` light / `#C9B79B` dark).
   - Body & UI controls: `var(--font-base)` (`Nunito Sans`).
5. **Consistent spacing and radii**:
   - Horizontal page padding: `px-6 sm:px-10 lg:px-16 xl:px-24`.
   - Grid/card gaps: `gap-3` (12px) for dense card grids, `gap-6` for larger layout blocks.
   - Border radius scale:
     - Chips / badges / inline pills: `rounded-[8px]`
     - Buttons / inputs / nav controls: `rounded-[10px]`
     - List rows / inner items: `rounded-[12px]`
     - Cards / panels: `rounded-[14px]`
     - Modals / dialogs: `rounded-[20px]`
6. **Buttons & interactive states**:
   - Secondary/nav/ghost buttons: bold text (`font-weight: 700`), `2px solid transparent` border, subtle `backdrop-filter: blur(8px)`, hover reveals `2px` solid `--btn-border-hover` (`#1A301E` light / `#F4F2EA` dark) + subtle translucent fill + `translateY(-1px)`.
   - Primary solid action buttons (e.g., form submit): `#1A301E` background with `#D7DC9A` text (or accent `#C1D032` highlight), `h-[44px]`, `rounded-[10px]`, `active:scale-[0.98]`.
   - Focus ring: always `#C1D032` (`focus-visible:ring-2 focus-visible:ring-[#C1D032]` or `outline: 2px solid #C1D032; outline-offset: 2px`).
7. **Unified footer across all pages**: Every route (`PublicMenuPage`, `LoginPage`, `AuthLayout`, `AppLayout`) must render the shared `<SiteFooter />` component (`frontend/src/components/SiteFooter.tsx`), displaying **RUI: Restaurante Universitário Integrado** and the campus address (`Av. Parque Central, 1315 - Jereissati - Setor A, Maracanaú - CE, 61939-140`). In dark mode, the footer background must match the page background (`var(--ed-bg, #0E1B12)`). In both themes, include a thin `1px` top divider matching the homepage card tone (`rgba(26, 48, 30, 0.08)` light / `rgba(244, 242, 234, 0.08)` dark) for clear visual hierarchy.
8. **Auth split-screen pattern & branding**: Document `<title>` is `Sistema RUI`, navbar brand is `RUI`, and section kickers use `IFCE Maracanaú` (without `"RA -"`). Authentication pages (`/login`, `/primeiro-acesso-admin`, `/redefinir-senha-admin`) omit the top header bar and brand icon, and must always preserve the 50/50 split-screen (`grid-cols-1 lg:grid-cols-2`): borderless form with clean underline inputs directly on `--bg` on the left, and the low-contrast editorial `<AuthCarouselPane />` on the right with a reserved `imageSrc` slot and the 4 homepage Fluxo slides in order (`Estoquista (PEPS)`, `Nutricionista`, `Notas de Retirada`, `Aluno`). Do not add OAuth/Google buttons or "remember me" checkboxes unless explicitly requested.
9. **Theme parity & WCAG accessibility**: Every component must meet WCAG AA/AAA contrast in both light mode (default) and `[data-theme="dark"]` using CSS variables (`color-scheme: dark` on `[data-theme="dark"]`, high-contrast `#ECEAE4` primary ink, `#D4C4A8` muted ink, `rgba(232, 228, 222, 0.56)` placeholders, distinct input surfaces/borders, and high-contrast active segmented controls).
10. **Standardized editorial tooltips & Tailwind v4 cascade safety**: All tooltips across every route and role must use `.has-semi-tooltip` + `data-tooltip="..."` (avoid native browser `title` tooltips on interactive UI elements): pill `rounded-[8px]`, `padding: 0.35rem 0.7rem`, `0.75rem font-semibold`, `backdrop-filter: blur(6px)`, dark forest pill (`rgba(26, 48, 30, 0.92)` + `#F4F2EA` text) in light mode and inverted light pill (`rgba(244, 242, 234, 0.95)` + `#0E1B12` text) in dark mode. **Cascade rule (Tailwind v4)**: never declare unlayered `position: relative` on shared helper classes like `.has-semi-tooltip` — always wrap default positioning inside `@layer components { :where(.has-semi-tooltip) { position: relative; } }` so Tailwind `@layer utilities` (`absolute`, `fixed`, `sticky`) are never overridden (e.g., floating theme toggles inside `grid-cols-2` auth layouts).
11. **Respect reduced motion**: Always pair `framer-motion` animations with `useReducedMotion()`. Keep transitions short (`0.18s–0.28s`, `easeOut`).

## Workflow to Compatibilize a Route or Layout

1. **Read the reference tokens** in [tokens-and-patterns.md](./references/tokens-and-patterns.md) and inspect the target layout/page (`AppLayout`, `AuthLayout`, `components.css`, or page file).
2. **Scope or promote tokens**:
   - Ensure the editorial CSS variables (`--bg`, `--surface`, `--text`, `--text-muted`, `--accent`, `--accent-soft`, `--btn-*`, `--cal-card`, etc.) are available to the target route (either via a shared class/root tokens in `frontend/src/styles/theme.css` or by migrating legacy `--moss-*` / `--warm-*` tokens so all routes share the same palette).
   - Keep `theme.css` and `components.css` consistent so forms, tables, alerts, and badges inherit the editorial palette automatically.
3. **Update layout shell first** (`AuthLayout`, `AppLayout`):
   - Apply unified `--bg` background, `px-6 sm:px-10 lg:px-16 xl:px-24` container padding, borderless/translucent header & nav links matching the hero button style, and the `#C1D032` focus ring.
4. **Update page content**:
   - Replace legacy page headers with the editorial kicker + `Bricolage Grotesque` heading hierarchy.
   - Convert bordered/shadowed cards into `rounded-[14px]` borderless translucent cards (`border-0 shadow-none`) with flat hover states.
   - Align inputs, selects, buttons (`rounded-[10px]`, `h-[44px]` or `h-[38px]`), chips (`rounded-[8px]`), and modals (`rounded-[20px]`, `backdrop-filter: blur(6px)`).
   - Optionally add subtle ambient `.cal-lights-layer` radial glows on hero/auth backdrops if appropriate, without cluttering data-heavy tables.
5. **Verify both themes and build**:
   - Check every modified CSS selector has matching `[data-theme="dark"]` tokens.
   - Run the frontend build to confirm zero TypeScript or CSS errors:
     ```bash
     npm --prefix frontend run build
     ```

## Checklist Before Finishing

- [ ] Page background is `#F4F2EA` (light) / `#0E1B12` (dark) with no harsh dividers
- [ ] Headings use `var(--font-display)` (`Bricolage Grotesque`) and body uses `var(--font-base)` (`Nunito Sans`)
- [ ] Cards use `rounded-[14px]`, `border-0`, `shadow-none`, and flat (gradient-free) low-contrast hover
- [ ] Horizontal padding matches `px-6 sm:px-10 lg:px-16 xl:px-24` and card gaps use `gap-3`
- [ ] Buttons follow `rounded-[10px]`, bold text, `2px` border hover or `#1A301E`/`#D7DC9A` primary style
- [ ] Focus-visible uses `#C1D032`
- [ ] Renders shared `<SiteFooter />` at the bottom of the page
- [ ] Works cleanly in both light and dark themes
- [ ] `npm --prefix frontend run build` exits with code 0
