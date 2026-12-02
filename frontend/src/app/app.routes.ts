import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'company-code', pathMatch: 'full' },
  {
    path: 'company-code',
    loadComponent: () =>
      import('./modules/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./modules/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./modules/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  { path: '**', redirectTo: 'company-code' },
];
