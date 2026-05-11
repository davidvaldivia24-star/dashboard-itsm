// =============================================================================
// src/services/issues.service.ts
// =============================================================================

import pool from '../config/db';
import { IssueWithSource, IssueFilters, PaginatedIssues } from '../models/issue.model';

export class IssuesService {

  private cache: Map<string, { data: any, timestamp: number }> = new Map();
  private cacheTTL = 30000; // 30 segundos

  async obtenerIssues(
    filtros: IssueFilters,
    page: number = 1,
    limit: number = 20,
    orderBy: string = 'fecha_creacion',
    orderDir: 'ASC' | 'DESC' = 'DESC'
  ): Promise<PaginatedIssues> {

    const cacheKey = JSON.stringify({ filtros, page, limit, orderBy, orderDir });
    const cached = this.cache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < this.cacheTTL) {
      console.log('⚡ Cache hit:', cacheKey.substring(0, 50));
      return cached.data;
    }

    const t0 = Date.now();

    const columnasPermitidas = [
      'titulo', 'estado', 'prioridad', 'creado_por',
      'asignado_a', 'fecha_creacion', 'fecha_actualizacion'
    ];
    const columnaOrden = columnasPermitidas.includes(orderBy) ? orderBy : 'fecha_creacion';
    const direccion = orderDir === 'ASC' ? 'ASC' : 'DESC';

    const condiciones: string[] = [];
    const valores: any[] = [];

    if (filtros.estado) {
      condiciones.push('i.estado = ?');
      valores.push(filtros.estado);
    }

    if (filtros.prioridad) {
      condiciones.push('i.prioridad = ?');
      valores.push(filtros.prioridad);
    }

    if (filtros.itsm_source_id) {
      condiciones.push('i.itsm_source_id = ?');
      valores.push(Number(filtros.itsm_source_id));
    }

    if (filtros.asignado_a) {
      condiciones.push('i.asignado_a LIKE ?');
      valores.push(`%${filtros.asignado_a}%`);
    }

    if (filtros.texto) {
      condiciones.push('(i.titulo LIKE ? OR i.descripcion LIKE ?)');
      valores.push(`%${filtros.texto}%`, `%${filtros.texto}%`);
    }

    if (filtros.fecha_desde) {
      condiciones.push('i.fecha_creacion >= ?');
      valores.push(filtros.fecha_desde);
    }

    if (filtros.fecha_hasta) {
      condiciones.push('i.fecha_creacion <= ?');
      valores.push(filtros.fecha_hasta);
    }

    const where = condiciones.length > 0
      ? `WHERE ${condiciones.join(' AND ')}`
      : '';

    const [countResult]: any = await pool.query(
      `SELECT COUNT(*) as total
       FROM issues i
       JOIN itsm_sources s ON i.itsm_source_id = s.id
       ${where}`,
      valores.length > 0 ? valores : undefined
    );
    console.log(`⏱️ Count: ${Date.now() - t0}ms`);

    const total = countResult[0].total;

    const limitNum  = parseInt(String(limit), 10);
    const offsetNum = parseInt(String((page - 1) * limit), 10);

    const t1 = Date.now();
    const [rows]: any = await pool.query(
      `SELECT
         i.id,
         i.itsm_source_id,
         i.external_id,
         i.titulo,
         i.descripcion,
         i.estado,
         i.estado_normalizado,
         i.prioridad,
         i.creado_por,
         i.asignado_a,
         i.fecha_creacion,
         i.fecha_actualizacion,
         i.url_issue,
         i.sincronizado_en,
         s.nombre    AS itsm_nombre,
         s.organismo AS itsm_organismo
       FROM issues i
       JOIN itsm_sources s ON i.itsm_source_id = s.id
       ${where}
       ORDER BY i.${columnaOrden} ${direccion}
       LIMIT ${limitNum} OFFSET ${offsetNum}`,
      valores.length > 0 ? valores : undefined
    );
    console.log(`⏱️ Select: ${Date.now() - t1}ms`);
    console.log(`⏱️ Total DB: ${Date.now() - t0}ms`);

    const resultado: PaginatedIssues = {
      data:  rows as IssueWithSource[],
      total,
      page,
      limit
    };
    this.cache.set(cacheKey, { data: resultado, timestamp: Date.now() });

    return resultado;
  }

  limpiarCache(): void {
    this.cache.clear();
    console.log('🗑️ Caché limpiada');
  }

  async obtenerIssuePorId(id: number): Promise<IssueWithSource | null> {
    const [rows]: any = await pool.query(
      `SELECT
         i.*,
         s.nombre    AS itsm_nombre,
         s.organismo AS itsm_organismo
       FROM issues i
       JOIN itsm_sources s ON i.itsm_source_id = s.id
       WHERE i.id = ${Number(id)}`
    );

    return rows.length > 0 ? rows[0] as IssueWithSource : null;
  }

  async obtenerITSMSources(): Promise<any[]> {
    const [rows]: any = await pool.query(
      `SELECT id, nombre, organismo, tipo_api
       FROM itsm_sources
       WHERE activo = 1
       ORDER BY nombre`
    );
    return rows;
  }

  async obtenerFiltrosDisponibles(): Promise<{ estados: string[], prioridades: string[] }> {
    const [estados]: any = await pool.query(
      `SELECT DISTINCT estado FROM issues WHERE estado IS NOT NULL ORDER BY estado`
    );
    const [prioridades]: any = await pool.query(
      `SELECT DISTINCT prioridad FROM issues WHERE prioridad IS NOT NULL ORDER BY prioridad`
    );

    return {
      estados:    estados.map((r: any) => r.estado),
      prioridades: prioridades.map((r: any) => r.prioridad)
    };
  }

  // -------------------------------------------------------------------------
  // Obtiene estados y prioridades agrupados por ITSM
  // Permite filtrar los desplegables según el ITSM seleccionado en el panel
  // -------------------------------------------------------------------------
  async obtenerFiltrosDisponiblesPorITSM(): Promise<{
    estados: { [key: number]: string[] },
    prioridades: { [key: number]: string[] }
  }> {
    const [rows]: any = await pool.query(
      `SELECT DISTINCT itsm_source_id, estado, prioridad
       FROM issues
       WHERE estado IS NOT NULL`
    );

    const estados: { [key: number]: string[] } = {};
    const prioridades: { [key: number]: string[] } = {};

    rows.forEach((r: any) => {
      const id = Number(r.itsm_source_id);

      if (!estados[id]) estados[id] = [];
      if (!prioridades[id]) prioridades[id] = [];

      if (r.estado && !estados[id].includes(r.estado)) {
        estados[id].push(r.estado);
      }
      if (r.prioridad && !prioridades[id].includes(r.prioridad)) {
        prioridades[id].push(r.prioridad);
      }
    });

    // Ordenar alfabéticamente
    Object.keys(estados).forEach(k => estados[Number(k)].sort());
    Object.keys(prioridades).forEach(k => prioridades[Number(k)].sort());

    return { estados, prioridades };
  }
}