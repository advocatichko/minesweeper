import { vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Some test files opt into `@vitest-environment node` (pure logic tests) —
// in that environment `window` doesn't exist at all, so guard every DOM stub
// below or module-level code here throws before any test runs.
if (typeof window !== 'undefined') {
  // Stub matchMedia — Minesweeper reads `prefers-color-scheme` on mount.
  // Defined as a plain function (not vi.fn()) so afterEach(vi.restoreAllMocks())
  // in component tests can't reset it to an un-implemented mock between tests.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (q: string) => ({
      matches: false,
      media: q,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

if (typeof window !== 'undefined') {
  // Stub AudioContext — jsdom has no audio engine, but Minesweeper creates one
  // lazily inside sound callbacks. Pre-stub so the constructor doesn't throw
  // on first use.
  class StubAudioContext {
    createOscillator() {
      return {
        connect: vi.fn(),
        frequency: { value: 0 },
        start: vi.fn(),
        stop: vi.fn(),
        type: 'sine',
      } as unknown as OscillatorNode;
    }
    createGain() {
      return {
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      } as unknown as GainNode;
    }
    get currentTime(): number { return 0; }
    get destination(): AudioDestinationNode { return {} as AudioDestinationNode; }
  }

  (window as unknown as { AudioContext: unknown }).AudioContext = StubAudioContext;
  (window as unknown as { webkitAudioContext: unknown }).webkitAudioContext = StubAudioContext;
}