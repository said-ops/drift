import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from './app.js'

test('health endpoint returns ok', async t => {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})
