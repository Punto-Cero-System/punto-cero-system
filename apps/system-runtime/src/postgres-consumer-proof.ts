import { sha256, type ConsumerCredential, type ConsumerCredentialRepository, type ConsumerProofInput } from './consumer-proof'

export interface ProofPostgresClient {
  query(text: string, values: string[]): Promise<{ rowCount: number | null; rows: unknown[] }>
}

export class PostgresConsumerCredentialRepository implements ConsumerCredentialRepository {
  constructor(private readonly client: ProofPostgresClient) {}

  async findActive(reference: string): Promise<ConsumerCredential | null> {
    const result = await this.client.query(
      `SELECT credential_reference AS "credentialReference", consumer_id AS "consumerId",
              audience, public_key AS "publicKey", approval_reference AS "approvalReference",
              scopes, capabilities
       FROM runtime.consumer_credentials
       WHERE credential_reference=$1 AND state='active'
         AND valid_from <= clock_timestamp() AND clock_timestamp() < valid_until`, [reference])
    if (result.rows.length === 0) return null
    if (result.rows.length !== 1 || result.rowCount !== 1) throw new Error('Ambiguous consumer credential')
    return result.rows[0] as ConsumerCredential
  }

  async claimNonce(credential: ConsumerCredential, input: ConsumerProofInput): Promise<boolean> {
    // Immutable approval/key/grants plus a fresh active-state and timestamp
    // check at the insertion statement's snapshot. No process-local replay list.
    const result = await this.client.query(
      `INSERT INTO runtime.consumer_proof_nonces
         (credential_reference, nonce, request_reference, signed_at, body_digest, authorization_digest, signature_digest)
       SELECT credential_reference, $2, $3, to_timestamp($4::double precision), $9, $10, $11
       FROM runtime.consumer_credentials
       WHERE credential_reference=$1 AND state='active'
         AND public_key=$5 AND consumer_id=$6 AND audience=$7 AND approval_reference=$8
         AND valid_from <= clock_timestamp() AND clock_timestamp() < valid_until
         AND valid_from <= to_timestamp($4::double precision) AND to_timestamp($4::double precision) < valid_until
         AND to_timestamp($4::double precision) > clock_timestamp() - interval '60 seconds'
         AND to_timestamp($4::double precision) <= clock_timestamp() + interval '5 seconds'
       ON CONFLICT (credential_reference, nonce) DO NOTHING
       RETURNING credential_reference`,
      [credential.credentialReference, input.nonce, input.requestId, input.issuedAt,
        credential.publicKey, credential.consumerId, credential.audience, credential.approvalReference, input.bodyDigest, sha256(input.authorization), sha256(input.signature)])
    return result.rowCount === 1 && result.rows.length === 1
  }
}
