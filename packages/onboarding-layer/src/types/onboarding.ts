export interface OnboardingInput {
  user_reference: string;
  consumer_type: "One" | "legal" | "medical" | "business";
  organization_reference: string;
  requested_workspace: string;
  capabilities?: string[];
}

export interface OnboardingOutput {
  user_reference: string;
  workspace_reference: string;
  consumer_reference: string;
  license_reference: string;
  capabilities: string[];
  session_context: Context;
  status: "completed" | "pending" | "error";
  errors?: string[];
}

export interface Context {
  userId: string;
  organizationId: string;
  workspace: string;
  license: "open" | "pro" | "enterprise" | "custom";
}