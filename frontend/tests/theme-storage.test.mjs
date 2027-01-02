import assert from 'node:assert/strict'
import test from 'node:test'

let moduleId = 0

async function loadStore(t, descriptor) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...descriptor })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  // Each case evaluates the actual store initializer with its own storage.
  const { useUIStore } = await import(`../src/store/ui-store.ts?fixture=${moduleId++}`)
  return useUIStore
}

function denied() {
  throw new DOMException('Storage unavailable', 'SecurityError')
}

test('blocked storage at startup falls back to dark and leaves theme controls usable', async (t) => {
  const store = await loadStore(t, { get: denied })
  assert.equal(store.getState().theme, 'dark')
  store.getState().setTheme('system')
  assert.equal(store.getState().theme, 'system')
})

test('failed storage writes do not prevent changing the theme or other UI state', async (t) => {
  const store = await loadStore(t, {
    value: { getItem: () => 'light', setItem: denied },
  })
  assert.equal(store.getState().theme, 'light')
  store.getState().setTheme('dark')
  assert.equal(store.getState().theme, 'dark')
  store.getState().toggleSidebar()
  assert.equal(store.getState().sidebarCollapsed, true)
})

test('unrecognized persisted themes are ignored', async (t) => {
  const store = await loadStore(t, {
    value: { getItem: () => 'invalid', setItem: () => {} },
  })
  assert.equal(store.getState().theme, 'dark')
})

test('valid themes are restored and changes still persist when storage is accessible', async (t) => {
  const writes = []
  const store = await loadStore(t, {
    value: {
      getItem: (key) => { assert.equal(key, 'pulse-theme'); return 'system' },
      setItem: (key, value) => writes.push([key, value]),
    },
  })
  assert.equal(store.getState().theme, 'system')
  store.getState().setTheme('light')
  assert.equal(store.getState().theme, 'light')
  assert.deepEqual(writes, [['pulse-theme', 'light']])
})
