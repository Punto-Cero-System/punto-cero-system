// @fileoverview Punto Cero System - License Status
// Neutral license status type for System licensing foundation.
// No vertical-specific logic.

export type LicenseStatusType = 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'SUSPENDED';

export const LICENSE_STATUS: Record<LicenseStatusType, LicenseStatusType> = {
  ACTIVE: 'ACTIVE',
  TRIAL: 'TRIAL',
  EXPIRED: 'EXPIRED',
  SUSPENDED: 'SUSPENDED',
};
