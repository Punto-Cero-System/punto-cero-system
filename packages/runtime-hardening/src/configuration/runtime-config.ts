export interface RuntimeConfig {
  environment: string
  version: string
  features?: Record<string, boolean>
}