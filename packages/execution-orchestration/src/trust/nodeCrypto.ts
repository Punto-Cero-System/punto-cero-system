interface CryptoKeyObject {
  export(options: { type: 'pkcs8' | 'spki'; format: 'pem' }): string;
}

interface CryptoHash {
  update(data: Uint8Array): CryptoHash;
  digest(encoding: 'hex'): string;
}

interface NodeCryptoApi {
  createHash(algorithm: 'sha256'): CryptoHash;
  createPrivateKey(pem: string): CryptoKeyObject;
  createPublicKey(key: CryptoKeyObject | string): CryptoKeyObject;
  generateKeyPairSync(
    type: 'ed25519',
    options: {
      publicKeyEncoding: { type: 'spki'; format: 'pem' };
      privateKeyEncoding: { type: 'pkcs8'; format: 'pem' };
    },
  ): { publicKey: string; privateKey: string };
  randomUUID(): string;
  sign(algorithm: null, data: Uint8Array, key: CryptoKeyObject): Uint8Array;
}

declare const require: (moduleName: 'node:crypto') => NodeCryptoApi;
export const nodeCrypto = require('node:crypto');
