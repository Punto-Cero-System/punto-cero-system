import type { IdentityReference } from './IdentityReference';
export interface IdentityResolutionInput {
    provider_reference: string;
    subject_reference: string;
}
export interface IdentityResolver {
    resolveIdentity(input: IdentityResolutionInput): Promise<IdentityReference | null>;
}
