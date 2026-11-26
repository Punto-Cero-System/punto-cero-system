/**
 * @fileoverview Punto Cero System - Context Engine Foundation
 *
 * Universal context management providing:
 * - Context identity resolution
 * - Organization context
 * - Workspace context
 * - License context
 *
 * Principles:
 * - No authentication implementation
 * - No user management
 * - No vertical integration (Legal/Medical/Business)
 * - Dependency only on punto-cero-contracts
 */

export * from './models';
export * from './resolver';
export * from './governance';