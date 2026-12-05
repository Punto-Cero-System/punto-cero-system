export interface ContextEnvelope<TSystemContext, TCapabilityContext = unknown> {
  systemContext: TSystemContext
  capabilityContext?: TCapabilityContext
}
