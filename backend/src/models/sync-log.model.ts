// =============================================================================
// src/models/sync-log.model.ts
// Define la estructura de un registro de sincronización
// Cada vez que el scheduler se ejecuta, crea un registro aquí
// =============================================================================

export type EstadoSync = 'EN_PROCESO' | 'OK' | 'ERROR';

export interface SyncLog {
  id?: number;
  itsm_source_id: number;       // qué ITSM se sincronizó
  inicio: Date;                 // cuándo empezó
  fin?: Date;                   // cuándo terminó
  tickets_creados: number;      // tickets nuevos insertados en esta sync
  tickets_actualizados: number; // tickets existentes actualizados
  estado: EstadoSync;           // EN_PROCESO | OK | ERROR
  mensaje_error?: string;       // si falló, aquí aparece el motivo
}