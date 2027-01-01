import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Dialog } from '../../../services/dialog';
import { DomainName } from '../../../services/domain-name/domain-name';
import { Snackbar } from '../../../services/snackbar';
import { DomainNameListing } from './domain-name-listing';

describe('DomainNameListing', () => {
  const service = { list: vi.fn(), removeReserved: vi.fn(() => of(null)) };
  const dialog = { openConfirmDialog: vi.fn(() => ({ afterClosed: () => of(true) })) };

  const render = async () => {
    await TestBed.configureTestingModule({
      imports: [DomainNameListing],
      providers: [
        provideRouter([]),
        { provide: DomainName, useValue: service },
        { provide: Dialog, useValue: dialog },
        { provide: Snackbar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(DomainNameListing);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service.list.mockReturnValue(
      of({
        items: [
          { guid: 'r', name: 'www', isReserved: true, organization: null },
          {
            guid: 'a',
            name: 'sunrise',
            isReserved: false,
            organization: { guid: 'o', name: 'Sunrise Guest House' },
          },
        ],
        totalCount: 2,
        pageNumber: 1,
        pageSize: 10,
      }),
    );
  });

  it('marks reserved names and shows the organization of assigned ones', async () => {
    const element = await render();
    const rows = Array.from(element.querySelectorAll('tr[mat-row]')).map((row) => row.textContent);

    expect(rows[0]).toContain('www');
    expect(rows[0]).toContain('Reserved');
    expect(rows[1]).toContain('Assigned');
    expect(rows[1]).toContain('Sunrise Guest House');
  });

  it('offers removal only for reserved names, after confirmation', async () => {
    const element = await render();
    const removeButtons = element.querySelectorAll<HTMLButtonElement>(
      'button[aria-label^="Remove reservation"]',
    );

    expect(removeButtons.length).toBe(1);
    removeButtons[0].click();

    expect(dialog.openConfirmDialog).toHaveBeenCalled();
    expect(service.removeReserved).toHaveBeenCalledWith('r');
  });
});
