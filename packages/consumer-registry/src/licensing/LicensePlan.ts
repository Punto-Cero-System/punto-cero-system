// @fileoverview Punto Cero System - License Plan
// Neutral license plan model for System licensing foundation.
// No vertical-specific logic.

import type { LicenseStatusType } from './LicenseStatus';

export interface LicensePlan {
  /** Unique license plan identifier */
  planId: string;
  /** Consumer this license is assigned to */
  consumerId: string;
  /** Human-readable plan name */
  name: string;
  /** Current license status */
  status: LicenseStatusType;
  /** Capabilities enabled by this license */
  enabledCapabilities: string[];
  /** Consumption limits (e.g., maxWorkspaces, maxUsers, quota) */
  limits: Record<string, number>;
  /** ISO timestamp when license was created */
  createdAt: string;
  /** ISO timestamp when license was last updated */
  updatedAt: string;
}
