import type { IdentityReference } from './IdentityReference';
export interface IdentityProvider {
    getIdentity(identity_reference: string): Promise<IdentityReference | null>;
}
