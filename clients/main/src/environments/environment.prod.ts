export const environment = {
  production: true,
  tag: 'prod',
  version: '0.0.0',
  authServiceBaseUrl: 'https://auth.hospitia.in/api/v1',
  dashboardServiceBaseUrl: 'https://dashboard.hospitia.in/api/v1',
  bookingServiceBaseUrl: 'https://booking.hospitia.in/api/v1',
  forgotPasswordResendTimeoutSeconds: 30,
  emailVerificationResendTimeoutSeconds: 30,
  enableOwnerSignup: true,
  accountSetupMaxRetries: 10,
  accountSetupRetryIntervalSeconds: 1,
  // Organization websites live at `<subdomain>.hospitia.in`; on such a host the
  // public-site app starts instead of the main app (see main.ts).
  organizationSiteHostSuffix: '.hospitia.in',
  // Hospitia home page, linked from the public site's not-found page.
  platformHomeUrl: 'https://hospitia.in',
};
