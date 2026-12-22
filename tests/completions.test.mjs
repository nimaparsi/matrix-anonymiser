import test from 'node:test'
import assert from 'node:assert/strict'
import { incrementDay } from '../netlify/functions/_lib/completions.mjs'
import anonymize from '../netlify/functions/anonymize.mjs'

test('only two integer counters are written per UTC day, even for concurrent completions', async () => {
  const rows = new Map()
  const store = {
    async getWithMetadata(key) {
      return rows.get(key) ?? null
    },
    async setJSON(key, count, condition) {
      const row = rows.get(key)
      if (condition.onlyIfNew ? row : row?.etag !== condition.onlyIfMatch) return { modified: false }
      rows.set(key, { data: count, etag: String(count) })
      return { modified: true }
    },
  }
  const count = (source) => incrementDay(source, '2026-01-01', store)
  assert.deepEqual(await Promise.all([count('web-tool'), count('web-tool'), count('web-example')]), [
    true,
    true,
    true,
  ])
  assert.equal(await count('unknown'), false)
  assert.deepEqual(
    [...rows],
    [
      ['2026-01-01/web-tool', { data: 2, etag: '2' }],
      ['2026-01-01/web-example', { data: 1, etag: '1' }],
    ],
  )
  let attempts = 0
  store.setJSON = async () => {
    attempts++
    return { modified: false }
  }
  assert.equal(await count('web-tool'), false)
  assert.equal(attempts, 5)
})

test('only successful same-origin web runs schedule a count and storage failure preserves the result', async (t) => {
  const origin = 'https://sanitiseai.com'
  const pending = []
  const context = { ip: '192.0.2.44', waitUntil: (task) => pending.push(task) }
  const warnings = []
  t.mock.method(console, 'warn', (msg) => warnings.push(msg))
  // Ensure this test can never send a request to hosted storage.
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Offline')
  })
  const send = (payload, from = origin, target = origin) =>
    anonymize(
      new Request(target + '/api/anonymize', {
        method: 'POST',
        headers: { origin: from },
        body: JSON.stringify(payload),
      }),
      context,
    )
  const body = { text: 'Email: alex@example.com', entity_types: ['EMAIL'], source: 'web-tool' }
  assert.equal((await send({ ...body, text: '' })).status, 400)
  assert.equal((await send({ ...body, entity_types: [] })).status, 400)
  assert.equal((await send({ ...body, text: 'x'.repeat(50001) })).status, 413)
  assert.equal((await send({ ...body, source: undefined })).status, 200)
  assert.equal((await send({ ...body, source: 'other' })).status, 200)
  assert.equal((await send(body, 'chrome-extension://test')).status, 200)
  assert.equal((await send(body, origin, 'https://preview.example.com')).status, 200)
  assert.equal((await anonymize(new Request(origin), context)).status, 405)
  assert.equal(pending.length, 0)
  for (const source of ['web-tool', 'web-example']) {
    const res = await send({ ...body, source })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const data = await res.json()
    assert.equal(data.anonymized_text, 'Email: [Email 1]')
    assert(!('source' in data))
  }
  assert.equal(pending.length, 2)
  await Promise.all(pending)
  assert.deepEqual(warnings, Array(2).fill('Daily completion count unavailable'))
})
