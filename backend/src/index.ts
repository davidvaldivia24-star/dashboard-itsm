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
import configRoutes from './routes/config.routes';

const app = express();
const PORT = process.env.PORT || 4000;


app.use(cors({
  origin: ['http://localhost', 'http://localhost:4200', 'http://localhost:80', 'http://frontend:4200'],
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));

// Permite leer el body de las peticiones en formato JSON
app.use(express.json());

app.use('/api', issuesRoutes);
app.use('/api', configRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

const arrancar = async (): Promise<void> => {
  try {
    // 1. Verificamos que MySQL está disponible
    await testConnection();

    // 2. Arrancamos el servidor Express
    app.listen(PORT, () => {
      console.log(`Servidor arrancado en http://localhost:${PORT}`);
      console.log(`API disponible en http://localhost:${PORT}/api`);
    });

    // 3. Iniciamos el scheduler (sincronización inmediata + cada 10 min)
    iniciarScheduler();

  } catch (error) {
    console.error('❌ Error al arrancar el servidor:', error);
    process.exit(1);
  }
};

arrancar();