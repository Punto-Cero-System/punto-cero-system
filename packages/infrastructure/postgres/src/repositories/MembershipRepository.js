"use strict";
// @fileoverview PostgreSQL repository for Membership entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.MembershipRepository = void 0;
const base_1 = require("./base");
class MembershipRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByReference(reference) {
        const result = await this.client.query(`SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships WHERE membership_reference = $1`, [reference]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByIdentityAndOrganization(identityReference, organizationReference) {
        const result = await this.client.query(`SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships
       WHERE identity_reference = $1 AND organization_reference = $2
       ORDER BY created_at`, [identityReference, organizationReference]);
        return result.rows.map((row) => this.mapRow(row));
    }
    async findByIdentityAndWorkspace(identityReference, workspaceReference) {
        const result = await this.client.query(`SELECT id, membership_reference, identity_reference, organization_reference, workspace_reference,
              scope, role_references, status, valid_from, valid_until, created_at, updated_at
       FROM memberships
       WHERE identity_reference = $1 AND workspace_reference = $2
       ORDER BY created_at`, [identityReference, workspaceReference]);
        return result.rows.map((row) => this.mapRow(row));
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO memberships (membership_reference, identity_reference, organization_reference,
                workspace_reference, scope, role_references, status, valid_from, valid_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, membership_reference, identity_reference, organization_reference, workspace_reference,
                 scope, role_references, status, valid_from, valid_until, created_at, updated_at`, [
            record.membership_reference,
            record.identity_reference,
            record.organization_reference,
            record.workspace_reference,
            record.scope,
            record.role_references,
            record.status,
            record.valid_from,
            record.valid_until,
        ]);
        return this.mapRow(result.rows[0]);
    }
    async updateStatus(id, status) {
        await this.client.query(`UPDATE memberships SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM memberships WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    async existsByReference(reference) {
        const result = await this.client.query(`SELECT 1 FROM memberships WHERE membership_reference = $1`, [reference]);
        return result.rows.length > 0;
    }
    mapRow(row) {
        return {
            id: row.id,
            membership_reference: row.membership_reference,
            identity_reference: row.identity_reference,
            organization_reference: row.organization_reference,
            workspace_reference: row.workspace_reference,
            scope: row.scope,
            role_references: row.role_references ?? [],
            status: row.status,
            valid_from: row.valid_from,
            valid_until: row.valid_until,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
    }
}
exports.MembershipRepository = MembershipRepository;
