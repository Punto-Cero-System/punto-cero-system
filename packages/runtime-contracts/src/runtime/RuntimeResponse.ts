export interface RuntimeResponse<TData = unknown> {
  success: boolean
  data: TData
  error?: string
  timestamp: string
}
