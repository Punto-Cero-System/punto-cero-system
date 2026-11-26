import { nodeCrypto } from './trust/nodeCrypto';
import type {
  ExecutionDecision,
  ExecutionDecisionContext,
  ExecutionGrantV4,
} from '../../contracts/src';
import { PayloadHashService } from './trust/PayloadHashService';
import type { SigningService } from './trust/SigningService';

function hasValue(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function snapshotPayload(
  payload: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> {
  const canonicalPayload = new PayloadHashService().canonicalize(payload);
  return JSON.parse(canonicalPayload) as Readonly<Record<string, unknown>>;
}

/** Issues an ALLOW-only, signed Core grant; it never dispatches execution. */
export class CoreGrantIssuer {
  constructor(
    private readonly runtimeAudience: string,
    private readonly ttlMilliseconds: number,
    private readonly payloadHashService: PayloadHashService,
    private readonly signingService: SigningService,
    private readonly clock: () => Date = () => new Date(),
  ) {
    if (!hasValue(runtimeAudience)) throw new Error('A Runtime audience must be configured explicitly');
    if (!Number.isFinite(ttlMilliseconds) || ttlMilliseconds <= 0) {
      throw new Error('Execution grant TTL must be a positive finite duration');
    }
  }

  issue(decision: ExecutionDecision): ExecutionGrantV4 {
    if (decision?.decision !== 'ALLOW') throw new Error('CoreGrantIssuer accepts ALLOW decisions only');
    const context = decision.execution_context;
    if (!hasValue(decision.request_id) || !context) {
      throw new Error('ALLOW decision must include request and resolved execution context');
    }
    this.validateContext(context);
    if (!hasValue(decision.policy_reference)) throw new Error('ALLOW decision must include a policy reference');

    const issuedAt = this.clock();
    const expiresAt = new Date(issuedAt.getTime() + this.ttlMilliseconds);
    if (!Number.isFinite(issuedAt.getTime()) || !Number.isFinite(expiresAt.getTime())) {
      throw new Error('Grant issue or expiration time is invalid');
    }

    const unsignedGrant = {
      grant_id: 'grant:' + nodeCrypto.randomUUID(),
      nonce: nodeCrypto.randomUUID(),
      request_id: decision.request_id,
      version: '4' as const,
      issuer: 'system_core' as const,
      audience: this.runtimeAudience,
      decision: 'ALLOW' as const,
      identity_reference: context.identity_reference,
      organization_reference: context.organization_reference,
      workspace_reference: context.workspace_reference,
      membership_reference: {
        organization_membership_reference: context.membership_reference.organization_membership_reference,
        workspace_membership_reference: context.membership_reference.workspace_membership_reference,
      },
      consumer_reference: context.consumer_reference,
      capability_reference: context.capability_reference,
      action: context.action,
      license_reference: context.license_reference,
      entitlement_reference: context.entitlement_reference,
      consumer_assignment_reference: context.consumer_assignment_reference,
      policy_reference: decision.policy_reference,
      payload_binding: snapshotPayload(context.payload),
      issued_at: issuedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    };

    const hashed = this.payloadHashService.hash(unsignedGrant);
    const key = this.signingService.resolveActiveKey('Ed25519');
    if (!key || !this.signingService.supportsAlgorithm(key.algorithm)) {
      throw new Error('No configured Core signing key is available');
    }
    const signature = this.signingService.signCanonicalGrant({
      canonical_payload: hashed.canonical_payload,
      payload_hash: hashed.payload_hash,
      issued_at: issuedAt.toISOString(),
    });
    if (signature.key_id !== key.key_id || signature.version !== key.version) {
      throw new Error('Signing service returned metadata for a different key version');
    }
    return { ...unsignedGrant, signature } satisfies ExecutionGrantV4;
  }

  private validateContext(context: ExecutionDecisionContext): void {
    const required = [
      context.identity_reference,
      context.organization_reference,
      context.workspace_reference,
      context.membership_reference?.organization_membership_reference,
      context.membership_reference?.workspace_membership_reference,
      context.consumer_reference,
      context.capability_reference,
      context.action,
      context.license_reference,
      context.entitlement_reference,
      context.consumer_assignment_reference,
    ];
    if (required.some((value) => !hasValue(value))) {
      throw new Error('ALLOW decision contains incomplete resolved Core references');
    }
    if (context.payload === null || typeof context.payload !== 'object' || Array.isArray(context.payload)) {
      throw new Error('ALLOW decision must include an object payload binding');
    }
  }
}
