import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addTable,
  autoSeat,
  canRedo,
  canTransition,
  canUndo,
  clampToBounds,
  createHistory,
  deserializeFloorplan,
  effectiveFootprint,
  findSeat,
  moveTable,
  OAK_BISTRO_STATUS_MACHINE,
  pushHistory,
  redoHistory,
  removeTable,
  resizeTable,
  rotateTable,
  serializeFloorplan,
  snapToGrid,
  transitionTableStatus,
  undoHistory,
  zoneCapacitySummary,
  type Floorplan,
  type GuestRequest,
  type RotationDeg,
} from './index';

const vectorsPath = resolve(__dirname, '../../../test_vectors/floorplan_vectors.json');
const vectors = JSON.parse(readFileSync(vectorsPath, 'utf-8'));

describe('pc_floorplan shared test vectors (TS)', () => {
  it('snaps coordinates to grid identically', () => {
    for (const c of vectors.snapCases) {
      expect(snapToGrid(c.px, c.py, c.cellSize)).toEqual(c.expected);
    }
    expect(snapToGrid(10, 10, 0)).toEqual({ x: 0, y: 0 });
  });

  it('computes effective footprint for all rotations', () => {
    for (const c of vectors.footprintCases) {
      expect(effectiveFootprint({ w: c.w, h: c.h, rotation: c.rotation })).toEqual(c.expected);
    }
  });

  it('clamps tables within grid bounds', () => {
    for (const c of vectors.clampCases) {
      expect(
        clampToBounds(
          { x: c.x, y: c.y, w: c.w, h: c.h, rotation: c.rotation },
          { cols: c.cols, rows: c.rows },
        ),
      ).toEqual(c.expected);
    }
  });

  it('validates moveTable cases', () => {
    const base: Floorplan = vectors.baseFloorplan;
    for (const c of vectors.moveCases) {
      const res = moveTable(base, c.tableId, c.x, c.y);
      expect(res.ok).toBe(c.ok);
      if (res.ok) {
        const moved = res.value.tables.find((t) => t.id === c.tableId);
        expect(moved?.x).toBe(c.expectedX);
        expect(moved?.y).toBe(c.expectedY);
      } else {
        expect(res.errorCode).toBe(c.errorCode);
      }
    }
  });

  it('validates rotateTable and resizeTable cases', () => {
    const base: Floorplan = vectors.baseFloorplan;
    for (const c of vectors.rotateCases) {
      const res = rotateTable(base, c.tableId, c.rotation as RotationDeg);
      expect(res.ok).toBe(c.ok);
      if (res.ok) {
        expect(res.value.tables.find((t) => t.id === c.tableId)?.rotation).toBe(c.expectedRotation);
      }
    }
    for (const c of vectors.resizeCases) {
      const res = resizeTable(base, c.tableId, c.w, c.h);
      expect(res.ok).toBe(c.ok);
      if (!res.ok) {
        expect(res.errorCode).toBe(c.errorCode);
      }
    }
  });

  it('runs deterministic autoSeat matching shared vectors', () => {
    const base: Floorplan = vectors.baseFloorplan;
    const guests: GuestRequest[] = vectors.autoSeatCase.guests;
    const res = autoSeat(base, guests);
    expect(res.unassigned).toEqual(vectors.autoSeatCase.expectedUnassigned);
    for (const exp of vectors.autoSeatCase.expectedAssignments) {
      const actual = res.assigned.find((a) => a.guestId === exp.guestId);
      expect(actual?.tableId).toBe(exp.tableId);
      expect(actual?.seatIndex).toBe(exp.seatIndex);
    }

    const found = findSeat(res.floorplan, 'Amina');
    expect(found).toHaveLength(1);
    expect(found[0]?.table.id).toBe('t3');

    const summary = zoneCapacitySummary(res.floorplan);
    const main = summary.find((z) => z.zoneId === 'main');
    const patio = summary.find((z) => z.zoneId === 'patio');
    expect(main?.assignedSeats).toBe(4);
    expect(main?.totalCapacity).toBe(10);
    expect(patio?.assignedSeats).toBe(2);
    expect(patio?.occupancyPct).toBe(50);
  });

  it('enforces oak_bistro status state machine transitions', () => {
    for (const t of vectors.oakBistroTransitions) {
      expect(canTransition(OAK_BISTRO_STATUS_MACHINE, t.from, t.to)).toBe(t.allowed);
    }
    const base: Floorplan = vectors.baseFloorplan;
    const okRes = transitionTableStatus(base, 't1', 'seated', OAK_BISTRO_STATUS_MACHINE);
    expect(okRes.ok).toBe(true);
    const badRes = transitionTableStatus(base, 't1', 'bill', OAK_BISTRO_STATUS_MACHINE);
    expect(badRes.ok).toBe(false);
  });

  it('supports addTable, removeTable, undo/redo history, and JSON round-trip', () => {
    const base: Floorplan = vectors.baseFloorplan;
    const added = addTable(base, {
      id: 't4',
      label: 'T4',
      shape: 'round',
      x: 0,
      y: 5,
      w: 2,
      h: 2,
      rotation: 0,
      capacity: 4,
      zoneId: 'main',
      status: 'free',
    });
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    let hist = createHistory(base);
    expect(canUndo(hist)).toBe(false);
    hist = pushHistory(hist, added.value);
    expect(canUndo(hist)).toBe(true);
    hist = undoHistory(hist);
    expect(hist.present.tables).toHaveLength(3);
    expect(canRedo(hist)).toBe(true);
    hist = redoHistory(hist);
    expect(hist.present.tables).toHaveLength(4);

    const removed = removeTable(added.value, 't4');
    expect(removed.ok).toBe(true);

    const json = serializeFloorplan(added.value);
    const parsed = deserializeFloorplan(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.tables).toHaveLength(4);
    }

    const badSchema = deserializeFloorplan('{"schemaVersion":"9.9.9"}');
    expect(badSchema.ok).toBe(false);
    const badJson = deserializeFloorplan('{not-json');
    expect(badJson.ok).toBe(false);
  });
});
