/**
 * Runtime Application Layer
 *
 * This layer consumes Runtime Infrastructure Services to provide
 * application-level use cases. Depends on Services, not on RuntimeStorage
 * or Repositories directly.
 *
 * Exported Use Cases:
 * - WorkspaceApplication / WorkspaceApplicationImpl
 * - LicensingApplication / LicensingApplicationImpl
 * - RuntimeContext
 */
export { WorkspaceApplication } from './workspace/workspace-application';
export { WorkspaceApplicationImpl } from './workspace/workspace-application';

export { LicensingApplication } from './licensing/licensing-application';
export { LicensingApplicationImpl } from './licensing/licensing-application';

export { RuntimeContext } from './runtime/runtime-context';