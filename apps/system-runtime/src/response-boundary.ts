import type { ServerResponse } from 'node:http'

// Serialize before committing status/headers. If serialization throws, the
// caller can still emit an explicit error instead of a partial success.
export function sendJson(
  res: ServerResponse,
  status: number,
  body: Record<string, unknown>,
): void {
  if (res.destroyed || res.writableEnded) return
  if (res.headersSent) {
    // A partial response cannot be replaced by a different HTTP status.
    res.destroy()
    return
  }
  const serialized = JSON.stringify({ ...body, timestamp: new Date().toISOString() })
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  })
  res.end(serialized)
}
