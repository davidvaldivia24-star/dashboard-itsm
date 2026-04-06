// =============================================================================
// src/index.ts
// Punto de entrada del servidor
// Arranca Express, conecta a la base de datos y lanza el scheduler
// =============================================================================

import express from 'express';
import cors from 'cors';
import { testConnection } from './config/db';
import { iniciarScheduler } from './scheduler/sync.scheduler';
import issuesRoutes from './routes/issues.routes';

const app = express();
const PORT = process.env.PORT || 4000;

// -----------------------------------------------------------------------------
// MIDDLEWARES
// Son funciones que se ejecutan en cada petición antes de llegar al controlador
// -----------------------------------------------------------------------------

// Permite peticiones desde el frontend Angular (puerto 4200)
// Sin esto el navegador bloquearía las llamadas por política CORS
app.use(cors({
  origin: ['http://localhost', 'http://localhost:4200', 'http://localhost:80', 'http://frontend:4200'],
  methods: ['GET'],            // solo permitimos GET, no necesitamos más
  allowedHeaders: ['Content-Type']
}));

// Permite leer el body de las peticiones en formato JSON
app.use(express.json());

// -----------------------------------------------------------------------------
// RUTAS
// Todas las rutas de la API van bajo el prefijo /api
// Ejemplo: /api/issues, /api/itsm-sources
// -----------------------------------------------------------------------------
app.use('/api', issuesRoutes);

// -----------------------------------------------------------------------------
// RUTA DE SALUD (health check)
// Docker y otros servicios la usan para saber si el servidor está vivo
// -----------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// -----------------------------------------------------------------------------
// ARRANQUE DEL SERVIDOR
// Primero comprobamos la conexión a MySQL, luego arrancamos Express
// y por último iniciamos el scheduler
// -----------------------------------------------------------------------------
const arrancar = async (): Promise<void> => {
  try {
    // 1. Verificamos que MySQL está disponible
    await testConnection();

    // 2. Arrancamos el servidor Express
    app.listen(PORT, () => {
      console.log(`🚀 Servidor arrancado en http://localhost:${PORT}`);
      console.log(`📡 API disponible en http://localhost:${PORT}/api`);
    });

    // 3. Iniciamos el scheduler (sincronización inmediata + cada 10 min)
    iniciarScheduler();

  } catch (error) {
    console.error('❌ Error al arrancar el servidor:', error);
    process.exit(1);
  }
};

arrancar();