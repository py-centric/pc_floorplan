class HistoryStack<T> {
  const HistoryStack({
    required this.past,
    required this.present,
    required this.future,
    this.maxSize = 50,
  });

  factory HistoryStack.initial(T initial, {int maxSize = 50}) {
    return HistoryStack<T>(
      past: const [],
      present: initial,
      future: const [],
      maxSize: maxSize,
    );
  }

  final List<T> past;
  final T present;
  final List<T> future;
  final int maxSize;

  bool get canUndo => past.isNotEmpty;
  bool get canRedo => future.isNotEmpty;

  HistoryStack<T> push(T next) {
    final trimmed = past.length >= maxSize
        ? past.sublist(past.length - maxSize + 1)
        : past;
    return HistoryStack<T>(
      past: [...trimmed, present],
      present: next,
      future: const [],
      maxSize: maxSize,
    );
  }

  HistoryStack<T> undo() {
    if (!canUndo) return this;
    return HistoryStack<T>(
      past: past.sublist(0, past.length - 1),
      present: past.last,
      future: [present, ...future],
      maxSize: maxSize,
    );
  }

  HistoryStack<T> redo() {
    if (!canRedo) return this;
    return HistoryStack<T>(
      past: [...past, present],
      present: future.first,
      future: future.sublist(1),
      maxSize: maxSize,
    );
  }
}
