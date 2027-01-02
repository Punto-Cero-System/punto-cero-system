// Local backpressure only. A slot is never a grant and is acquired before
// resolving identity, so queued requests must still pass all freshness checks.
export class ExecutionCapacity {
  private active = 0
  private readonly waiting = new Set<() => void>()
  constructor(private readonly limit: number, private readonly waitMs: number) {}

  async acquire(): Promise<boolean> {
    if (this.active < this.limit) {
      this.active++
      return true
    }
    if (this.waiting.size >= this.limit) return false
    return new Promise(resolve => {
      const take = () => {
        clearTimeout(timer)
        this.waiting.delete(take)
        resolve(true)
      }
      const timer = setTimeout(() => {
        this.waiting.delete(take)
        resolve(false)
      }, this.waitMs)
      this.waiting.add(take)
    })
  }

  release() {
    const next = this.waiting.values().next()
    if (!next.done) next.value()
    else this.active--
  }
}

// Coalesce only concurrently running probes for the same composition. Never
// cache a completed readiness result or share one between compositions.
export class InFlightByKey<K extends object, V> {
  private readonly pending = new WeakMap<K, Promise<V>>()

  run(key: K, work: () => Promise<V>): Promise<V> {
    const existing = this.pending.get(key)
    if (existing) return existing
    const task = Promise.resolve().then(work).finally(() => {
      if (this.pending.get(key) === task) this.pending.delete(key)
    })
    this.pending.set(key, task)
    return task
  }
}
