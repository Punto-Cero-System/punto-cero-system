/** AuditRepository - Handles audit event logging to PostgreSQL.
 * 
 * Records audit events for system operations including:
 * - Login events
 * - Identity resolution
 * - Workspace access
 * - Authorization events (ALLOW/DENY)
 * - License changes
 * - Vertical consumption events
 * - Membership changes
 * 
 * Ensures audit trail is maintained for compliance and monitoring.
 */
import { Pool, QueryResult } from 'pg';
import { AuditEvent, AuditLogLevel } from './AuditEvent';
import { loadPostgresConfig } from '../providers/postgres/config';

let pool: Pool | null = null;

function getPostgresPool(): Pool {
  if (!pool) {
    const config = loadPostgresConfig();
    pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
    });
  }
  return pool;
}

/** Inserts an audit event into the PostgreSQL audit log. */
export async function logAuditEvent(event: AuditEvent): Promise<boolean> {
  const client = await getPostgresPool().connect();
  try {
    await client.query(
      `INSERT INTO audit_events (event_id, identity_reference, identity_id, action, resource, result, timestamp, level, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        event.id,
        event.identity.identity_reference,
        event.identity.identity_id,
        event.action,
        event.resource,
        event.result,
        event.timestamp,
        AuditLogLevel.INFO,
        event.metadata,
      ]
    );
    return true;
  } catch (err) {
    console.error('Error logging audit event to PostgreSQL', err);
    return false;
  } finally {
    client.release();
  }
}

/** Logs an authorization event with the given result. */
export async function logAuthorizationEvent(
  identityReference: string,
  action: string,
  resource: string,
  result: 'allowed' | 'denied'
): Promise<boolean> {
  const event: AuditEvent = {
    id: crypto ? crypto.randomUUID ? crypto.randomUUID() : ('audit-' + Date.now()) : 'audit-' + Date.now(),
    identity: {
      identity_reference: identityReference,
      identity_id: identityReference,
      status: 'active',
    },
    action,
    resource,
    timestamp: new Date().toISOString(),
    result,
  };
  return await logAuditEvent(event);
}

/** Logs a login event for the given identity. */
export async function logLoginEvent(
  identityReference: string,
  success: boolean,
  reason?: string
): Promise<boolean> {
  const event: AuditEvent = {
    id: crypto ? crypto.randomUUID ? crypto.randomUUID() : ('audit-' + Date.now()) : 'audit-' + Date.now(),
    identity: {
      identity_reference: identityReference,
      identity_id: identityReference,
      status: 'active',
    },
    action: success ? 'login_success' : 'login_failed',
    resource: 'authentication',
    timestamp: new Date().toISOString(),
    result: success ? 'allowed' : 'denied',
    metadata: reason ? { reason } : undefined,
  };
  return await logAuditEvent(event);
}

/** Logs an identity resolution event. */
export async function logIdentityResolutionEvent(
  identityReference: string,
  action: string,
  result: 'allowed' | 'denied',
  resolutionDetails?: Record<string, unknown>
): Promise<boolean> {
  const event: AuditEvent = {
    id: crypto ? crypto.randomUUID ? crypto.randomUUID() : ('audit-' + Date.now()) : 'audit-' + Date.now(),
    identity: {
      identity_reference: identityReference,
      identity_id: identityReference,
      status: 'active',
    },
    action,
    resource: 'identity',
    timestamp: new Date().toISOString(),
    result,
    metadata: resolutionDetails,
  };
  return await logAuditEvent(event);
}