import { createHash, createPublicKey, verify as verifySignature } from 'node:crypto'
import type { ConsumerTrustValidationPort } from 'punto-cero-runtime-application'
type VerifiedConsumerPrincipal = Awaited<ReturnType<ConsumerTrustValidationPort['validate']>>

const REFERENCE = /^[A-Za-z0-9._:-]{1,128}$/
const REQUEST_ID = /^[\x21-\x7e]{1,128}$/
const AUDIENCE = /^[\x21-\x7e]{1,256}$/
const SHA256 = /^[a-f0-9]{64}$/
const TTL_SECONDS = 60
const FUTURE_SECONDS = 5

export interface ConsumerProofInput {
  requestId: string
  consumerId: string
  credentialReference: string
  authorization: string
  bodyDigest: string
  nonce: string
  issuedAt: string
  signature: string
}

export interface ConsumerCredential {
  credentialReference: string
  consumerId: string
  audience: string
  publicKey: string
  approvalReference: string
  scopes: string[]
  capabilities: string[]
}

export interface ConsumerCredentialRepository {
  findActive(reference: string): Promise<ConsumerCredential | null>
  claimNonce(credential: ConsumerCredential, input: ConsumerProofInput): Promise<boolean>
}

export type ConsumerProofResult =
  | { status: 'verified'; principal: VerifiedConsumerPrincipal; expiresAt: number }
  | { status: 'rejected' | 'unavailable' }

export function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex')
}

function canonicalBase64url(value: string, size: number): Buffer | undefined {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]+$/.test(value) || value.length > 128) return undefined
  const bytes = Buffer.from(value, 'base64url')
  return bytes.length === size && bytes.toString('base64url') === value ? bytes : undefined
}

function validReference(value: unknown): value is string {
  return typeof value === 'string' && REFERENCE.test(value)
}

function validList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 128 && value.every(validReference)
    && new Set(value).size === value.length
}

/** ASCII framing, no JSON reserialization or caller-defined target/audience. */
export function consumerProofMessage(audience: string, input: Omit<ConsumerProofInput, 'signature'>): Buffer {
  return Buffer.from([
    'PUNTO-CERO-CONSUMER-PROOF-V1', audience, 'POST', '/runtime/execute',
    input.consumerId, input.credentialReference, input.requestId,
    input.issuedAt, input.nonce, input.bodyDigest, sha256(input.authorization),
  ].join('\n'), 'utf8')
}

/** Consumer proof authenticates an application, not the user or its entitlements. */
export class ConsumerProofAuthority {
  constructor(private readonly repository: ConsumerCredentialRepository, readonly audience: string) {
    if (typeof audience !== 'string' || !AUDIENCE.test(audience)) throw new Error('Invalid consumer proof audience')
  }

  async verify(input: ConsumerProofInput): Promise<ConsumerProofResult> {
    const rejected = { status: 'rejected' } as const
    try {
      input = Object.freeze({ ...input })
      if (!input || !validReference(input.consumerId) || !validReference(input.credentialReference) ||
          typeof input.requestId !== 'string' || !REQUEST_ID.test(input.requestId) ||
          typeof input.authorization !== 'string' || input.authorization.length > 8199 ||
          !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(input.authorization) ||
          typeof input.bodyDigest !== 'string' || !SHA256.test(input.bodyDigest) ||
          typeof input.issuedAt !== 'string' || !/^[1-9][0-9]{0,11}$/.test(input.issuedAt) ||
          !canonicalBase64url(input.nonce, 32)) return rejected
      const proof = canonicalBase64url(input.signature, 64)
      if (!proof) return rejected
      const issued = Number(input.issuedAt), now = Math.floor(Date.now() / 1000)
      if (issued > now + FUTURE_SECONDS || issued <= now - TTL_SECONDS) return rejected
      const credential = await this.repository.findActive(input.credentialReference)
      if (!credential || credential.credentialReference !== input.credentialReference ||
          credential.consumerId !== input.consumerId || credential.audience !== this.audience) return rejected
      if (!validReference(credential.approvalReference) || !validList(credential.scopes) ||
          !validList(credential.capabilities)) return { status: 'unavailable' }
      if (!credential.scopes.includes('runtime.execute')) return rejected
      const key = canonicalBase64url(credential.publicKey, 44)
      if (!key) return { status: 'unavailable' }
      const publicKey = createPublicKey({ key, format: 'der', type: 'spki' })
      if (publicKey.asymmetricKeyType !== 'ed25519' ||
          !publicKey.export({ format: 'der', type: 'spki' }).equals(key)) return { status: 'unavailable' }
      if (!verifySignature(null, consumerProofMessage(this.audience, input), publicKey, proof)) return rejected
      // Database checks validity and atomically spends the nonce only after
      // signature verification. A lookup reference alone never resolves trust.
      if (!await this.repository.claimNonce(credential, input)) return rejected
      const expiresAt = (issued + TTL_SECONDS) * 1000
      if (Date.now() >= expiresAt) return rejected
      return { status: 'verified', expiresAt, principal: {
        consumerId: credential.consumerId, trustStatus: 'trusted',
        scopes: [...credential.scopes], capabilities: [...credential.capabilities],
        externalReference: credential.credentialReference,
      } }
    } catch { return { status: 'unavailable' } }
  }
}

type Headers = Readonly<Record<string, string[] | undefined>>

/** Duplicate or missing headers never reach cryptographic verification. */
export function readConsumerProofHeaders(headers: Headers) {
  const nonce = headers['x-consumer-nonce']
  const issuedAt = headers['x-consumer-issued-at']
  const signature = headers['x-consumer-proof']
  if (nonce?.length !== 1 || issuedAt?.length !== 1 || signature?.length !== 1) return undefined
  return { nonce: nonce[0], issuedAt: issuedAt[0], signature: signature[0] }
}
