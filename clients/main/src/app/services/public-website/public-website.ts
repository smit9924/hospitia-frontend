import { HttpClient } from '@angular/common/http';
import { DOCUMENT, inject, Injectable, InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiRoutes } from '../../data/api-routes';
import { PublicWebsite as PublicWebsiteData } from '../../types/interfaces/website';
import { subdomainFromHost } from '../../utils/domain-name';

/** Subdomain of the organization site being visited (from the page's host), or null. */
export const PUBLIC_SITE_SUBDOMAIN = new InjectionToken<string | null>('PUBLIC_SITE_SUBDOMAIN', {
  providedIn: 'root',
  factory: () =>
    subdomainFromHost(inject(DOCUMENT).location.hostname, environment.organizationSiteHostSuffix),
});

/** HTTP client of the public organization site: reads a published website, no login. */
@Injectable({
  providedIn: 'root',
})
export class PublicWebsite {
  private readonly http = inject(HttpClient);

  getSite(subdomain: string): Observable<PublicWebsiteData> {
    return this.http.get<PublicWebsiteData>(apiRoutes.website.publicSite, {
      params: { subdomain },
    });
  }
}
