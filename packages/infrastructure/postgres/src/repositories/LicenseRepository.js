"use strict";
// @fileoverview PostgreSQL repository for License entities.
Object.defineProperty(exports, "__esModule", { value: true });
exports.LicenseRepository = void 0;
const base_1 = require("./base");
class LicenseRepository extends base_1.BaseRepository {
    client;
    constructor(client) {
        super();
        this.client = client;
    }
    async findById(id) {
        const result = await this.client.query(`SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE id = $1`, [id]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByReference(reference) {
        const result = await this.client.query(`SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE license_reference = $1`, [reference]);
        return result.rows.length > 0 ? this.mapRow(result.rows[0]) : null;
    }
    async findByOrganization(organizationReference) {
        const result = await this.client.query(`SELECT id, license_reference, organization_reference, status, capability_references,
              limits, valid_from, valid_until, created_at, updated_at
       FROM licenses WHERE organization_reference = $1 ORDER BY created_at`, [organizationReference]);
        return result.rows.map((row) => this.mapRow(row));
    }
    async insert(record) {
        const result = await this.client.query(`INSERT INTO licenses (license_reference, organization_reference, status, capability_references,
                limits, valid_from, valid_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, license_reference, organization_reference, status, capability_references,
                 limits, valid_from, valid_until, created_at, updated_at`, [
            record.license_reference,
            record.organization_reference,
            record.status,
            record.capability_references,
            record.limits,
            record.valid_from,
            record.valid_until,
        ]);
        return this.mapRow(result.rows[0]);
    }
    async updateStatus(id, status) {
        await this.client.query(`UPDATE licenses SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    async exists(id) {
        const result = await this.client.query(`SELECT 1 FROM licenses WHERE id = $1`, [id]);
        return result.rows.length > 0;
    }
    async existsByReference(reference) {
        const result = await this.client.query(`SELECT 1 FROM licenses WHERE license_reference = $1`, [reference]);
        return result.rows.length > 0;
    }
    mapRow(row) {
        return {
            id: row.id,
            license_reference: row.license_reference,
            organization_reference: row.organization_reference,
            status: row.status,
            capability_references: row.capability_references ?? [],
            limits: row.limits ?? {},
            valid_from: row.valid_from,
            valid_until: row.valid_until,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
    }
}
exports.LicenseRepository = LicenseRepository;
