import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import {
  autoSeat,
  FloorplanCanvas,
  FloorplanEditor,
  SeatFinder,
  type Floorplan,
} from '../index';

const vectorsPath = resolve(__dirname, '../../../test_vectors/floorplan_vectors.json');
const vectors = JSON.parse(readFileSync(vectorsPath, 'utf-8'));

describe('Floorplan React components', () => {
  it('renders FloorplanCanvas with accessible table buttons and zoom/pan controls', () => {
    const base: Floorplan = vectors.baseFloorplan;
    render(<FloorplanCanvas floorplan={base} />);

    const t1 = screen.getByTestId('floorplan-table-t1');
    expect(t1.getAttribute('aria-label')).toContain('Table T1');
    expect(t1.getAttribute('aria-label')).toContain('Main Dining');

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByTestId('floorplan-zoom-level').textContent).toBe('125%');

    fireEvent.click(screen.getByRole('button', { name: 'Reset view' }));
    expect(screen.getByTestId('floorplan-zoom-level').textContent).toBe('100%');
  });

  it('supports keyboard move, rotate, delete, pointer drag, and undo/redo in FloorplanEditor', () => {
    function Harness() {
      const [plan, setPlan] = useState<Floorplan>(vectors.baseFloorplan);
      return <FloorplanEditor floorplan={plan} onChange={setPlan} />;
    }

    render(<Harness />);
    const t1 = screen.getByTestId('floorplan-table-t1');

    // Keyboard ArrowDown moves t1 from y=1 to y=2
    fireEvent.keyDown(t1, { key: 'ArrowDown' });
    expect(screen.getByTestId('floorplan-table-t1').getAttribute('aria-label')).toContain('grid 1,2');

    // Keyboard R rotates t2
    const t2 = screen.getByTestId('floorplan-table-t2');
    fireEvent.keyDown(t2, { key: 'r' });
    expect(screen.getByTestId('floorplan-editor-feedback').textContent).toContain('Rotated T2');

    // Undo restores previous state
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('floorplan-editor-feedback').textContent).toContain('Undid');

    // Redo re-applies
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.getByTestId('floorplan-editor-feedback').textContent).toContain('Redid');

    // Pointer drag moves t1 by +48px vertically (1 cell)
    const root = screen.getByTestId('floorplan-editor-root');
    fireEvent(screen.getByTestId('floorplan-table-t1'), new MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
    fireEvent(root, new MouseEvent('pointerup', { bubbles: true, clientX: 100, clientY: 148 }));
    expect(screen.getByTestId('floorplan-table-t1').getAttribute('aria-label')).toContain('grid 1,3');

    // Delete removes t1
    fireEvent.keyDown(screen.getByTestId('floorplan-table-t1'), { key: 'Delete' });
    expect(screen.queryByTestId('floorplan-table-t1')).toBeNull();
  });

  it('searches guests in SeatFinder and highlights the matched table', () => {
    const seated = autoSeat(vectors.baseFloorplan, vectors.autoSeatCase.guests).floorplan;

    function Harness() {
      const [highlighted, setHighlighted] = useState<string | null>(null);
      return (
        <div>
          <SeatFinder floorplan={seated} onSelectTable={setHighlighted} />
          <FloorplanCanvas floorplan={seated} highlightedTableId={highlighted} />
        </div>
      );
    }

    render(<Harness />);
    const input = screen.getByLabelText('Find Seat');
    fireEvent.change(input, { target: { value: 'Amina' } });

    expect(screen.getByTestId('floorplan-table-t3').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByText(/Amina Patel/)).toBeTruthy();
  });
});
