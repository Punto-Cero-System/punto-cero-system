/**
 * Entry point for public landing page onboarding requests.
 * Connects landing page requests to the System Onboarding Layer.
 * 
 * Receives onboarding requests from the public frontend/api
 * and delegates to SystemOnboardingService for processing.
 */

import { SystemOnboardingService } from "../onboarding-service";
import { OnboardingInput, OnboardingOutput } from "../types/onboarding";

/**
 * Handles onboarding requests from the public landing page.
 * 
 * Expected input format:
 * {
 *   user_reference: string,
 *   consumer_type: "One" | "legal" | "medical" | "business",
 *   organization_reference: string,
 *   requested_workspace: string,
 *   capabilities?: string[]
 * }
 * 
 * Returns OnboardingOutput with status and session context.
 */
export async function handleLandingOnboardingRequest(
  input: OnboardingInput
): Promise<OnboardingOutput> {
  const service = new SystemOnboardingService();
  return await service.onboard(input);
}

export { handleLandingOnboardingRequest };