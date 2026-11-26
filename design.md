# design.md - `pc_floorplan` UI/UX Contract

## 1. Design Token Binding (Tri-Theme)

`@pycentric/floorplan` and `pc_floorplan` bind exclusively to semantic tokens so all three PyCentric themes (Light, Dark, High-Contrast Gold) work automatically without raw hex overrides.

### Web CSS Custom Properties (`@pycentric/m3e-web-kit`)
- Canvas surface: `var(--pc-bg-canvas)`
- Table / panel surface: `var(--pc-bg-surface)` and `var(--pc-bg-subtle)`
- Borders: `var(--pc-border)`, `var(--pc-border-strong)`
- Typography: `var(--pc-text-primary)`, `var(--pc-text-secondary)`, `var(--pc-text-muted)`
- Selection & focus ring: `var(--pc-accent)`, `var(--pc-accent-soft)`, `var(--pc-accent-fg)`
- Zone & status containers: `var(--md-sys-color-primary-container)`, `var(--md-sys-color-secondary-container)`, `var(--md-sys-color-tertiary-container)`, `var(--pc-gold)`, `var(--pc-surface-high)`
- Shape radii: `var(--m3e-shape-sm)`, `var(--m3e-shape-md)`

### Flutter `ColorScheme` Mapping
- Canvas background: `colorScheme.surfaceContainerLowest`
- Grid lines: `colorScheme.outlineVariant`
- Table fill (default): `colorScheme.surfaceContainerHigh`
- Table selection / highlight: `colorScheme.primary` / `colorScheme.primaryContainer`
- Status accents: `FloorplanTheme` mapped to `ColorScheme` roles (`primaryContainer`, `secondaryContainer`, `tertiaryContainer`, `errorContainer`, `surfaceContainerHighest`), overrideable by callers.

## 2. Responsive Layout Tiers

| Tier | Viewport Width | Floorplan Behavior |
|---|---|---|
| Compact | `< 600px` | Single-column stack: compact `SeatFinder` above `FloorplanCanvas`; 44px zoom/pan controls |
| Medium | `600px - 839px` | Toolbar docked above canvas; swipe/pinch pan and zoom |
| Expanded | `840px - 1199px` | Side-by-side inspector/finder rail + main interactive canvas |
| Ultra | `>= 1200px` | Full multi-zone canvas with persistent undo/redo, status, and zone capacity bar |

## 3. Accessibility (WCAG 2.2 AA)

- Every table renders a focusable interactive button (Web `<button>` overlay; Flutter `Semantics(button: true, label: ...)`).
- ARIA / Semantics label includes table label, shape, capacity, zone, assigned count, and current status.
- Full keyboard editing in `FloorplanEditor`: Arrow keys move by 1 grid cell, `R` rotates 90 degrees, `Delete`/`Backspace` removes table, `Ctrl+Z` / `Ctrl+Shift+Z` undo/redo.
- Minimum 44x44px hit targets on toolbar controls and table buttons.
- Honors `prefers-reduced-motion: reduce` (no forced animations).
