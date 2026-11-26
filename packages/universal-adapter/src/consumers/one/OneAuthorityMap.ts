/**
 * @fileoverview One Authority Map (BLOQUE 86-90).
 * Defines authority boundaries for One integration. Neutral.
 */

export const OneAuthorityMap = {
  identity: "System",
  context: "System Context Engine",
  capability: "System Runtime",
  businessData: "One Repository",
} as const;

export function isAllowedAuthorityAction(action: string): boolean {
  // One cannot create parallel identity/context or execute capabilities outside Runtime.
  const forbidden = ["create_parallel_identity", "create_parallel_context", "execute_capability_outside_runtime"];
  return !forbidden.includes(action);
}