/** Legal Events - Punto Cero System
 * Eventos legal Core <-> Adapter.
 * Reutiliza la estructura de events del framework.
 */

export const publishCaseEvent = (caseId: string, eventType: string): string => {
  return `legal-case-${eventType.toLowerCase()}-${caseId}`
}

export const publishClientEvent = (clientId: string, eventType: string): string => {
  return `legal-client-${eventType.toLowerCase()}-${clientId}`
}

export const publishDocumentEvent = (documentId: string, eventType: string): string => {
  return `legal-document-${eventType.toLowerCase()}-${documentId}`
}

export const publishLegalEvent = (eventType: string): string => {
  return `legal-${eventType.toLowerCase()}`
}

export const publishLegalEventType = (): string => {
  return 'legal'
}