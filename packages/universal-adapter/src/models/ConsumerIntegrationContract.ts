import type {
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
  ConsumerIntegrationResponse,
} from 'punto-cero-runtime-application'

export type {
  ConsumerInitialContext,
  ConsumerIntegrationRequest,
  ConsumerIntegrationResponse,
} from 'punto-cero-runtime-application'

export interface UniversalConsumerAdapter<
  TOperation = unknown,
  TResponse = unknown,
  TContext extends ConsumerInitialContext = ConsumerInitialContext,
> {
  execute(
    request: ConsumerIntegrationRequest<TOperation, TContext>,
  ): Promise<ConsumerIntegrationResponse<TResponse, TContext>>
}
