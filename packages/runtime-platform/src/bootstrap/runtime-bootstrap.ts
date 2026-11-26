/**
 * RuntimePlatform - Injected dependency, never instantiated directly by Bootstrap
 */
export interface RuntimePlatform {
  /** Get the runtime storage abstraction */
  get storage(): any;

  /** Get the runtime builder */
  get builder(): any;

  /** Get the runtime factory */
  get factory(): any;

  /** Initialize the platform */
  initialize(): Promise<void>;

  /** Shutdown the platform */
  shutdown(): Promise<void>;
}

/**
 * RuntimeBootstrap - Interface for Runtime orchestration
 * Responsibility: initialize and orchestrate all certified Runtime Platform components
 * Never knows about: PostgreSQL, Redis, RuntimeStorage, WorkspaceRepository, Controllers, Consumers
 */
export interface RuntimeBootstrap {
  /** Initialize all platform components in sequence */
  initialize(): Promise<void>;

  /** Start the runtime platform */
  start(): Promise<void>;

  /** Stop the runtime platform */
  stop(): Promise<void>;

  /** Check runtime health based only on internal state */
  health(): Promise<boolean>;
}

/**
 * RuntimeBootstrapImpl - Implementation that orchestrates RuntimePlatform components
 * Receives ONLY RuntimePlatform via dependency injection
 * Never knows about: PostgreSQL, Redis, RuntimeStorage, WorkspaceRepository, Controllers, Consumers
 */
export class RuntimeBootstrapImpl implements RuntimeBootstrap {
  private state: 'STOPPED' | 'INITIALIZING' | 'RUNNING' | 'FAILED' = 'STOPPED';
  private platform: RuntimePlatform;

  /**
   * Constructor receives ONLY RuntimePlatform
   * No other dependencies are accepted
   */
  constructor(platform: RuntimePlatform) {
    this.platform = platform;
  }

  /** Initialize all platform components in sequence */
  async initialize(): Promise<void> {
    this.state = 'INITIALIZING';
    // Delegate to platform initialization - NO business logic
    await this.platform.initialize();
    this.state = 'RUNNING';
  }

  /** Start the runtime platform */
  async start(): Promise<void> {
    // Only transition state - NO real connections
    if (this.state === 'STOPPED') {
      this.state = 'RUNNING';
    }
  }

  /** Stop the runtime platform */
  async stop(): Promise<void> {
    if (this.state === 'RUNNING' || this.state === 'INITIALIZING') {
      this.state = 'STOPPED';
    }
  }

  /** Check runtime health based ONLY on internal state */
  async health(): Promise<boolean> {
    // Respond only according to internal state - NO database queries, NO HTTP, NO Redis
    return this.state === 'RUNNING';
  }
}