import type {
  RuntimeApplicationOperation,
  RuntimeApplicationResult,
} from '../di/RuntimeApplicationDependencies'
import type { RuntimeApplicationPort } from './RuntimeApplicationPort'
import type { RuntimeInitialContext } from './RuntimeContextAdmissionPort'
import type { ConsumerIntegrationMetadata } from 'punto-cero-runtime-contracts'

export type ConsumerInitialContext = RuntimeInitialContext

export interface ConsumerIntegrationRequest<
  TOperation = RuntimeApplicationOperation,
  TContext extends ConsumerInitialContext = ConsumerInitialContext,
> {
  requestId: string
  consumerId: string
  principalReference: string
  credentialReference: string
  identityReference?: string
  contextReference?: string
  integrationMetadata: ConsumerIntegrationMetadata
  initialContext: TContext
  operation: TOperation
}

export interface ConsumerIntegrationResponse<
  TResponse = RuntimeApplicationResult<unknown, {
    identity: unknown
    organization: unknown
    workspace: unknown
    license: unknown
  }>,
  TContext extends ConsumerInitialContext = ConsumerInitialContext,
> {
  requestId: string
  consumerId: string
  initialContext: TContext
  response: TResponse
}

export interface ConsumerRuntimeEntryPort<
  TWorkspaceContext,
  TSystemContext extends {
    identity: unknown
    organization: unknown
    workspace: unknown
    license: unknown
  },
  TCapabilityContext = unknown,
  TInitialContext extends ConsumerInitialContext = ConsumerInitialContext,
> extends RuntimeApplicationPort<
  ConsumerIntegrationRequest<RuntimeApplicationOperation, TInitialContext>,
  ConsumerIntegrationResponse<
    RuntimeApplicationResult<TWorkspaceContext, TSystemContext, TCapabilityContext>,
    TInitialContext
  >,
  TWorkspaceContext,
  TSystemContext,
  TCapabilityContext
> {
  initialize(): void
  shutdown(): void
}

type OperationRequest<TKind extends RuntimeApplicationOperation['kind']> =
  Extract<RuntimeApplicationOperation, { kind: TKind }>['request']

export type ConsumerRuntimeEntryResponseData<
  TWorkspaceContext,
  TSystemContext extends {
    identity: unknown
    organization: unknown
    workspace: unknown
    license: unknown
  },
  TCapabilityContext = unknown,
> = RuntimeApplicationResult<
  TWorkspaceContext,
  TSystemContext,
  TCapabilityContext
> extends infer TResult
  ? TResult extends { data: infer TData } ? TData : never
  : never

export type ConsumerRuntimeContextResolutionRequest = OperationRequest<'consumer-context'>
export type ConsumerRuntimeWorkspaceResolutionRequest = OperationRequest<'workspace-context'>
export type ConsumerRuntimeLicenseResolutionRequest = OperationRequest<'license-context'>
export type ConsumerRuntimeCapabilityResolutionRequest = OperationRequest<'capabilities'>
