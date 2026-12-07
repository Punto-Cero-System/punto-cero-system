import type { SessionRecord, SessionRepository } from './SessionRepository'

export class MemorySessionRepository implements SessionRepository {
  private readonly records: readonly SessionRecord[]

  constructor(records: readonly SessionRecord[] = []) {
    this.records = records.map(({ sessionReference, principalReference }) => ({
      sessionReference,
      principalReference,
    }))
  }

  async findByReference(sessionReference: string): Promise<SessionRecord | null> {
    const matches = this.records.filter((record) => record.sessionReference === sessionReference)
    return matches.length === 1 ? { ...matches[0] } : null
  }
}
