export interface CoreGrantRevocation {
  grant_id: string;
  reason_code: string;
  issued_at: string;
}

/** Core-authoritative process-local grant revocation registry. */
export class CoreGrantRevocationRegistry {
  private readonly revocations = new Map<string, CoreGrantRevocation>();

  register(grant_id: string, reason_code: string, issued_at = new Date().toISOString()): CoreGrantRevocation {
    if (!grant_id.trim() || !reason_code.trim()) {
      throw new Error('grant_id and reason_code are required');
    }
    if (Number.isNaN(Date.parse(issued_at))) throw new Error('issued_at must be an ISO timestamp');
    const existing = this.revocations.get(grant_id);
    if (existing) return existing;
    const record = { grant_id, reason_code, issued_at };
    this.revocations.set(grant_id, record);
    return record;
  }

  get(grant_id: string): CoreGrantRevocation | null {
    return this.revocations.get(grant_id) ?? null;
  }

  isRevoked(grant_id: string): boolean {
    return this.revocations.has(grant_id);
  }
}
