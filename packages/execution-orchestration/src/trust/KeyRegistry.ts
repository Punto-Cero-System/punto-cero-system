import { nodeCrypto } from './nodeCrypto';
import { utf8Bytes } from './CanonicalPayload';

export type LocalKeyState = 'active' | 'retired' | 'revoked';

export interface LocalSigningKeyInput {
  key_id: string;
  version: string;
  algorithm: 'Ed25519';
  status: LocalKeyState;
  private_key_pem: string;
  public_key_pem: string;
  valid_from: string;
  valid_until?: string;
}

export interface SigningKeyReference {
  key_id: string;
  version: string;
  algorithm: 'Ed25519';
}

interface StoredSigningKey extends LocalSigningKeyInput {
  private_key: ReturnType<typeof nodeCrypto.createPrivateKey>;
}

export interface PublicSigningKeyMetadata {
  key_id: string;
  version: string;
  algorithm: 'Ed25519';
  status: LocalKeyState;
  public_key_pem: string;
  valid_from: string;
  valid_until?: string;
}

/** In-memory development registry. It never persists private material. */
export class InMemoryKeyRegistry {
  private readonly records = new Map<string, StoredSigningKey>();

  registerKey(input: LocalSigningKeyInput): void {
    if (!input.key_id.trim() || !input.version.trim() || !input.private_key_pem.trim() || !input.public_key_pem.trim()) {
      throw new Error('Key metadata and PEM values are required');
    }
    if (input.algorithm !== 'Ed25519') throw new Error('Only Ed25519 is supported');
    if (!['active', 'retired', 'revoked'].includes(input.status)) throw new Error('Invalid key status');
    if (Number.isNaN(Date.parse(input.valid_from))) throw new Error('Key valid_from must be an ISO timestamp');
    if (input.valid_until && Number.isNaN(Date.parse(input.valid_until))) throw new Error('Key valid_until must be an ISO timestamp');
    if (input.valid_until && Date.parse(input.valid_until) <= Date.parse(input.valid_from)) {
      throw new Error('Key validity interval is empty');
    }
    const index = this.index(input.key_id, input.version);
    if (this.records.has(index)) throw new Error('Key id and version already registered');
    if (input.status === 'active' && [...this.records.values()].some(
      (record) => record.key_id === input.key_id && record.status === 'active',
    )) {
      throw new Error('Only one version of a key id may be active');
    }

    const private_key = nodeCrypto.createPrivateKey(input.private_key_pem);
    const derivedPublic = nodeCrypto.createPublicKey(private_key).export({
      type: 'spki',
      format: 'pem',
    }).trim();
    const suppliedPublic = nodeCrypto.createPublicKey(input.public_key_pem).export({
      type: 'spki',
      format: 'pem',
    }).trim();
    if (derivedPublic !== suppliedPublic) throw new Error('Private and public key do not match');

    this.records.set(index, { ...input, private_key });
  }

  findByKeyId(key_id: string): PublicSigningKeyMetadata[] {
    return [...this.records.values()]
      .filter((record) => record.key_id === key_id)
      .sort((left, right) => left.version.localeCompare(right.version))
      .map(({ key_id: id, version, algorithm, status, public_key_pem, valid_from, valid_until }) => ({
        key_id: id, version, algorithm, status, public_key_pem, valid_from, valid_until,
      }));
  }

  listVersions(key_id: string): string[] {
    return this.findByKeyId(key_id).map((record) => record.version);
  }

  resolveActiveKey(algorithm: string, now = new Date()): SigningKeyReference | null {
    const active = [...this.records.values()].filter((record) =>
      record.algorithm === algorithm &&
      record.status === 'active' &&
      Date.parse(record.valid_from) <= now.getTime() &&
      (!record.valid_until || now.getTime() < Date.parse(record.valid_until)),
    );
    if (active.length !== 1) return null;
    return {
      key_id: active[0].key_id,
      version: active[0].version,
      algorithm: active[0].algorithm,
    };
  }

  signWithKey(key: SigningKeyReference, canonicalPayload: string): Uint8Array {
    const record = this.records.get(this.index(key.key_id, key.version));
    const now = Date.now();
    if (
      !record ||
      record.status !== 'active' ||
      record.algorithm !== key.algorithm ||
      Date.parse(record.valid_from) > now ||
      (record.valid_until && now >= Date.parse(record.valid_until))
    ) {
      throw new Error('Signing key is missing, inactive, or outside its validity period');
    }
    return nodeCrypto.sign(null, utf8Bytes(canonicalPayload), record.private_key);
  }

  setStatus(key_id: string, version: string, status: LocalKeyState): void {
    const index = this.index(key_id, version);
    const record = this.records.get(index);
    if (!record) throw new Error('Key version was not found');
    if (status === 'active' && [...this.records.values()].some(
      (candidate) =>
        candidate.key_id === key_id &&
        candidate.version !== version &&
        candidate.status === 'active',
    )) {
      throw new Error('Another version of this key id is already active');
    }
    this.records.set(index, { ...record, status });
  }

  private index(key_id: string, version: string): string {
    return key_id + ':' + version;
  }
}

export function generateLocalDevelopmentKeyPair(): {
  private_key_pem: string;
  public_key_pem: string;
} {
  const generated = nodeCrypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return {
    private_key_pem: generated.privateKey,
    public_key_pem: generated.publicKey,
  };
}


