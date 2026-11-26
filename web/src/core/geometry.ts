import type {
  Floorplan,
  FloorplanGrid,
  RotationDeg,
  Table,
  ValidationResult,
} from './types';

export interface GridPoint {
  x: number;
  y: number;
}

export interface Footprint {
  w: number;
  h: number;
}

export function snapToGrid(px: number, py: number, cellSize: number): GridPoint {
  if (cellSize <= 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: Math.max(0, Math.round(px / cellSize)),
    y: Math.max(0, Math.round(py / cellSize)),
  };
}

export function effectiveFootprint(
  table: Pick<Table, 'w' | 'h' | 'rotation'>,
): Footprint {
  if (table.rotation === 90 || table.rotation === 270) {
    return { w: table.h, h: table.w };
  }
  return { w: table.w, h: table.h };
}

export function clampToBounds(
  table: Pick<Table, 'x' | 'y' | 'w' | 'h' | 'rotation'>,
  grid: Pick<FloorplanGrid, 'cols' | 'rows'>,
): GridPoint {
  const fp = effectiveFootprint(table);
  const maxX = Math.max(0, grid.cols - fp.w);
  const maxY = Math.max(0, grid.rows - fp.h);
  return {
    x: Math.min(maxX, Math.max(0, table.x)),
    y: Math.min(maxY, Math.max(0, table.y)),
  };
}

export function isWithinBounds(
  table: Pick<Table, 'x' | 'y' | 'w' | 'h' | 'rotation'>,
  grid: Pick<FloorplanGrid, 'cols' | 'rows'>,
): boolean {
  const fp = effectiveFootprint(table);
  return (
    table.x >= 0 &&
    table.y >= 0 &&
    table.x + fp.w <= grid.cols &&
    table.y + fp.h <= grid.rows
  );
}

export function tablesOverlap(a: Table, b: Table): boolean {
  const fa = effectiveFootprint(a);
  const fb = effectiveFootprint(b);
  return (
    a.x < b.x + fb.w &&
    a.x + fa.w > b.x &&
    a.y < b.y + fb.h &&
    a.y + fa.h > b.y
  );
}

export function detectCollisions(
  candidate: Table,
  tables: readonly Table[],
): string[] {
  const hits: string[] = [];
  for (const other of tables) {
    if (other.id !== candidate.id && tablesOverlap(candidate, other)) {
      hits.push(other.id);
    }
  }
  return hits;
}

function validatePlacement(
  candidate: Table,
  floorplan: Floorplan,
): ValidationResult<Table> {
  if (candidate.w <= 0 || candidate.h <= 0) {
    return {
      ok: false,
      errorCode: 'INVALID_DIMENSIONS',
      message: 'Table width and height must be positive integers.',
    };
  }
  if (!isWithinBounds(candidate, floorplan.grid)) {
    return {
      ok: false,
      errorCode: 'OUT_OF_BOUNDS',
      message: `Table ${candidate.id} exceeds grid bounds (${floorplan.grid.cols}x${floorplan.grid.rows}).`,
    };
  }
  const collisions = detectCollisions(candidate, floorplan.tables);
  if (collisions.length > 0) {
    return {
      ok: false,
      errorCode: 'COLLISION',
      message: `Table ${candidate.id} collides with ${collisions.join(', ')}.`,
      collidingTableIds: collisions,
    };
  }
  return { ok: true, value: candidate };
}

function replaceTable(floorplan: Floorplan, nextTable: Table): Floorplan {
  return {
    ...floorplan,
    tables: floorplan.tables.map((t) => (t.id === nextTable.id ? nextTable : t)),
  };
}

export function moveTable(
  floorplan: Floorplan,
  tableId: string,
  x: number,
  y: number,
): ValidationResult<Floorplan> {
  const existing = floorplan.tables.find((t) => t.id === tableId);
  if (!existing) {
    return { ok: false, errorCode: 'TABLE_NOT_FOUND', message: `Table ${tableId} not found.` };
  }
  const candidate: Table = { ...existing, x, y };
  const check = validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return check;
  }
  return { ok: true, value: replaceTable(floorplan, check.value) };
}

export function normalizeRotation(deg: number): RotationDeg {
  const mod = ((deg % 360) + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) {
    return mod;
  }
  return 0;
}

export function rotateTable(
  floorplan: Floorplan,
  tableId: string,
  rotation?: RotationDeg,
): ValidationResult<Floorplan> {
  const existing = floorplan.tables.find((t) => t.id === tableId);
  if (!existing) {
    return { ok: false, errorCode: 'TABLE_NOT_FOUND', message: `Table ${tableId} not found.` };
  }
  const nextRot = rotation ?? normalizeRotation(existing.rotation + 90);
  const candidate: Table = { ...existing, rotation: nextRot };
  const check = validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return check;
  }
  return { ok: true, value: replaceTable(floorplan, check.value) };
}

export function resizeTable(
  floorplan: Floorplan,
  tableId: string,
  w: number,
  h: number,
): ValidationResult<Floorplan> {
  const existing = floorplan.tables.find((t) => t.id === tableId);
  if (!existing) {
    return { ok: false, errorCode: 'TABLE_NOT_FOUND', message: `Table ${tableId} not found.` };
  }
  const candidate: Table = { ...existing, w, h };
  const check = validatePlacement(candidate, floorplan);
  if (!check.ok) {
    return check;
  }
  return { ok: true, value: replaceTable(floorplan, check.value) };
}

export function addTable(
  floorplan: Floorplan,
  table: Table,
): ValidationResult<Floorplan> {
  if (floorplan.tables.some((t) => t.id === table.id)) {
    return {
      ok: false,
      errorCode: 'DUPLICATE_TABLE_ID',
      message: `Table ${table.id} already exists.`,
    };
  }
  const check = validatePlacement(table, floorplan);
  if (!check.ok) {
    return check;
  }
  return {
    ok: true,
    value: { ...floorplan, tables: [...floorplan.tables, check.value] },
  };
}

export function removeTable(
  floorplan: Floorplan,
  tableId: string,
): ValidationResult<Floorplan> {
  if (!floorplan.tables.some((t) => t.id === tableId)) {
    return { ok: false, errorCode: 'TABLE_NOT_FOUND', message: `Table ${tableId} not found.` };
  }
  return {
    ok: true,
    value: {
      ...floorplan,
      tables: floorplan.tables.filter((t) => t.id !== tableId),
      assignments: floorplan.assignments.filter((a) => a.tableId !== tableId),
    },
  };
}
