import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:pc_floorplan/pc_floorplan.dart';

Map<String, dynamic> _loadVectors() {
  final file = File('../test_vectors/floorplan_vectors.json');
  return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
}

void main() {
  final vectors = _loadVectors();
  final baseJson = jsonEncode(vectors['baseFloorplan']);
  final baseFloorplan = deserializeFloorplan(baseJson).value!;

  test('snapToGrid matches shared vectors', () {
    for (final c in vectors['snapCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final exp = m['expected'] as Map<String, dynamic>;
      final pt = snapToGrid(
        (m['px'] as num).toDouble(),
        (m['py'] as num).toDouble(),
        (m['cellSize'] as num).toDouble(),
      );
      expect(pt, GridPoint(exp['x'] as int, exp['y'] as int));
    }
    expect(snapToGrid(10, 10, 0), const GridPoint(0, 0));
  });

  test('effectiveFootprint and clampToBounds match shared vectors', () {
    for (final c in vectors['footprintCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final exp = m['expected'] as Map<String, dynamic>;
      expect(
        effectiveFootprint(m['w'] as int, m['h'] as int, m['rotation'] as int),
        Footprint(exp['w'] as int, exp['h'] as int),
      );
    }
    for (final c in vectors['clampCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final exp = m['expected'] as Map<String, dynamic>;
      expect(
        clampToBounds(
          x: m['x'] as int,
          y: m['y'] as int,
          w: m['w'] as int,
          h: m['h'] as int,
          rotation: m['rotation'] as int,
          cols: m['cols'] as int,
          rows: m['rows'] as int,
        ),
        GridPoint(exp['x'] as int, exp['y'] as int),
      );
    }
  });

  test('moveTable, rotateTable, and resizeTable match shared vectors', () {
    for (final c in vectors['moveCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final res = moveTable(
        baseFloorplan,
        m['tableId'] as String,
        m['x'] as int,
        m['y'] as int,
      );
      expect(res.ok, m['ok'] as bool);
      if (res.ok) {
        final t = res.value!.tables.firstWhere((e) => e.id == m['tableId']);
        expect(t.x, m['expectedX']);
        expect(t.y, m['expectedY']);
      } else {
        expect(res.errorCode, m['errorCode']);
      }
    }

    for (final c in vectors['rotateCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final res = rotateTable(
        baseFloorplan,
        m['tableId'] as String,
        rotation: m['rotation'] as int,
      );
      expect(res.ok, m['ok'] as bool);
      if (res.ok) {
        final t = res.value!.tables.firstWhere((e) => e.id == m['tableId']);
        expect(t.rotation, m['expectedRotation']);
      }
    }

    for (final c in vectors['resizeCases'] as List<dynamic>) {
      final m = c as Map<String, dynamic>;
      final res = resizeTable(
        baseFloorplan,
        m['tableId'] as String,
        m['w'] as int,
        m['h'] as int,
      );
      expect(res.ok, m['ok'] as bool);
      if (!res.ok) {
        expect(res.errorCode, m['errorCode']);
      }
    }
  });

  test('autoSeat, findSeat, and zoneCapacitySummary match shared vectors', () {
    final autoCase = vectors['autoSeatCase'] as Map<String, dynamic>;
    final guests = (autoCase['guests'] as List<dynamic>).map((raw) {
      final g = raw as Map<String, dynamic>;
      return GuestRequest(
        guestId: g['guestId'] as String,
        guestName: g['guestName'] as String,
        partyId: g['partyId'] as String?,
        dietary: (g['dietary'] as List<dynamic>?)
                ?.map((e) => e.toString())
                .toList() ??
            const [],
        preferredZoneId: g['preferredZoneId'] as String?,
      );
    }).toList();

    final res = autoSeat(baseFloorplan, guests);
    expect(res.unassigned, isEmpty);
    for (final expRaw in autoCase['expectedAssignments'] as List<dynamic>) {
      final exp = expRaw as Map<String, dynamic>;
      final actual =
          res.assigned.firstWhere((a) => a.guestId == exp['guestId']);
      expect(actual.tableId, exp['tableId']);
      expect(actual.seatIndex, exp['seatIndex']);
    }

    final found = findSeat(res.floorplan, 'Amina');
    expect(found.length, 1);
    expect(found.first.table.id, 't3');

    final summary = zoneCapacitySummary(res.floorplan);
    final patio = summary.firstWhere((z) => z.zoneId == 'patio');
    expect(patio.assignedSeats, 2);
    expect(patio.occupancyPct, 50);
  });

  test('oakBistroStatusMachine, history, and JSON round-trip', () {
    for (final t in vectors['oakBistroTransitions'] as List<dynamic>) {
      final m = t as Map<String, dynamic>;
      expect(
        canTransition(
          oakBistroStatusMachine,
          m['from'] as String,
          m['to'] as String,
        ),
        m['allowed'] as bool,
      );
    }

    final moved = moveTable(baseFloorplan, 't1', 1, 4).value!;
    var hist = HistoryStack.initial(baseFloorplan);
    expect(hist.canUndo, isFalse);
    hist = hist.push(moved);
    expect(hist.canUndo, isTrue);
    hist = hist.undo();
    expect(hist.present.tables.first.y, 1);
    hist = hist.redo();
    expect(hist.present.tables.first.y, 4);

    final serialized = serializeFloorplan(moved);
    final parsed = deserializeFloorplan(serialized);
    expect(parsed.ok, isTrue);
    expect(parsed.value!.tables.first.y, 4);
    expect(deserializeFloorplan('{"schemaVersion":"2.0.0"}').ok, isFalse);
  });
}
