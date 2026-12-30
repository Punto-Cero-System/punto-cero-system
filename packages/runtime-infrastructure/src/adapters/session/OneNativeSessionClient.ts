export interface NativeSessionFacts {
  sessionReference: string
  nativePrincipalReference: string
  issuedAt: string
  expiresAt: string
}

export type NativeSessionResult =
  | { status: 'verified'; facts: NativeSessionFacts }
  | { status: 'rejected' }
  | { status: 'unavailable' }

/** Native authentication only. A separate authority must resolve canonical identity. */
export class OneNativeSessionClient {
  constructor(private readonly origin: string, private readonly serviceCredential: string) {}

  async verify(token: string, expectedReference: string): Promise<NativeSessionResult> {
    const unavailable = { status: 'unavailable' } as const
    try {
      const origin = new URL(this.origin)
      if (origin.protocol !== 'https:' || origin.username || origin.password ||
          origin.pathname !== '/' || origin.search || origin.hash ||
          this.serviceCredential.length < 32 || !token || token.length > 8192 ||
          !/^[a-f0-9]{64}$/.test(expectedReference)) return unavailable
      const response = await fetch(new URL('/api/auth/internal/session/verify', origin), {
        method: 'POST',
        headers: { Connection: 'close', Authorization: 'Bearer ' + token,
          'X-Runtime-Verifier-Credential': this.serviceCredential },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
      if (response.status === 401) return { status: 'rejected' }
      if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('application/json')) return unavailable
      const reader = response.body?.getReader()
      if (!reader) return unavailable
      const decoder = new TextDecoder('utf-8', { fatal: true })
      let size = 0
      let body = ''
      try {
        while (true) {
          const chunk = await reader.read()
          if (chunk.done) break
          size += chunk.value.byteLength
          if (size > 8192) { await reader.cancel(); return unavailable }
          body += decoder.decode(chunk.value, { stream: true })
        }
        body += decoder.decode()
      } finally { reader.releaseLock() }
      const value = JSON.parse(body)
      if (value.source !== 'one' || value.session_reference !== expectedReference ||
          typeof value.native_principal_reference !== 'string' || !value.native_principal_reference.trim() ||
          typeof value.issued_at !== 'string' || typeof value.expires_at !== 'string') return unavailable
      const issued = Date.parse(value.issued_at), expires = Date.parse(value.expires_at)
      if (!Number.isFinite(issued) || !Number.isFinite(expires) || issued > Date.now() ||
          expires <= issued || expires <= Date.now()) return { status: 'rejected' }
      return { status: 'verified', facts: {
        sessionReference: value.session_reference,
        nativePrincipalReference: value.native_principal_reference,
        issuedAt: value.issued_at, expiresAt: value.expires_at,
      } }
    } catch { return unavailable }
  }
}
