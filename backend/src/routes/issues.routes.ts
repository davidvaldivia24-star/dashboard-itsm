// =============================================================================
// src/routes/issues.routes.ts
// Define las URLs de la API y las conecta con sus controladores
// =============================================================================

import { Router } from 'express';
import {
  getIssues,
  getIssueById,
  getITSMSources,
  getFiltrosDisponibles,
  getFiltrosDisponiblesPorITSM
} from '../controllers/issues.controller';

const router = Router();

// GET /api/issues/filtros           → valores únicos de estado y prioridad
// GET /api/issues/filtros-por-itsm  → valores únicos agrupados por ITSM
// IMPORTANTE: estas rutas deben ir ANTES de /api/issues/:id
// porque si no, Express interpretaría "filtros" como un ID
router.get('/issues/filtros', getFiltrosDisponibles);
router.get('/issues/filtros-por-itsm', getFiltrosDisponiblesPorITSM);

// GET /api/issues               → lista paginada con filtros opcionales
router.get('/issues', getIssues);

// GET /api/issues/:id           → detalle de un ticket
router.get('/issues/:id', getIssueById);

// GET /api/itsm-sources         → lista de ITSM activos
router.get('/itsm-sources', getITSMSources);

export default router;