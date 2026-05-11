import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'issues',
    pathMatch: 'full'
  },
  {
    path: 'issues',
    loadComponent: () =>
      import('./modules/issues/issues-list/issues-list.component')
        .then(m => m.IssuesListComponent)
  },
  {
    path: 'config',
    loadComponent: () =>
      import('./modules/config/config-estados/config-estados.component')
        .then(m => m.ConfigEstadosComponent)
  },
  {
    path: '**',
    redirectTo: 'issues'
  }
];