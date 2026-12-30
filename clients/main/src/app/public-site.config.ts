import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';

/**
 * Providers of the public-site app (see main.ts): only HTTP, without the
 * main app's interceptors (no login token, active organization or
 * full-screen loader) and without a router.
 */
export const publicSiteConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideHttpClient()],
};
