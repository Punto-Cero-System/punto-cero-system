// AdapterTransformer - puerto neutral para Universal Adapter Foundation
// FASE 11 - Universal Adapter Foundation
// Horizontal (no vertical logic): Legal, Medical, Business, One

export interface AdapterTransformer { 
  /** Transformar entrada externa a ExecutionRequest interno */
  transform(input: any): any;
  /** Validar que la entrada tiene la estructura mínima */
  validate(input: any): { valid: boolean; errors: string[] };
  /** Normalizar datos a formato interno estandarizado */
  normalize(input: any): any;
}