// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import '../core/models.dart';
import '../core/seating.dart';

class SeatFinder extends StatefulWidget {
  const SeatFinder({
    super.key,
    required this.floorplan,
    required this.onSelectTable,
    this.hintText = 'Search guest name or ID',
  });

  final Floorplan floorplan;
  final ValueChanged<String?> onSelectTable;
  final String hintText;

  @override
  State<SeatFinder> createState() => _SeatFinderState();
}

class _SeatFinderState extends State<SeatFinder> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final matches = findSeat(widget.floorplan, _query);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        TextField(
          key: const Key('seat-finder-input'),
          decoration: InputDecoration(
            labelText: 'Find Seat',
            hintText: widget.hintText,
            border: const OutlineInputBorder(),
          ),
          onChanged: (value) {
            setState(() => _query = value);
            final next = findSeat(widget.floorplan, value);
            widget.onSelectTable(next.isNotEmpty ? next.first.table.id : null);
          },
        ),
        if (_query.trim().isNotEmpty)
          if (matches.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('No matching guest found.'),
            )
          else
            Column(
              children: [
                for (final m in matches)
                  ListTile(
                    title: Text(m.assignment.guestName ?? m.assignment.guestId),
                    subtitle: Text(
                      'Table ${m.table.label} - Seat ${m.assignment.seatIndex + 1}',
                    ),
                    onTap: () => widget.onSelectTable(m.table.id),
                  ),
              ],
            ),
      ],
    );
  }
}
