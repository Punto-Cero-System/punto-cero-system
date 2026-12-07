export interface IdentityRecord {
  readonly consumerId: string
  readonly consumerIdentityReference: string
  readonly globalIdentityReference: string
}

export interface IdentityRepository {
  findByReference(
    consumerId: string,
    consumerIdentityReference: string,
  ): Promise<IdentityRecord | null>
}
