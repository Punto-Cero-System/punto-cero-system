/** AuditEvent - System audit event model.
 * 
 * Records audit trail for system operations including:
 * - Login events
 * - Identity resolution
 * - Workspace access
 * - Authorization events
 * - License changes
 * - Vertical consumption
 * 
 * Format ensures consistent audit logging across all system components.
 */
export interface AuditEvent {
  /** Unique audit event identifier */
  id: string;
  /** Identity associated with the event */
  identity: {
    identity_reference: string;
    identity_id: string;
    status: string;
  };
  /** Action that triggered the audit event */
  action: string;
  /** Resource affected by the action */
  resource: string;
  /** Timestamp of the event */
  timestamp: string;
  /** Result of the action (ALLOW/DENY/OTHER) */
  result: 'allowed' | 'denied' | 'error' | 'info';
  /** Additional context metadata */
  metadata?: Record<string, unknown>;
}

/** Audit log levels. */
export enum AuditLogLevel {
  /** Normal operational events */
  INFO = 'info',
  /** Security-relevant events */
  SECURITY = 'security',
  /** Authorization decisions */
  AUTHORIZATION = 'authorization',
  /** License and entitlement changes */
  LICENSE = 'license',
  /** Consumer registry events */
  CONSUMER = 'consumer',
}