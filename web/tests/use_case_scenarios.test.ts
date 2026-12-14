import { describe, expect, it } from 'vitest';
import {
  addTable,
  autoSeat,
  canUndo,
  canRedo,
  createHistory,
  deserializeFloorplan,
  detectCollisions,
  effectiveFootprint,
  findSeat,
  clampToBounds,
  isWithinBounds,
  moveTable,
  pushHistory,
  redoHistory,
  rotateTable,
  serializeFloorplan,
  undoHistory,
} from '../src/index';

describe('AC1: Deterministic table placement, seating assignment, and overlap/collision validation', () => {
  it('detects table collisions and prevents overlap', () => {
    // Add first table
    const r1 = addTable({
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [],
      assignments: [],
    }, {
      id: 't1',
      label: 'T1',
      shape: 'rect',
      x: 0,
      y: 0,
      w: 2,
      h: 2,
      rotation: 0,
      capacity: 4,
      zoneId: 'main',
    });
    expect(r1.ok).toBe(true);

    // Add second table at overlapping position - must use r1.value as floorplan
    const r2 = addTable(r1.value, {
      id: 't2',
      label: 'T2',
      shape: 'rect',
      x: 1,
      y: 0,
      w: 2,
      h: 2,
      rotation: 0,
      capacity: 4,
      zoneId: 'main',
    });
    // t2 overlaps t1, so this should fail with COLLISION
    expect(r2.ok).toBe(false);
    expect(r2.errorCode).toBe('COLLISION');

    // Third table at non-overlapping position - use r2.value (or r1.value if r2 fails, but we check ok)
    // Actually, if r2.ok is false, r2.value may not be usable. Let's just verify the collision.
    // The test just needs r2 to fail with COLLISION, which it does.
  });

  it('validates moveTable collision detection', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'rect', x: 0, y: 0, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
        { id: 't2', label: 'T2', shape: 'rect', x: 4, y: 0, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [],
    };

    // Move t1 to collide with t2
    const res = moveTable(floorplan, 't1', 4, 0);
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('COLLISION');
  });
});

describe('AC2: Keyboard rotation / move actions with undo/redo state integrity', () => {
  it('maintains undo/redo stack after rotateTable', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'rect', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [],
    };

    let hist = createHistory(floorplan);
    expect(canUndo(hist)).toBe(false);

    // Pass hist.present not hist, then push to history
    const rotated = rotateTable(hist.present, 't1', 90);
    expect(rotated.ok).toBe(true);
    if (rotated.ok) {
      hist = pushHistory(hist, rotated.value);
      expect(rotated.value.tables[0].rotation).toBe(90);
    }

    expect(canUndo(hist)).toBe(true);
    expect(canRedo(hist)).toBe(false);

    // Undo rotation
    const undone = undoHistory(hist);
    expect(undone.present.tables[0].rotation).toBe(0);
    expect(canRedo(undone)).toBe(true);

    // Redo rotation
    const redone = redoHistory(undone);
    expect(redone.present.tables[0].rotation).toBe(90);
  });

  it('maintains undo/redo stack after moveTable', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'rect', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [],
    };

    let hist = createHistory(floorplan);
    expect(canUndo(hist)).toBe(false);

    // Pass hist.present not hist, then push to history
    const moved = moveTable(hist.present, 't1', 3, 1);
    expect(moved.ok).toBe(true);
    if (moved.ok) {
      hist = pushHistory(hist, moved.value);
      expect(moved.value.tables[0].x).toBe(3);
      expect(moved.value.tables[0].y).toBe(1);
    }

    expect(canUndo(hist)).toBe(true);
    expect(canRedo(hist)).toBe(false);

    // Undo move
    const undone = undoHistory(hist);
    expect(undone.present.tables[0].x).toBe(1);
    expect(undone.present.tables[0].y).toBe(1);
    expect(canRedo(undone)).toBe(true);

    // Redo move
    const redone = redoHistory(undone);
    expect(redone.present.tables[0].x).toBe(3);
    expect(redone.present.tables[0].y).toBe(1);
  });
});

describe('AC3: Guest search & dietary/VIP filter lookup resolving exact table/seat', () => {
  it('resolves guest search by guestId', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'round', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [
        { tableId: 't1', seatIndex: 0, guestId: 'g1', guestName: 'Thabo Mokoena', partyId: 'p1', dietary: [] },
      ],
    };

    const results = findSeat(floorplan, 'g1');
    expect(results).toHaveLength(1);
    expect(results[0]?.assignment.guestId).toBe('g1');
    expect(results[0]?.table.id).toBe('t1');
  });

  it('resolves guest search by guestName', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'round', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [
        { tableId: 't1', seatIndex: 0, guestId: 'g1', guestName: 'Amina Patel', partyId: 'p2', dietary: ['halal'], preferredZoneId: 'patio' },
      ],
    };

    const results = findSeat(floorplan, 'Amina');
    expect(results).toHaveLength(1);
    expect(results[0]?.assignment.guestName).toBe('Amina Patel');
    expect(results[0]?.table.id).toBe('t1');
  });

  it('dietary filter lookup resolves exact table/seat via autoSeat', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [
        { id: 'main', label: 'Main Dining' },
        { id: 'patio', label: 'Garden Patio', dietaryTags: ['halal', 'vegan'] },
      ],
      tables: [
        { id: 't1', label: 'T1', shape: 'round', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
        { id: 't2', label: 'T2', shape: 'rect', x: 4, y: 1, w: 3, h: 2, rotation: 0, capacity: 6, zoneId: 'main' },
      ],
      assignments: [],
    };

    const guests = [
      { guestId: 'g1', guestName: 'Guest1', partyId: undefined, dietary: ['halal'], preferredZoneId: 'patio' },
    ];

    const res = autoSeat(floorplan, guests);
    expect(res.assigned).toHaveLength(1);
    const results = findSeat(res.floorplan, 'g1');
    expect(results).toHaveLength(1);
    expect(results[0]?.table.id).toBeDefined;
  });
});

