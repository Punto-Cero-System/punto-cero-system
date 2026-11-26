/** 
 * RuntimeLifecycleStatus - Estado del ciclo de vida del Runtime 
 * Estados permitidos: CREATED, INITIALIZING, READY, RUNNING, STOPPING, STOPPED, FAILED 
 */
export type RuntimeLifecycleStatus = 
  | 'CREATED'
  | 'INITIALIZING'
  | 'READY'
  | 'RUNNING'
  | 'STOPPING'
  | 'STOPPED'
  | 'FAILED';

/** 
 * RuntimeLifecycleManager - Interface para administrar el ciclo de vida del Runtime 
 * Responsabilidad: únicamente gestionar transiciones de estado 
 * No contiene lógica de negocio.
 * No tiene acceso directo a Storage, PostgreSQL, Redis, Repositories, Consumers o Controllers.
 */
export interface RuntimeLifecycleManager {

  /** Inicializa el Runtime - transiciona de CREATED a INITIALIZING, luego a READY */
  initialize(): Promise<void>;

  /** Inicia el Runtime - transiciona de READY a RUNNING */
  start(): Promise<void>;

  /** Detiene el Runtime - transiciona de RUNNING a STOPPING, luego a STOPPED */
  stop(): Promise<void>;

  /** Reinicia el Runtime - transiciona de STOPPED a INITIALIZING -> READY -> RUNNING */
  restart(): Promise<void>;

  /** Retorna el estado actual y timestamp de la última transición */
  status(): {
    state: RuntimeLifecycleStatus;
    timestamp: Date;
  };
}

/** 
 * RuntimeLifecycleManagerImpl - Implementación que gestiona transiciones de estado 
 * Recibe ONLY RuntimeBootstrap via inyección de dependencias.
 * Opcionalmente recibe RuntimePlatform para delegación de operaciones.
 * Nunca tiene acceso directo a: RuntimeStorage, PostgreSQL, Redis, Repository, Consumer Adapter, API Controllers.
 */
import { RuntimeBootstrap } from '../bootstrap/runtime-bootstrap';
import { RuntimePlatform } from '../runtime-platform';

export class RuntimeLifecycleManagerImpl implements RuntimeLifecycleManager {

    private state: RuntimeLifecycleStatus = 'CREATED';
    private lastTransition: Date = new Date();
    private bootstrap: RuntimeBootstrap;
    private platform?: RuntimePlatform;

    /** 
     * Constructor recibe ONLY RuntimeBootstrap 
     * RuntimePlatform es opcional para delegación 
     */
    constructor(bootstrap: RuntimeBootstrap, platform?: RuntimePlatform) {
        this.bootstrap = bootstrap;
        this.platform = platform;
    }

    /** Inicializa el Runtime - transiciona de CREATED a INITIALIZING, luego a READY */
    async initialize(): Promise<void> {
        // Validar que no esté ya en un estado terminal
        if (this.state === 'FAILED' || this.state === 'STOPPED') {
            // Reinicio necesario
            this.state = 'INITIALIZING';
        } else if (this.state !== 'CREATED') {
            // Error: estado inesperado
            this.state = 'FAILED';
            return;
        }

        this.state = 'INITIALIZING';
        this.lastTransition = new Date();

        // Delegar a Bootstrap si está disponible
        if (this.bootstrap) {
            await this.bootstrap.initialize();
        } else if (this.platform) {
            // Delegación simple sin Bootstrap
            await this.platform.initialize();
        }

        this.state = 'READY';
    }

    /** Inicia el Runtime - transiciona de READY a RUNNING */
    async start(): Promise<void> {
        if (this.state !== 'READY') {
            this.state = 'FAILED';
            return;
        }

        this.state = 'RUNNING';
        this.lastTransition = new Date();

        // Delegar a Bootstrap si está disponible
        if (this.bootstrap) {
            await this.bootstrap.start();
        }
    }

    /** Detiene el Runtime - transiciona de RUNNING a STOPPING, luego a STOPPED */
    async stop(): Promise<void> {
        if (this.state !== 'RUNNING') {
            this.state = 'FAILED';
            return;
        }

        this.state = 'STOPPING';
        this.lastTransition = new Date();

        // Delegar a Bootstrap si está disponible
        if (this.bootstrap) {
            await this.bootstrap.stop();
        }

        this.state = 'STOPPED';
    }

    /** Reinicia el Runtime - transiciona de STOPPED a INITIALIZING -> READY -> RUNNING */
    async restart(): Promise<void> {
        if (this.state !== 'STOPPED') {
            this.state = 'FAILED';
            return;
        }

        this.state = 'INITIALIZING';
        this.lastTransition = new Date();

        // Primero inicializar
        if (this.bootstrap) {
            await this.bootstrap.initialize();
        } else if (this.platform) {
            await this.platform.initialize();
        }

        this.state = 'READY';
        // Luego iniciar
        this.state = 'RUNNING';
        this.lastTransition = new Date();
        if (this.bootstrap) {
            await this.bootstrap.start();
        }
    }

    /** Retorna el estado actual y timestamp de última transición */
    status(): {
        state: RuntimeLifecycleStatus;
        timestamp: Date;
    } {
        return {
            state: this.state,
            timestamp: this.lastTransition
        };
    }
}