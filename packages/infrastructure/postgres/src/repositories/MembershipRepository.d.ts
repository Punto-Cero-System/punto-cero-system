import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface MembershipRecord {
    id: string;
    membership_reference: string;
    identity_reference: string;
    organization_reference: string;
    workspace_reference: string | null;
    scope: 'organization' | 'workspace';
    role_references: string[];
    status: string;
    valid_from: Date | null;
    valid_until: Date | null;
    created_at: Date;
    updated_at: Date;
}
export interface MembershipRepositoryAdapter {
    findById(id: string): Promise<MembershipRecord | null>;
    findByReference(reference: string): Promise<MembershipRecord | null>;
    findByIdentityAndOrganization(identityReference: string, organizationReference: string): Promise<MembershipRecord[]>;
    findByIdentityAndWorkspace(identityReference: string, workspaceReference: string): Promise<MembershipRecord[]>;
    insert(record: Omit<MembershipRecord, 'id' | 'created_at' | 'updated_at'>): Promise<MembershipRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
}
export declare class MembershipRepository extends BaseRepository implements MembershipRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<MembershipRecord | null>;
    findByReference(reference: string): Promise<MembershipRecord | null>;
    findByIdentityAndOrganization(identityReference: string, organizationReference: string): Promise<MembershipRecord[]>;
    findByIdentityAndWorkspace(identityReference: string, workspaceReference: string): Promise<MembershipRecord[]>;
    insert(record: Omit<MembershipRecord, 'id' | 'created_at' | 'updated_at'>): Promise<MembershipRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
    private mapRow;
}
