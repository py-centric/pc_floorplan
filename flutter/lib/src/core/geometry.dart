import 'dart:math' as math;

import 'models.dart';

class GridPoint {
  const GridPoint(this.x, this.y);
  final int x;
  final int y;

  @override
  bool operator ==(Object other) =>
      other is GridPoint && other.x == x && other.y == y;

  @override
  int get hashCode => Object.hash(x, y);
}

class Footprint {
  const Footprint(this.w, this.h);
  final int w;
  final int h;

  @override
  bool operator ==(Object other) =>
      other is Footprint && other.w == w && other.h == h;

  @override
  int get hashCode => Object.hash(w, h);
}

GridPoint snapToGrid(double px, double py, double cellSize) {
  if (cellSize <= 0) {
    return const GridPoint(0, 0);
  }
  return GridPoint(
    math.max(0, (px / cellSize).round()),
    math.max(0, (py / cellSize).round()),
  );
}

Footprint effectiveFootprint(int w, int h, int rotation) {
  if (rotation == 90 || rotation == 270) {
    return Footprint(h, w);
  }
  return Footprint(w, h);
}

GridPoint clampToBounds({
  required int x,
  required int y,
  required int w,
  required int h,
  required int rotation,
  required int cols,
  required int rows,
}) {
  final fp = effectiveFootprint(w, h, rotation);
  final maxX = math.max(0, cols - fp.w);
  final maxY = math.max(0, rows - fp.h);
  return GridPoint(
    math.min(maxX, math.max(0, x)),
    math.min(maxY, math.max(0, y)),
  );
}

bool isWithinBounds(FloorplanTable table, FloorplanGrid grid) {
  final fp = effectiveFootprint(table.w, table.h, table.rotation);
  return table.x >= 0 &&
      table.y >= 0 &&
      table.x + fp.w <= grid.cols &&
      table.y + fp.h <= grid.rows;
}

bool tablesOverlap(FloorplanTable a, FloorplanTable b) {
  final fa = effectiveFootprint(a.w, a.h, a.rotation);
  final fb = effectiveFootprint(b.w, b.h, b.rotation);
  return a.x < b.x + fb.w &&
      a.x + fa.w > b.x &&
      a.y < b.y + fb.h &&
      a.y + fa.h > b.y;
}

List<String> detectCollisions(
  FloorplanTable candidate,
  List<FloorplanTable> tables,
) {
  final hits = <String>[];
  for (final other in tables) {
    if (other.id != candidate.id && tablesOverlap(candidate, other)) {
      hits.add(other.id);
    }
  }
  return hits;
}

ValidationResult<FloorplanTable> _validatePlacement(
  FloorplanTable candidate,
  Floorplan floorplan,
) {
  if (candidate.w <= 0 || candidate.h <= 0) {
    return const ValidationResult.err(
      'INVALID_DIMENSIONS',
      'Table width and height must be positive integers.',
    );
  }
  if (!isWithinBounds(candidate, floorplan.grid)) {
    return ValidationResult.err(
      'OUT_OF_BOUNDS',
      'Table ${candidate.id} exceeds grid bounds.',
    );
  }
  final collisions = detectCollisions(candidate, floorplan.tables);
  if (collisions.isNotEmpty) {
    return ValidationResult.err(
      'COLLISION',
      'Table ${candidate.id} collides with ${collisions.join(', ')}.',
      collidingTableIds: collisions,
    );
  }
  return ValidationResult.ok(candidate);
}

Floorplan _replaceTable(Floorplan floorplan, FloorplanTable nextTable) {
  return floorplan.copyWith(
    tables: floorplan.tables
        .map((t) => t.id == nextTable.id ? nextTable : t)
        .toList(),
  );
}

int normalizeRotation(int deg) {
  final mod = ((deg % 360) + 360) % 360;
  if (mod == 90 || mod == 180 || mod == 270) {
    return mod;
  }
  return 0;
}

ValidationResult<Floorplan> moveTable(
  Floorplan floorplan,
  String tableId,
  int x,
  int y,
) {
  final idx = floorplan.tables.indexWhere((t) => t.id == tableId);
  if (idx < 0) {
    return ValidationResult.err('TABLE_NOT_FOUND', 'Table $tableId not found.');
  }
  final candidate = floorplan.tables[idx].copyWith(x: x, y: y);
  final check = _validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return ValidationResult.err(
      check.errorCode,
      check.message,
      collidingTableIds: check.collidingTableIds,
    );
  }
  return ValidationResult.ok(_replaceTable(floorplan, check.value!));
}

ValidationResult<Floorplan> rotateTable(
  Floorplan floorplan,
  String tableId, {
  int? rotation,
}) {
  final idx = floorplan.tables.indexWhere((t) => t.id == tableId);
  if (idx < 0) {
    return ValidationResult.err('TABLE_NOT_FOUND', 'Table $tableId not found.');
  }
  final existing = floorplan.tables[idx];
  final nextRot = rotation ?? normalizeRotation(existing.rotation + 90);
  final candidate = existing.copyWith(rotation: nextRot);
  final check = _validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return ValidationResult.err(
      check.errorCode,
      check.message,
      collidingTableIds: check.collidingTableIds,
    );
  }
  return ValidationResult.ok(_replaceTable(floorplan, check.value!));
}

ValidationResult<Floorplan> resizeTable(
  Floorplan floorplan,
  String tableId,
  int w,
  int h,
) {
  final idx = floorplan.tables.indexWhere((t) => t.id == tableId);
  if (idx < 0) {
    return ValidationResult.err('TABLE_NOT_FOUND', 'Table $tableId not found.');
  }
  final candidate = floorplan.tables[idx].copyWith(w: w, h: h);
  final check = _validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return ValidationResult.err(
      check.errorCode,
      check.message,
      collidingTableIds: check.collidingTableIds,
    );
  }
  return ValidationResult.ok(_replaceTable(floorplan, check.value!));
}

ValidationResult<Floorplan> addTable(
  Floorplan floorplan,
  FloorplanTable table,
) {
  if (floorplan.tables.any((t) => t.id == table.id)) {
    return ValidationResult.err(
      'DUPLICATE_TABLE_ID',
      'Table ${table.id} already exists.',
    );
  }
  final check = _validatePlacement(table, floorplan);
  if (!check.ok) {
    return ValidationResult.err(
      check.errorCode,
      check.message,
      collidingTableIds: check.collidingTableIds,
    );
  }
  return ValidationResult.ok(
    floorplan.copyWith(tables: [...floorplan.tables, check.value!]),
  );
}

ValidationResult<Floorplan> removeTable(
  Floorplan floorplan,
  String tableId,
) {
  if (!floorplan.tables.any((t) => t.id == tableId)) {
    return ValidationResult.err('TABLE_NOT_FOUND', 'Table $tableId not found.');
  }
  return ValidationResult.ok(
    floorplan.copyWith(
      tables: floorplan.tables.where((t) => t.id != tableId).toList(),
      assignments:
          floorplan.assignments.where((a) => a.tableId != tableId).toList(),
    ),
  );
}
