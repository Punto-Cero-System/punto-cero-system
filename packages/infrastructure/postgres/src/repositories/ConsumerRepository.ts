// @fileoverview PostgreSQL repository for Consumer entities.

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

export class ConsumerRepository extends BaseRepository implements ConsumerRepositoryAdapter {
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    super();
    this.client = client;
  }

  async findById(id: string): Promise<ConsumerRecord | null> {
    const result = await this.client.query(
      `SELECT id, consumer_id, consumer_type, consumer_name, version, status,
              capabilities, registered_at, updated_at
       FROM consumers WHERE id = $1`,
      [id]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async findByConsumerId(consumerId: string): Promise<ConsumerRecord | null> {
    const result = await this.client.query(
      `SELECT id, consumer_id, consumer_type, consumer_name, version, status,
              capabilities, registered_at, updated_at
       FROM consumers WHERE consumer_id = $1`,
      [consumerId]
    );
    return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
  }

  async insert(record: Omit<ConsumerRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ConsumerRecord> {
    const result = await this.client.query(
      `INSERT INTO consumers (consumer_id, consumer_type, consumer_name, version, status,
                capabilities, registered_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, consumer_id, consumer_type, consumer_name, version, status,
                 capabilities, registered_at, updated_at`,
      [
        record.consumer_id,
        record.consumer_type,
        record.consumer_name,
        record.version,
        record.status,
        record.capabilities,
        record.registered_at,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.client.query(`UPDATE consumers SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
  }

  async exists(id: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM consumers WHERE id = $1`, [id]);
    return result.rows.length > 0;
  }

  async existsByConsumerId(consumerId: string): Promise<boolean> {
    const result = await this.client.query(`SELECT 1 FROM consumers WHERE consumer_id = $1`, [consumerId]);
    return result.rows.length > 0;
  }

  private mapRow(row: any): ConsumerRecord {
    return {
      id: row.id,
      consumer_id: row.consumer_id,
      consumer_type: row.consumer_type,
      consumer_name: row.consumer_name,
      version: row.version,
      status: row.status,
      capabilities: row.capabilities ?? [],
      registered_at: row.registered_at,
      updated_at: row.updated_at,
    };
  }
}
