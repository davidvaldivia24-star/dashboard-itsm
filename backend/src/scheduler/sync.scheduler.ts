// =============================================================================
// src/scheduler/sync.scheduler.ts
// Scheduler de sincronización
// Se ejecuta automáticamente cada 10 minutos y:
//   1. Llama a cada adaptador (Redmine, Mantis)
//   2. Guarda los tickets en MySQL
//   3. Registra el resultado en sync_logs
// =============================================================================

import cron from 'node-cron';
import pool from '../config/db';
import { RedmineAdapter } from '../adapters/redmine.adapter';
import { MantisAdapter } from '../adapters/mantis.adapter';
import { Issue } from '../models/issue.model';
import { SyncLog } from '../models/sync-log.model';
 import { IssuesService } from '../services/issues.service';

// =============================================================================
// FUNCIÓN PRINCIPAL: sincroniza un ITSM completo
// Recibe el adaptador y el ID del ITSM en la base de datos
// =============================================================================
const sincronizarITSM = async (
  adaptador: RedmineAdapter | MantisAdapter,
  itsmSourceId: number,
  nombre: string
): Promise<void> => {

  const inicio = new Date();
  let logId: number | null = null;

  try {
    // -----------------------------------------------------------------
    // 1. Creamos el registro de log con estado EN_PROCESO
    //    Así si el servidor cae a mitad, queda registrado
    // -----------------------------------------------------------------
    const [logResult]: any = await pool.execute(
      `INSERT INTO sync_logs (itsm_source_id, inicio, tickets_creados, tickets_actualizados, estado)
       VALUES (?, ?, 0, 0, 'EN_PROCESO')`,
      [itsmSourceId, inicio]
    );
    logId = logResult.insertId;

    // -----------------------------------------------------------------
    // 2. Llamamos al adaptador para obtener todos los tickets
    // -----------------------------------------------------------------
    const issues: Issue[] = await adaptador.obtenerIssues();

    // -----------------------------------------------------------------
    // 3. Guardamos cada ticket en MySQL
    //    Usamos INSERT ... ON DUPLICATE KEY UPDATE para:
    //    - Si el ticket NO existe → lo inserta (ticket nuevo)
    //    - Si el ticket YA existe → lo actualiza (ticket modificado)
    //    Esto funciona gracias al UNIQUE KEY (itsm_source_id, external_id)
    //    que definimos en el SQL
    // -----------------------------------------------------------------
    let ticketsCreados = 0;
    let ticketsActualizados = 0;

    for (const issue of issues) {
      const [result]: any = await pool.execute(
        `INSERT INTO issues 
          (itsm_source_id, external_id, titulo, descripcion, estado, prioridad,
           creado_por, asignado_a, fecha_creacion, fecha_actualizacion, url_issue)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           titulo              = VALUES(titulo),
           descripcion         = VALUES(descripcion),
           estado              = VALUES(estado),
           prioridad           = VALUES(prioridad),
           asignado_a          = VALUES(asignado_a),
           fecha_actualizacion = VALUES(fecha_actualizacion),
           sincronizado_en     = CURRENT_TIMESTAMP`,
        [
          issue.itsm_source_id,
          issue.external_id,
          issue.titulo,
          issue.descripcion   || null,
          issue.estado        || null,
          issue.prioridad     || null,
          issue.creado_por    || null,
          issue.asignado_a    || null,
          issue.fecha_creacion       || null,
          issue.fecha_actualizacion  || null,
          issue.url_issue     || null
        ]
      );

      // affectedRows = 1 → ticket nuevo insertado
      // affectedRows = 2 → ticket existente actualizado
      // affectedRows = 0 → ticket sin cambios (no se tocó)
      if (result.affectedRows === 1) ticketsCreados++;
      if (result.affectedRows === 2) ticketsActualizados++;
    }

    // -----------------------------------------------------------------
    // 4. Actualizamos el log con el resultado final
    // -----------------------------------------------------------------
    await pool.execute(
      `UPDATE sync_logs
       SET fin = ?, tickets_creados = ?, tickets_actualizados = ?, estado = 'OK'
       WHERE id = ?`,
      [new Date(), ticketsCreados, ticketsActualizados, logId]
    );

    console.log(`✅ [${nombre}] Sync OK → ${ticketsCreados} nuevos, ${ticketsActualizados} actualizados`);

  } catch (error: any) {
    // -----------------------------------------------------------------
    // Si algo falla, guardamos el error en el log para poder depurarlo
    // -----------------------------------------------------------------
    console.error(`❌ [${nombre}] Error en sincronización:`, error.message);

    if (logId) {
      await pool.execute(
        `UPDATE sync_logs
         SET fin = ?, estado = 'ERROR', mensaje_error = ?
         WHERE id = ?`,
        [new Date(), error.message, logId]
      ).catch(e => console.error('Error guardando log de error:', e));
    }
  }
};

export const ejecutarSincronizacion = async (): Promise<void> => {
  console.log('\n🔄 ====== INICIANDO SINCRONIZACIÓN ======');
  console.log(`⏰ ${new Date().toLocaleString()}`);

  await Promise.allSettled([
    sincronizarITSM(new RedmineAdapter(), 1, 'Redmine IAJ'),
    sincronizarITSM(new MantisAdapter(),  2, 'Mantis Educación')
  ]);

  // Limpiamos la caché después de sincronizar para que el panel muestre datos frescos
  const issuesService = new IssuesService();
  issuesService.limpiarCache();

  console.log('🔄 ====== SINCRONIZACIÓN COMPLETADA ======\n');
};

export const iniciarScheduler = (): void => {

  // Ejecutamos una sincronización inicial al arrancar el servidor
  // para tener datos desde el primer momento sin esperar 10 minutos
  console.log('⚡ Ejecutando sincronización inicial...');
  ejecutarSincronizacion();

  // Programamos la sincronización cada 10 minutos
  // La expresión cron '*/10 * * * *' significa: "cada 10 minutos"
  cron.schedule('*/10 * * * *', () => {
    ejecutarSincronizacion();
  });

  console.log('✅ Scheduler iniciado: sincronización cada 10 minutos');
};