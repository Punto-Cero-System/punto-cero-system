/**
 * Runtime API Layer
 *
 * This layer exposes the Runtime Application Layer capabilities via
 * controller interfaces and route definitions. It knows only the
 * Application Layer, not Storage or Repositories directly.
 *
 * Exported:
 * - WorkspaceController
 * - LicensingController
 * - RuntimeRouter
 */
export { WorkspaceController } from './controllers/workspace-controller';
export { LicensingController } from './controllers/licensing-controller';
export { RuntimeRouter } from './runtime/runtime-router';
export { workspaceRoutes } from './routes/workspace-routes';
export { licensingRoutes } from './routes/licensing-routes';