import { DefaultExport, Routes } from '@angular/router';
import { guestGuard, authGuard, userGuard, adminGuard } from './core/gaurds/auth.gaurds';
import { Type } from '@angular/core';
import { Observable } from 'rxjs';
const authPage = () =>
  import('./features/public/auth/auth.component')
    .then(m => m.AuthComponent);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Wellness Center',
    loadComponent: () =>
      import('./features/public/home/home.component')
        .then(m => m.HomeComponent),
  },

  // One AuthComponent serves all authentication pages.
  { path: 'login', title: 'Sign in', canActivate: [guestGuard], data: { mode: 'login' }, loadComponent: authPage },

  { path: 'register', title: 'Create account', canActivate: [guestGuard], data: { mode: 'register' }, loadComponent: authPage },

  { path: 'forgot-password', title: 'Reset password', canActivate: [guestGuard], data: { mode: 'forgot' }, loadComponent: authPage },

  // Google OAuth callback
  { path: 'oauth2/callback', title: 'Signing in', data: { mode: 'oauth' }, loadComponent: authPage },

  {
    path: 'user',
    canActivate: [authGuard, userGuard],
    loadChildren: () =>
      import('./features/user/user.routes').then(m => m.USER_ROUTES),
  },

  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES),
  },

  { path: '**', redirectTo: '' },
];