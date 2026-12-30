/// <reference types="@angular/localize" />

import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from './environments/environment';
import { subdomainFromHost } from './app/utils/domain-name';

// An organization's address (`<subdomain><site host suffix>`) starts the
// public-site app; any other host starts the main app. Each is loaded on
// demand, so neither downloads the other's code.
const isOrganizationSite =
  subdomainFromHost(window.location.hostname, environment.organizationSiteHostSuffix) !== null;

const start = isOrganizationSite
  ? Promise.all([
      import('./app/components/website/public-site/public-site'),
      import('./app/public-site.config'),
    ]).then(([{ PublicSite }, { publicSiteConfig }]) =>
      bootstrapApplication(PublicSite, publicSiteConfig),
    )
  : Promise.all([import('./app/app'), import('./app/app.config')]).then(
      ([{ App }, { appConfig }]) => bootstrapApplication(App, appConfig),
    );

start.catch((err) => console.error(err));
