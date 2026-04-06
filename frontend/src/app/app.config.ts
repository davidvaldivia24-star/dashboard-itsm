// =============================================================================
// src/app/app.config.ts
// Configuración principal de la aplicación Angular
// Aquí se registran los providers globales (HTTP, Router, Animaciones)
// =============================================================================

import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),        // activa el router con nuestras rutas
    provideHttpClient(),          // activa HttpClient para llamadas al backend
    provideAnimations(),          // activa las animaciones de Angular Material
  ]
};