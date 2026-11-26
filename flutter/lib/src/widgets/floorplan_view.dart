// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../core/geometry.dart';
import '../core/models.dart';
import 'floorplan_theme.dart';

class FloorplanView extends StatelessWidget {
  const FloorplanView({
    super.key,
    required this.floorplan,
    this.selectedTableId,
    this.highlightedTableId,
    this.statusColorOverrides,
    this.onSelectTable,
  });

  final Floorplan floorplan;
  final String? selectedTableId;
  final String? highlightedTableId;
  final Map<String, Color>? statusColorOverrides;
  final ValueChanged<String>? onSelectTable;

  @override
  Widget build(BuildContext context) {
    final theme = FloorplanTheme.fromColorScheme(
      Theme.of(context).colorScheme,
      statusOverrides: statusColorOverrides,
    );
    final cell = floorplan.grid.cellSize;
    final width = floorplan.grid.cols * cell;
    final height = floorplan.grid.rows * cell;
    final zoneMap = {for (final z in floorplan.zones) z.id: z.label};
    final assignedCounts = <String, int>{};
    for (final a in floorplan.assignments) {
      assignedCounts[a.tableId] = (assignedCounts[a.tableId] ?? 0) + 1;
    }

    return InteractiveViewer(
      minScale: 0.5,
      maxScale: 2.5,
      constrained: false,
      child: SizedBox(
        width: width,
        height: height,
        child: Stack(
          children: [
            CustomPaint(
              size: Size(width, height),
              painter: _FloorplanPainter(
                floorplan: floorplan,
                theme: theme,
                selectedTableId: selectedTableId,
                highlightedTableId: highlightedTableId,
              ),
            ),
            for (final table in floorplan.tables)
              _buildTableButton(
                table: table,
                cell: cell,
                zoneLabel: zoneMap[table.zoneId] ?? table.zoneId,
                assignedCount: assignedCounts[table.id] ?? 0,
                theme: theme,
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildTableButton({
    required FloorplanTable table,
    required double cell,
    required String zoneLabel,
    required int assignedCount,
    required FloorplanTheme theme,
  }) {
    final fp = effectiveFootprint(table.w, table.h, table.rotation);
    final statusText = table.status ?? 'unassigned';
    final label =
        'Table ${table.label}, ${table.shape.name}, zone $zoneLabel, '
        '$assignedCount of ${table.capacity} seats, status $statusText, '
        'grid ${table.x},${table.y}';

    return Positioned(
      left: table.x * cell,
      top: table.y * cell,
      width: fp.w * cell,
      height: fp.h * cell,
      child: Semantics(
        button: true,
        selected: table.id == selectedTableId,
        label: label,
        child: InkWell(
          key: Key('floorplan-table-${table.id}'),
          onTap: () => onSelectTable?.call(table.id),
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  table.label,
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    color: theme.textColor,
                  ),
                ),
                Text(
                  '$assignedCount/${table.capacity}',
                  style: TextStyle(fontSize: 11, color: theme.textColor),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FloorplanPainter extends CustomPainter {
  const _FloorplanPainter({
    required this.floorplan,
    required this.theme,
    this.selectedTableId,
    this.highlightedTableId,
  });

  final Floorplan floorplan;
  final FloorplanTheme theme;
  final String? selectedTableId;
  final String? highlightedTableId;

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = theme.canvasBg;
    canvas.drawRect(Offset.zero & size, bgPaint);

    final gridPaint = Paint()
      ..color = theme.gridLine
      ..strokeWidth = 1;
    final cell = floorplan.grid.cellSize;
    for (var c = 0; c <= floorplan.grid.cols; c += 1) {
      final x = c * cell;
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (var r = 0; r <= floorplan.grid.rows; r += 1) {
      final y = r * cell;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    for (final table in floorplan.tables) {
      final fp = effectiveFootprint(table.w, table.h, table.rotation);
      final rect = Rect.fromLTWH(
        table.x * cell + 3,
        table.y * cell + 3,
        fp.w * cell - 6,
        fp.h * cell - 6,
      );
      final isFocus =
          table.id == selectedTableId || table.id == highlightedTableId;
      final fillPaint = Paint()..color = theme.resolveStatusColor(table.status);
      final strokePaint = Paint()
        ..color = isFocus ? theme.selectedBorderColor : theme.borderColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = isFocus ? 3 : 1.5;

      if (table.shape == TableShape.round) {
        canvas.drawOval(rect, fillPaint);
        canvas.drawOval(rect, strokePaint);
      } else {
        final radius = table.shape == TableShape.booth ? 10.0 : 6.0;
        final rrect = RRect.fromRectAndRadius(rect, Radius.circular(radius));
        canvas.drawRRect(rrect, fillPaint);
        canvas.drawRRect(rrect, strokePaint);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _FloorplanPainter oldDelegate) {
    return oldDelegate.floorplan != floorplan ||
        oldDelegate.selectedTableId != selectedTableId ||
        oldDelegate.highlightedTableId != highlightedTableId;
  }
}
