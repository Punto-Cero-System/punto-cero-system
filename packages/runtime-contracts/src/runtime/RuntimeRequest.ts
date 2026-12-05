export interface RuntimeRequest<TPayload = unknown> {
  requestId: string
  consumerId?: string
  timestamp: string
  payload: TPayload
}
