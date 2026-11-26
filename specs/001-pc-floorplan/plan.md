# Implementation Plan: `pc_floorplan`

1. Author `test_vectors/floorplan_vectors.json` covering snap, footprint, clamp, move, rotate, resize, `autoSeat`, and `oak_bistro` status transitions.
2. Implement pure TypeScript core in `web/src/core/` (`types`, `geometry`, `seating`, `statusMachine`, `history`, `serialization`).
3. Implement React 19 accessible components in `web/src/components/` (`tokens`, `FloorplanCanvas`, `FloorplanEditor`, `SeatFinder`) using CSS custom properties only.
4. Implement mirrored pure Dart core in `flutter/lib/src/core/` and Flutter widgets in `flutter/lib/src/widgets/` (`floorplan_theme`, `floorplan_view`, `floorplan_editor`, `seat_finder`) using `Theme.of(context).colorScheme`.
5. Run `npx tsc --noEmit && npx vitest run` and `flutter pub get && flutter analyze && flutter test` plus em-dash and raw-hex audits.
