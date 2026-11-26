import type { Floorplan, StatusMachine, ValidationResult } from './types';

export const OAK_BISTRO_STATUS_MACHINE: StatusMachine = {
  id: 'oak_bistro',
  states: ['free', 'seated', 'ordering', 'eating', 'bill', 'cleaning', 'reserved'],
  transitions: {
    free: ['seated', 'reserved'],
    reserved: ['seated', 'free'],
    seated: ['ordering', 'cleaning'],
    ordering: ['eating', 'bill'],
    eating: ['bill', 'cleaning'],
    bill: ['cleaning'],
    cleaning: ['free'],
  },
  tokenMap: {
    free: '--md-sys-color-primary-container',
    seated: '--md-sys-color-secondary-container',
    ordering: '--pc-accent-soft',
    eating: '--md-sys-color-tertiary-container',
    bill: '--pc-gold',
    cleaning: '--pc-surface-high',
    reserved: '--pc-bg-subtle',
  },
};

export function canTransition(
  machine: StatusMachine,
  from: string,
  to: string,
): boolean {
  const allowed = machine.transitions[from];
  return Array.isArray(allowed) ? allowed.includes(to) : false;
}

export function getAllowedTransitions(
  machine: StatusMachine,
  from: string,
): readonly string[] {
  return machine.transitions[from] ?? [];
}

export function transitionTableStatus(
  floorplan: Floorplan,
  tableId: string,
  nextStatus: string,
  machine: StatusMachine = OAK_BISTRO_STATUS_MACHINE,
): ValidationResult<Floorplan> {
  const existing = floorplan.tables.find((t) => t.id === tableId);
  if (!existing) {
    return {
      ok: false,
      errorCode: 'TABLE_NOT_FOUND',
      message: `Table ${tableId} not found.`,
    };
  }
  const current = existing.status ?? machine.states[0] ?? 'free';
  if (!canTransition(machine, current, nextStatus)) {
    return {
      ok: false,
      errorCode: 'INVALID_TRANSITION',
      message: `Cannot transition table ${tableId} from ${current} to ${nextStatus}.`,
    };
  }
  return {
    ok: true,
    value: {
      ...floorplan,
      tables: floorplan.tables.map((t) =>
        t.id === tableId ? { ...t, status: nextStatus } : t,
      ),
    },
  };
}
