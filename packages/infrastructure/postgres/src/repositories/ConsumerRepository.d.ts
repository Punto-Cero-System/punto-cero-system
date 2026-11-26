import { PoolClient } from 'pg';
import { BaseRepository } from './base';
export interface ConsumerRecord {
    id: string;
    consumer_id: string;
    consumer_type: string;
    consumer_name: string;
    version: string;
    status: string;
    capabilities: string[];
    registered_at: Date;
    updated_at: Date;
}
export interface ConsumerRepositoryAdapter {
    findById(id: string): Promise<ConsumerRecord | null>;
    findByConsumerId(consumerId: string): Promise<ConsumerRecord | null>;
    insert(record: Omit<ConsumerRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ConsumerRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByConsumerId(consumerId: string): Promise<boolean>;
}
export declare class ConsumerRepository extends BaseRepository implements ConsumerRepositoryAdapter {
    private readonly client;
    constructor(client: PoolClient);
    findById(id: string): Promise<ConsumerRecord | null>;
    findByConsumerId(consumerId: string): Promise<ConsumerRecord | null>;
    insert(record: Omit<ConsumerRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ConsumerRecord>;
    updateStatus(id: string, status: string): Promise<void>;
    exists(id: string): Promise<boolean>;
    existsByConsumerId(consumerId: string): Promise<boolean>;
    private mapRow;
}
