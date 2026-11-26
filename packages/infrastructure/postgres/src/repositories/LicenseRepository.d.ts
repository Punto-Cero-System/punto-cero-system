import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface LicenseRecord {
    id: string;
    license_reference: string;
    organization_reference: string;
    status: string;
    capability_references: string[];
    limits: Record<string, number>;
    valid_from: Date | null;
    valid_until: Date | null;
    created_at: Date;
    updated_at: Date;
}
export interface LicenseRepositoryAdapter {
    findById(id: string): Promise<LicenseRecord | null>;
    findByReference(reference: string): Promise<LicenseRecord | null>;
    findByOrganization(organizationReference: string): Promise<LicenseRecord[]>;
    insert(record: Omit<LicenseRecord, 'id' | 'created_at' | 'updated_at'>): Promise<LicenseRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
}
export declare class LicenseRepository extends BaseRepository implements LicenseRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<LicenseRecord | null>;
    findByReference(reference: string): Promise<LicenseRecord | null>;
    findByOrganization(organizationReference: string): Promise<LicenseRecord[]>;
    insert(record: Omit<LicenseRecord, 'id' | 'created_at' | 'updated_at'>): Promise<LicenseRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByReference(reference: string): Promise<boolean>;
    private mapRow;
}
