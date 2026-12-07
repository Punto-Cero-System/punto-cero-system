export type RuntimeAuthorityResult<TResolution> =
  | {
      status: 'resolved'
      resolution: TResolution
    }
  | {
      status: 'unavailable'
      reason: 'authority-unavailable'
    }
