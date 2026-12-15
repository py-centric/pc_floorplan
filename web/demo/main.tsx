import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  addTable,
  FLOORPLAN_SCHEMA_VERSION,
  FloorplanEditor,
  OAK_BISTRO_STATUS_MACHINE,
  SeatFinder,
  type Floorplan,
  type StatusMachine,
  type TableShape,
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

const CAD_OFFICE_FLOORPLAN: Floorplan = {
  schemaVersion: FLOORPLAN_SCHEMA_VERSION,
  grid: { cols: 16, rows: 10, cellSize: 48 },
  zones: [
    { id: 'boardroom', label: 'Executive Boardroom' },
    { id: 'eng', label: 'Engineering Pod' },
    { id: 'reception', label: 'Reception Lounge' },
    { id: 'server', label: 'Server Room' },
  ],
  tables: [
    { id: 'cad-b1', label: 'Board Table', shape: 'rect', x: 1, y: 1, w: 4, h: 2, rotation: 0, capacity: 10, zoneId: 'boardroom', status: 'free' },
    { id: 'cad-e1', label: 'Desk Pod A', shape: 'rect', x: 7, y: 1, w: 3, h: 2, rotation: 0, capacity: 4, zoneId: 'eng', status: 'seated' },
    { id: 'cad-r1', label: 'Reception', shape: 'round', x: 2, y: 6, w: 2, h: 2, rotation: 0, capacity: 2, zoneId: 'reception', status: 'reserved' },
    { id: 'cad-s1', label: 'Rack 42U', shape: 'booth', x: 11, y: 5, w: 3, h: 3, rotation: 0, capacity: 1, zoneId: 'server', status: 'ordering' },
  ],
  assignments: [
    { tableId: 'cad-e1', seatIndex: 0, guestId: 'emp-1', guestName: 'Naledi Khumalo', dietary: [] },
  ],
};

