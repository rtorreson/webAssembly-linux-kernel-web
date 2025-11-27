import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/emulator/emulator.component').then(
        (m) => m.EmulatorComponent
      ),
  },
];

