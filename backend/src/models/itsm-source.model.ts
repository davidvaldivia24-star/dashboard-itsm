// =============================================================================
// src/models/itsm-source.model.ts
// Define la estructura de un ITSM registrado en el panel
// =============================================================================

export type TipoApi = 'REST' | 'SOAP';

export interface ITSMSource {
  id: number;
  nombre: string;               // ej: "Redmine IAJ"
  organismo: string;            // ej: "Instituto Andaluz de la Juventud"
  tipo_api: TipoApi;            // REST o SOAP
  url_base: string;             // URL base del ITSM
  activo: boolean;              // si está activo o no
  creado_en?: Date;
}