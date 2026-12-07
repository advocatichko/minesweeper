// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';

vi.mock('../analytics', () => ({ track: vi.fn() }));

import Minesweeper from '../Minesweeper';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('Minesweeper component', () => {
  it('renders a 9×9 grid by default (easy)', () => {
    const { container } = render(<Minesweeper />);
    const cells = container.querySelectorAll('.ms-cell');
    expect(cells.length).toBe(81);
    // All cells start hidden
    expect(container.querySelectorAll('.ms-cell.ms-hidden').length).toBe(81);
  });

  it('clicking a cell reveals at least one cell', () => {
    const { container } = render(<Minesweeper />);
    const cells = container.querySelectorAll<HTMLElement>('.ms-cell');

    act(() => {
      fireEvent.click(cells[40]);
    });

    const revealed = container.querySelectorAll('.ms-cell.ms-open, .ms-cell.ms-mine');
    expect(revealed.length).toBeGreaterThan(0);
  });

  it('right-click toggles flag on a cell', () => {
    const { container } = render(<Minesweeper />);
    const cells = container.querySelectorAll<HTMLElement>('.ms-cell');
    const target = cells[10];

    act(() => {
      fireEvent.contextMenu(target, { button: 2, bubbles: true, cancelable: true });
    });

    // Cell should now contain the flag emoji OR have ms-flagged class
    const flagged =
      container.querySelector('.ms-cell.ms-flagged') ??
      Array.from(container.querySelectorAll<HTMLElement>('.ms-cell')).find((c) =>
        c.textContent?.includes('🚩')
      );
    expect(flagged).toBeTruthy();
  });

  it('clicking the inline Medium pill switches board to 16×16', () => {
    const { container } = render(<Minesweeper />);

    // Difficulty pills are always visible inline above the board (no settings modal)
    const allButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
    const mediumBtn = allButtons.find((b) => b.textContent?.trim() === 'Medium');
    expect(mediumBtn).toBeTruthy();

    act(() => {
      fireEvent.click(mediumBtn!);
    });

    // 16×16 = 256 cells for medium
    const cells = container.querySelectorAll('.ms-cell');
    expect(cells.length).toBe(256);
  });

  it('new-game button resets the board', () => {
    const { container } = render(<Minesweeper />);

    // Click any cell to change state
    const cells = container.querySelectorAll<HTMLElement>('.ms-cell');
    act(() => {
      fireEvent.click(cells[0]);
    });

    // Click the new-game button
    const newGameBtn = container.querySelector<HTMLButtonElement>('[aria-label="New game"]');
    expect(newGameBtn).toBeTruthy();

    act(() => {
      fireEvent.click(newGameBtn!);
    });

    // All cells should be hidden again after reset
    expect(container.querySelectorAll('.ms-cell.ms-hidden').length).toBe(81);
  });

  it('stats bar shows flags/mines and elapsed time', () => {
    const { container } = render(<Minesweeper />);
    expect(container.querySelector('.ms-stats')).toBeTruthy();
    expect(container.textContent).toMatch(/🚩\s*0\s*\/\s*10/);
    expect(container.textContent).toMatch(/⏱/);
  });
});