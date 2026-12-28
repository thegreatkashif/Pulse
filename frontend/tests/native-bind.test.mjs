import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../', import.meta.url))

test('native PowerShell launchers explicitly bind to loopback', () => {
  for (const path of ['frontend/run.ps1', 'backend/run.ps1']) {
    const script = readFileSync(join(repo, path), 'utf8')
    assert.match(script, /--host 127\.0\.0\.1(?:\s|$)/)
    assert.doesNotMatch(script, /--host 0\.0\.0\.0/)
  }
})

test('native Bash launchers pass loopback to both services', {
  skip: process.platform === 'win32',
}, (t) => {
  const root = mkdtempSync(join(tmpdir(), 'pulse-native-bind-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const bin = join(root, 'bin')
  mkdirSync(bin)
  mkdirSync(join(root, 'node_modules'))
  // Record arguments only. Never start the backend, capture packets or bind a port.
  for (const program of ['npm', 'uv']) {
    writeFileSync(join(bin, program), '#!/bin/sh\nprintf "ARG:%s\\n" "$@"\n', { mode: 0o755 })
  }
  const env = { ...process.env, PATH: bin + ':' + process.env.PATH }
  for (const [path, args] of [
    ['frontend/run.sh', ['run', 'dev', '--', '--host', '127.0.0.1']],
    ['backend/run.sh', ['run', 'uvicorn', 'pulse.main:app', '--host', '127.0.0.1', '--port', '8001', '--reload']],
  ]) {
    const result = spawnSync('bash', [join(repo, path)], { cwd: root, env, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(result.stdout.split('\n').filter((line) => line.startsWith('ARG:')).map((line) => line.slice(4)), args)
  }
})
