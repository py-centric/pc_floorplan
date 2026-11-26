import {
  FLOORPLAN_SCHEMA_VERSION,
  type Floorplan,
  type RotationDeg,
  type TableShape,
  type ValidationResult,
} from './types';

const VALID_SHAPES: readonly TableShape[] = ['round', 'rect', 'booth'];
const VALID_ROTATIONS: readonly RotationDeg[] = [0, 90, 180, 270];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateTableObject(raw: unknown): string | null {
  if (!isRecord(raw)) return 'Each table must be an object.';
  if (typeof raw.id !== 'string' || typeof raw.label !== 'string') {
    return 'Table id and label must be strings.';
  }
  if (!VALID_SHAPES.includes(raw.shape as TableShape)) {
    return `Invalid table shape: ${String(raw.shape)}.`;
  }
  if (!VALID_ROTATIONS.includes(raw.rotation as RotationDeg)) {
    return `Invalid table rotation: ${String(raw.rotation)}.`;
  }
  const nums = [raw.x, raw.y, raw.w, raw.h, raw.capacity];
  if (nums.some((n) => typeof n !== 'number' || !Number.isFinite(n))) {
    return 'Table coordinates, dimensions, and capacity must be finite numbers.';
  }
  return null;
}

export function serializeFloorplan(floorplan: Floorplan): string {
  return JSON.stringify(floorplan, null, 2);
}

export function deserializeFloorplan(rawJson: string): ValidationResult<Floorplan> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, errorCode: 'INVALID_SCHEMA', message: 'Malformed JSON payload.' };
  }
  if (!isRecord(parsed)) {
    return { ok: false, errorCode: 'INVALID_SCHEMA', message: 'Floorplan must be a JSON object.' };
  }
  if (parsed.schemaVersion !== FLOORPLAN_SCHEMA_VERSION) {
    return {
      ok: false,
      errorCode: 'INVALID_SCHEMA',
      message: `Unsupported schemaVersion: ${String(parsed.schemaVersion)}.`,
    };
  }
  if (!isRecord(parsed.grid) || !Array.isArray(parsed.zones) || !Array.isArray(parsed.tables) || !Array.isArray(parsed.assignments)) {
    return {
      ok: false,
      errorCode: 'INVALID_SCHEMA',
      message: 'Floorplan requires grid, zones, tables, and assignments.',
    };
  }
  for (const table of parsed.tables) {
    const err = validateTableObject(table);
    if (err) {
      return { ok: false, errorCode: 'INVALID_SCHEMA', message: err };
    }
  }
  return { ok: true, value: parsed as unknown as Floorplan };
}
