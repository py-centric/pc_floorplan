import type {
  AutoSeatResult,
  Floorplan,
  GuestRequest,
  SeatAssignment,
  SeatLookupResult,
  Table,
  Zone,
  ZoneCapacitySummary,
} from './types';

interface PartyGroup {
  key: string;
  guests: GuestRequest[];
  dietary: string[];
  preferredZoneId?: string;
}

function groupParties(guests: readonly GuestRequest[]): PartyGroup[] {
  const map = new Map<string, GuestRequest[]>();
  for (const g of guests) {
    const key = g.partyId ? `party:${g.partyId}` : `solo:${g.guestId}`;
    const list = map.get(key) ?? [];
    list.push(g);
    map.set(key, list);
  }
  const groups: PartyGroup[] = [];
  for (const [key, members] of map.entries()) {
    const sortedMembers = [...members].sort((a, b) => a.guestId.localeCompare(b.guestId));
    const dietarySet = new Set<string>();
    let preferredZoneId: string | undefined;
    for (const m of sortedMembers) {
      if (!preferredZoneId && m.preferredZoneId) {
        preferredZoneId = m.preferredZoneId;
      }
      for (const tag of m.dietary ?? []) {
        dietarySet.add(tag.toLowerCase());
      }
    }
    groups.push({
      key,
      guests: sortedMembers,
      dietary: [...dietarySet].sort(),
      preferredZoneId,
    });
  }
  return groups.sort((a, b) => {
    if (b.guests.length !== a.guests.length) {
      return b.guests.length - a.guests.length;
    }
    return a.key.localeCompare(b.key);
  });
}

function zoneSupportsDietary(zone: Zone | undefined, dietary: readonly string[]): boolean {
  if (dietary.length === 0) {
    return true;
  }
  const tags = (zone?.dietaryTags ?? []).map((t) => t.toLowerCase());
  return dietary.every((need) => tags.includes(need));
}

function nextFreeSeatIndices(
  table: Table,
  assignments: readonly SeatAssignment[],
): number[] {
  const taken = new Set(
    assignments.filter((a) => a.tableId === table.id).map((a) => a.seatIndex),
  );
  const free: number[] = [];
  for (let i = 0; i < table.capacity; i += 1) {
    if (!taken.has(i)) {
      free.push(i);
    }
  }
  return free;
}

function pickBestTable(
  party: PartyGroup,
  floorplan: Floorplan,
  currentAssignments: readonly SeatAssignment[],
): { table: Table; freeIndices: number[] } | null {
  const zoneById = new Map(floorplan.zones.map((z) => [z.id, z]));
  const candidates = floorplan.tables
    .map((table) => {
      const freeIndices = nextFreeSeatIndices(table, currentAssignments);
      const zone = zoneById.get(table.zoneId);
      const dietaryScore =
        party.dietary.length > 0 && zoneSupportsDietary(zone, party.dietary) ? 1 : 0;
      const zoneScore = party.preferredZoneId && table.zoneId === party.preferredZoneId ? 1 : 0;
      return { table, freeIndices, dietaryScore, zoneScore };
    })
    .filter((c) => c.freeIndices.length >= party.guests.length);

  candidates.sort((a, b) => {
    if (b.dietaryScore !== a.dietaryScore) return b.dietaryScore - a.dietaryScore;
    if (b.zoneScore !== a.zoneScore) return b.zoneScore - a.zoneScore;
    if (a.freeIndices.length !== b.freeIndices.length) {
      return a.freeIndices.length - b.freeIndices.length;
    }
    return a.table.id.localeCompare(b.table.id);
  });

  const winner = candidates[0];
  return winner ? { table: winner.table, freeIndices: winner.freeIndices } : null;
}

export function autoSeat(
  floorplan: Floorplan,
  guests: readonly GuestRequest[],
): AutoSeatResult {
  const existingGuestIds = new Set(floorplan.assignments.map((a) => a.guestId));
  const pending = guests.filter((g) => !existingGuestIds.has(g.guestId));
  const parties = groupParties(pending);

  const allAssignments: SeatAssignment[] = [...floorplan.assignments];
  const newlyAssigned: SeatAssignment[] = [];
  const unassigned: GuestRequest[] = [];

  for (const party of parties) {
    const match = pickBestTable(party, floorplan, allAssignments);
    if (!match) {
      unassigned.push(...party.guests);
      continue;
    }
    party.guests.forEach((guest, idx) => {
      const seatIndex = match.freeIndices[idx] ?? idx;
      const assignment: SeatAssignment = {
        tableId: match.table.id,
        seatIndex,
        guestId: guest.guestId,
        guestName: guest.guestName,
        partyId: guest.partyId,
        dietary: guest.dietary,
      };
      allAssignments.push(assignment);
      newlyAssigned.push(assignment);
    });
  }

  return {
    floorplan: { ...floorplan, assignments: allAssignments },
    assigned: newlyAssigned,
    unassigned,
  };
}

export function findSeat(
  floorplan: Floorplan,
  query: string,
): SeatLookupResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }
  const tableById = new Map(floorplan.tables.map((t) => [t.id, t]));
  const zoneById = new Map(floorplan.zones.map((z) => [z.id, z]));
  const results: SeatLookupResult[] = [];

  for (const assignment of floorplan.assignments) {
    const idMatch = assignment.guestId.toLowerCase().includes(needle);
    const nameMatch = (assignment.guestName ?? '').toLowerCase().includes(needle);
    if (!idMatch && !nameMatch) {
      continue;
    }
    const table = tableById.get(assignment.tableId);
    if (!table) {
      continue;
    }
    results.push({ assignment, table, zone: zoneById.get(table.zoneId) });
  }
  return results;
}

export function zoneCapacitySummary(floorplan: Floorplan): ZoneCapacitySummary[] {
  return floorplan.zones.map((zone) => {
    const zoneTables = floorplan.tables.filter((t) => t.zoneId === zone.id);
    const tableIds = new Set(zoneTables.map((t) => t.id));
    const totalCapacity = zoneTables.reduce((sum, t) => sum + t.capacity, 0);
    const assignedSeats = floorplan.assignments.filter((a) => tableIds.has(a.tableId)).length;
    const availableSeats = Math.max(0, totalCapacity - assignedSeats);
    const occupancyPct =
      totalCapacity > 0 ? Math.round((assignedSeats / totalCapacity) * 100) : 0;

    return {
      zoneId: zone.id,
      label: zone.label,
      tableCount: zoneTables.length,
      totalCapacity,
      assignedSeats,
      availableSeats,
      occupancyPct,
    };
  });
}
