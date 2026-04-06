// =============================================================================
// src/adapters/redmine.adapter.ts
// Adaptador para la API REST de Redmine (ITSM del IAJ)
// Se encarga de:
//   1. Conectarse a Redmine
//   2. Obtener los tickets
//   3. Transformarlos al modelo común Issue
// =============================================================================

import axios from 'axios';
import { Issue } from '../models/issue.model';

// Así es como Redmine devuelve un ticket por su API REST
// Lo definimos para que TypeScript nos ayude a no equivocarnos con los campos
interface RedmineIssue {
  id: number;
  subject: string;
  description?: string;
  status: { name: string };
  priority: { name: string };
  author: { name: string };
  assigned_to?: { name: string };
  created_on: string;
  updated_on: string;
}

interface RedmineResponse {
  issues: RedmineIssue[];
  total_count: number;
  offset: number;
  limit: number;
}

export class RedmineAdapter {
  private url: string;
  private apiKey: string;
  private itsmSourceId: number;

  constructor() {
    this.url        = process.env.REDMINE_URL     || 'http://redmine:3000';
    this.apiKey     = process.env.REDMINE_API_KEY || '';
    this.itsmSourceId = 1; // ID del registro en la tabla itsm_sources
    console.log('🔑 Redmine API Key:', this.apiKey ? 'CARGADA ✅' : 'VACÍA ❌');
  }

  // -------------------------------------------------------------------------
  // Obtiene todos los tickets de Redmine y los devuelve en formato común
  // Redmine pagina los resultados de 100 en 100, así que vamos pidiendo
  // páginas hasta obtenerlos todos
  // -------------------------------------------------------------------------
  async obtenerIssues(): Promise<Issue[]> {
    const issues: Issue[] = [];
    let offset = 0;
    const limit = 100;
    let totalCount = Infinity;

    console.log('🔴 Redmine: iniciando sincronización...');

    while (offset < totalCount) {
      const response = await axios.get<RedmineResponse>(
        `${this.url}/issues.json`,
        {
          headers: {
            'X-Redmine-API-Key': this.apiKey,
            'Content-Type': 'application/json'
          },
          params: {
            limit,
            offset,
            status_id: '*' // traemos todos los estados (abiertos, cerrados, etc.)
          }
        }
      );

      totalCount = response.data.total_count;
      const pagina = response.data.issues;

      // Transformamos cada ticket de formato Redmine a formato común
      const issuesNormalizados = pagina.map(r => this.normalizar(r));
      issues.push(...issuesNormalizados);

      offset += limit;
      console.log(`🔴 Redmine: obtenidos ${issues.length} de ${totalCount} tickets`);
    }

    console.log(`✅ Redmine: sincronización completada. Total: ${issues.length} tickets`);
    return issues;
  }

  // -------------------------------------------------------------------------
  // Transforma un ticket de Redmine al modelo común Issue
  // Aquí es donde "traducimos" los campos específicos de Redmine
  // -------------------------------------------------------------------------
  private normalizar(redmineIssue: RedmineIssue): Issue {
    return {
      itsm_source_id:      this.itsmSourceId,
      external_id:         String(redmineIssue.id),
      titulo:              redmineIssue.subject,
      descripcion:         redmineIssue.description || '',
      estado:              redmineIssue.status?.name || 'Desconocido',
      prioridad:           redmineIssue.priority?.name || 'Normal',
      creado_por:          redmineIssue.author?.name || 'Desconocido',
      asignado_a:          redmineIssue.assigned_to?.name || 'Sin asignar',
      fecha_creacion:      new Date(redmineIssue.created_on),
      fecha_actualizacion: new Date(redmineIssue.updated_on),
      url_issue: `http://localhost:3000/issues/${redmineIssue.id}`
    };
  }
}