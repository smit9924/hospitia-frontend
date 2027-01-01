import { Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission/permission-guard';
import { websiteUnsavedChangesGuard } from '../../guards/website-unsaved-changes/website-unsaved-changes-guard';
import { UserType } from '../../types/enums/auth';

const websiteRoles = [UserType.ADMIN, UserType.OWNER, UserType.MANAGER];

/**
 * Organization website pages (lazy-loaded under `/website`). Admins pass the
 * organization as `?organizationGuid=`; owners and managers always work on
 * their active organization.
 */
export const websiteRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./website-overview/website-overview').then((module) => module.WebsiteOverview),
    canActivate: [permissionGuard],
    data: { requiredPermission: websiteRoles, showNavbar: true, showFooter: true },
  },
  {
    // Full-screen builder: no app navigation, so the canvas gets the whole window.
    path: 'editor',
    loadComponent: () =>
      import('./website-editor/website-editor').then((module) => module.WebsiteEditor),
    canActivate: [permissionGuard],
    canDeactivate: [websiteUnsavedChangesGuard],
    data: { requiredPermission: websiteRoles, showNavbar: false, showFooter: false },
  },
  {
    path: 'listing/admin',
    loadComponent: () =>
      import('./website-listing-admin/website-listing-admin').then(
        (module) => module.WebsiteListingAdmin,
      ),
    canActivate: [permissionGuard],
    data: { requiredPermission: [UserType.ADMIN], showNavbar: true, showFooter: true },
  },
];
