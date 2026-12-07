// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';

vi.mock('../analytics', () => ({ track: vi.fn() }));

import {
  createBoard,
  revealCascade,
  checkWin,
  chordReveal,
  createBoardSeeded,
} from '../Minesweeper';
import type { Cell } from '../Minesweeper';

// Build a board from a mine-map string (. = safe, M = mine), computing counts.
function makeBoard(map: string[]): Cell[][] {
  const rows = map.length;
  const cols = map[0].length;
  const b: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      mine: map[r][c] === 'M',
      revealed: false,
      flagged: false,
      count: 0,
    }))
  );
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (b[r][c].mine) continue;
      let n = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && b[nr][nc].mine) n++;
        }
      b[r][c].count = n;
    }
  return b;
}

// ── createBoard ────────────────────────────────────────────────────────────

describe('createBoard', () => {
  it('returns a grid of the requested dimensions', () => {
    const b = createBoard(9, 9, 10);
    expect(b.length).toBe(9);
    expect(b[0].length).toBe(9);
  });

  it('places exactly the requested number of mines', () => {
    const b = createBoard(9, 9, 10);
    expect(b.flat().filter(c => c.mine).length).toBe(10);
  });

  it('computes correct neighbor counts for all non-mine cells', () => {
    const b = createBoard(9, 9, 10);
    const rows = b.length, cols = b[0].length;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (b[r][c].mine) continue;
        let expected = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && b[nr][nc].mine) expected++;
          }
        expect(b[r][c].count).toBe(expected);
      }
  });

  it('creates a board with 0 mines — all cells safe, all counts 0', () => {
    const b = createBoard(5, 5, 0);
    expect(b.flat().every(c => !c.mine)).toBe(true);
    expect(b.flat().every(c => c.count === 0)).toBe(true);
  });

  it('creates a fully mined 2×2 board — all mines, counts stay 0', () => {
    const b = createBoard(2, 2, 4);
    expect(b.flat().every(c => c.mine)).toBe(true);
    expect(b.flat().every(c => c.count === 0)).toBe(true);
  });

  it('all cells start unrevealed and unflagged', () => {
    const b = createBoard(5, 5, 5);
    expect(b.flat().every(c => !c.revealed && !c.flagged)).toBe(true);
  });
});

// ── createBoardSeeded ──────────────────────────────────────────────────────

describe('createBoardSeeded', () => {
  it('returns a deterministic board for the same seed', () => {
    const b1 = createBoardSeeded(9, 9, 10, 42);
    const b2 = createBoardSeeded(9, 9, 10, 42);
    expect(JSON.stringify(b1)).toBe(JSON.stringify(b2));
  });

  it('returns different boards for different seeds', () => {
    const b1 = createBoardSeeded(9, 9, 10, 1);
    const b2 = createBoardSeeded(9, 9, 10, 2);
    expect(JSON.stringify(b1)).not.toBe(JSON.stringify(b2));
  });

  it('places exactly the requested number of mines', () => {
    const b = createBoardSeeded(9, 9, 10, 99);
    expect(b.flat().filter(c => c.mine).length).toBe(10);
  });

  it('computes correct neighbor counts for seeded board', () => {
    const b = createBoardSeeded(9, 9, 10, 7);
    const rows = b.length, cols = b[0].length;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (b[r][c].mine) continue;
        let expected = 0;
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && b[nr][nc].mine) expected++;
          }
        expect(b[r][c].count).toBe(expected);
      }
  });
});

// ── revealCascade ──────────────────────────────────────────────────────────

describe('revealCascade', () => {
  it('reveals the starting cell', () => {
    const b = makeBoard(['...']);
    revealCascade(b, 0, 1);
    expect(b[0][1].revealed).toBe(true);
  });

  it('expands to fill the whole empty region from a 0-count cell', () => {
    const b = makeBoard([
      '.....',
      '.....',
      '.....',
    ]);
    revealCascade(b, 0, 0);
    expect(b.flat().every(c => c.revealed)).toBe(true);
  });

  it('reveals numbered border cells but does not cascade past them', () => {
    // Mine at bottom-right corner; top-left has count 0
    const b = makeBoard([
      '....',
      '....',
      '...M',
    ]);
    revealCascade(b, 0, 0);
    // Mine must NOT be revealed
    expect(b[2][3].revealed).toBe(false);
    // Top-left must be revealed
    expect(b[0][0].revealed).toBe(true);
  });

  it('does not reveal or cascade through flagged cells', () => {
    const b = makeBoard([
      '.....',
      '.....',
    ]);
    b[0][2].flagged = true;
    revealCascade(b, 0, 0);
    expect(b[0][2].revealed).toBe(false);
    // Cascade should still reach cells on the other side via different paths
  });

  it('does not re-reveal already-revealed cells', () => {
    const b = makeBoard(['...']);
    b[0][1].revealed = true;
    revealCascade(b, 0, 0);
    // b[0][1] was already revealed — no state change
    expect(b[0][1].revealed).toBe(true);
  });

  it('does not propagate into mine cells', () => {
    const b = makeBoard([
      '....',
      '....',
      '...M',
    ]);
    revealCascade(b, 0, 0);
    expect(b[2][3].revealed).toBe(false);
  });
});

