"use strict";
// @fileoverview PostgreSQL repository for Grant entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.GrantRepository = void 0;
const base_1 = require("./base");
class GrantRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, grant_id, consumer_reference, decision, policy_id, created_at
       FROM grants WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByGrantId(grantId) {
        const result = await this.client.query(`SELECT id, grant_id, consumer_reference, decision, policy_id, created_at
       FROM grants WHERE grant_id = $1`, [grantId]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO grants (grant_id, consumer_reference, decision, policy_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, grant_id, consumer_reference, decision, policy_id, created_at`, [record.grant_id, record.consumer_reference, record.decision, record.policy_id]);
        return this.mapRow(result.rows[0]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM grants WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    mapRow(row) {
        return {
            id: row.id,
            grant_id: row.grant_id,
            consumer_reference: row.consumer_reference,
            decision: row.decision,
            policy_id: row.policy_id,
            created_at: row.created_at,
        };
    }
}
exports.GrantRepository = GrantRepository;
