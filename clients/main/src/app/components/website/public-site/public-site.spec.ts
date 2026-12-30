import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import {
  PUBLIC_SITE_SUBDOMAIN,
  PublicWebsite,
} from '../../../services/public-website/public-website';
import { DisplayAndAccessibility } from '../../../services/display-and-accessibility/display-and-accessibility';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { PublicSite } from './public-site';

describe('PublicSite', () => {
  const site = {
    html: '<h1 data-hospitia-block="org-name"></h1>',
    css: '',
    organization: {
      name: 'Sunrise Guest House',
      description: null,
      address: {
        addressLine1: 'a',
        addressLine2: null,
        landmark: null,
        city: 'Pune',
        state: 'MH',
        country: 'India',
        postalCode: 1,
      },
    },
    roomTypes: [],
  };

  const render = async (subdomain: string | null, response = of(site)) => {
    const service = { getSite: vi.fn(() => response) };
    TestBed.configureTestingModule({
      providers: [
        { provide: PUBLIC_SITE_SUBDOMAIN, useValue: subdomain },
        { provide: PublicWebsite, useValue: service },
        // The theme service needs matchMedia, which the test DOM lacks.
        { provide: DisplayAndAccessibility, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(PublicSite);
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, service };
  };

  it('shows the published page and uses the organization name as the title', async () => {
    const { element, service } = await render('sunrise');

    expect(service.getSite).toHaveBeenCalledWith('sunrise');
    expect(element.querySelector('iframe')?.getAttribute('srcdoc')).toContain(
      'Sunrise Guest House',
    );
    expect(TestBed.inject(Title).getTitle()).toBe('Sunrise Guest House');
  });

  it.each([
    [ErrorCodes.PUBLIC_SITE_NOT_FOUND, "This website doesn't exist"],
    [ErrorCodes.PUBLIC_SITE_NOT_PUBLISHED, "This website isn't available yet"],
  ])('shows the not-found page for code %s', async (errorCode, heading) => {
    const failure = throwError(() => new HttpErrorResponse({ status: 404, error: { errorCode } }));
    const { element } = await render('sunrise', failure as never);

    expect(element.querySelector('h1')?.textContent).toBe(heading);
    expect(element.querySelector('iframe')).toBeNull();
  });

  it('shows the not-found page without calling the API when the host has no subdomain', async () => {
    const { element, service } = await render(null);

    expect(service.getSite).not.toHaveBeenCalled();
    expect(element.querySelector('h1')?.textContent).toBe("This website doesn't exist");
  });
});
