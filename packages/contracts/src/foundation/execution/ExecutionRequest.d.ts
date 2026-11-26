export interface ExecutionRequest {
    request_id: string;
    identity_reference: string;
    organization_reference: string;
    workspace_reference: string;
    consumer_reference: string;
    capability_reference: string;
    action: string;
    payload: Readonly<Record<string, unknown>>;
    timestamp: string;
}
