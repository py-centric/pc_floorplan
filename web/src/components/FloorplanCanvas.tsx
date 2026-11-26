import React, { useState } from 'react';
import { effectiveFootprint } from '../core/geometry';
import { OAK_BISTRO_STATUS_MACHINE } from '../core/statusMachine';
import type { Floorplan, StatusMachine, Table } from '../core/types';
import { FLOORPLAN_TOKENS, resolveStatusFill } from './tokens';

export interface FloorplanCanvasProps {
  floorplan: Floorplan;
  selectedTableId?: string | null;
  highlightedTableId?: string | null;
  statusMachine?: StatusMachine;
  statusTokenOverrides?: Readonly<Record<string, string>>;
  onSelectTable?: (tableId: string) => void;
  onTablePointerDown?: (table: Table, event: React.PointerEvent<HTMLButtonElement>) => void;
  onTableKeyDown?: (table: Table, event: React.KeyboardEvent<HTMLButtonElement>) => void;
  renderTableBadge?: (table: Table, assignedCount: number) => React.ReactNode;
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
}

function renderTableShape(
  table: Table,
  px: number,
  py: number,
  pw: number,
  ph: number,
  fill: string,
  stroke: string,
  strokeWidth: number,
) {
  if (table.shape === 'round') {
    return (
      <ellipse
        cx={px + pw / 2}
        cy={py + ph / 2}
        rx={pw / 2 - 4}
        ry={ph / 2 - 4}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    );
  }
  if (table.shape === 'booth') {
    return (
      <g>
        <rect
          x={px + 2}
          y={py + 2}
          width={pw - 4}
          height={ph - 4}
          rx={10}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
        <rect
          x={px + 8}
          y={py + 6}
          width={Math.max(8, pw - 16)}
          height={6}
          rx={3}
          fill={stroke}
          opacity={0.45}
        />
      </g>
    );
  }
  return (
    <rect
      x={px + 3}
      y={py + 3}
      width={pw - 6}
      height={ph - 6}
      rx={6}
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

export const FloorplanCanvas: React.FC<FloorplanCanvasProps> = ({
  floorplan,
  selectedTableId = null,
  highlightedTableId = null,
  statusMachine = OAK_BISTRO_STATUS_MACHINE,
  statusTokenOverrides,
  onSelectTable,
  onTablePointerDown,
  onTableKeyDown,
  renderTableBadge,
  zoom: controlledZoom,
  onZoomChange,
}) => {
  const [internalZoom, setInternalZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoom = controlledZoom ?? internalZoom;

  const updateZoom = (next: number) => {
    const clamped = Math.min(2.5, Math.max(0.5, Number(next.toFixed(2))));
    if (onZoomChange) {
      onZoomChange(clamped);
    } else {
      setInternalZoom(clamped);
    }
  };

  const { cols, rows, cellSize } = floorplan.grid;
  const width = cols * cellSize;
  const height = rows * cellSize;
  const zoneMap = new Map(floorplan.zones.map((z) => [z.id, z]));

  const assignedCountByTable = new Map<string, number>();
  for (const a of floorplan.assignments) {
    assignedCountByTable.set(a.tableId, (assignedCountByTable.get(a.tableId) ?? 0) + 1);
  }

  return (
    <div
      data-testid="floorplan-canvas-root"
      style={{
        backgroundColor: FLOORPLAN_TOKENS.canvasBg,
        border: `1px solid ${FLOORPLAN_TOKENS.border}`,
        borderRadius: FLOORPLAN_TOKENS.radiusMd,
        padding: '12px',
        color: FLOORPLAN_TOKENS.textPrimary,
      }}
    >
      <div
        role="toolbar"
        aria-label="Floorplan viewport controls"
        style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}
      >
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => updateZoom(zoom - 0.25)}
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          -
        </button>
        <span data-testid="floorplan-zoom-level" style={{ alignSelf: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => updateZoom(zoom + 0.25)}
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Pan left"
          onClick={() => setPan((p) => ({ ...p, x: p.x - cellSize }))}
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          Pan Left
        </button>
        <button
          type="button"
          aria-label="Pan right"
          onClick={() => setPan((p) => ({ ...p, x: p.x + cellSize }))}
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          Pan Right
        </button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={() => {
            updateZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          style={{ minWidth: '44px', minHeight: '44px' }}
        >
          Reset
        </button>
      </div>

      <div style={{ overflow: 'auto', position: 'relative' }}>
        <div
          style={{
            position: 'relative',
            width: `${width}px`,
            height: `${height}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Floorplan grid ${cols} by ${rows}`}
            style={{ display: 'block', backgroundColor: FLOORPLAN_TOKENS.surfaceBg }}
          >
            {Array.from({ length: cols + 1 }).map((_, c) => (
              <line
                key={`v-${c}`}
                x1={c * cellSize}
                y1={0}
                x2={c * cellSize}
                y2={height}
                stroke={FLOORPLAN_TOKENS.border}
                strokeWidth={1}
              />
            ))}
            {Array.from({ length: rows + 1 }).map((_, r) => (
              <line
                key={`h-${r}`}
                x1={0}
                y1={r * cellSize}
                x2={width}
                y2={r * cellSize}
                stroke={FLOORPLAN_TOKENS.border}
                strokeWidth={1}
              />
            ))}
            {floorplan.tables.map((table) => {
              const fp = effectiveFootprint(table);
              const px = table.x * cellSize;
              const py = table.y * cellSize;
              const pw = fp.w * cellSize;
              const ph = fp.h * cellSize;
              const isSelected = table.id === selectedTableId;
              const isHighlighted = table.id === highlightedTableId;
              const fill = resolveStatusFill(table.status, statusMachine, statusTokenOverrides);
              const stroke =
                isSelected || isHighlighted
                  ? FLOORPLAN_TOKENS.accent
                  : FLOORPLAN_TOKENS.borderStrong;
              return (
                <g key={table.id} data-table-svg={table.id}>
                  {renderTableShape(
                    table,
                    px,
                    py,
                    pw,
                    ph,
                    fill,
                    stroke,
                    isSelected || isHighlighted ? 3 : 1.5,
                  )}
                </g>
              );
            })}
          </svg>

          {floorplan.tables.map((table) => {
            const fp = effectiveFootprint(table);
            const assignedCount = assignedCountByTable.get(table.id) ?? 0;
            const zoneLabel = zoneMap.get(table.zoneId)?.label ?? table.zoneId;
            const isSelected = table.id === selectedTableId;
            const isHighlighted = table.id === highlightedTableId;
            const statusText = table.status ?? 'unassigned';
            const ariaLabel = `Table ${table.label}, ${table.shape}, zone ${zoneLabel}, ${assignedCount} of ${table.capacity} seats, status ${statusText}, grid ${table.x},${table.y}`;

            return (
              <button
                key={table.id}
                type="button"
                aria-label={ariaLabel}
                aria-pressed={isSelected}
                data-testid={`floorplan-table-${table.id}`}
                data-highlighted={isHighlighted ? 'true' : 'false'}
                onClick={() => onSelectTable?.(table.id)}
                onPointerDown={(e) => onTablePointerDown?.(table, e)}
                onKeyDown={(e) => onTableKeyDown?.(table, e)}
                style={{
                  position: 'absolute',
                  left: `${table.x * cellSize}px`,
                  top: `${table.y * cellSize}px`,
                  width: `${Math.max(44, fp.w * cellSize)}px`,
                  height: `${Math.max(44, fp.h * cellSize)}px`,
                  background: 'transparent',
                  border: isHighlighted
                    ? `2px solid ${FLOORPLAN_TOKENS.accent}`
                    : 'none',
                  color: FLOORPLAN_TOKENS.textPrimary,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                }}
              >
                <span>{table.label}</span>
                <span style={{ fontSize: '0.75rem', color: FLOORPLAN_TOKENS.textSecondary }}>
                  {assignedCount}/{table.capacity}
                </span>
                {renderTableBadge ? renderTableBadge(table, assignedCount) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
