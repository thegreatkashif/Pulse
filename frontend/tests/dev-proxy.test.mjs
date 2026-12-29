import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveConfig } from 'vite'

test('native dev proxies use the backend port documented in both run scripts', async () => {
  const config = await resolveConfig({}, 'serve')
  assert.equal(config.server.host, '127.0.0.1')
  const proxy = config.server.proxy
  assert.equal(proxy['/api'], 'http://127.0.0.1:8001')
  assert.equal(proxy['/ws'].target, 'ws://127.0.0.1:8001')
  assert.equal(proxy['/ws'].ws, true)
})
