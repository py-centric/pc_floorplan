const String floorplanSchemaVersion = '1.0.0';

enum TableShape { round, rect, booth }

class FloorplanGrid {
  const FloorplanGrid({
    required this.cols,
    required this.rows,
    required this.cellSize,
  });

  final int cols;
  final int rows;
  final double cellSize;

  Map<String, dynamic> toJson() => {
        'cols': cols,
        'rows': rows,
        'cellSize': cellSize,
      };

  static FloorplanGrid fromJson(Map<String, dynamic> json) {
    return FloorplanGrid(
      cols: (json['cols'] as num).toInt(),
      rows: (json['rows'] as num).toInt(),
      cellSize: (json['cellSize'] as num).toDouble(),
    );
  }
}

class Zone {
  const Zone({
    required this.id,
    required this.label,
    this.colorToken,
    this.dietaryTags = const [],
  });

  final String id;
  final String label;
  final String? colorToken;
  final List<String> dietaryTags;

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        if (colorToken != null) 'colorToken': colorToken,
        if (dietaryTags.isNotEmpty) 'dietaryTags': dietaryTags,
      };

  static Zone fromJson(Map<String, dynamic> json) {
    return Zone(
      id: json['id'] as String,
      label: json['label'] as String,
      colorToken: json['colorToken'] as String?,
      dietaryTags: (json['dietaryTags'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          const [],
    );
  }
}

class FloorplanTable {
  const FloorplanTable({
    required this.id,
    required this.label,
    required this.shape,
    required this.x,
    required this.y,
    required this.w,
    required this.h,
    required this.rotation,
    required this.capacity,
    required this.zoneId,
    this.status,
  });

  final String id;
  final String label;
  final TableShape shape;
  final int x;
  final int y;
  final int w;
  final int h;
  final int rotation;
  final int capacity;
  final String zoneId;
  final String? status;

  FloorplanTable copyWith({
    String? label,
    TableShape? shape,
    int? x,
    int? y,
    int? w,
    int? h,
    int? rotation,
    int? capacity,
    String? zoneId,
    String? status,
  }) {
    return FloorplanTable(
      id: id,
      label: label ?? this.label,
      shape: shape ?? this.shape,
      x: x ?? this.x,
      y: y ?? this.y,
      w: w ?? this.w,
      h: h ?? this.h,
      rotation: rotation ?? this.rotation,
      capacity: capacity ?? this.capacity,
      zoneId: zoneId ?? this.zoneId,
      status: status ?? this.status,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        'shape': shape.name,
        'x': x,
        'y': y,
        'w': w,
        'h': h,
        'rotation': rotation,
        'capacity': capacity,
        'zoneId': zoneId,
        if (status != null) 'status': status,
      };

  static FloorplanTable fromJson(Map<String, dynamic> json) {
    final shapeName = json['shape'] as String;
    final shape = TableShape.values.firstWhere(
      (s) => s.name == shapeName,
      orElse: () => throw FormatException('Invalid table shape: $shapeName'),
    );
    final rot = (json['rotation'] as num).toInt();
    if (rot != 0 && rot != 90 && rot != 180 && rot != 270) {
      throw FormatException('Invalid table rotation: $rot');
    }
    return FloorplanTable(
      id: json['id'] as String,
      label: json['label'] as String,
      shape: shape,
      x: (json['x'] as num).toInt(),
      y: (json['y'] as num).toInt(),
      w: (json['w'] as num).toInt(),
      h: (json['h'] as num).toInt(),
      rotation: rot,
      capacity: (json['capacity'] as num).toInt(),
      zoneId: json['zoneId'] as String,
      status: json['status'] as String?,
    );
  }
}

class SeatAssignment {
  const SeatAssignment({
    required this.tableId,
    required this.seatIndex,
    required this.guestId,
    this.guestName,
    this.partyId,
    this.dietary = const [],
  });

  final String tableId;
  final int seatIndex;
  final String guestId;
  final String? guestName;
  final String? partyId;
  final List<String> dietary;

  Map<String, dynamic> toJson() => {
        'tableId': tableId,
        'seatIndex': seatIndex,
        'guestId': guestId,
        if (guestName != null) 'guestName': guestName,
        if (partyId != null) 'partyId': partyId,
        if (dietary.isNotEmpty) 'dietary': dietary,
      };

  static SeatAssignment fromJson(Map<String, dynamic> json) {
    return SeatAssignment(
      tableId: json['tableId'] as String,
      seatIndex: (json['seatIndex'] as num).toInt(),
      guestId: json['guestId'] as String,
      guestName: json['guestName'] as String?,
      partyId: json['partyId'] as String?,
      dietary: (json['dietary'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .toList() ??
          const [],
    );
  }
}

class Floorplan {
  const Floorplan({
    required this.schemaVersion,
    required this.grid,
    required this.zones,
    required this.tables,
    required this.assignments,
  });

  final String schemaVersion;
  final FloorplanGrid grid;
  final List<Zone> zones;
  final List<FloorplanTable> tables;
  final List<SeatAssignment> assignments;

  Floorplan copyWith({
    String? schemaVersion,
    FloorplanGrid? grid,
    List<Zone>? zones,
    List<FloorplanTable>? tables,
    List<SeatAssignment>? assignments,
  }) {
    return Floorplan(
      schemaVersion: schemaVersion ?? this.schemaVersion,
      grid: grid ?? this.grid,
      zones: zones ?? this.zones,
      tables: tables ?? this.tables,
      assignments: assignments ?? this.assignments,
    );
  }

  Map<String, dynamic> toJson() => {
        'schemaVersion': schemaVersion,
        'grid': grid.toJson(),
        'zones': zones.map((z) => z.toJson()).toList(),
        'tables': tables.map((t) => t.toJson()).toList(),
        'assignments': assignments.map((a) => a.toJson()).toList(),
      };
}

class ValidationResult<T> {
  const ValidationResult.ok(this.value)
      : ok = true,
        errorCode = null,
        message = null,
        collidingTableIds = const [];

  const ValidationResult.err(
    this.errorCode,
    this.message, {
    this.collidingTableIds = const [],
  })  : ok = false,
        value = null;

  final bool ok;
  final T? value;
  final String? errorCode;
  final String? message;
  final List<String> collidingTableIds;
}

class GuestRequest {
  const GuestRequest({
    required this.guestId,
    required this.guestName,
    this.partyId,
    this.dietary = const [],
    this.preferredZoneId,
  });

  final String guestId;
  final String guestName;
  final String? partyId;
  final List<String> dietary;
  final String? preferredZoneId;
}

class AutoSeatResult {
  const AutoSeatResult({
    required this.floorplan,
    required this.assigned,
    required this.unassigned,
  });

  final Floorplan floorplan;
  final List<SeatAssignment> assigned;
  final List<GuestRequest> unassigned;
}

class SeatLookupResult {
  const SeatLookupResult({
    required this.assignment,
    required this.table,
    this.zone,
  });

  final SeatAssignment assignment;
  final FloorplanTable table;
  final Zone? zone;
}

class ZoneCapacitySummary {
  const ZoneCapacitySummary({
    required this.zoneId,
    required this.label,
    required this.tableCount,
    required this.totalCapacity,
    required this.assignedSeats,
    required this.availableSeats,
    required this.occupancyPct,
  });

  final String zoneId;
  final String label;
  final int tableCount;
  final int totalCapacity;
  final int assignedSeats;
  final int availableSeats;
  final int occupancyPct;
}
