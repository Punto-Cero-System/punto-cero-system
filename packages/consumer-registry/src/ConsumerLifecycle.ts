// ConsumerLifecycle - lifecycle estandarizado de consumer para Consumer Integration Framework
// Parte del Consumer Integration Framework - FASE 9
// Horizontal (no vertical logic): Legal, Medical, Business, One

export type ConsumerLifecyclePhase = 'initialized' | 'registering' | 'registered' | 'enabling' | 'enabled' | 'versioning' | 'disabling' | 'disabled' | 'revoking' | 'revoked';

export interface ConsumerLifecycle { 
  /** Fase actual del consumer */
  currentPhase: ConsumerLifecyclePhase;
  /** Fase anterior */
  previousPhase?: ConsumerLifecyclePhase;
  /** Fecha de inicio de la fase actual */
  phaseStartedAt: string;
  /** Fecha de transición a la fase anterior */
  previousPhaseTransitionAt?: string;
  /** Metadatos de la transición */
  transitionMetadata?: Record<string, unknown>;
  /** Motivo de la transición */
  transitionReason?: string;
  /** Si la transición fue exitosa */
  success: boolean;
  /** Error si la transición falló */
  error?: string;
}