const CAD_STATUS_MACHINE: StatusMachine = OAK_BISTRO_STATUS_MACHINE;

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFloorplanSvg(plan: Floorplan): string {
  const cs = plan.grid.cellSize;
  const width = plan.grid.cols * cs;
  const height = plan.grid.rows * cs;
  const shapes = plan.tables
    .map((t) => {
      const rw = t.rotation === 90 || t.rotation === 270 ? t.h * cs : t.w * cs;
      const rh = t.rotation === 90 || t.rotation === 270 ? t.w * cs : t.h * cs;
      const px = t.x * cs;
      const py = t.y * cs;
      return `<rect x="${px + 2}" y="${py + 2}" width="${rw - 4}" height="${rh - 4}" rx="${t.shape === 'round' ? rw / 2 : 8}" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />` +
        `<text x="${px + rw / 2}" y="${py + rh / 2 + 4}" text-anchor="middle" fill="#f8fafc" font-size="12" font-family="sans-serif">${escapeXml(t.label)} (${t.capacity})</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#0f172a"/>${shapes}</svg>`;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DemoApp() {
  const [preset, setPreset] = useState<'bistro' | 'cad'>('bistro');
  const [floorplan, setFloorplan] = useState<Floorplan>(INITIAL_FLOORPLAN);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('Workstation W1');
  const [newShape, setNewShape] = useState<TableShape>('rect');
  const [newZoneId, setNewZoneId] = useState('main');
  const [newCapacity, setNewCapacity] = useState(4);
  const [newX, setNewX] = useState(8);
  const [newY, setNewY] = useState(6);
  const [cadMessage, setCadMessage] = useState<string | null>(null);
  const [exportPreview, setExportPreview] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [calm, setCalm] = useState<boolean>(() => {
    try { return window.localStorage.getItem('pycentric_calm_mode') === 'true'; } catch { return false; }
  });

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try { window.localStorage.setItem('pycentric_calm_mode', String(calm)); } catch {}
  }, [calm]);

  const switchPreset = (next: 'bistro' | 'cad') => {
    setPreset(next);
    const plan = next === 'cad' ? CAD_OFFICE_FLOORPLAN : INITIAL_FLOORPLAN;
    setFloorplan(plan);
    setNewZoneId(plan.zones[0].id);
    setHighlighted(null);
    setCadMessage(next === 'cad' ? 'Loaded Architectural CAD Office layout.' : 'Loaded Restaurant Bistro layout.');
  };

  const handleAddFixture = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `fix-${Date.now()}`;
    const res = addTable(floorplan, {
      id,
      label: newLabel.trim() || id,
      shape: newShape,
      x: newX,
      y: newY,
      w: 2,
      h: 2,
      rotation: 0,
      capacity: Math.max(1, newCapacity),
      zoneId: newZoneId,
      status: 'free',
    });
    if (!res.ok) {
      setCadMessage(res.message);
      return;
    }
    setFloorplan(res.value);
    setHighlighted(id);
    setCadMessage(`Added ${newLabel.trim() || id} at (${newX}, ${newY}).`);
  };

  const jsonPayload = useMemo(() => JSON.stringify(floorplan, null, 2), [floorplan]);

  return (
    <>
      <header className="demo-bar">
        <div>
          <strong style={{ fontSize: '1.1rem' }}>@pycentric/floorplan</strong>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
            Interactive Grid Floorplan Editor, Architectural CAD Presets &amp; SVG/JSON Export
          </div>
        </div>
        <div className="demo-controls">
          <button
            type="button"
            className="demo-btn"
            aria-pressed={preset === 'bistro'}
            data-testid="preset-bistro-btn"
            onClick={() => switchPreset('bistro')}
          >
            Restaurant Bistro
          </button>
          <button
            type="button"
            className="demo-btn"
            aria-pressed={preset === 'cad'}
            data-testid="preset-cad-btn"
            onClick={() => switchPreset('cad')}
          >
            Architectural CAD Office
          </button>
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
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
            <h2 style={{ margin: 0, fontSize: '1rem' }}>
              {preset === 'cad' ? 'Architectural CAD Room & Furniture Planner' : 'Bistro Floorplan & Seating Canvas'}
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                data-testid="export-json-btn"
                style={{ minHeight: '38px', padding: '0 12px' }}
                onClick={() => {
                  setExportPreview(jsonPayload);
                  triggerDownload(`floorplan-${preset}.json`, jsonPayload, 'application/json');
                  setCadMessage(`Exported floorplan-${preset}.json (${floorplan.tables.length} fixtures).`);
                }}
              >
                Export JSON
              </button>
              <button
                type="button"
                data-testid="export-svg-btn"
                style={{ minHeight: '38px', padding: '0 12px' }}
                onClick={() => {
                  const svg = buildFloorplanSvg(floorplan);
                  setExportPreview(svg);
                  triggerDownload(`floorplan-${preset}.svg`, svg, 'image/svg+xml');
                  setCadMessage(`Exported floorplan-${preset}.svg (${svg.length} bytes).`);
                }}
              >
                Export SVG
              </button>
            </div>
          </div>

          <form
            onSubmit={handleAddFixture}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'flex-end', marginBottom: '0.9rem' }}
          >
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Label
              <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} style={{ width: '140px' }} />
            </label>
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Shape
              <select value={newShape} onChange={(e) => setNewShape(e.target.value as TableShape)}>
                <option value="rect">rect (Desk / Table)</option>
                <option value="round">round (Pod / Round)</option>
                <option value="booth">booth (Rack / Booth)</option>
              </select>
            </label>
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Zone
              <select value={newZoneId} onChange={(e) => setNewZoneId(e.target.value)}>
                {floorplan.zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Seats
              <input type="number" min={1} max={24} value={newCapacity} onChange={(e) => setNewCapacity(Number(e.target.value))} style={{ width: '72px' }} />
            </label>
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Grid X
              <input type="number" min={0} max={14} value={newX} onChange={(e) => setNewX(Number(e.target.value))} style={{ width: '68px' }} />
            </label>
            <label style={{ display: 'grid', gap: '0.2rem', fontSize: '0.8rem' }}>Grid Y
              <input type="number" min={0} max={8} value={newY} onChange={(e) => setNewY(Number(e.target.value))} style={{ width: '68px' }} />
            </label>
            <button type="submit" data-testid="add-fixture-btn" style={{ minHeight: '38px', padding: '0 14px' }}>
              + Add Fixture
            </button>
          </form>

          {cadMessage && (
            <div role="status" style={{ marginBottom: '0.75rem', fontSize: '0.85rem', color: 'var(--accent)' }}>
              {cadMessage}
            </div>
          )}

          <FloorplanEditor
            floorplan={floorplan}
            onChange={setFloorplan}
            statusMachine={CAD_STATUS_MACHINE}
            highlightedTableId={highlighted}
          />

          {exportPreview && (
            <pre
              data-testid="floorplan-export-preview"
              style={{ marginTop: '1rem', maxHeight: '180px', overflow: 'auto', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '0.75rem' }}
            >
              {exportPreview}
            </pre>
          )}
        </section>
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1rem' }}>Occupant &amp; Guest Assignment Lookup</h2>
          <SeatFinder floorplan={floorplan} onSelectTable={(id) => setHighlighted(id)} />
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<DemoApp />);
