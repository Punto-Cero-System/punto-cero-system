// @fileoverview Punto Cero System - Certification Engine
// Neutral engine that evaluates consumers against Core contracts only.

import type { ConsumerUniversal } from '../models/ConsumerUniversal';
import type { CertificationCheck, CertificationResult, CertificationStatus } from '../models/CertificationStatus';
import type { ConsumerStatus } from '../models/ConsumerStatus';

export class CertificationEngine {
  evaluate(
    consumer: ConsumerUniversal,
    checks: CertificationCheck[],
    now: string = new Date().toISOString()
  ): CertificationResult {
    const total = checks.length;
    const passedCount = checks.filter((check) => check.passed).length;
    const blockers = checks.filter((check) => !check.passed).map((check) => check.name);

    let status: ConsumerStatus;
    if (checks.some((check) => !check.passed && check.name.toLowerCase() === 'blocked')) {
      status = 'BLOCKED';
    } else if (total > 0 && passedCount === total) {
      status = 'CERTIFIED';
    } else if (passedCount > 0) {
      status = 'TESTING';
    } else {
      status = 'DEVELOPMENT';
    }

    const result: CertificationResult = {
      consumerId: consumer.consumerId,
      status,
      checks,
      passed: passedCount,
      total,
      blockers,
      lastValidation: now,
    };

    return result;
  }

  toStatus(result: CertificationResult): CertificationStatus {
    return {
      consumerId: result.consumerId,
      status: result.status,
      checks: result.checks,
      lastValidation: result.lastValidation,
    };
  }

  canPromoteToProduction(result: CertificationResult): boolean {
    return result.status === 'CERTIFIED' && result.blockers.length === 0;
  }
}
