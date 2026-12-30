import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { OneNativeSessionClient } from 'punto-cero-runtime-infrastructure/dist/adapters/session/OneNativeSessionClient'
import { OneCanonicalSessionVerifier, type CanonicalIdentityResolver } from 'punto-cero-runtime-infrastructure/dist/adapters/session/OneCanonicalSessionVerifier'

/** Server-side identity resolution only; does not grant workspace admission. */
export function createOneSessionResolution(origin: string, credential: string, identities: CanonicalIdentityResolver) {
  const verifier = new OneCanonicalSessionVerifier(new OneNativeSessionClient(origin, credential), identities)
  return async (authorization: string, requestId: string) => {
    const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(authorization)
    if (!match || authorization.length > 8199 || !/^[\x21-\x7e]{1,128}$/.test(requestId)) {
      return { status: 'rejected' } as const
    }
    const token = match[1]
    const sessionReference = createHash('sha256').update(token.slice(0, token.lastIndexOf('.')), 'ascii').digest('hex')
    const evidence = { kind: 'one-native-access', token }
    return verifier.verify({ requestId, sessionReference, evidence })
  }
}

export function readOneVerifierCredential(env: NodeJS.ProcessEnv): string | undefined {
  const file = env.ONE_RUNTIME_SESSION_VERIFIER_SECRET_FILE
  let value = env.ONE_RUNTIME_SESSION_VERIFIER_SECRET
  if (file !== undefined) {
    if (value !== undefined || !file.trim()) return undefined
    try {
      value = readFileSync(file, 'utf8').replace(/\r?\n$/, '')
    } catch {
      return undefined
    }
  }
  return value && /^[\x21-\x7e]{32,}$/.test(value) ? value : undefined
}
