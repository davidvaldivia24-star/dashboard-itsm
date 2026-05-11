// =============================================================================
// src/services/normalizer.ts
// Normalización dinámica desde base de datos
// Los mappings se leen de la tabla estado_mappings, no están hardcodeados
// =============================================================================

import pool from '../config/db';

export type EstadoNormalizado = 'NUEVO' | 'EN_PROGRESO' | 'RESUELTO' | 'CERRADO';
export type PrioridadNormalizada = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE';

// Cache en memoria para no consultar la BD en cada ticket
// Se refresca cada vez que se llama a recargarMappings()
let cacheMappings: Map<string, EstadoNormalizado> = new Map();
let cacheInicializada = false;

// =============================================================================
// Carga los mappings de la BD a la cache en memoria
// Se llama al arrancar el servidor y después de cada modificación
// =============================================================================
export async function recargarMappings(): Promise<void> {
  try {
    const [rows]: any = await pool.query(
      'SELECT itsm_source_id, estado_original, estado_normalizado FROM estado_mappings'
    );

    cacheMappings = new Map();
    for (const row of rows) {
      // Clave: "itsmId|estado_original_en_minusculas"
      const clave = `${row.itsm_source_id}|${row.estado_original.toLowerCase().trim()}`;
      cacheMappings.set(clave, row.estado_normalizado as EstadoNormalizado);
    }

    cacheInicializada = true;
    console.log(`✅ Normalizer: ${cacheMappings.size} mappings cargados desde BD`);
  } catch (error: any) {
    console.error('❌ Error cargando mappings desde BD:', error.message);
  }
}

// =============================================================================
// Normaliza un estado dado el ITSM de origen
// =============================================================================
export function normalizarEstado(estadoOriginal: string, itsmSourceId: number): EstadoNormalizado {
  if (!cacheInicializada) {
    console.warn('⚠️ Normalizer no inicializado, usando NUEVO por defecto');
    return 'NUEVO';
  }

  const clave = `${itsmSourceId}|${estadoOriginal.toLowerCase().trim()}`;
  return cacheMappings.get(clave) || 'NUEVO';
}

// =============================================================================
// Mapa de prioridades (este sí puede quedarse hardcodeado,
// las prioridades son estándar y no cambian frecuentemente)
// =============================================================================
const MAPA_PRIORIDADES: Record<string, PrioridadNormalizada> = {
  'baja':          'BAJA',
  'low':           'BAJA',
  'normal':        'NORMAL',
  'media':         'NORMAL',
  'medium':        'NORMAL',
  'alta':          'ALTA',
  'high':          'ALTA',
  'urgente':       'URGENTE',
  'urgent':        'URGENTE',
  'inmediata':     'URGENTE',
  'immediate':     'URGENTE',
  'sin prioridad': 'NORMAL',
  'none':          'NORMAL',
};

export function normalizarPrioridad(prioridadOriginal: string): PrioridadNormalizada {
  const clave = prioridadOriginal.toLowerCase().trim();
  return MAPA_PRIORIDADES[clave] || 'NORMAL';
}