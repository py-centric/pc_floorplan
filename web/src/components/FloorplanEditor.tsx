import React, { useEffect, useRef, useState } from 'react';
import { moveTable, removeTable, rotateTable, snapToGrid } from '../core/geometry';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
} from '../core/history';
import {
  getAllowedTransitions,
  OAK_BISTRO_STATUS_MACHINE,
  transitionTableStatus,
} from '../core/statusMachine';
import type { Floorplan, StatusMachine, Table, ValidationResult } from '../core/types';
import { FloorplanCanvas } from './FloorplanCanvas';
import { FLOORPLAN_TOKENS } from './tokens';

export interface FloorplanEditorProps {
  floorplan: Floorplan;
  onChange: (next: Floorplan) => void;
  statusMachine?: StatusMachine;
  statusTokenOverrides?: Readonly<Record<string, string>>;
  highlightedTableId?: string | null;
}

interface DragState {
  tableId: string;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
}

export const FloorplanEditor: React.FC<FloorplanEditorProps> = ({
  floorplan,
  onChange,
  statusMachine = OAK_BISTRO_STATUS_MACHINE,
  statusTokenOverrides,
  highlightedTableId = null,
}) => {
  const [history, setHistory] = useState(() => createHistory(floorplan));
  const [selectedTableId, setSelectedTableId] = useState<string | null>(
    floorplan.tables[0]?.id ?? null,
  );
  const [feedback, setFeedback] = useState<string>('');
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    if (floorplan !== history.present) {
      setHistory((prev) => ({ ...prev, present: floorplan }));
    }
  }, [floorplan, history.present]);

  const applyResult = (result: ValidationResult<Floorplan>, successMsg: string) => {
    if (!result.ok) {
      setFeedback(result.message);
      return;
    }
    setHistory((prev) => pushHistory(prev, result.value));
    onChange(result.value);
    setFeedback(successMsg);
  };

  const handleUndo = () => {
    if (!canUndo(history)) return;
    const next = undoHistory(history);
    setHistory(next);
    onChange(next.present);
    setFeedback('Undid last floorplan change.');
  };

  const handleRedo = () => {
    if (!canRedo(history)) return;
    const next = redoHistory(history);
    setHistory(next);
    onChange(next.present);
    setFeedback('Redid floorplan change.');
  };

  const handleTableKeyDown = (
    table: Table,
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    const key = event.key;
    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
      return;
    }
    const deltaMap: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const delta = deltaMap[key];
    if (delta) {
      event.preventDefault();
      applyResult(
        moveTable(history.present, table.id, table.x + delta[0], table.y + delta[1]),
        `Moved ${table.label}.`,
      );
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      applyResult(rotateTable(history.present, table.id), `Rotated ${table.label}.`);
      return;
    }
    if (key === 'Delete' || key === 'Backspace') {
      event.preventDefault();
      applyResult(removeTable(history.present, table.id), `Removed ${table.label}.`);
      setSelectedTableId(null);
    }
  };

  const handlePointerDown = (
    table: Table,
    event: React.PointerEvent<HTMLButtonElement>,
  ) => {
    setSelectedTableId(table.id);
    dragRef.current = {
      tableId: table.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: table.x,
      originY: table.y,
    };
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;
    const snapped = snapToGrid(
      drag.originX * history.present.grid.cellSize + dx,
      drag.originY * history.present.grid.cellSize + dy,
      history.present.grid.cellSize,
    );
    if (snapped.x === drag.originX && snapped.y === drag.originY) return;
    applyResult(
      moveTable(history.present, drag.tableId, snapped.x, snapped.y),
      `Moved table to (${snapped.x}, ${snapped.y}).`,
    );
  };

  const selectedTable = history.present.tables.find((t) => t.id === selectedTableId) ?? null;
  const nextStatuses = selectedTable
    ? getAllowedTransitions(statusMachine, selectedTable.status ?? statusMachine.states[0] ?? 'free')
    : [];

  return (
    <div
      data-testid="floorplan-editor-root"
      onPointerUp={handlePointerUp}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        color: FLOORPLAN_TOKENS.textPrimary,
      }}
    >
      <div
        role="toolbar"
        aria-label="Floorplan editor actions"
        style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}
      >
        <button
          type="button"
          onClick={handleUndo}
          disabled={!canUndo(history)}
          style={{
            minHeight: '44px',
            padding: '0 12px',
            borderRadius: FLOORPLAN_TOKENS.radiusSm,
            border: `1px solid ${FLOORPLAN_TOKENS.borderStrong}`,
            background: FLOORPLAN_TOKENS.surfaceBg,
            color: FLOORPLAN_TOKENS.textPrimary,
            opacity: canUndo(history) ? 1 : 0.45,
            cursor: canUndo(history) ? 'pointer' : 'not-allowed',
          }}
        >
          Undo
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={!canRedo(history)}
          style={{
            minHeight: '44px',
            padding: '0 12px',
            borderRadius: FLOORPLAN_TOKENS.radiusSm,
            border: `1px solid ${FLOORPLAN_TOKENS.borderStrong}`,
            background: FLOORPLAN_TOKENS.surfaceBg,
            color: FLOORPLAN_TOKENS.textPrimary,
            opacity: canRedo(history) ? 1 : 0.45,
            cursor: canRedo(history) ? 'pointer' : 'not-allowed',
          }}
        >
          Redo
        </button>
        {selectedTable && nextStatuses.length > 0 ? (
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span>Status ({selectedTable.status ?? 'free'}):</span>
            {nextStatuses.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() =>
                  applyResult(
                    transitionTableStatus(history.present, selectedTable.id, st, statusMachine),
                    `Set ${selectedTable.label} to ${st}.`,
                  )
                }
                style={{
                  minHeight: '44px',
                  padding: '0 10px',
                  borderRadius: FLOORPLAN_TOKENS.radiusSm,
                  border: `1px solid ${FLOORPLAN_TOKENS.borderStrong}`,
                  background: FLOORPLAN_TOKENS.subtleBg,
                  color: FLOORPLAN_TOKENS.textPrimary,
                  cursor: 'pointer',
                }}
              >
                {st}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <FloorplanCanvas
        floorplan={history.present}
        selectedTableId={selectedTableId}
        highlightedTableId={highlightedTableId}
        statusMachine={statusMachine}
        statusTokenOverrides={statusTokenOverrides}
        onSelectTable={setSelectedTableId}
        onTablePointerDown={handlePointerDown}
        onTableKeyDown={handleTableKeyDown}
      />

      <div
        role="status"
        aria-live="polite"
        data-testid="floorplan-editor-feedback"
        style={{ color: FLOORPLAN_TOKENS.textSecondary, minHeight: '1.25rem' }}
      >
        {feedback}
      </div>
    </div>
  );
};
