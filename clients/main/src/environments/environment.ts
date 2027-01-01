export const environment = {
  production: false,
  tag: 'dev',
  version: 'DEVELOPMENT',
  authServiceBaseUrl: 'http://auth.localhost/api/v1',
  dashboardServiceBaseUrl: 'http://dashboard.localhost/api/v1',
  bookingServiceBaseUrl: 'http://booking.localhost/api/v1',
  forgotPasswordResendTimeoutSeconds: 0,
  emailVerificationResendTimeoutSeconds: 15,
  enableOwnerSignup: true,
  accountSetupMaxRetries: 10,
  accountSetupRetryIntervalSeconds: 1,
  // Organization websites live at `<subdomain>.main-client.localhost`; on such a host the
  // public-site app starts instead of the main app (see main.ts).
  organizationSiteHostSuffix: '.main-client.localhost',
  // Hospitia home page, linked from the public site's not-found page.
  platformHomeUrl: 'http://main-client.localhost',
};
