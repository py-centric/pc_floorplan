import 'dart:convert';

import 'models.dart';

String serializeFloorplan(Floorplan floorplan) {
  return const JsonEncoder.withIndent('  ').convert(floorplan.toJson());
}

ValidationResult<Floorplan> deserializeFloorplan(String rawJson) {
  try {
    final decoded = jsonDecode(rawJson);
    if (decoded is! Map<String, dynamic>) {
      return const ValidationResult.err(
        'INVALID_SCHEMA',
        'Floorplan must be a JSON object.',
      );
    }
    if (decoded['schemaVersion'] != floorplanSchemaVersion) {
      return ValidationResult.err(
        'INVALID_SCHEMA',
        'Unsupported schemaVersion: ${decoded['schemaVersion']}.',
      );
    }
    final grid = FloorplanGrid.fromJson(decoded['grid'] as Map<String, dynamic>);
    final zones = (decoded['zones'] as List<dynamic>)
        .map((z) => Zone.fromJson(z as Map<String, dynamic>))
        .toList();
    final tables = (decoded['tables'] as List<dynamic>)
        .map((t) => FloorplanTable.fromJson(t as Map<String, dynamic>))
        .toList();
    final assignments = (decoded['assignments'] as List<dynamic>)
        .map((a) => SeatAssignment.fromJson(a as Map<String, dynamic>))
        .toList();
    return ValidationResult.ok(
      Floorplan(
        schemaVersion: floorplanSchemaVersion,
        grid: grid,
        zones: zones,
        tables: tables,
        assignments: assignments,
      ),
    );
  } catch (e) {
    return ValidationResult.err('INVALID_SCHEMA', 'Invalid floorplan JSON: $e');
  }
}
