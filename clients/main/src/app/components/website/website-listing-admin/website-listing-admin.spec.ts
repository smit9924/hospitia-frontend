import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { Website } from '../../../services/website/website';
import { WebsiteStatus } from '../../../types/enums/website';
import { WebsiteListingAdmin } from './website-listing-admin';

describe('WebsiteListingAdmin', () => {
  const items = [
    {
      guid: 'o1',
      name: 'Sunrise',
      isActive: true,
      subdomain: 'sunrise',
      websiteUrl: 'http://sunrise.x',
      websiteStatus: WebsiteStatus.PUBLISHED_WITH_CHANGES,
    },
    {
      guid: 'o2',
      name: 'Old House',
      isActive: false,
      subdomain: null,
      websiteUrl: null,
      websiteStatus: WebsiteStatus.NONE,
    },
  ];

  it('shows each website status and opens the website of an organization', async () => {
    await TestBed.configureTestingModule({
      imports: [WebsiteListingAdmin],
      providers: [
        provideRouter([]),
        {
          provide: Website,
          useValue: {
            listForAdmin: () => of({ items, totalCount: 2, pageNumber: 1, pageSize: 10 }),
          },
        },
      ],
    }).compileComponents();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(WebsiteListingAdmin);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const rows = Array.from(element.querySelectorAll('tr[mat-row]'));

    expect(rows[0].querySelector('.status-chip--warning')?.textContent).toBe('Unpublished changes');
    expect(rows[0].querySelector('a')?.getAttribute('href')).toBe('http://sunrise.x');
    expect(rows[1].textContent).toContain('No website');
    expect(rows[1].textContent).toContain('Inactive');
    expect(rows[1].querySelector('button')).toBeNull();

    rows[0].querySelector('button')!.click();
    expect(navigate).toHaveBeenCalledWith([appRoutes.websiteOverview], {
      queryParams: { organizationGuid: 'o1' },
    });
  });
});
