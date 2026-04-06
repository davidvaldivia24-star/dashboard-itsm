// =============================================================================
// src/config/db.ts
// Conexión a MySQL
// Todos los archivos que necesiten consultar la base de datos importan esto
// =============================================================================

import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME     || 'itsm_panel',
  user:     process.env.DB_USER     || 'itsm_user',
  password: process.env.DB_PASS     || 'itsm_pass',
  charset:  'utf8mb4',
  waitForConnections: true,   // si todas las conexiones están ocupadas, espera
  connectionLimit: 10,        // máximo 10 conexiones simultáneas
  queueLimit: 0               // sin límite de peticiones en cola
});

// Función para verificar que la conexión funciona al arrancar el servidor
export const testConnection = async (): Promise<void> => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Conexión a MySQL establecida correctamente');
    connection.release(); // devolvemos la conexión al pool
  } catch (error) {
    console.error('❌ Error al conectar con MySQL:', error);
    process.exit(1); // si no hay base de datos, no tiene sentido arrancar
  }
};

export default pool;