import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Country } from '../../../services/country/country';
import { Dialog } from '../../../services/dialog';
import { Snackbar } from '../../../services/snackbar';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { CountryListItem } from '../../../types/interfaces/country';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';

import { CountryListing } from './country-listing';

const india: CountryListItem = {
  guid: 'country-in',
  isoCode: 'IN',
  name: 'India',
  dialCode: '91',
  contactNumberMinDigits: 10,
  contactNumberMaxDigits: 10,
  createdAt: '2026-12-13T00:00:00',
  updatedAt: '2026-12-13T00:00:00',
};
const china: CountryListItem = {
  ...india,
  guid: 'country-cn',
  isoCode: 'CN',
  name: 'China',
  dialCode: '86',
  contactNumberMinDigits: 7,
  contactNumberMaxDigits: 11,
};

describe('CountryListing', () => {
  let component: CountryListing;
  let fixture: ComponentFixture<CountryListing>;
  const countryService = { list: vi.fn(), delete: vi.fn() };
  const snackbarService = { open: vi.fn() };
  const dialogService = { openConfirmDialog: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    countryService.list.mockReturnValue(
      of({ items: [china, india], totalCount: 2, pageNumber: 1, pageSize: 10 }),
    );
    dialogService.openConfirmDialog.mockReturnValue({ afterClosed: () => of(true) });
    await TestBed.configureTestingModule({
      imports: [CountryListing],
      providers: [
        provideRouter([]),
        { provide: Country, useValue: countryService },
        { provide: Snackbar, useValue: snackbarService },
        { provide: Dialog, useValue: dialogService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CountryListing);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const rows = () =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tr.mat-mdc-row')).map(
      (row) => Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim()),
    );

  it('lists the countries by name with dial code and number length', () => {
    expect(countryService.list).toHaveBeenCalledWith(
      expect.objectContaining({ sortBy: 'name', sortDirection: 'asc', pageNumber: 1 }),
    );
    expect(rows().map((cells) => cells.slice(0, 4))).toEqual([
      ['China', 'CN', '+86', '7–11'],
      ['India', 'IN', '+91', '10'],
    ]);
  });

  it('shows the flag next to each country name', () => {
    const flags = (fixture.nativeElement as HTMLElement).querySelectorAll('td mat-icon');
    const names = Array.from(flags).map((icon) => icon.getAttribute('data-mat-icon-name'));

    expect(names).toContain('cn_4_3');
    expect(names).toContain('in_4_3');
  });

  it('explains why a country in use is not deleted', () => {
    countryService.delete.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 409, error: { errorCode: ErrorCodes.COUNTRY_IN_USE } }),
      ),
    );

    component['deleteCountry'](india);

    const config = snackbarService.open.mock.lastCall?.[0] as GenericSnackbarConfig;
    expect(config.data?.text).toBe(
      'This country is used by saved contact numbers and cannot be deleted.',
    );
  });
});
