"use strict";
// @fileoverview PostgreSQL repository for Workspace entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkspaceRepository = void 0;
const base_1 = require("./base");
class WorkspaceRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByReference(reference) {
        const result = await this.client.query(`SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE workspace_reference = $1`, [reference]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByOrganization(organizationReference) {
        const result = await this.client.query(`SELECT id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at
       FROM workspaces WHERE organization_reference = $1 ORDER BY created_at`, [organizationReference]);
        return result.rows.map((row) => this.mapRow(row));
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO workspaces (workspace_reference, organization_reference, name, status, vertical)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, workspace_reference, organization_reference, name, status, vertical, created_at, updated_at`, [record.workspace_reference, record.organization_reference, record.name, record.status, record.vertical]);
        return this.mapRow(result.rows[0]);
    }
    async updateStatus(id, status) {
        await this.client.query(`UPDATE workspaces SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM workspaces WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    async existsByReference(reference) {
        const result = await this.client.query(`SELECT 1 FROM workspaces WHERE workspace_reference = $1`, [reference]);
        return result.rows.length > 0;
    }
    mapRow(row) {
        return {
            id: row.id,
            workspace_reference: row.workspace_reference,
            organization_reference: row.organization_reference,
            name: row.name,
            status: row.status,
            vertical: row.vertical,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
    }
}
exports.WorkspaceRepository = WorkspaceRepository;
