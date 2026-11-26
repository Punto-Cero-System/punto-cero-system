/**
 * LandingApiHandler — Controlador mínimo para recibir requests externos de landing pages.
 * Conecta requests externos con el LandingConnector y UniversalEntry internos.
 * 
 * NOTA: Este es un handler conceptual para integración futura.
 * No implementa autenticación real, persistencia o frontend.
 */
export class LandingApiHandler {
  private landingConnector: LandingConnector;

  constructor(landingConnector: LandingConnector) {
    this.landingConnector = landingConnector;
  }

  /**
   * Recibir request externo de landing page y conectarlo con el conector interno.
   * 
   * @param externalRequest Request externo con landingRequest
   * @returns Resultado del procesamiento través LandingConnector
   */
  async handleExternalRequest(externalRequest: { landingRequest: LandingRequest }): Promise<any> {
    const { landingRequest } = externalRequest;
    
    // Validar que landingRequest venge con datos mínimos
    if (!landingRequest.landingType) {
      throw new Error('landingType es requerido en el request externo');
    }
    
    // Conectar con el conector interno
    return this.landingConnector.connect(landingRequest);
  }
}