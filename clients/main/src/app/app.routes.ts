import { Routes } from '@angular/router';
import { StyleGuide } from './components/style-guide/style-guide/style-guide';
import { Login } from './components/auth/login/login';
import { Signup } from './components/auth/signup/signup';
import { ForgotPassword } from './components/auth/forgot-password/forgot-password';
import { ResetPassword } from './components/auth/reset-password/reset-password';
import { VerifyEmail } from './components/auth/verify-email/verify-email';
import { OwnerDashboard } from './components/dashboards/owner-dashboard/owner-dashboard';
import { CustomerDashboard } from './components/dashboards/customer-dashboard/customer-dashboard';
import { ManagerDashboard } from './components/dashboards/manager-dashboard/manager-dashboard';
import { AdminDashboard } from './components/dashboards/admin-dashboard/admin-dashboard';
import { permissionGuard } from './guards/permission/permission-guard';
import { UserType } from './types/enums/auth';
import { NotFound } from './components/errors/not-found/not-found';
import { PermissionDeny } from './components/errors/permission-deny/permission-deny';
import { AccountSetupFailed } from './components/errors/account-setup-failed/account-setup-failed';
import { authRedirectionGuard } from './guards/auth-redirection/auth-redirection-guard';
import { Profile } from './components/profile/profile/profile';
import { LandingPage } from './components/landing-page/landing-page';
import { SettingPage } from './components/settings/setting-page/setting-page';
import { ChangePassword } from './components/settings/change-password/change-password';
import { DisplayAndAccessibility } from './components/settings/display-and-accessibility/display-and-accessibility';
import { PrivacyAndSecurity } from './components/settings/privacy-and-security/privacy-and-security';
import { AdminListing } from './components/listing/admin-listing/admin-listing';
import { OwnerListing } from './components/listing/owner-listing/owner-listing';
import { ManagerListing } from './components/listing/manager-listing/manager-listing';
import { CustomerListing } from './components/listing/customer-listing/customer-listing';
import { CreateAdmin } from './components/user-creation/create-admin/create-admin';
import { CreateOwner } from './components/user-creation/create-owner/create-owner';
import { CreateManager } from './components/user-creation/create-manager/create-manager';
import { CreateCustomer } from './components/user-creation/create-customer/create-customer';
import { OrganizationTypeListing } from './components/organization/organization-type-listing/organization-type-listing';
import { CreateOrganizationType } from './components/organization/create-organization-type/create-organization-type';
import { OrganizationListingAdmin } from './components/organization/organization-listing-admin/organization-listing-admin';
import { OrganizationListingOwner } from './components/organization/organization-listing-owner/organization-listing-owner';
import { OrganizationListingManager } from './components/organization/organization-listing-manager/organization-listing-manager';
import { CreateOrganization } from './components/organization/create-organization/create-organization';
import { RoomTypeListing } from './components/room-type/room-type-listing/room-type-listing';
import { CreateRoomType } from './components/room-type/create-room-type/create-room-type';
import { RoomListing } from './components/room/room-listing/room-listing';
import { CreateRoom } from './components/room/create-room/create-room';
import { BookingListing } from './components/booking/booking-listing/booking-listing';
import { CreateBooking } from './components/booking/create-booking/create-booking';
import { BookingDetails } from './components/booking/booking-details/booking-details';
import { RoomAmenityListing } from './components/room-amenity/room-amenity-listing/room-amenity-listing';
import { CreateRoomAmenity } from './components/room-amenity/create-room-amenity/create-room-amenity';
import { CurrencyUnitListing } from './components/currency-unit/currency-unit-listing/currency-unit-listing';
import { CountryListing } from './components/country/country-listing/country-listing';
import { CreateCurrencyUnit } from './components/currency-unit/create-currency-unit/create-currency-unit';
import { CreateCountry } from './components/country/create-country/create-country';
import { NoOrganization } from './components/onboarding/no-organization/no-organization';
import { organizationOnboardingGuard } from './guards/organization-onboarding/organization-onboarding-guard';

