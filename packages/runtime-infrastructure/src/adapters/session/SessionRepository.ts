export interface SessionRecord {
  readonly sessionReference: string
  readonly principalReference: string
}

export interface SessionRepository {
  findByReference(sessionReference: string): Promise<SessionRecord | null>
}
