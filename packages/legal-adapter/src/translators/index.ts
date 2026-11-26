/** Legal Translators - Punto Cero System
 * Traductor Core <-> Legal.
 * Traducciones base usando tipos de runtime-contracts sin implementar lógica jurídica.
 */

export const translateCoreToLegalRequest = (coreRequest: any): LegalRequest => {
  return {
    request_id: coreRequest.request_id,
    consumer_id: coreRequest.consumer_id,
    consumer_type: 'legal',
    capability_reference: coreRequest.capability_reference,
    action: coreRequest.action as 'case-management' | 'document-review' | 'client-query' | 'workflow-execution',
    payload: coreRequest.payload,
    timestamp: coreRequest.timestamp
  }
}

export const translateLegalToCoreRequest = (legalRequest: LegalRequest): any => {
  return {
    request_id: legalRequest.request_id,
    consumer_id: legalRequest.consumer_id,
    consumer_type: 'legal',
    capability_reference: legalRequest.capability_reference,
    action: legalRequest.action,
    payload: legalRequest.payload,
    timestamp: legalRequest.timestamp
  }
}

export const translateCoreToLegalResponse = (coreResponse: any): LegalResponse => {
  return {
    execution_id: coreResponse.execution_id,
    success: coreResponse.success,
    execution_state: coreResponse.execution_state,
    identity: coreResponse.identity,
    context: coreResponse.context,
    authorization: coreResponse.authorization,
    capability: coreResponse.capability,
    audit: coreResponse.audit,
    error: coreResponse.error
  }
}

export const translateLegalToCoreResponse = (legalResponse: LegalResponse): any => {
  return {
    execution_id: legalResponse.execution_id,
    success: legalResponse.success,
    execution_state: legalResponse.execution_state,
    identity: legalResponse.identity,
    context: legalResponse.context,
    authorization: legalResponse.authorization,
    capability: legalResponse.capability,
    audit: legalResponse.audit,
    error: legalResponse.error
  }
}