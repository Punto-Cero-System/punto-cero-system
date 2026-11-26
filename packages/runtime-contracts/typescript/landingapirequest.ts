/**
 * LandingApiRequest — Contrato para transporte de requests externos al sistema.
 * Reutiliza contratos internos existentes.
 * Version: 1.0.0
 */
import { LandingRequest } from './landingrequest';
import { UserIdentity } from './useridentity';
import { SessionContext } from './sessioncontext';

export interface LandingApiRequest {
  requestId?: string;
  timestamp?: string;
  landingRequest: LandingRequest;
  userIdentity?: UserIdentity;
  sessionContext?: SessionContext;
}