export const routes: Routes = [
  {
    path: 'style-guide',
    component: StyleGuide,
  },
  {
    path: '',
    component: LandingPage,
    data: {
      showNavbar: true,
      showFooter: true,
      publicLayout: true,
    },
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        component: Login,
        canActivate: [authRedirectionGuard],
      },
      {
        path: 'signup',
        component: Signup,
        canActivate: [authRedirectionGuard],
      },
      {
        path: 'forgot-password',
        component: ForgotPassword,
        canActivate: [authRedirectionGuard],
      },
      {
        path: 'reset-password',
        component: ResetPassword,
        canActivate: [authRedirectionGuard],
      },
      {
        path: 'verify-email',
        component: VerifyEmail,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          requireEmailVerified: false,
          requireActiveOrganization: false,
        },
      },
    ],
  },
  {
    // Blocking steps for owners/managers who have no active organization yet.
    path: 'onboarding',
    children: [
      {
        path: 'create-organization',
        component: CreateOrganization,
        canActivate: [permissionGuard, organizationOnboardingGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          requireActiveOrganization: false,
          onboardingFor: UserType.OWNER,
          onboarding: true,
          actingAsAdmin: false,
        },
      },
      {
        path: 'no-organization',
        component: NoOrganization,
        canActivate: [permissionGuard, organizationOnboardingGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          requireActiveOrganization: false,
          onboardingFor: UserType.MANAGER,
        },
      },
    ],
  },
  {
    path: 'dashboard',
    children: [
      {
        path: 'admin',
        component: AdminDashboard,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
        },
      },
      {
        path: 'owner',
        component: OwnerDashboard,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.OWNER],
        },
      },
      {
        path: 'manager',
        component: ManagerDashboard,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.MANAGER],
        },
      },
      {
        path: 'customer',
        component: CustomerDashboard,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.CUSTOMER],
        },
      },
    ],
    data: {
      showNavbar: true,
      showFooter: true,
    },
  },
  {
    path: 'profile',
    component: Profile,
    canActivate: [permissionGuard],
    data: {
      requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
      showNavbar: true,
      showFooter: true,
    },
  },
  {
    path: 'settings',
    children: [
      {
        path: '',
        component: SettingPage,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'display-and-accessibility',
        component: DisplayAndAccessibility,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'change-password',
        component: ChangePassword,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'privacy',
        component: PrivacyAndSecurity,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER, UserType.CUSTOMER],
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    path: 'users',
    children: [
      {
        path: 'create',
        children: [
          {
            path: 'admin',
            component: CreateAdmin,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'owner',
            component: CreateOwner,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'manager',
            component: CreateManager,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'customer',
            component: CreateCustomer,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'admins',
        component: AdminListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'owners',
        component: OwnerListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'managers',
        component: ManagerListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'customers',
        component: CustomerListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    path: 'organization',
    children: [
      {
        path: 'organization-type',
        children: [
          {
            path: 'create',
            component: CreateOrganizationType,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'listing',
            component: OrganizationTypeListing,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'room-type',
        children: [
          {
            path: 'listing',
            component: RoomTypeListing,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'create',
            component: CreateRoomType,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'room',
        children: [
          {
            path: 'listing',
            component: RoomListing,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'create',
            component: CreateRoom,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'room-amenity',
        children: [
          {
            path: 'listing',
            component: RoomAmenityListing,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'create',
            component: CreateRoomAmenity,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'listing',
        children: [
          {
            path: 'admin',
            component: OrganizationListingAdmin,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'owner',
            component: OrganizationListingOwner,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER],
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'manager',
            component: OrganizationListingManager,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'create',
        children: [
          {
            path: 'admin',
            component: CreateOrganization,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.ADMIN],
              actingAsAdmin: true,
              showNavbar: true,
              showFooter: true,
            },
          },
          {
            path: 'owner',
            component: CreateOrganization,
            canActivate: [permissionGuard],
            data: {
              requiredPermission: [UserType.OWNER],
              actingAsAdmin: false,
              showNavbar: true,
              showFooter: true,
            },
          },
        ],
      },
      {
        path: 'view',
        component: CreateOrganization,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          readOnlyRoute: true,
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    // Bookings of the active organization (every organization's for admins).
    path: 'booking',
    children: [
      {
        path: 'listing',
        component: BookingListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'create',
        component: CreateBooking,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'details',
        component: BookingDetails,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        // Guided check-in: guest photos and ID images (lazy: camera and upload code load on demand).
        path: 'check-in',
        loadComponent: () =>
          import('./components/booking/check-in/check-in').then((module) => module.CheckIn),
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN, UserType.OWNER, UserType.MANAGER],
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    path: 'currency-unit',
    children: [
      {
        path: 'listing',
        component: CurrencyUnitListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'create',
        component: CreateCurrencyUnit,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    path: 'country',
    children: [
      {
        path: 'listing',
        component: CountryListing,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
      {
        path: 'create',
        component: CreateCountry,
        canActivate: [permissionGuard],
        data: {
          requiredPermission: [UserType.ADMIN],
          showNavbar: true,
          showFooter: true,
        },
      },
    ],
  },
  {
    // Organization websites: overview, full-screen builder and the admin listing.
    path: 'website',
    loadChildren: () =>
      import('./components/website/website.routes').then((module) => module.websiteRoutes),
  },
  {
    // Organization subdomains and reserved names (admins only).
    path: 'domain-name',
    loadChildren: () =>
      import('./components/domain-name/domain-name.routes').then(
        (module) => module.domainNameRoutes,
      ),
  },
  {
    path: 'error',
    children: [
      {
        path: '403',
        component: PermissionDeny,
      },
      {
        path: '404',
        component: NotFound,
      },
      {
        // Blocking page like onboarding: no navbar, whose links need an active organization.
        path: 'account-setup',
        component: AccountSetupFailed,
        data: {
          showNavbar: false,
          showFooter: false,
        },
      },
    ],
    data: {
      showNavbar: true,
      showFooter: true,
    },
  },
  {
    path: '**',
    component: NotFound,
    data: {
      showNavbar: true,
      showFooter: true,
    },
  },
];
