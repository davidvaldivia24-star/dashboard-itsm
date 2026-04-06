// =============================================================================
// src/models/issue.model.ts
// Define la estructura de un ticket normalizado
// Este es el modelo COMÚN para todos los ITSM (Redmine, Mantis, etc.)
// =============================================================================

export interface Issue {
  id?: number;                  // ID interno del panel (lo asigna MySQL)
  itsm_source_id: number;       // FK al ITSM de origen
  external_id: string;          // ID del ticket en su ITSM original
  titulo: string;
  descripcion?: string;
  estado?: string;              // ej: "Abierto", "En progreso", "Cerrado"
  prioridad?: string;           // ej: "Baja", "Media", "Alta", "Crítica"
  creado_por?: string;          // usuario que abrió el ticket
  asignado_a?: string;          // usuario responsable
  fecha_creacion?: Date;
  fecha_actualizacion?: Date;
  url_issue?: string;           // enlace directo al ticket en su plataforma
  sincronizado_en?: Date;       // cuándo se sincronizó por última vez
}

// Lo que devuelve la API del panel al frontend
// Incluye el nombre del ITSM y el organismo para mostrarlos en la tabla
export interface IssueWithSource extends Issue {
  itsm_nombre: string;          // ej: "Redmine IAJ"
  itsm_organismo: string;       // ej: "Instituto Andaluz de la Juventud"
}

// Filtros que acepta la API para buscar tickets
export interface IssueFilters {
  estado?: string;
  prioridad?: string;
  itsm_source_id?: number;
  asignado_a?: string;
  texto?: string;               // búsqueda libre por título o descripción
  fecha_desde?: Date;
  fecha_hasta?: Date;
}

// Respuesta paginada de la API
export interface PaginatedIssues {
  data: IssueWithSource[];      // los tickets de esta página
  total: number;                // total de tickets (para calcular páginas)
  page: number;                 // página actual
  limit: number;                // tickets por página
}