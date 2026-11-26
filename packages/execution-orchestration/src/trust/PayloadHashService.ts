import { nodeCrypto } from './nodeCrypto';
import { canonicalUtf8, canonicalizeJson } from './CanonicalPayload';

export interface PayloadHashResult {
  canonical_payload: string;
  payload_hash: string;
}

/** RFC 8785 compatible canonical JSON and SHA-256 digest service. */
export class PayloadHashService {
  canonicalize(value: unknown): string {
    return canonicalizeJson(value);
  }

  hash(value: unknown): PayloadHashResult {
    const canonical_payload = canonicalizeJson(value);
    const digest = nodeCrypto.createHash('sha256').update(canonicalUtf8(value)).digest('hex');
    return { canonical_payload, payload_hash: 'sha256:' + digest };
  }
}
