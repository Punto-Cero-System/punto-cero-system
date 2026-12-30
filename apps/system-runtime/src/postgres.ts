import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { ConsumerProofAuthority } from './consumer-proof'
import { PostgresConsumerCredentialRepository, type ProofPostgresClient } from './postgres-consumer-proof'
import {
  PostgresRuntimePersistence, RuntimePersistencePortAdapter,
  readRuntimePostgresConfig, type RuntimePostgresClient,
} from 'punto-cero-runtime-infrastructure'

interface Connection extends RuntimePostgresClient {
  release(destroy?: boolean): void
}
interface Pool extends ProofPostgresClient {
  connect(): Promise<Connection>
  end(): Promise<void>
  on(event: 'error', handler: () => void): void
}
const { Pool } = require('pg') as { Pool: new (options: object) => Pool }

// Bind the signed-request schema and check the application role without
// consuming a nonce. The enclosing readiness transaction always rolls back.
export async function verifyConsumerProofStorage(client: RuntimePostgresClient): Promise<void> {
  await client.query(
    `INSERT INTO runtime.consumer_proof_nonces
       (credential_reference, nonce, request_reference, signed_at,
        body_digest, authorization_digest, signature_digest)
     SELECT credential_reference, consumer_id, audience, valid_from,
            public_key, approval_reference, state
     FROM runtime.consumer_credentials
     WHERE false AND valid_until > valid_from AND scopes IS NOT NULL AND capabilities IS NOT NULL
     ON CONFLICT (credential_reference, nonce) DO NOTHING
     RETURNING credential_reference`, [])
}

export function openPersistence(env: NodeJS.ProcessEnv) {
  const urlFile = env.RUNTIME_DATABASE_URL_FILE
  if (urlFile !== undefined && (!urlFile.trim() || env.RUNTIME_DATABASE_URL !== undefined)) {
    throw new Error('Invalid database secret configuration')
  }
  const config = readRuntimePostgresConfig(urlFile === undefined ? env : {
    ...env, RUNTIME_DATABASE_URL: readFileSync(urlFile, 'utf8').trim(),
  })
  const audience = env.RUNTIME_CONSUMER_PROOF_ENABLED === 'true' ? env.RUNTIME_CONSUMER_PROOF_AUDIENCE : undefined
  if (env.RUNTIME_CONSUMER_PROOF_ENABLED === 'true' &&
      (audience === undefined || !/^[\x21-\x7e]{1,256}$/.test(audience))) throw new Error('Invalid consumer proof configuration')
  // URL options can override node-postgres TLS settings or load local files.
  if ('connectionString' in config) {
    const url = new URL(config.connectionString)
    if (url.search || url.hash || !url.hostname || url.hostname.includes('%') || !url.username || url.pathname.length < 2) {
      throw new Error('Invalid database URL')
    }
  }
  const socket = 'host' in config && config.host.startsWith('/')
  if (socket && env.CORE_HTTP_ENVIRONMENT !== 'test' && env.CORE_HTTP_ENVIRONMENT !== 'development') throw new Error('Local socket requires local mode')
  const pool = new Pool({
    ...config, ssl: socket ? false : { rejectUnauthorized: true },
    max: 4, connectionTimeoutMillis: 2000, statement_timeout: 2000, query_timeout: 3000,
  })
  pool.on('error', () => console.error('Runtime database connection lost'))
  let pending: Promise<boolean> | undefined

  async function check(): Promise<boolean> {
    const client = await pool.connect()
    let clean = false
    try {
      await client.query('BEGIN', [])
      if (audience !== undefined) await verifyConsumerProofStorage(client)
      const repository = new PostgresRuntimePersistence(client)
      const executionId = randomUUID()
      const createdAt = new Date().toISOString()
      await repository.createExecution({ executionId, createdAt, state: 'REQUEST_RECEIVED',
        consumerReference: 'readiness', operationReference: 'readiness' })
      await repository.recordTransition({ executionId, createdAt, transitionId: randomUUID(),
        fromState: 'REQUEST_RECEIVED', toState: 'UNTRUSTED_CONTEXT_RECEIVED', transitionResult: 'accepted' })
      await repository.recordAudit({ executionId, createdAt, auditId: randomUUID(), eventType: 'request_received' })
      await repository.recordEvidenceReference({ executionId, createdAt, evidenceReferenceId: randomUUID(),
        externalReference: executionId, providerReference: 'readiness', verificationStatus: 'unavailable' })
      const result = await client.query(
        "SELECT 1 FROM runtime.runtime_executions WHERE execution_id=$1 AND state='UNTRUSTED_CONTEXT_RECEIVED'",
        [executionId])
      await client.query('ROLLBACK', [])
      clean = true
      return result.rowCount === 1
    } finally {
      client.release(!clean)
    }
  }

  return {
    consumerProofAuthority: audience !== undefined
      ? new ConsumerProofAuthority(new PostgresConsumerCredentialRepository(pool), audience) : undefined,
    port: new RuntimePersistencePortAdapter(new PostgresRuntimePersistence(pool)),
    verify() {
      return pending ??= check().catch(() => false).finally(() => { pending = undefined })
    },
    close: () => pool.end(),
  }
}
