// =============================================================================
// src/adapters/mantis.adapter.ts
// =============================================================================

import * as soap from 'soap';
import { Issue } from '../models/issue.model';
import { normalizarEstado } from '../services/normalizer';

interface MantisIssue {
  id: { $value: string };
  summary: { $value: string };
  description?: { $value: string };
  status?: { name: { $value: string } };
  priority?: { name: { $value: string } };
  reporter?: { name: { $value: string } };
  handler?: { name: { $value: string } };
  date_submitted?: { $value: string };
  last_updated?: { $value: string };
}

export class MantisAdapter {
  private url: string;
  private wsdlUrl: string;
  private usuario: string;
  private password: string;
  private itsmSourceId: number;

  constructor() {
    this.url          = process.env.MANTIS_URL  || 'http://mantis';
    this.wsdlUrl      = `${this.url}/api/soap/mantisconnect.php?wsdl`;
    this.usuario      = process.env.MANTIS_USER || 'administrator';
    this.password     = process.env.MANTIS_PASS || 'root';
    this.itsmSourceId = 2;

    console.log('🟠 Mantis WSDL URL:', this.wsdlUrl);
    console.log('🟠 Mantis Usuario:', this.usuario);
  }

  async obtenerIssues(): Promise<Issue[]> {
    console.log('🟠 Mantis: iniciando sincronización...');

    // Añadimos encoding utf-8 para que los acentos se muestren correctamente
    const client = await soap.createClientAsync(this.wsdlUrl, {
      encoding: 'utf-8'
    });

    const proyectos = await this.obtenerProyectos(client);
    console.log(`🟠 Mantis: encontrados ${proyectos.length} proyectos`);

    const issues: Issue[] = [];

    for (const proyectoId of proyectos) {
      const issuesDelProyecto = await this.obtenerIssuesPorProyecto(client, proyectoId);
      issues.push(...issuesDelProyecto);
      console.log(`🟠 Mantis: proyecto ${proyectoId} → ${issuesDelProyecto.length} tickets`);
    }

    console.log(`✅ Mantis: sincronización completada. Total: ${issues.length} tickets`);
    return issues;
  }

  private async obtenerProyectos(client: any): Promise<number[]> {
    const resultado = await client.mc_projects_get_user_accessibleAsync({
      username: this.usuario,
      password: this.password
    });

    const proyectos = resultado[0]?.return?.item || [];
    const lista = Array.isArray(proyectos) ? proyectos : [proyectos];

    return lista.map((p: any) => Number(p.id.$value || p.id._ || p.id));
  }

  private async obtenerIssuesPorProyecto(client: any, proyectoId: number): Promise<Issue[]> {
    try {
      console.log('🟠 Llamando mc_project_get_issues con proyecto:', proyectoId);

      const resultado = await client.mc_project_get_issuesAsync({
        username:    this.usuario,
        password:    this.password,
        project_id:  String(proyectoId),
        page_number: '1',
        per_page:    '50'
      });

      const retorno = resultado[0]?.return;
      if (!retorno) return [];

      let items = retorno.item || [];
      if (!Array.isArray(items)) items = [items];

      if (items.length === 0) return [];

      return items.map((m: any) => this.normalizar(m));

    } catch (e: any) {
      console.log('🟠 Error detallado:', e.message);
      console.log('🟠 Error body:', e.body ? String(e.body).substring(0, 500) : 'sin body');
      throw e;
    }
  }

  // -------------------------------------------------------------------------
  // Traduce los estados de inglés a español
  // -------------------------------------------------------------------------
  private traducirEstado(estado: string): string {
     
    const mapa: { [key: string]: string } = {
      'new':          'Nueva',
      'assigned':     'Asignada',
      'feedback':     'Pendiente feedback',
      'acknowledged': 'Reconocida',
      'confirmed':    'Confirmada',
      'resolved':     'Resuelta',
      'closed':       'Cerrada'
    };
    return mapa[estado.toLowerCase()] || estado;
  }

  // -------------------------------------------------------------------------
  // Traduce las prioridades de inglés a español
  // -------------------------------------------------------------------------
  private traducirPrioridad(prioridad: string): string {
    const mapa: { [key: string]: string } = {
      'none':      'Sin prioridad',
      'low':       'Baja',
      'normal':    'Normal',
      'high':      'Alta',
      'urgent':    'Urgente',
      'immediate': 'Inmediata'
    };
    return mapa[prioridad.toLowerCase()] || prioridad;
  }

  // -------------------------------------------------------------------------
  // Transforma un ticket de Mantis al modelo común Issue
  // -------------------------------------------------------------------------
  private normalizar(mantisIssue: any): Issue {
    const estadoRaw    = mantisIssue.status?.name?.$value   || mantisIssue.status?.name?._    || '';
    const prioridadRaw = mantisIssue.priority?.name?.$value || mantisIssue.priority?.name?._  || '';

    return {
      itsm_source_id:      this.itsmSourceId,
      external_id:         String(mantisIssue.id?.$value || mantisIssue.id?._ || ''),
      titulo:              mantisIssue.summary?.$value    || mantisIssue.summary?._    || 'Sin título',
      descripcion:         mantisIssue.description?.$value || mantisIssue.description?._ || '',
      estado:              this.traducirEstado(estadoRaw),
      estado_normalizado:  normalizarEstado(estadoRaw, this.itsmSourceId),
      prioridad:           this.traducirPrioridad(prioridadRaw),
      creado_por:          mantisIssue.reporter?.name?.$value || mantisIssue.reporter?.name?._ || 'Desconocido',
      asignado_a:          mantisIssue.handler?.name?.$value  || mantisIssue.handler?.name?._  || 'Sin asignar',
      fecha_creacion:      mantisIssue.date_submitted?.$value ? new Date(mantisIssue.date_submitted.$value) : undefined,
      fecha_actualizacion: mantisIssue.last_updated?.$value   ? new Date(mantisIssue.last_updated.$value)   : undefined,
      url_issue:           `http://localhost:8080/view.php?id=${mantisIssue.id?.$value || mantisIssue.id?._}`
    };
  }
}