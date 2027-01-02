const { test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const { sendJson } = require('../dist/response-boundary')

test('serialization is completed before headers; a failure can still return an error', async () => {
  const server = http.createServer((req, res) => {
    const circular = {}
    circular.self = circular
    try {
      sendJson(res, 200, { status: 'ok', body: circular })
    } catch {
      assert.equal(res.headersSent, false)
      sendJson(res, 502, { status: 'core_execution_failed', outcome: 'unknown', retryable: false })
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const result = await fetch('http://127.0.0.1:' + server.address().port)
    assert.equal(result.status, 502)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    const body = await result.json()
    assert.equal(body.outcome, 'unknown')
    assert.equal(body.retryable, false)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('concurrent HTTP responses remain independent after serialization failures', async () => {
  const server = http.createServer((req, res) => {
    const id = Number(req.url.slice(1))
    try {
      sendJson(res, 200, { id, result: id % 2 === 0 ? id : BigInt(id) })
    } catch {
      sendJson(res, 502, { id, outcome: 'unknown', retryable: false })
    }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const responses = await Promise.all(Array.from({ length: 24 }, (_, id) =>
      fetch('http://127.0.0.1:' + server.address().port + '/' + id)
        .then(async res => ({ status: res.status, body: await res.json() }))))
    responses.forEach(({ status, body }, id) => {
      assert.equal(body.id, id)
      assert.equal(status, id % 2 === 0 ? 200 : 502)
      if (id % 2 !== 0) assert.equal(body.retryable, false)
      else assert.equal(body.result, id)
    })
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})

test('a closed or finished response is never written again', () => {
  const noWrite = () => assert.fail('unexpected second response')
  for (const state of [{ destroyed: true }, { writableEnded: true }]) {
    sendJson({ ...state, writeHead: noWrite, end: noWrite }, 502, {})
  }
  let destroyed = 0
  sendJson({ headersSent: true, destroy: () => destroyed++, writeHead: noWrite, end: noWrite }, 502, {})
  assert.equal(destroyed, 1)
})

test('an unencodable body leaves the response status uncommitted', () => {
  let writes = 0
  const res = { writeHead: () => writes++, end: () => writes++ }
  assert.throws(() => sendJson(res, 200, { result: 1n }), TypeError)
  assert.equal(writes, 0)
})

