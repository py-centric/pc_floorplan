# agents.md - `pc_floorplan` AI Governance

- **Layer**: `layer1_core_platform`
- **Kind**: `sdk` (shared library, dual-platform Web + Flutter)
- **License**: `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`

## Constitutional Invariants

- `[INV-NO-EMDASH]`: Zero Unicode em-dash (U+2014) or en-dash (U+2013) in any file.
- `[INV-NO-RAW-HEX]`: Zero hard-coded hex colors in React or Flutter UI components. Web uses CSS custom properties (`--pc-*`, `--md-sys-color-*`, `--m3e-*`); Flutter uses `Theme.of(context).colorScheme`.
- `[INV-PURE-CORE]`: Domain logic in `web/src/core/` and `flutter/lib/src/core/` MUST remain pure and framework-free with parity verified by `test_vectors/floorplan_vectors.json`.
- `[INV-NO-AI-SDK]`: Zero LLM/AI SDK imports or API keys in this library.
- `[INV-A11Y-WCAG22AA]`: Every table is keyboard-focusable with descriptive ARIA / Semantics labels; 44px minimum touch targets; `prefers-reduced-motion` honored.
- `[INV-FILE-LIMITS]`: Source files <= 400 lines; cyclomatic complexity <= 10 per function.
- `[INV-OSI-DEPS]`: Only OSI-permissive third-party dependencies (MIT/BSD/Apache-2.0/ISC).

## Commands

- `task install`: Install web and Flutter dependencies.
- `task lint`: Typecheck TypeScript (`tsc --noEmit`) and run `flutter analyze`.
- `task test:fast`: Run Vitest and `flutter test`.
- `task audit`: Check zero em-dashes, zero raw hex in components, and zero forbidden SDKs.
- `task ci`: Full audit + lint + test gate.
