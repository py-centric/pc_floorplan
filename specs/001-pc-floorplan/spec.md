# Feature Spec: `pc_floorplan` Core Engine, Web & Flutter Components

- **Spec ID**: `001-pc-floorplan`
- **Platform Spec**: `docs/subsystems/layer1_core_platform/pc_floorplan.md` (`PYC-SPEC-L1-FLOORPLAN-01`)
- **Status**: Implemented

## User Stories

1. **Venue Operator / Host**: Place, drag, nudge with arrow keys, rotate (`R`), resize, and delete tables on a snapped grid with instant collision and bounds feedback plus undo/redo.
2. **Event Planner / Maitre d'**: Run deterministic `autoSeat` so guest parties stay seated together while respecting table capacity, preferred zones, and dietary zone tags.
3. **Guest / Waiter**: Search for a guest by name or ID in `SeatFinder` and immediately highlight their assigned table on the floorplan.
4. **Restaurant Floor Manager**: Advance table statuses through a configurable state machine (including the `oak_bistro` preset: `free -> seated -> ordering -> eating -> bill -> cleaning -> free` and `free <-> reserved`).

## Acceptance Criteria

- **AC1**: Shared `test_vectors/floorplan_vectors.json` passes identically in both TypeScript (`vitest`) and Dart (`flutter test`).
- **AC2**: `moveTable`, `rotateTable`, and `resizeTable` reject collisions (`COLLISION`), out-of-bounds (`OUT_OF_BOUNDS`), and non-positive sizes (`INVALID_DIMENSIONS`) without mutating input state.
- **AC3**: `autoSeat` is 100% deterministic, keeps parties together on a single table when capacity permits, honors `preferredZoneId` and `dietary` tags, and reports any unseated guests.
- **AC4**: `FloorplanCanvas` (Web SVG) and `FloorplanView` (Flutter `CustomPainter`) support zoom/pan and expose accessible per-table labels (`[INV-A11Y-WCAG22AA]`).
- **AC5**: `FloorplanEditor` supports pointer drag, keyboard arrows, `R` rotate, `Delete` remove, and undo/redo (`[INV-A11Y-WCAG22AA]`).
- **AC6**: Zero raw hex color literals in Web or Flutter UI components (`[INV-NO-RAW-HEX]`).
- **AC7**: JSON serialize/deserialize validates `schemaVersion` (`"1.0.0"`) and rejects malformed payloads.

## Out of Scope

- Backend persistence, realtime WebSocket sync, and multi-user CRDT conflict resolution (owned by consumer products such as `oak_bistro` and `pc_events_rsvp`).
- Map tile rendering or GIS coordinates (owned by `pc_poi_map`).
- AI seating suggestions or LLM API calls (`[INV-NO-AI-SDK]`).

## Tea Contract Test Sketch

```yaml
# specs/001-pc-floorplan/floorplan_contract.tea (consumer integration sketch)
name: pc_floorplan_json_roundtrip
steps:
  - name: validate_schema_version
    assert: "payload.schemaVersion == '1.0.0'"
  - name: validate_zero_collisions
    assert: "collisions.length == 0"
```
