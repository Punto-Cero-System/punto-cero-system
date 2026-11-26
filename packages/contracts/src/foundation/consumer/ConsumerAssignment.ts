export type ConsumerAssignmentStatus = 'active' | 'inactive' | 'revoked';

export interface ConsumerAssignment {
  assignment_reference: string;
  workspace_reference: string;
  consumer_reference: string;
  status: ConsumerAssignmentStatus;
  valid_from?: string;
  valid_until?: string;
}

export interface ConsumerAssignmentResolver {
  resolveAssignment(
    workspace_reference: string,
    consumer_reference: string,
  ): Promise<ConsumerAssignment | null>;
}