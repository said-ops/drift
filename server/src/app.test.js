import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app, canonicalHost } from './app.js'

test('health endpoint returns ok', async t => {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('the server is static only, there is no media or upload endpoint', async t => {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  for (const route of ['/api/video', '/api/prepare', '/api/file/abc', '/api/upload']) {
    const response = await fetch(base + route, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(response.status, 404, route)
  }
  // An unknown page is a real 404, never the homepage in disguise, so a
  // removed tool does not linger as a soft 200.
  const gone = await fetch(base + '/no-such-tool/')
  assert.equal(gone.status, 404)
})

test('www and the old test domain move to drifteditor.com, the apex stays', () => {
  assert.equal(canonicalHost('www.drifteditor.com'), 'drifteditor.com')
  assert.equal(canonicalHost('elkompaniet.biz'), 'drifteditor.com')
  assert.equal(canonicalHost('drifteditor.com'), null)
  assert.equal(canonicalHost('localhost:5173'), null)
})
