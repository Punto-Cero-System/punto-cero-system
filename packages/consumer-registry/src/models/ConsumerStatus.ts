// @fileoverview Punto Cero System - Consumer Status (lifecycle)
// Neutral lifecycle states for consumers. No vertical-specific logic.

export type ConsumerStatus =
  | 'DEVELOPMENT'
  | 'TESTING'
  | 'CERTIFIED'
  | 'PRODUCTION'
  | 'BLOCKED';
