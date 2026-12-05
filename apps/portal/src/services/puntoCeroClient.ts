import { PuntoCeroClient } from 'punto-cero-sdk'
import type { ContextClient, PuntoCeroClientConfig } from 'punto-cero-sdk'

type SystemContextShape = Record<'identity' | 'organization' | 'workspace' | 'license', unknown>
type PortalSystemContextRequest = Parameters<ContextClient<unknown, SystemContextShape>['getSystemContext']>[0]

let loadSystemContext:
  | ((request: PortalSystemContextRequest) => Promise<SystemContextShape | undefined>)
  | undefined

export function configurePuntoCeroClient<
  TWorkspaceContext,
  TSystemContext extends SystemContextShape,
  TCapabilityContext = unknown,
>(
  adapter: PuntoCeroClientConfig<TWorkspaceContext, TSystemContext, TCapabilityContext>['runtimeAdapter'],
): void {
  const client = new PuntoCeroClient<TWorkspaceContext, TSystemContext, TCapabilityContext>({
    runtimeAdapter: adapter,
  })

  loadSystemContext = (request) => client.context.getSystemContext(request)
}

export function getSystemContext(
  request: PortalSystemContextRequest,
): Promise<SystemContextShape | undefined> {
  return loadSystemContext?.(request) ?? Promise.resolve(undefined)
}
