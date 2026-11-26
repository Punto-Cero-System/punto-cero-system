import type { ExecutionGrantSignature } from '../../../contracts/src';
import { InMemoryKeyRegistry, type SigningKeyReference } from './KeyRegistry';

export interface SigningService {
  supportsAlgorithm(algorithm: string): boolean;
  resolveActiveKey(algorithm: string): SigningKeyReference | null;
  signCanonicalGrant(input: {
    canonical_payload: string;
    payload_hash: string;
    issued_at: string;
  }): ExecutionGrantSignature;
}

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function encodeBase64Url(bytes: Uint8Array): string {
  let result = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const second = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const third = index + 2 < bytes.length ? bytes[index + 2] : 0;
    result += BASE64URL[first >> 2];
    result += BASE64URL[((first & 3) << 4) | (second >> 4)];
    if (index + 1 < bytes.length) result += BASE64URL[((second & 15) << 2) | (third >> 6)];
    if (index + 2 < bytes.length) result += BASE64URL[third & 63];
  }
  return result;
}

/** Local development signer. Key material is injected and held in memory only. */
export class LocalDevelopmentSigningService implements SigningService {
  constructor(
    private readonly keyRegistry: InMemoryKeyRegistry,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  supportsAlgorithm(algorithm: string): boolean {
    return algorithm === 'Ed25519';
  }

  resolveActiveKey(algorithm: string): SigningKeyReference | null {
    if (!this.supportsAlgorithm(algorithm)) return null;
    return this.keyRegistry.resolveActiveKey(algorithm, this.clock());
  }

  signCanonicalGrant(input: {
    canonical_payload: string;
    payload_hash: string;
    issued_at: string;
  }): ExecutionGrantSignature {
    const key = this.resolveActiveKey('Ed25519');
    if (!key) throw new Error('No active local Ed25519 signing key is registered');
    if (!/^sha256:[0-9a-f]{64}$/.test(input.payload_hash)) {
      throw new Error('Grant payload hash must use the sha256:<lowercase hex> format');
    }
    const signature = this.keyRegistry.signWithKey(key, input.canonical_payload);
    return {
      algorithm: key.algorithm,
      key_id: key.key_id,
      version: key.version,
      payload_hash: input.payload_hash,
      signature: encodeBase64Url(signature),
      issued_at: input.issued_at,
    };
  }
}
