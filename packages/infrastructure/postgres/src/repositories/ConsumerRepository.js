"use strict";
// @fileoverview PostgreSQL repository for Consumer entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsumerRepository = void 0;
const base_1 = require("./base");
class ConsumerRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, consumer_id, consumer_type, consumer_name, version, status,
              capabilities, registered_at, updated_at
       FROM consumers WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByConsumerId(consumerId) {
        const result = await this.client.query(`SELECT id, consumer_id, consumer_type, consumer_name, version, status,
              capabilities, registered_at, updated_at
       FROM consumers WHERE consumer_id = $1`, [consumerId]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO consumers (consumer_id, consumer_type, consumer_name, version, status,
                capabilities, registered_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, consumer_id, consumer_type, consumer_name, version, status,
                 capabilities, registered_at, updated_at`, [
            record.consumer_id,
            record.consumer_type,
            record.consumer_name,
            record.version,
            record.status,
            record.capabilities,
            record.registered_at,
        ]);
        return this.mapRow(result.rows[0]);
    }
    async updateStatus(id, status) {
        await this.client.query(`UPDATE consumers SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM consumers WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    async existsByConsumerId(consumerId) {
        const result = await this.client.query(`SELECT 1 FROM consumers WHERE consumer_id = $1`, [consumerId]);
        return result.rows.length > 0;
    }
    mapRow(row) {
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
exports.ConsumerRepository = ConsumerRepository;
