import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Dashboard',
    loadComponent: () =>
      import('./admin-dashboard/admin-dashboard.component')
        .then(m => m.AdminDashboardComponent),
  },
  {
    path: 'customers',
    title: 'Customers',
    loadComponent: () =>
      import('./admin-customers/admin-customers.component')
        .then(m => m.AdminCustomersComponent),
  },
  {
    path: 'services',
    title: 'Services',
    loadComponent: () =>
      import('./admin-services/admin-services.component')
        .then(m => m.AdminServicesComponent),
  },
  {
    path: 'appointments',
    title: 'Appointments',
    loadComponent: () =>
      import('./admin-appointments/admin-appointments.component')
        .then(m => m.AdminAppointmentsComponent),
  },
  {
    path: 'reviews',
    title: 'Reviews',
    loadComponent: () =>
      import('./admin-reviews/admin-reviews.component')
        .then(m => m.AdminReviewsComponent),
  },
  {
    path: 'media',
    title: 'Media',
    loadComponent: () =>
      import('./admin-media/admin-media.component')
        .then(m => m.AdminMediaComponent),
  },
  {
    path: 'activity-logs',
    title: 'Activity logs',
    loadComponent: () =>
      import('./admin-activity-log/admin-activity-log.component')
        .then(m => m.AdminActivityLogComponent),
  },
  {
    path: 'profile',
    title: 'My profile',
    loadComponent: () =>
      import('../shared/profile/profile.component')
        .then(m => m.ProfileComponent),
  },
];