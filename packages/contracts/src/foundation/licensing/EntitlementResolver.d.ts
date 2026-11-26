import type { Entitlement } from './Entitlement';
export interface EntitlementResolutionInput {
    workspace_reference: string;
    license_reference: string;
    capability_reference: string;
}
export interface EntitlementResolver {
    resolveEntitlement(input: EntitlementResolutionInput): Promise<Entitlement | null>;
}
