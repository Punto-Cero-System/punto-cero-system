"use strict";
// @fileoverview PostgreSQL repository for Organization entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrganizationRepository = void 0;
const base_1 = require("./base");
class OrganizationRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByReference(reference) {
        const result = await this.client.query(`SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE organization_reference = $1`, [reference]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByOwner(ownerReference) {
        const result = await this.client.query(`SELECT id, organization_reference, name, status, owner_reference, created_at, updated_at
       FROM organizations WHERE owner_reference = $1 ORDER BY created_at`, [ownerReference]);
        return result.rows.map((row) => this.mapRow(row));
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO organizations (organization_reference, name, status, owner_reference)
       VALUES ($1, $2, $3, $4)
       RETURNING id, organization_reference, name, status, owner_reference, created_at, updated_at`, [record.organization_reference, record.name, record.status, record.owner_reference]);
        return this.mapRow(result.rows[0]);
    }
    async updateStatus(id, status) {
        await this.client.query(`UPDATE organizations SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM organizations WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    async existsByReference(reference) {
        const result = await this.client.query(`SELECT 1 FROM organizations WHERE organization_reference = $1`, [reference]);
        return result.rows.length > 0;
    }
    mapRow(row) {
        return {
            id: row.id,
            organization_reference: row.organization_reference,
            name: row.name,
            status: row.status,
            owner_reference: row.owner_reference,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
    }
}
exports.OrganizationRepository = OrganizationRepository;
