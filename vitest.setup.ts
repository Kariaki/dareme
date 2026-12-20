import '@testing-library/jest-dom/vitest';

// Node 25 ships its own (file-less, broken) localStorage global that shadows jsdom's.
// In jsdom tests, point the globals at jsdom's real Storage objects.
const dom = (globalThis as { jsdom?: { window: Window } }).jsdom;
if (dom) {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, name, { value: dom.window[name], configurable: true, writable: true });
  }
}
