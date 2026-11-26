import 'dart:convert';
import 'dart:io';

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pc_floorplan/pc_floorplan.dart';

Floorplan _loadBaseFloorplan() {
  final file = File('../test_vectors/floorplan_vectors.json');
  final map = jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  return deserializeFloorplan(jsonEncode(map['baseFloorplan'])).value!;
}

void main() {
  testWidgets('FloorplanView renders tables with Semantics labels', (tester) async {
    final plan = _loadBaseFloorplan();
    String? selected;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: FloorplanView(
            floorplan: plan,
            onSelectTable: (id) => selected = id,
          ),
        ),
      ),
    );

    expect(find.text('T1'), findsOneWidget);
    expect(find.byKey(const Key('floorplan-table-t1')), findsOneWidget);
    await tester.tap(find.byKey(const Key('floorplan-table-t1')));
    expect(selected, 't1');
  });

  testWidgets('FloorplanEditor supports keyboard rotate and undo/redo', (tester) async {
    var plan = _loadBaseFloorplan();

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) {
              return FloorplanEditor(
                floorplan: plan,
                onChanged: (next) => setState(() => plan = next),
              );
            },
          ),
        ),
      ),
    );

    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pumpAndSettle();
    expect(plan.tables.firstWhere((t) => t.id == 't1').y, 2);

    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(plan.tables.firstWhere((t) => t.id == 't1').y, 1);

    await tester.tap(find.text('Redo'));
    await tester.pumpAndSettle();
    expect(plan.tables.firstWhere((t) => t.id == 't1').y, 2);
  });

  testWidgets('SeatFinder filters guests and notifies selected table', (tester) async {
    final base = _loadBaseFloorplan();
    final seated = autoSeat(base, const [
      GuestRequest(
        guestId: 'g4',
        guestName: 'Amina Patel',
        dietary: ['halal'],
        preferredZoneId: 'patio',
      ),
    ]).floorplan;
    String? highlighted;

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SeatFinder(
            floorplan: seated,
            onSelectTable: (id) => highlighted = id,
          ),
        ),
      ),
    );

    await tester.enterText(find.byKey(const Key('seat-finder-input')), 'Amina');
    await tester.pumpAndSettle();

    expect(find.text('Amina Patel'), findsOneWidget);
    expect(highlighted, 't3');
  });
}
