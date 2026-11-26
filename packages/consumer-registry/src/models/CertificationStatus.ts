// @fileoverview Punto Cero System - Certification Status
// Neutral certification structures for consumers. No vertical-specific logic.

import type { ConsumerStatus } from './ConsumerStatus';

export interface CertificationCheck {
  name: string;
  passed: boolean;
  details?: string;
}

export interface CertificationStatus {
  consumerId: string;
  status: ConsumerStatus;
  checks: CertificationCheck[];
  lastValidation: string; // ISO timestamp
}

export interface CertificationResult extends CertificationStatus {
  passed: number;
  total: number;
  blockers: string[];
}
