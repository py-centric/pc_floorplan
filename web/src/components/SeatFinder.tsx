import React, { useMemo, useState } from 'react';
import { findSeat } from '../core/seating';
import type { Floorplan, SeatLookupResult } from '../core/types';
import { FLOORPLAN_TOKENS } from './tokens';

export interface SeatFinderProps {
  floorplan: Floorplan;
  onSelectTable: (tableId: string | null) => void;
  placeholder?: string;
}

export const SeatFinder: React.FC<SeatFinderProps> = ({
  floorplan,
  onSelectTable,
  placeholder = 'Search guest name or ID',
}) => {
  const [query, setQuery] = useState('');

  const matches: SeatLookupResult[] = useMemo(
    () => findSeat(floorplan, query),
    [floorplan, query],
  );

  const handleChange = (value: string) => {
    setQuery(value);
    const next = findSeat(floorplan, value);
    onSelectTable(next[0]?.table.id ?? null);
  };

  return (
    <div
      data-testid="seat-finder-root"
      style={{
        backgroundColor: FLOORPLAN_TOKENS.surfaceBg,
        border: `1px solid ${FLOORPLAN_TOKENS.border}`,
        borderRadius: FLOORPLAN_TOKENS.radiusSm,
        padding: '12px',
        color: FLOORPLAN_TOKENS.textPrimary,
      }}
    >
      <label htmlFor="pc-seat-finder-input" style={{ display: 'block', marginBottom: '6px' }}>
        Find Seat
      </label>
      <input
        id="pc-seat-finder-input"
        type="search"
        value={query}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        style={{
          width: '100%',
          minHeight: '44px',
          padding: '8px 12px',
          border: `1px solid ${FLOORPLAN_TOKENS.borderStrong}`,
          borderRadius: FLOORPLAN_TOKENS.radiusSm,
          backgroundColor: FLOORPLAN_TOKENS.canvasBg,
          color: FLOORPLAN_TOKENS.textPrimary,
        }}
      />
      {query.trim().length > 0 ? (
        <ul aria-label="Seat search results" style={{ listStyle: 'none', padding: 0, marginTop: '8px' }}>
          {matches.length === 0 ? (
            <li style={{ color: FLOORPLAN_TOKENS.textMuted }}>No matching guest found.</li>
          ) : (
            matches.map((m) => (
              <li key={`${m.assignment.tableId}-${m.assignment.guestId}`}>
                <button
                  type="button"
                  onClick={() => onSelectTable(m.table.id)}
                  style={{
                    minHeight: '44px',
                    width: '100%',
                    textAlign: 'left',
                    padding: '6px 10px',
                    backgroundColor: FLOORPLAN_TOKENS.subtleBg,
                    color: FLOORPLAN_TOKENS.textPrimary,
                    border: `1px solid ${FLOORPLAN_TOKENS.border}`,
                    borderRadius: FLOORPLAN_TOKENS.radiusSm,
                    marginBottom: '4px',
                  }}
                >
                  {m.assignment.guestName ?? m.assignment.guestId} - Table {m.table.label} (Seat{' '}
                  {m.assignment.seatIndex + 1})
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
};
