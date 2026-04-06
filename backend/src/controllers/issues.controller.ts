// =============================================================================
// src/controllers/issues.controller.ts
// Controlador de issues
// Recibe las peticiones HTTP, las valida, llama al servicio y devuelve respuesta
// Es el intermediario entre las rutas y el servicio
// =============================================================================

import { Request, Response } from 'express';
import { IssuesService } from '../services/issues.service';
import { IssueFilters } from '../models/issue.model';

const service = new IssuesService();

// -------------------------------------------------------------------------
// GET /api/issues
// Devuelve la lista paginada de tickets con filtros opcionales
// Parámetros de query string:
//   ?page=1&limit=20&orderBy=fecha_creacion&orderDir=DESC
//   &estado=Abierto&prioridad=Alta&itsm_source_id=1
//   &texto=login&fecha_desde=2024-01-01&fecha_hasta=2024-12-31
// -------------------------------------------------------------------------
export const getIssues = async (req: Request, res: Response): Promise<void> => {
  try {
    // Paginación y ordenación
    const page     = parseInt(req.query.page     as string) || 1;
    const limit    = parseInt(req.query.limit    as string) || 20;
    const orderBy  = (req.query.orderBy  as string) || 'fecha_creacion';
    const orderDir = (req.query.orderDir as string) === 'ASC' ? 'ASC' : 'DESC';

    // Filtros opcionales
    const filtros: IssueFilters = {};

    if (req.query.estado)         filtros.estado         = req.query.estado as string;
    if (req.query.prioridad)      filtros.prioridad      = req.query.prioridad as string;
    if (req.query.itsm_source_id) filtros.itsm_source_id = parseInt(req.query.itsm_source_id as string);
    if (req.query.asignado_a)     filtros.asignado_a     = req.query.asignado_a as string;
    if (req.query.texto)          filtros.texto          = req.query.texto as string;
    if (req.query.fecha_desde)    filtros.fecha_desde    = new Date(req.query.fecha_desde as string);
    if (req.query.fecha_hasta)    filtros.fecha_hasta    = new Date(req.query.fecha_hasta as string);

    const resultado = await service.obtenerIssues(filtros, page, limit, orderBy, orderDir);

    res.status(200).json(resultado);

  } catch (error: any) {
    console.error('Error en getIssues:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// -------------------------------------------------------------------------
// GET /api/issues/:id
// Devuelve el detalle completo de un ticket
// Lo usa el modal de "Ver detalles" del panel
// -------------------------------------------------------------------------
export const getIssueById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      res.status(400).json({ error: 'ID inválido' });
      return;
    }

    const issue = await service.obtenerIssuePorId(id);

    if (!issue) {
      res.status(404).json({ error: 'Ticket no encontrado' });
      return;
    }

    res.status(200).json(issue);

  } catch (error: any) {
    console.error('Error en getIssueById:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// -------------------------------------------------------------------------
// GET /api/itsm-sources
// Devuelve la lista de ITSM activos
// Lo usa el desplegable de filtro "ITSM de origen" del panel
// -------------------------------------------------------------------------
export const getITSMSources = async (req: Request, res: Response): Promise<void> => {
  try {
    const sources = await service.obtenerITSMSources();
    res.status(200).json(sources);
  } catch (error: any) {
    console.error('Error en getITSMSources:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// -------------------------------------------------------------------------
// GET /api/issues/filtros
// Devuelve los valores únicos de estado y prioridad
// Lo usa el panel para rellenar los desplegables de filtros dinámicamente
// -------------------------------------------------------------------------
export const getFiltrosDisponiblesPorITSM = async (req: Request, res: Response): Promise<void> => {
  try {
    const filtros = await service.obtenerFiltrosDisponiblesPorITSM();
    res.status(200).json(filtros);
  } catch (error: any) {
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};
export const getFiltrosDisponibles = async (req: Request, res: Response): Promise<void> => {
  try {
    const filtros = await service.obtenerFiltrosDisponibles();
    res.status(200).json(filtros);
  } catch (error: any) {
    console.error('Error en getFiltrosDisponibles:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }

  
};
