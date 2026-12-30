import { environment } from '../../environments/environment';

const apiBaseUrls = {
  auth: environment.authServiceBaseUrl,
  user: environment.authServiceBaseUrl,
  dashboard: environment.dashboardServiceBaseUrl,
  booking: environment.bookingServiceBaseUrl,
} as const;

export const apiRoutes = {
  // Authentication related APIs
  auth: {
    login: `${apiBaseUrls.auth}/login`,
    refreshToken: `${apiBaseUrls.auth}/login/refresh-token`,
    forgotPassword: `${apiBaseUrls.auth}/login/forgot-password`,
    resetPassword: `${apiBaseUrls.auth}/login/reset-password`,
  },
  // ***End***

  users: {
    signup: `${apiBaseUrls.user}/users/signup`,
    signupCustomer: `${apiBaseUrls.user}/users/signup-customer`,
    profile: `${apiBaseUrls.user}/users/profile`,
    usernameAvailability: `${apiBaseUrls.user}/users/check-username-availability`,
    changePassword: `${apiBaseUrls.user}/users/change-password`,
    requestEmailVerificationOtp: `${apiBaseUrls.user}/users/request-email-verification-otp`,
    verifyEmailOtp: `${apiBaseUrls.user}/users/verify-email-otp`,
    listAdmins: `${apiBaseUrls.dashboard}/users/admins`,
    listOwners: `${apiBaseUrls.dashboard}/users/owners`,
    listManagers: `${apiBaseUrls.dashboard}/users/managers`,
    listCustomers: `${apiBaseUrls.dashboard}/users/customers`,
    getAdmin: (guid: string) => `${apiBaseUrls.user}/users/admins/${guid}`,
    createAdmin: `${apiBaseUrls.user}/users/admins`,
    updateAdmin: `${apiBaseUrls.user}/users/admins`,
    getOwner: (guid: string) => `${apiBaseUrls.user}/users/owners/${guid}`,
    createOwner: `${apiBaseUrls.user}/users/owners`,
    updateOwner: `${apiBaseUrls.user}/users/owners`,
    getManager: (guid: string) => `${apiBaseUrls.user}/users/managers/${guid}`,
    createManager: `${apiBaseUrls.user}/users/managers`,
    updateManager: `${apiBaseUrls.user}/users/managers`,
    getCustomer: (guid: string) => `${apiBaseUrls.user}/users/customers/${guid}`,
    createCustomer: `${apiBaseUrls.user}/users/customers`,
    updateCustomer: `${apiBaseUrls.user}/users/customers`,
  },

  organizationType: {
    upsert: `${apiBaseUrls.booking}/organization-type/create`,
    delete: (guid: string) => `${apiBaseUrls.booking}/organization-type/delete?guid=${guid}`,
    list: `${apiBaseUrls.booking}/organization-type`,
    get: (guid: string) => `${apiBaseUrls.booking}/organization-type/${guid}`,
  },

  organization: {
    createAdmin: `${apiBaseUrls.booking}/organization/create-by-admin`,
    createOwner: `${apiBaseUrls.booking}/organization/create-by-owner`,
    delete: (guid: string) => `${apiBaseUrls.booking}/organization/delete?guid=${guid}`,
    listAdmin: `${apiBaseUrls.booking}/organization/list-for-admin`,
    listOwner: `${apiBaseUrls.booking}/organization/list-for-owner`,
    listManager: `${apiBaseUrls.booking}/organization/manager`,
    memberships: `${apiBaseUrls.booking}/organization/memberships`,
    active: `${apiBaseUrls.booking}/organization/active`,
    get: (guid: string) => `${apiBaseUrls.booking}/organization/${guid}`,
  },

  roomType: {
    create: `${apiBaseUrls.booking}/room-type/create`,
    update: `${apiBaseUrls.booking}/room-type/update`,
    delete: `${apiBaseUrls.booking}/room-type/delete`,
    list: `${apiBaseUrls.booking}/room-type`,
    options: `${apiBaseUrls.booking}/room-type/options`,
    get: `${apiBaseUrls.booking}/room-type/detail`,
  },

  room: {
    create: `${apiBaseUrls.booking}/room/create`,
    update: `${apiBaseUrls.booking}/room/update`,
    delete: `${apiBaseUrls.booking}/room/delete`,
    list: `${apiBaseUrls.booking}/room`,
    get: `${apiBaseUrls.booking}/room/detail`,
    floorOverview: `${apiBaseUrls.booking}/room/floor-overview`,
    updateStatus: `${apiBaseUrls.booking}/room/update-status`,
  },
  booking: {
    list: `${apiBaseUrls.booking}/booking`,
    get: `${apiBaseUrls.booking}/booking/detail`,
    create: `${apiBaseUrls.booking}/booking/create`,
    update: `${apiBaseUrls.booking}/booking/update`,
    availableRooms: `${apiBaseUrls.booking}/booking/available-rooms`,
    checkIn: `${apiBaseUrls.booking}/booking/check-in`,
    replaceGuestMedia: `${apiBaseUrls.booking}/booking/guest-media/replace`,
    checkOut: `${apiBaseUrls.booking}/booking/check-out`,
    cancel: `${apiBaseUrls.booking}/booking/cancel`,
    todaySummary: `${apiBaseUrls.booking}/booking/today-summary`,
  },

  // Media library: uploads and authorized file content (never a public URL).
  media: {
    upload: `${apiBaseUrls.booking}/media/upload`,
    content: `${apiBaseUrls.booking}/media/content`,
  },

  // Permanent subdomains of organizations, and names the platform reserves.
  domainName: {
    checkAvailability: `${apiBaseUrls.booking}/domain-name/check-availability`,
    list: `${apiBaseUrls.booking}/domain-name/list`,
    reserved: `${apiBaseUrls.booking}/domain-name/reserved`,
  },

  // Organization websites (builder) and the public, unauthenticated site API.
  website: {
    root: `${apiBaseUrls.booking}/website`,
    listAdmin: `${apiBaseUrls.booking}/website/list-for-admin`,
    draft: `${apiBaseUrls.booking}/website/draft`,
    publish: `${apiBaseUrls.booking}/website/publish`,
    version: `${apiBaseUrls.booking}/website/version`,
    restore: `${apiBaseUrls.booking}/website/version/restore`,
    assetUpload: `${apiBaseUrls.booking}/website/asset/upload`,
    liveData: `${apiBaseUrls.booking}/website/live-data`,
    publicSite: `${apiBaseUrls.booking}/public/website`,
  },

  roomAmenity: {
    create: `${apiBaseUrls.booking}/room-amenity/create`,
    update: `${apiBaseUrls.booking}/room-amenity/update`,
    delete: `${apiBaseUrls.booking}/room-amenity/delete`,
    list: `${apiBaseUrls.booking}/room-amenity`,
    selectable: `${apiBaseUrls.booking}/room-amenity/selectable`,
    get: `${apiBaseUrls.booking}/room-amenity/detail`,
  },

  currencyUnit: {
    create: `${apiBaseUrls.booking}/currency-unit/create`,
    update: `${apiBaseUrls.booking}/currency-unit/update`,
    delete: `${apiBaseUrls.booking}/currency-unit/delete`,
    list: `${apiBaseUrls.booking}/currency-unit`,
    options: `${apiBaseUrls.booking}/currency-unit/options`,
    get: `${apiBaseUrls.booking}/currency-unit/detail`,
  },

  country: {
    create: `${apiBaseUrls.booking}/country/create`,
    update: `${apiBaseUrls.booking}/country/update`,
    delete: `${apiBaseUrls.booking}/country/delete`,
    list: `${apiBaseUrls.booking}/country`,
    options: `${apiBaseUrls.booking}/country/options`,
    get: `${apiBaseUrls.booking}/country/detail`,
  },
} as const;
