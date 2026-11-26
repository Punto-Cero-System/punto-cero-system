import { ExecutionRequest } from '../models/ExecutionRequest';
import { ExecutionResult } from '../models/ExecutionResult';

/**
 * Legacy S23 entry point. It cannot make authorization decisions or return ALLOW.
 * Callers must migrate to CoreExecutionPipeline with resolved Core evidence.
 */
export class ExecutionOrchestrator {
  async coordinarEjecucion(request: ExecutionRequest): Promise<ExecutionResult> {
    return {
      executionId: request.executionId,
      status: 'REJECTED',
      decision: 'DENY',
      timestamp: new Date().toISOString(),
      reason: 'Legacy execution path is disabled; CoreExecutionPipeline is the only authorization authority',
    };
  }
}