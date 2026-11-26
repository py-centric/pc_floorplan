export const FLOORPLAN_SCHEMA_VERSION = '1.0.0' as const;

export type TableShape = 'round' | 'rect' | 'booth';
export type RotationDeg = 0 | 90 | 180 | 270;

export interface FloorplanGrid {
  cols: number;
  rows: number;
  cellSize: number;
}

export interface Zone {
  id: string;
  label: string;
  colorToken?: string;
  dietaryTags?: string[];
}

export interface Table {
  id: string;
  label: string;
  shape: TableShape;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: RotationDeg;
  capacity: number;
  zoneId: string;
  status?: string;
}

export interface SeatAssignment {
  tableId: string;
  seatIndex: number;
  guestId: string;
  guestName?: string;
  partyId?: string;
  dietary?: string[];
}

export interface Floorplan {
  schemaVersion: string;
  grid: FloorplanGrid;
  zones: Zone[];
  tables: Table[];
  assignments: SeatAssignment[];
}

export type ValidationErrorCode =
  | 'TABLE_NOT_FOUND'
  | 'DUPLICATE_TABLE_ID'
  | 'OUT_OF_BOUNDS'
  | 'COLLISION'
  | 'INVALID_DIMENSIONS'
  | 'INVALID_ROTATION'
  | 'INVALID_TRANSITION'
  | 'INVALID_SCHEMA';

export interface ValidationFailure {
  ok: false;
  errorCode: ValidationErrorCode;
  message: string;
  collidingTableIds?: string[];
}

export interface ValidationSuccess<T> {
  ok: true;
  value: T;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

export interface GuestRequest {
  guestId: string;
  guestName: string;
  partyId?: string;
  dietary?: string[];
  preferredZoneId?: string;
}

export interface AutoSeatResult {
  floorplan: Floorplan;
  assigned: SeatAssignment[];
  unassigned: GuestRequest[];
}

export interface SeatLookupResult {
  assignment: SeatAssignment;
  table: Table;
  zone?: Zone;
}

export interface ZoneCapacitySummary {
  zoneId: string;
  label: string;
  tableCount: number;
  totalCapacity: number;
  assignedSeats: number;
  availableSeats: number;
  occupancyPct: number;
}

export interface StatusMachine {
  id: string;
  states: readonly string[];
  transitions: Readonly<Record<string, readonly string[]>>;
  tokenMap: Readonly<Record<string, string>>;
}
