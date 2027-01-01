import { Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission/permission-guard';
import { UserType } from '../../types/enums/auth';

/** Admin pages of domain names (lazy-loaded under `/domain-name`). */
export const domainNameRoutes: Routes = [
  {
    path: 'listing',
    loadComponent: () =>
      import('./domain-name-listing/domain-name-listing').then(
        (module) => module.DomainNameListing,
      ),
    canActivate: [permissionGuard],
    data: { requiredPermission: [UserType.ADMIN], showNavbar: true, showFooter: true },
  },
  {
    path: 'reserved/add',
    loadComponent: () =>
      import('./add-reserved-domain-name/add-reserved-domain-name').then(
        (module) => module.AddReservedDomainName,
      ),
    canActivate: [permissionGuard],
    data: { requiredPermission: [UserType.ADMIN], showNavbar: true, showFooter: true },
  },
];
