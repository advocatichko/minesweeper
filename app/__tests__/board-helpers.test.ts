// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';

vi.mock('../analytics', () => ({ track: vi.fn() }));

import { LEVELS } from '../Minesweeper';

describe('LEVELS', () => {
  it('easy has correct dimensions', () => {
    expect(LEVELS.easy).toEqual({ rows: 9, cols: 9, mines: 10 });
  });

  it('medium has correct dimensions', () => {
    expect(LEVELS.medium).toEqual({ rows: 16, cols: 16, mines: 40 });
  });

  it('hard has correct dimensions', () => {
    expect(LEVELS.hard).toEqual({ rows: 16, cols: 30, mines: 99 });
  });

  it('has exactly three difficulty levels', () => {
    expect(Object.keys(LEVELS)).toHaveLength(3);
  });

  it('medium mines are greater than easy mines', () => {
    expect(LEVELS.medium.mines).toBeGreaterThan(LEVELS.easy.mines);
  });

  it('hard mines are greater than medium mines', () => {
    expect(LEVELS.hard.mines).toBeGreaterThan(LEVELS.medium.mines);
  });
});
