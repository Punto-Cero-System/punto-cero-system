import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface IdentityRecord {
    id: string;
    user_id_core: string;
    status: string;
    created_at: Date;
    updated_at: Date;
    legacy_ids: string[];
}
export interface IdentityProviderLink {
    id: string;
    user_id_core: string;
    provider: string;
    provider_user_id: string;
    email_verified: boolean;
    created_at: Date;
}
export interface IdentityMapping {
    id: string;
    source_system: string;
    source_id: string;
    user_id_core: string;
    created_at: Date;
}
export interface IdentityRepositoryAdapter {
    findById(id: string): Promise<IdentityRecord | null>;
    findByUserIdCore(userIdCore: string): Promise<IdentityRecord | null>;
    findByProviderLink(provider: string, providerUserId: string): Promise<IdentityProviderLink | null>;
    findMappingBySource(sourceSystem: string, sourceId: string): Promise<IdentityMapping | null>;
    insertIdentity(record: Omit<IdentityRecord, 'id' | 'created_at' | 'updated_at'>): Promise<IdentityRecord>;
    insertProviderLink(link: Omit<IdentityProviderLink, 'id' | 'created_at'>): Promise<IdentityProviderLink>;
    insertMapping(mapping: Omit<IdentityMapping, 'id' | 'created_at'>): Promise<IdentityMapping>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByUserIdCore(userIdCore: string): Promise<boolean>;
}
export declare class IdentityRepository extends BaseRepository implements IdentityRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<IdentityRecord | null>;
    findByUserIdCore(userIdCore: string): Promise<IdentityRecord | null>;
    findByProviderLink(provider: string, providerUserId: string): Promise<IdentityProviderLink | null>;
    findMappingBySource(sourceSystem: string, sourceId: string): Promise<IdentityMapping | null>;
    insertIdentity(record: Omit<IdentityRecord, 'id' | 'created_at' | 'updated_at'>): Promise<IdentityRecord>;
    insertProviderLink(link: Omit<IdentityProviderLink, 'id' | 'created_at'>): Promise<IdentityProviderLink>;
    insertMapping(mapping: Omit<IdentityMapping, 'id' | 'created_at'>): Promise<IdentityMapping>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByUserIdCore(userIdCore: string): Promise<boolean>;
    private mapRow;
    private mapProviderRow;
    private mapMappingRow;
}
