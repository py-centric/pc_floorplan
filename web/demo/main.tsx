import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FloorplanEditor,
  FLOORPLAN_SCHEMA_VERSION,
  OAK_BISTRO_STATUS_MACHINE,
  SeatFinder,
  type Floorplan,
} from '../src/index';

const INITIAL_FLOORPLAN: Floorplan = {
  schemaVersion: FLOORPLAN_SCHEMA_VERSION,
  grid: { cols: 16, rows: 10, cellSize: 48 },
  zones: [
    { id: 'main', label: 'Main Dining' },
    { id: 'patio', label: 'Garden Terrace' },
    { id: 'quiet', label: 'Quiet Lounge' },
  ],
  tables: [
    { id: 't1', label: 'T1', shape: 'round', x: 2, y: 2, w: 2, h: 2, rotation: 0, capacity: 4, zoneId: 'main', status: 'free' },
    { id: 't2', label: 'T2', shape: 'rect', x: 6, y: 2, w: 3, h: 2, rotation: 0, capacity: 6, zoneId: 'main', status: 'seated' },
    { id: 't3', label: 'P1', shape: 'booth', x: 11, y: 2, w: 3, h: 2, rotation: 0, capacity: 4, zoneId: 'patio', status: 'ordering' },
    { id: 't4', label: 'Q1', shape: 'round', x: 3, y: 6, w: 2, h: 2, rotation: 0, capacity: 2, zoneId: 'quiet', status: 'reserved' },
  ],
  assignments: [
    { tableId: 't2', seatIndex: 0, guestId: 'g-1', guestName: 'Thabo Mokoena', dietary: ['halal'] },
    { tableId: 't2', seatIndex: 1, guestId: 'g-2', guestName: 'Lerato Dlamini', dietary: [] },
  ],
};

function DemoApp() {
  const [floorplan, setFloorplan] = useState<Floorplan>(INITIAL_FLOORPLAN);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [calm, setCalm] = useState<boolean>(() => {
    try { return window.localStorage.getItem('pycentric_calm_mode') === 'true'; } catch { return false; }
  });

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try { window.localStorage.setItem('pycentric_calm_mode', String(calm)); } catch {}
  }, [calm]);

  return (
    <>
      <header className="demo-bar">
        <div>
          <strong style={{ fontSize: '1.1rem' }}>@pycentric/floorplan</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Interactive Grid Floorplan Editor, Status State Machine &amp; Dietary Seat Finder
          </div>
        </div>
        <div className="demo-controls">
          <button type="button" className="demo-btn" onClick={() => setCalm((c) => !c)} aria-pressed={calm}>
            {calm ? 'Calm: On' : 'Calm'}
          </button>
          <button type="button" className="demo-btn" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? 'Light Mode' : 'Obsidian Dark'}
          </button>
        </div>
      </header>
      <main>
        <section className="card">
          <FloorplanEditor
            floorplan={floorplan}
            onChange={setFloorplan}
            statusMachine={OAK_BISTRO_STATUS_MACHINE}
            highlightedTableId={highlighted}
          />
        </section>
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1rem' }}>Guest Seat Lookup</h2>
          <SeatFinder floorplan={floorplan} onSelectTable={(id) => setHighlighted(id)} />
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<DemoApp />);
