// =============================================================================
// src/app/app.routes.ts
// =============================================================================

import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'issues',
    pathMatch: 'full'
  },
  {
    path: 'issues',
    // Con standalone cargamos el componente directamente, sin módulo
    loadComponent: () =>
      import('./modules/issues/issues-list/issues-list.component')
        .then(m => m.IssuesListComponent)
  },
  {
    path: '**',
    redirectTo: 'issues'
  }
];