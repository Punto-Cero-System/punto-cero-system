/**
 * Runtime Infrastructure Services Layer
 *
 * This module exports all Service layer implementations for the runtime infrastructure.
 * Services orchestrate Repositories and depend on RuntimeStorage indirectly through repositories.
 *
 * Exported Services:
 * - WorkspaceService - Workspace persistence and querying operations
 * - LicensingService - License assignment persistence and querying operations
 */
export { WorkspaceService } from './workspace-service';
export { LicensingService } from './licensing-service';

// Export implementations
export { WorkspaceServiceImpl } from './workspace-service';
export { LicensingServiceImpl } from './licensing-service';

// Export factory functions
export { createWorkspaceService } from './workspace-service';
export { createLicensingService } from './licensing-service';