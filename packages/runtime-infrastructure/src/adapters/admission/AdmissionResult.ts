export type AdmissionResult =
  | { status: 'admitted' }
  | { status: 'rejected' | 'unavailable'; reason: string }
