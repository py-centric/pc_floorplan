import 'dart:math' as math;

import 'models.dart';

class _PartyGroup {
  const _PartyGroup({
    required this.key,
    required this.guests,
    required this.dietary,
    this.preferredZoneId,
  });

  final String key;
  final List<GuestRequest> guests;
  final List<String> dietary;
  final String? preferredZoneId;
}

class _TableCandidate {
  const _TableCandidate({
    required this.table,
    required this.freeIndices,
    required this.dietaryScore,
    required this.zoneScore,
  });

  final FloorplanTable table;
  final List<int> freeIndices;
  final int dietaryScore;
  final int zoneScore;
}

List<_PartyGroup> _groupParties(List<GuestRequest> guests) {
  final grouped = <String, List<GuestRequest>>{};
  for (final g in guests) {
    final key = g.partyId != null ? 'party:${g.partyId}' : 'solo:${g.guestId}';
    grouped.putIfAbsent(key, () => []).add(g);
  }
  final parties = <_PartyGroup>[];
  for (final entry in grouped.entries) {
    final sorted = [...entry.value]
      ..sort((a, b) => a.guestId.compareTo(b.guestId));
    final dietarySet = <String>{};
    String? preferredZone;
    for (final member in sorted) {
      preferredZone ??= member.preferredZoneId;
      for (final tag in member.dietary) {
        dietarySet.add(tag.toLowerCase());
      }
    }
    final dietaryList = dietarySet.toList()..sort();
    parties.add(
      _PartyGroup(
        key: entry.key,
        guests: sorted,
        dietary: dietaryList,
        preferredZoneId: preferredZone,
      ),
    );
  }
  parties.sort((a, b) {
    if (b.guests.length != a.guests.length) {
      return b.guests.length.compareTo(a.guests.length);
    }
    return a.key.compareTo(b.key);
  });
  return parties;
}

bool _zoneSupportsDietary(Zone? zone, List<String> dietary) {
  if (dietary.isEmpty) return true;
  final tags = (zone?.dietaryTags ?? []).map((t) => t.toLowerCase()).toSet();
  return dietary.every(tags.contains);
}

List<int> _nextFreeSeatIndices(
  FloorplanTable table,
  List<SeatAssignment> assignments,
) {
  final taken = assignments
      .where((a) => a.tableId == table.id)
      .map((a) => a.seatIndex)
      .toSet();
  return [
    for (var i = 0; i < table.capacity; i += 1)
      if (!taken.contains(i)) i,
  ];
}

_TableCandidate? _pickBestTable(
  _PartyGroup party,
  Floorplan floorplan,
  List<SeatAssignment> currentAssignments,
) {
  final zoneById = {for (final z in floorplan.zones) z.id: z};
  final candidates = <_TableCandidate>[];
  for (final table in floorplan.tables) {
    final free = _nextFreeSeatIndices(table, currentAssignments);
    if (free.length < party.guests.length) continue;
    final zone = zoneById[table.zoneId];
    final dietaryScore =
        party.dietary.isNotEmpty && _zoneSupportsDietary(zone, party.dietary)
            ? 1
            : 0;
    final zoneScore =
        party.preferredZoneId != null && table.zoneId == party.preferredZoneId
            ? 1
            : 0;
    candidates.add(
      _TableCandidate(
        table: table,
        freeIndices: free,
        dietaryScore: dietaryScore,
        zoneScore: zoneScore,
      ),
    );
  }
  candidates.sort((a, b) {
    if (b.dietaryScore != a.dietaryScore) {
      return b.dietaryScore.compareTo(a.dietaryScore);
    }
    if (b.zoneScore != a.zoneScore) {
      return b.zoneScore.compareTo(a.zoneScore);
    }
    if (a.freeIndices.length != b.freeIndices.length) {
      return a.freeIndices.length.compareTo(b.freeIndices.length);
    }
    return a.table.id.compareTo(b.table.id);
  });
  return candidates.isEmpty ? null : candidates.first;
}

AutoSeatResult autoSeat(Floorplan floorplan, List<GuestRequest> guests) {
  final existingGuestIds = floorplan.assignments.map((a) => a.guestId).toSet();
  final pending =
      guests.where((g) => !existingGuestIds.contains(g.guestId)).toList();
  final parties = _groupParties(pending);

  final allAssignments = [...floorplan.assignments];
  final assigned = <SeatAssignment>[];
  final unassigned = <GuestRequest>[];

  for (final party in parties) {
    final match = _pickBestTable(party, floorplan, allAssignments);
    if (match == null) {
      unassigned.addAll(party.guests);
      continue;
    }
    for (var i = 0; i < party.guests.length; i += 1) {
      final guest = party.guests[i];
      final seat = SeatAssignment(
        tableId: match.table.id,
        seatIndex: match.freeIndices[i],
        guestId: guest.guestId,
        guestName: guest.guestName,
        partyId: guest.partyId,
        dietary: guest.dietary,
      );
      allAssignments.add(seat);
      assigned.add(seat);
    }
  }

  return AutoSeatResult(
    floorplan: floorplan.copyWith(assignments: allAssignments),
    assigned: assigned,
    unassigned: unassigned,
  );
}

List<SeatLookupResult> findSeat(Floorplan floorplan, String query) {
  final needle = query.trim().toLowerCase();
  if (needle.isEmpty) return const [];
  final tableById = {for (final t in floorplan.tables) t.id: t};
  final zoneById = {for (final z in floorplan.zones) z.id: z};
  final results = <SeatLookupResult>[];

  for (final assignment in floorplan.assignments) {
    final idMatch = assignment.guestId.toLowerCase().contains(needle);
    final nameMatch =
        (assignment.guestName ?? '').toLowerCase().contains(needle);
    if (!idMatch && !nameMatch) continue;
    final table = tableById[assignment.tableId];
    if (table == null) continue;
    results.add(
      SeatLookupResult(
        assignment: assignment,
        table: table,
        zone: zoneById[table.zoneId],
      ),
    );
  }
  return results;
}

List<ZoneCapacitySummary> zoneCapacitySummary(Floorplan floorplan) {
  return floorplan.zones.map((zone) {
    final zoneTables =
        floorplan.tables.where((t) => t.zoneId == zone.id).toList();
    final tableIds = zoneTables.map((t) => t.id).toSet();
    final totalCapacity =
        zoneTables.fold<int>(0, (sum, t) => sum + t.capacity);
    final assignedSeats =
        floorplan.assignments.where((a) => tableIds.contains(a.tableId)).length;
    final availableSeats = math.max(0, totalCapacity - assignedSeats);
    final occupancyPct = totalCapacity > 0
        ? ((assignedSeats / totalCapacity) * 100).round()
        : 0;
    return ZoneCapacitySummary(
      zoneId: zone.id,
      label: zone.label,
      tableCount: zoneTables.length,
      totalCapacity: totalCapacity,
      assignedSeats: assignedSeats,
      availableSeats: availableSeats,
      occupancyPct: occupancyPct,
    );
  }).toList();
}
