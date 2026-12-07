const assert = require('node:assert/strict')
const { test } = require('node:test')
const { PuntoCeroClient } = require('../../sdk/dist/index.js')

test('SDK delegates context requests to its injected adapter without treating caller fields as authority', async () => {
  const seen = []
  const adapter = {
    getSystemContext: async (request) => {
      seen.push(request)
      return undefined
    },
  }
  const client = new PuntoCeroClient({ runtimeAdapter: adapter })
  const request = {
    requestId: 'request',
    timestamp: '2026-01-01T00:00:00.000Z',
    payload: { consumerId: 'caller', identity: { verified: true } },
  }
  assert.equal(await client.context.getSystemContext(request), undefined)
  assert.strictEqual(seen[0], request)
})
