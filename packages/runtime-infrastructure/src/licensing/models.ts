export type LicenseAssignment = {
    license_reference: string;
    organization_reference: string;
    workspace_reference: string;
    capability_reference?: string;
    status: "active" | "revoked";
    assigned_at: string;
    updated_at: string;
};

export type LicenseAssignmentInput = {
    license_reference: string;
    organization_reference: string;
    workspace_reference: string;
    capability_reference?: string;
};