# `pc_floorplan`

PyCentric Layer 1 shared floorplan, table layout, and deterministic seating engine with React 19 (`@pycentric/floorplan`) and Flutter (`pc_floorplan`) twins.

## Packages

| Package | Location | Stack | License |
|---|---|---|---|
| `@pycentric/floorplan` | `web/` | TypeScript 5, React 19 peer dep, SVG + accessible overlay | `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial` |
| `pc_floorplan` | `flutter/` | Dart >=3.5, Flutter `CustomPainter` + `Semantics` | `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial` |
| Shared test vectors | `test_vectors/floorplan_vectors.json` | JSON cross-language parity fixtures | `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial` |

## Core Capabilities

- Pure, framework-free domain engine mirrored in TypeScript (`web/src/core/`) and Dart (`flutter/lib/src/core/`).
- Grid snapping, rotation-aware footprint calculation (`0 | 90 | 180 | 270`), bounds clamping, and AABB collision detection.
- Validated mutations (`moveTable`, `rotateTable`, `resizeTable`, `addTable`, `removeTable`) returning typed `ValidationResult` values.
- Deterministic `autoSeat` keeping parties together while respecting table capacity, preferred zones, and dietary zone tags.
- Guest lookup (`findSeat`) and zone capacity summaries (`zoneCapacitySummary`).
- Configurable table status state machine with the `OAK_BISTRO_STATUS_MACHINE` preset (`free`, `seated`, `ordering`, `eating`, `bill`, `cleaning`, `reserved`).
- Immutable undo/redo history stack and versioned JSON serialization (`schemaVersion: "1.0.0"`).

## Quick Start (Web)

```tsx
import { useState } from "react";
import {
  FloorplanEditor,
  OAK_BISTRO_STATUS_MACHINE,
  SeatFinder,
  type Floorplan,
} from "@pycentric/floorplan";

export function VenueFloor({ initial }: { initial: Floorplan }) {
  const [plan, setPlan] = useState<Floorplan>(initial);
  const [highlightedTableId, setHighlightedTableId] = useState<string | null>(null);

  return (
    <div>
      <SeatFinder floorplan={plan} onSelectTable={setHighlightedTableId} />
      <FloorplanEditor
        floorplan={plan}
        onChange={setPlan}
        statusMachine={OAK_BISTRO_STATUS_MACHINE}
        highlightedTableId={highlightedTableId}
      />
    </div>
  );
}
```

## Quick Start (Flutter)

```dart
import 'package:flutter/material.dart';
import 'package:pc_floorplan/pc_floorplan.dart';

class VenueFloorScreen extends StatefulWidget {
  const VenueFloorScreen({super.key, required this.initial});
  final Floorplan initial;

  @override
  State<VenueFloorScreen> createState() => _VenueFloorScreenState();
}

class _VenueFloorScreenState extends State<VenueFloorScreen> {
  late Floorplan _plan = widget.initial;
  String? _highlightedTableId;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SeatFinder(
          floorplan: _plan,
          onSelectTable: (id) => setState(() => _highlightedTableId = id),
        ),
        Expanded(
          child: FloorplanEditor(
            floorplan: _plan,
            statusMachine: oakBistroStatusMachine,
            highlightedTableId: _highlightedTableId,
            onChanged: (next) => setState(() => _plan = next),
          ),
        ),
      ],
    );
  }
}
```

## Verification

```bash
cd web && npm install && npx tsc --noEmit && npx vitest run
cd flutter && flutter pub get && flutter analyze && flutter test
```

## License

Dual-licensed under `AGPL-3.0-or-later OR LicenseRef-PyCentric-Commercial`. See `LICENSE`.
