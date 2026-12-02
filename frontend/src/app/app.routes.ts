import { Routes } from '@angular/router';
import { LoginComponent } from './modules/login/login.component';

export const routes: Routes = [
  { path: '', redirectTo: 'company-code', pathMatch: 'full' },
  { path: 'company-code', component: LoginComponent },
  { path: 'login', component: LoginComponent },
  { path: '**', redirectTo: 'company-code' },
];