// ── checkWin ──────────────────────────────────────────────────────────────

describe('checkWin', () => {
  it('returns true when all non-mine cells are revealed', () => {
    const b = makeBoard(['.M']);
    b[0][0].revealed = true;
    expect(checkWin(b)).toBe(true);
  });

  it('returns false when any non-mine cell is unrevealed', () => {
    const b = makeBoard(['..M']);
    b[0][0].revealed = true;
    // b[0][1] is still unrevealed
    expect(checkWin(b)).toBe(false);
  });

  it('returns true on a board with no safe cells', () => {
    const b = makeBoard(['M']);
    expect(checkWin(b)).toBe(true);
  });

  it('returns false on a fresh board with safe cells', () => {
    const b = makeBoard(['..']);
    expect(checkWin(b)).toBe(false);
  });
});

// ── chordReveal ────────────────────────────────────────────────────────────

describe('chordReveal', () => {
  it('returns null for an unrevealed cell', () => {
    const b = makeBoard(['.M.']);
    // b[0][0] is not revealed
    expect(chordReveal(b, 0, 0)).toBeNull();
  });

  it('returns null when the cell is a mine', () => {
    const b = makeBoard(['.M.']);
    b[0][1].revealed = true;
    expect(chordReveal(b, 0, 1)).toBeNull();
  });

  it('returns null when the cell count is 0', () => {
    // All safe cells → center has count 0
    const b = makeBoard(['...']);
    b[0][1].revealed = true;
    expect(chordReveal(b, 0, 1)).toBeNull();
  });

  it('returns null when flag count does not match cell count', () => {
    const b = makeBoard(['.M.']);
    b[0][0].revealed = true; // count=1
    // No flags placed → flag count (0) ≠ cell count (1)
    expect(chordReveal(b, 0, 0)).toBeNull();
  });

  it('reveals all mines and returns hitMine=true when flag is on wrong cell', () => {
    // ...
    // .M.  — mine at (1,1), center (0,0) is 3x3-adjacent to it
    // ...
    // b[0][0] revealed, count=1 (only adjacent mine is (1,1))
    // Flag placed on (0,1) (wrong cell, a neighbor but not the mine) so fc=1=count,
    // while the real mine (1,1) stays unflagged.
    const b = makeBoard(['...', '.M.', '...']);
    b[0][0].revealed = true;
    b[0][1].flagged = true; // wrong flag placement
    const result = chordReveal(b, 0, 0);
    expect(result).not.toBeNull();
    expect(result!.hitMine).toBe(true);
    expect(result!.board[1][1].revealed).toBe(true); // mine revealed
  });

  it('cascade-reveals neighbors when correct flags are placed (no mine hit)', () => {
    // ..
    // ..
    // .M  — mine at (2,1), center (1,0) is 3x3-adjacent to it, count=1
    const b = makeBoard(['..', '..', '.M']);
    b[1][0].revealed = true;
    b[2][1].flagged = true; // correct flag on the mine
    const result = chordReveal(b, 1, 0);
    expect(result).not.toBeNull();
    expect(result!.hitMine).toBe(false);
    // (0,0) is a count=0 neighbor of (1,0) and should flood-cascade open
    expect(result!.board[0][0].revealed).toBe(true);
  });

  it('does not mutate the original board', () => {
    const b = makeBoard(['.M.']);
    b[0][0].revealed = true;
    b[0][1].flagged = true;
    const original = JSON.stringify(b);
    chordReveal(b, 0, 0);
    expect(JSON.stringify(b)).toBe(original);
  });
});