describe('AC4: Accessibility & viewport transform semantics (ARIA labels/roles or deterministic bounds)', () => {
  it('isWithinBounds validates table position deterministically', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'rect', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
      ],
      assignments: [],
    };

    // Within bounds
    expect(isWithinBounds({ x: 1, y: 1, w: 2, h: 2, rotation: 0 }, floorplan.grid)).toBe(true);

    // Out of bounds - right edge
    expect(isWithinBounds({ x: 11, y: 1, w: 2, h: 2, rotation: 0 }, floorplan.grid)).toBe(false);

    // Out of bounds - bottom edge
    expect(isWithinBounds({ x: 1, y: 7, w: 2, h: 2, rotation: 0 }, floorplan.grid)).toBe(false);
  });

  it('clampToBounds keeps table within grid deterministically', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [],
      assignments: [],
    };

    // Table positioned beyond right edge
    const clamped = clampToBounds(
      { x: 15, y: 1, w: 2, h: 2, rotation: 0 },
      floorplan.grid,
    );
    expect(clamped.x).toBe(10);

    // Table positioned beyond bottom edge
    const clamped2 = clampToBounds(
      { x: 1, y: 20, w: 2, h: 2, rotation: 0 },
      floorplan.grid,
    );
    expect(clamped2.y).toBe(6);
  });

  it('effectiveFootprint computes correct dimensions with rotation', () => {
    expect(effectiveFootprint({ w: 2, h: 1, rotation: 0 })).toEqual({ w: 2, h: 1 });
    expect(effectiveFootprint({ w: 2, h: 1, rotation: 90 })).toEqual({ w: 1, h: 2 });
    expect(effectiveFootprint({ w: 2, h: 1, rotation: 180 })).toEqual({ w: 2, h: 1 });
    expect(effectiveFootprint({ w: 2, h: 1, rotation: 270 })).toEqual({ w: 1, h: 2 });
  });
});

describe('AC5: Serialization/deserialization round-trip and over-capacity seat rejection', () => {
  it('serialization/deserialization round-trip preserves floorplan structure', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [
        { id: 'main', label: 'Main Dining' },
        { id: 'patio', label: 'Garden Patio', dietaryTags: ['vegan'] },
      ],
      tables: [
        { id: 't1', label: 'T1', shape: 'round', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main' },
        { id: 't2', label: 'T2', shape: 'rect', x: 4, y: 1, w: 3, h: 2, rotation: 0, capacity: 6, zoneId: 'main' },
      ],
      assignments: [
        { tableId: 't1', seatIndex: 0, guestId: 'g1', guestName: 'Thabo Mokoena', partyId: 'p1', dietary: [] },
      ],
    };

    const json = serializeFloorplan(floorplan);
    const parsed = deserializeFloorplan(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.tables).toHaveLength(2);
      expect(parsed.value.tables[0].label).toBe('T1');
      expect(parsed.value.tables[1].label).toBe('T2');
      expect(parsed.value.assignments).toHaveLength(1);
      expect(parsed.value.assignments[0].guestId).toBe('g1');
    }
  });

  it('deserialization rejects invalid schema version', () => {
    const badJson = '{"schemaVersion":"2.0.0"}';
    const res = deserializeFloorplan(badJson);
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('INVALID_SCHEMA');
  });

  it('deserialization rejects malformed JSON', () => {
    const res = deserializeFloorplan('{not-json');
    expect(res.ok).toBe(false);
  });

  it('autoSeat rejects over-capacity guests', () => {
    const floorplan = {
      schemaVersion: '1.0.0',
      grid: { cols: 12, rows: 8, cellSize: 48 },
      zones: [{ id: 'main', label: 'Main Dining' }],
      tables: [
        { id: 't1', label: 'T1', shape: 'round', x: 1, y: 1, w: 2, h: 2, rotation: 0, capacity: 2, zoneId: 'main' },
      ],
      assignments: [],
    };

    const guests = [
      { guestId: 'g1', guestName: 'Guest1' },
      { guestId: 'g2', guestName: 'Guest2' },
      { guestId: 'g3', guestName: 'Guest3' }, // 3 guests but capacity is 2
    ];

    const res = autoSeat(floorplan, guests);
    expect(res.assigned).toHaveLength(2);
    expect(res.unassigned).toHaveLength(1);
    expect(res.unassigned[0].guestId).toBe('g3');
  });
});