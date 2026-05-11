// =============================================================================
// src/app/core/services/issues.service.ts
// Servicio Angular que conecta el panel con la API del backend
// Todos los componentes que necesiten datos llaman a este servicio
// =============================================================================

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// -------------------------------------------------------------------------
// Interfaces: definen la forma de los datos que llegan del backend
// -------------------------------------------------------------------------
export interface Issue {
  id: number;
  itsm_source_id: number;
  external_id: string;
  titulo: string;
  descripcion?: string;
  estado?: string;
  estado_normalizado?: 'NUEVO' | 'EN_PROGRESO' | 'RESUELTO' | 'CERRADO';
  prioridad?: string;
  creado_por?: string;
  asignado_a?: string;
  fecha_creacion?: string;
  fecha_actualizacion?: string;
  url_issue?: string;
  sincronizado_en?: string;
  itsm_nombre: string;
  itsm_organismo: string;
}

export interface PaginatedIssues {
  data: Issue[];
  total: number;
  page: number;
  limit: number;
}

export interface ITSMSource {
  id: number;
  nombre: string;
  organismo: string;
  tipo_api: string;
}

export interface FiltrosDisponibles {
  estados: string[];
  prioridades: string[];
}

export interface IssueFilters {
  estado?: string;
  prioridad?: string;
  itsm_source_id?: number;
  texto?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}

// -------------------------------------------------------------------------
// Servicio principal
// -------------------------------------------------------------------------
@Injectable({
  providedIn: 'root'
})
export class IssuesService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Obtiene la lista paginada de tickets con filtros y ordenación
  getIssues(
    filtros: IssueFilters = {},
    page: number = 1,
    limit: number = 20,
    orderBy: string = 'fecha_creacion',
    orderDir: 'ASC' | 'DESC' = 'DESC'
  ): Observable<PaginatedIssues> {

    // Construimos los parámetros de la URL dinámicamente
    // Solo añadimos los que tienen valor
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('orderBy', orderBy)
      .set('orderDir', orderDir);

    if (filtros.estado)         params = params.set('estado', filtros.estado);
    if (filtros.prioridad)      params = params.set('prioridad', filtros.prioridad);
    if (filtros.itsm_source_id) params = params.set('itsm_source_id', filtros.itsm_source_id.toString());
    if (filtros.texto)          params = params.set('texto', filtros.texto);
    if (filtros.fecha_desde)    params = params.set('fecha_desde', filtros.fecha_desde);
    if (filtros.fecha_hasta)    params = params.set('fecha_hasta', filtros.fecha_hasta);

    return this.http.get<PaginatedIssues>(`${this.apiUrl}/issues`, { params });
  }

  // Obtiene el detalle completo de un ticket por su ID
  getIssueById(id: number): Observable<Issue> {
    return this.http.get<Issue>(`${this.apiUrl}/issues/${id}`);
  }

  // Obtiene la lista de ITSM activos para el desplegable de filtros
  getITSMSources(): Observable<ITSMSource[]> {
    return this.http.get<ITSMSource[]>(`${this.apiUrl}/itsm-sources`);
  }

  // Obtiene los valores únicos de estado y prioridad para los desplegables
  getFiltrosDisponiblesPorITSM(): Observable<{ estados: { [key: number]: string[] }, prioridades: { [key: number]: string[] } }> {
  return this.http.get<any>(`${this.apiUrl}/issues/filtros-por-itsm`);
}
  getFiltrosDisponibles(): Observable<FiltrosDisponibles> {
    return this.http.get<FiltrosDisponibles>(`${this.apiUrl}/issues/filtros`);
  }
}