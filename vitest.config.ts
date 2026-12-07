import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['**/*.test.ts', '**/*.test.tsx'],
    exclude: ['**/node_modules/**', '.next/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['app/Minesweeper.tsx'],
      exclude: ['**/node_modules/**', '.next/**', '**/__tests__/**', '**/*.test.ts', '**/*.spec.ts'],
      // Measured on this suite (2026-12-07): 70.08% lines / 81.21% branches /
      // 64.28% functions / 70.08% statements on app/Minesweeper.tsx. The pure
      // game-logic exports (createBoard, revealCascade, checkWin, chordReveal,
      // createBoardSeeded) are fully covered; most of the remaining gap is JSX
      // for the settings/overlay UI, which is intentionally out of scope for
      // this suite. Floor set at/below the measured numbers with a small
      // safety margin so the gate reflects reality instead of failing CI.
      thresholds: {
        lines: 65,
        functions: 60,
        statements: 65,
        branches: 75,
      },
    },
  },
});