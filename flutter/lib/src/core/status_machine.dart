import 'models.dart';

class StatusMachine {
  const StatusMachine({
    required this.id,
    required this.states,
    required this.transitions,
  });

  final String id;
  final List<String> states;
  final Map<String, List<String>> transitions;
}

const StatusMachine oakBistroStatusMachine = StatusMachine(
  id: 'oak_bistro',
  states: [
    'free',
    'seated',
    'ordering',
    'eating',
    'bill',
    'cleaning',
    'reserved',
  ],
  transitions: {
    'free': ['seated', 'reserved'],
    'reserved': ['seated', 'free'],
    'seated': ['ordering', 'cleaning'],
    'ordering': ['eating', 'bill'],
    'eating': ['bill', 'cleaning'],
    'bill': ['cleaning'],
    'cleaning': ['free'],
  },
);

bool canTransition(StatusMachine machine, String from, String to) {
  final allowed = machine.transitions[from];
  return allowed != null && allowed.contains(to);
}

List<String> getAllowedTransitions(StatusMachine machine, String from) {
  return machine.transitions[from] ?? const [];
}

ValidationResult<Floorplan> transitionTableStatus(
  Floorplan floorplan,
  String tableId,
  String nextStatus, {
  StatusMachine machine = oakBistroStatusMachine,
}) {
  final idx = floorplan.tables.indexWhere((t) => t.id == tableId);
  if (idx < 0) {
    return ValidationResult.err('TABLE_NOT_FOUND', 'Table $tableId not found.');
  }
  final current = floorplan.tables[idx].status ?? machine.states.first;
  if (!canTransition(machine, current, nextStatus)) {
    return ValidationResult.err(
      'INVALID_TRANSITION',
      'Cannot transition table $tableId from $current to $nextStatus.',
    );
  }
  final updated = floorplan.tables
      .map((t) => t.id == tableId ? t.copyWith(status: nextStatus) : t)
      .toList();
  return ValidationResult.ok(floorplan.copyWith(tables: updated));
}
