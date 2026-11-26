import type {
  ConsumerAssignment,
  ConsumerAssignmentResolver,
} from '../../../contracts/src';

/** Explicit workspace-to-consumer assignments; no assignment is implicit. */
export class ConfiguredWorkspaceConsumerAssignmentResolver
implements ConsumerAssignmentResolver {
  private readonly assignments: Map<string, ConsumerAssignment>;
  private readonly assignmentReferences = new Set<string>();

  constructor(records: readonly ConsumerAssignment[]) {
    this.assignments = new Map();
    for (const record of records) {
      const key = JSON.stringify([record.workspace_reference, record.consumer_reference]);
      if (
        !record.assignment_reference ||
        !record.workspace_reference ||
        !record.consumer_reference ||
        this.assignmentReferences.has(record.assignment_reference) ||
        this.assignments.has(key)
      ) {
        throw new Error('Consumer assignment is incomplete or duplicated');
      }
      this.assignmentReferences.add(record.assignment_reference);
      this.assignments.set(key, record);
    }
  }

  async resolveAssignment(
    workspace_reference: string,
    consumer_reference: string,
  ): Promise<ConsumerAssignment | null> {
    if (!workspace_reference || !consumer_reference) return null;
    const key = JSON.stringify([workspace_reference, consumer_reference]);
    const assignment = this.assignments.get(key);
    return assignment?.status === 'active' ? assignment : null;
  }
}