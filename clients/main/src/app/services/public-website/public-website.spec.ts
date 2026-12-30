import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiRoutes } from '../../data/api-routes';
import { PublicWebsite } from './public-website';

describe('PublicWebsite', () => {
  it('loads the published site of a subdomain', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(PublicWebsite).getSite('sunrise').subscribe();

    http.expectOne(`${apiRoutes.website.publicSite}?subdomain=sunrise`).flush({});
    http.verify();
  });
});
