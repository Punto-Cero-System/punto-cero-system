class LandingConnector {
  constructor(private universalEntry: UniversalEntry) {}

  async connect(request: LandingRequest) {
    // Validar landingType
    const tiposPermitidos: ('System' | 'One' | 'Legal' | 'Medical' | 'Business' | 'system-ai')[] = [
      'System', 'One', 'Legal', 'Medical', 'Business', 'system-ai'
    ]
    if (!tiposPermitidos.includes(request.landingType as any)) {
      throw new Error(`Tipo de landing no permitido: ${request.landingType}`)
    }
    return this.universalEntry.processRequest(request)
  }
}
