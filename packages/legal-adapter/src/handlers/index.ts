/** Legal Handlers - Punto Cero System
 * Manejadores legal Core <-> Adapter.
 * Lógica específica del dominio legal, solo operaciones de infraestructura.
 */

export const LegalOrderHandler = (orderId: string, action: string): string => {
  return `legal-order-${action.toLowerCase()}-${orderId}`
}

export const LegalCaseHandler = (caseId: string, action: string): string => {
  return `legal-case-${action.toLowerCase()}-${caseId}`
}

export const LegalClientHandler = (clientId: string, action: string): string => {
  return `legal-client-${action.toLowerCase()}-${clientId}`
}

export const LegalDocumentHandler = (documentId: string, action: string): string => {
  return `legal-document-${action.toLowerCase()}-${documentId}`
}