import type {
  AuthorizationDecision,
  AuthorizationRequest,
} from 'punto-cero-runtime-contracts'

export interface AuthorizationService {
  evaluate(request: AuthorizationRequest): Promise<AuthorizationDecision>
}
