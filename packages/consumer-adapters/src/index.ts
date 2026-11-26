/**
 * Consumer Adapters Layer
 *
 * This layer provides adapters for L2 consumers (One, Legal, Medical, Business)
 * to integrate with the Runtime API Layer.
 *
 * Architecture:
 *   Consumer L2 → Consumer Adapter → Runtime API → Runtime Application → Runtime Infrastructure → Core L1
 *
 * Key principles:
 * - Adapters only consume Runtime API, they never access Storage or Repositories directly
 - Adapters are vertical-specific but share the same contract interface
 - Adapters are certified and tested against the Runtime API contract
 */
export { ConsumerAdapterContract } from '../runtime-contracts/consumers/consumer-adapter-contract';
export { ConsumerContext, RuntimeContext } from '../runtime-contracts/consumers/consumer-adapter-contract';

// Export adapter interfaces/metadata
export * from './one/one-adapter';
export * from './legal/legal-adapter';
export * from './medical/medical-adapter';
export * from './business/business-adapter';