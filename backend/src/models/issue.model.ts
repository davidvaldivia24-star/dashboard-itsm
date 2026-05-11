// =============================================================================
// src/models/issue.model.ts
// Define la estructura de un ticket normalizado
// Este es el modelo COMÚN para todos los ITSM (Redmine, Mantis, etc.)
// =============================================================================

export type EstadoNormalizado = 'NUEVO' | 'EN_PROGRESO' | 'RESUELTO' | 'CERRADO';
export type PrioridadNormalizada = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE';

export interface Issue {
  id?: number;                  
  itsm_source_id: number;       
  external_id: string;          
  titulo: string;
  descripcion?: string;
  estado?: string;              // estado original del ITSM (ej: "asignada", "en progreso")
  estado_normalizado?: EstadoNormalizado; // estado común del panel (ej: "EN_PROGRESO")
  prioridad?: string;           // prioridad original del ITSM
  prioridad_normalizada?: PrioridadNormalizada; // prioridad común del panel
  creado_por?: string;          
  asignado_a?: string;          
  fecha_creacion?: Date;
  fecha_actualizacion?: Date;
  url_issue?: string;           
  sincronizado_en?: Date;       
}

// Lo que devuelve la API del panel al frontend
export interface IssueWithSource extends Issue {
  itsm_nombre: string;          // ej: "Redmine IAJ"
  itsm_organismo: string;       // ej: "Instituto Andaluz de la Juventud"
}

// Filtros que acepta la API para buscar tickets
export interface IssueFilters {
  estado?: string;
  estado_normalizado?: EstadoNormalizado;
  prioridad?: string;
  itsm_source_id?: number;
  asignado_a?: string;
  texto?: string;
  fecha_desde?: Date;
  fecha_hasta?: Date;
}

// Respuesta paginada de la API
export interface PaginatedIssues {
  data: IssueWithSource[];
  total: number;
  page: number;
  limit: number;
}