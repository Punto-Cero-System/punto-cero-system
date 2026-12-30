import type { CanonicalIdentityResolver } from './OneCanonicalSessionVerifier'

export interface PrivateIdentityTransport {
  post(url: string, headers: Readonly<Record<string, string>>, signal: AbortSignal): Promise<{status: number; contentType: string; body: string}>
}

/** Transport must authenticate both TLS peers and enforce response size before buffering. */
export class CoreCanonicalIdentityResolver implements CanonicalIdentityResolver {
  constructor(private readonly origin: string, private readonly transport: PrivateIdentityTransport) {}
  async resolve(request: Parameters<CanonicalIdentityResolver['resolve']>[0]): ReturnType<CanonicalIdentityResolver['resolve']> {
    const unavailable = {status: 'unavailable'} as const
    try {
      const origin = new URL(this.origin)
      if (origin.protocol !== 'https:' || origin.username || origin.password ||
          origin.pathname !== '/' || origin.search || origin.hash ||
          !/^[!-~]{1,128}$/.test(request.requestId) ||
          !/^[!-~]{1,8192}$/.test(request.token)) return unavailable
      const result = await this.transport.post(new URL('/internal/v1/identity/canonical', origin).href,
        {Authorization: 'Bearer ' + request.token, 'X-Request-ID': request.requestId, 'Content-Length': '0'},
        AbortSignal.timeout(5000))
      if (result.status === 401) return {status: 'rejected'}
      if (result.status !== 200 || !result.contentType.startsWith('application/json') || result.body.length > 8192) return unavailable
      const value = JSON.parse(result.body)
      if (value.status !== 'resolved' || typeof value.principalReference !== 'string' ||
          !value.principalReference.trim() || value.nativePrincipalReference !== request.nativePrincipalReference ||
          value.sessionReference !== request.sessionReference) return unavailable
      return {status: 'resolved', principalReference: value.principalReference,
        nativePrincipalReference: value.nativePrincipalReference, sessionReference: value.sessionReference}
    } catch { return unavailable }
  }
}
