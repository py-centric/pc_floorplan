// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/geometry.dart';
import '../core/history.dart';
import '../core/models.dart';
import '../core/status_machine.dart';
import 'floorplan_view.dart';

class FloorplanEditor extends StatefulWidget {
  const FloorplanEditor({
    super.key,
    required this.floorplan,
    required this.onChanged,
    this.statusMachine = oakBistroStatusMachine,
    this.highlightedTableId,
    this.statusColorOverrides,
  });

  final Floorplan floorplan;
  final ValueChanged<Floorplan> onChanged;
  final StatusMachine statusMachine;
  final String? highlightedTableId;
  final Map<String, Color>? statusColorOverrides;

  @override
  State<FloorplanEditor> createState() => _FloorplanEditorState();
}

class _FloorplanEditorState extends State<FloorplanEditor> {
  late HistoryStack<Floorplan> _history;
  String? _selectedTableId;
  String _feedback = '';

  @override
  void initState() {
    super.initState();
    _history = HistoryStack.initial(widget.floorplan);
    _selectedTableId =
        widget.floorplan.tables.isNotEmpty ? widget.floorplan.tables.first.id : null;
  }

  @override
  void didUpdateWidget(covariant FloorplanEditor oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.floorplan != _history.present) {
      _history = HistoryStack<Floorplan>(
        past: _history.past,
        present: widget.floorplan,
        future: _history.future,
        maxSize: _history.maxSize,
      );
    }
  }

  void _apply(ValidationResult<Floorplan> result, String okMessage) {
    if (!result.ok) {
      setState(() => _feedback = result.message ?? 'Invalid operation.');
      return;
    }
    setState(() {
      _history = _history.push(result.value!);
      _feedback = okMessage;
    });
    widget.onChanged(result.value!);
  }

  void _undo() {
    if (!_history.canUndo) return;
    setState(() {
      _history = _history.undo();
      _feedback = 'Undid last change.';
    });
    widget.onChanged(_history.present);
  }

  void _redo() {
    if (!_history.canRedo) return;
    setState(() {
      _history = _history.redo();
      _feedback = 'Redid change.';
    });
    widget.onChanged(_history.present);
  }

  void _nudge(int dx, int dy) {
    final id = _selectedTableId;
    if (id == null) return;
    final idx = _history.present.tables.indexWhere((t) => t.id == id);
    if (idx < 0) return;
    final table = _history.present.tables[idx];
    _apply(
      moveTable(_history.present, id, table.x + dx, table.y + dy),
      'Moved ${table.label}.',
    );
  }

  void _rotateSelected() {
    final id = _selectedTableId;
    if (id == null) return;
    _apply(rotateTable(_history.present, id), 'Rotated $id.');
  }

  void _deleteSelected() {
    final id = _selectedTableId;
    if (id == null) return;
    _apply(removeTable(_history.present, id), 'Removed $id.');
    setState(() => _selectedTableId = null);
  }

  @override
  Widget build(BuildContext context) {
    final selectedList =
        _history.present.tables.where((t) => t.id == _selectedTableId).toList();
    final selected = selectedList.isEmpty ? null : selectedList.first;
    final nextStatuses = selected != null
        ? getAllowedTransitions(
            widget.statusMachine,
            selected.status ?? widget.statusMachine.states.first,
          )
        : const <String>[];

    return CallbackShortcuts(
      bindings: <ShortcutActivator, VoidCallback>{
        const SingleActivator(LogicalKeyboardKey.arrowUp): () => _nudge(0, -1),
        const SingleActivator(LogicalKeyboardKey.arrowDown): () => _nudge(0, 1),
        const SingleActivator(LogicalKeyboardKey.arrowLeft): () => _nudge(-1, 0),
        const SingleActivator(LogicalKeyboardKey.arrowRight): () => _nudge(1, 0),
        const SingleActivator(LogicalKeyboardKey.keyR): _rotateSelected,
        const SingleActivator(LogicalKeyboardKey.delete): _deleteSelected,
      },
      child: Focus(
        autofocus: true,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                ElevatedButton(
                  onPressed: _history.canUndo ? _undo : null,
                  child: const Text('Undo'),
                ),
                ElevatedButton(
                  onPressed: _history.canRedo ? _redo : null,
                  child: const Text('Redo'),
                ),
                ElevatedButton(
                  onPressed: selected != null ? _rotateSelected : null,
                  child: const Text('Rotate'),
                ),
                for (final status in nextStatuses)
                  OutlinedButton(
                    onPressed: () => _apply(
                      transitionTableStatus(
                        _history.present,
                        selected!.id,
                        status,
                        machine: widget.statusMachine,
                      ),
                      'Set ${selected.label} to $status.',
                    ),
                    child: Text(status),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Expanded(
              child: FloorplanView(
                floorplan: _history.present,
                selectedTableId: _selectedTableId,
                highlightedTableId: widget.highlightedTableId,
                statusColorOverrides: widget.statusColorOverrides,
                onSelectTable: (id) => setState(() => _selectedTableId = id),
              ),
            ),
            if (_feedback.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Semantics(
                  liveRegion: true,
                  child: Text(_feedback),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
