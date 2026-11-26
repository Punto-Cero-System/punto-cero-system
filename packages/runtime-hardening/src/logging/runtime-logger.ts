export interface RuntimeLogger {

  info(event: string, metadata?: unknown): void

  warn(event: string, metadata?: unknown): void

  error(event: string, metadata?: unknown): void
}

export class MemoryRuntimeLogger implements RuntimeLogger {

  private logs: Array<{ event: string; metadata: unknown; timestamp: string }> = []

  info(event: string, metadata?: unknown): void {
    this.logs.push({ event, metadata, timestamp: new Date().toISOString() })
  }

  warn(event: string, metadata?: unknown): void {
    this.logs.push({ event, metadata, timestamp: new Date().toISOString() })
  }

  error(event: string, metadata?: unknown): void {
    this.logs.push({ event, metadata, timestamp: new Date().toISOString() })
  }

  getLogs(): Array<{ event: string; metadata: unknown; timestamp: string }> {
    return this.logs
  }
}