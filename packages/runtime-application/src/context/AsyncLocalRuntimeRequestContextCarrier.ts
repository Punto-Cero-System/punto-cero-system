import { AsyncLocalStorage } from 'node:async_hooks'
import type {
  RuntimeRequestContext,
  RuntimeRequestContextCarrier,
} from 'punto-cero-runtime-services'

export class AsyncLocalRuntimeRequestContextCarrier<
  TSystemContext,
  TCapabilityContext = unknown,
> implements RuntimeRequestContextCarrier<TSystemContext, TCapabilityContext> {
  private readonly storage = new AsyncLocalStorage<
    RuntimeRequestContext<TSystemContext, TCapabilityContext>
  >()

  run<TResult>(
    context: RuntimeRequestContext<TSystemContext, TCapabilityContext>,
    operation: () => TResult,
  ): TResult {
    return this.storage.run(context, operation)
  }

  getCurrent(): RuntimeRequestContext<TSystemContext, TCapabilityContext> | undefined {
    return this.storage.getStore()
  }
}
