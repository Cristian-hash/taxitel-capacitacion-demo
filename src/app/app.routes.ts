import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'modulos',
    loadComponent: () =>
      import('./features/module-list/module-list.component').then(
        (m) => m.ModuleListComponent
      ),
  },
  {
    path: 'capacitacion/:moduleId/paso/:stepIndex',
    loadComponent: () =>
      import('./features/training/training-player/training-player.component').then(
        (m) => m.TrainingPlayerComponent
      ),
  },
  {
    path: 'exploracion',
    loadComponent: () =>
      import('./features/exploration/exploration-placeholder.component').then(
        (m) => m.ExplorationPlaceholderComponent
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
