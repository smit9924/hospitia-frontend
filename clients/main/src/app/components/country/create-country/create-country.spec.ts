import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Country } from '../../../services/country/country';
import { Dialog } from '../../../services/dialog';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { CountryDetail } from '../../../types/interfaces/country';

import { CreateCountry } from './create-country';

const india: CountryDetail = {
  guid: 'country-in',
  isoCode: 'IN',
  name: 'India',
  dialCode: '91',
  contactNumberMinDigits: 10,
  contactNumberMaxDigits: 10,
  createdAt: '2026-12-13T00:00:00',
  updatedAt: '2026-12-13T00:00:00',
  isInUse: true,
};

describe('CreateCountry', () => {
  let component: CreateCountry;
  let fixture: ComponentFixture<CreateCountry>;
  let confirmed: boolean;
  const countryService = { getCountry: vi.fn(), create: vi.fn(), update: vi.fn() };
  const dialogService = { openConfirmDialog: vi.fn(), openOkDialog: vi.fn() };

  const render = async (guid?: string) => {
    await TestBed.configureTestingModule({
      imports: [CreateCountry],
      providers: [
        provideRouter([]),
        { provide: Country, useValue: countryService },
        { provide: Dialog, useValue: dialogService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap(guid ? { guid } : {}) },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CreateCountry);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };
  const element = () => fixture.nativeElement as HTMLElement;
  const form = () => component['countryForm'];
  const field = (name: string) =>
    element().querySelector<HTMLInputElement>(`input[formControlName="${name}"]`)!;
  const confirmationText = () => dialogService.openConfirmDialog.mock.lastCall?.[1] as string;

  beforeEach(() => {
    vi.clearAllMocks();
    confirmed = true;
    countryService.getCountry.mockReturnValue(of(india));
    countryService.create.mockReturnValue(of(india));
    countryService.update.mockReturnValue(of(india));
    dialogService.openConfirmDialog.mockImplementation(() => ({
      afterClosed: () => of(confirmed),
    }));
  });

  it('creates a country with trimmed, normalized fields', async () => {
    await render();
    form().setValue({
      name: ' India ',
      isoCode: 'in',
      dialCode: '91',
      minDigits: '10',
      maxDigits: '10',
    });

    component['onSubmit']();

    expect(countryService.create).toHaveBeenCalledWith({
      name: 'India',
      isoCode: 'IN',
      dialCode: '91',
      contactNumberMinDigits: 10,
      contactNumberMaxDigits: 10,
    });
  });

  it.each([
    ['dialCode', '1234', 'pattern'],
    ['dialCode', '091', 'pattern'],
    ['isoCode', 'IND', 'pattern'],
    ['minDigits', '11', 'belowMinimum'],
    ['maxDigits', '14', 'tooLongWithDialCode'],
    ['maxDigits', '16', 'pattern'],
  ] as const)('refuses %s "%s"', async (name, value, error) => {
    await render('country-in');
    form().controls[name].setValue(value);

    const failing = name === 'minDigits' ? form().controls.maxDigits : form().controls[name];
    expect(failing.hasError(error)).toBe(true);
    expect(form().valid).toBe(false);
  });

  it('makes the codes of a country in use read-only, and says why', async () => {
    await render('country-in');

    expect(field('isoCode').readOnly).toBe(true);
    expect(field('dialCode').readOnly).toBe(true);
    expect(field('maxDigits').readOnly).toBe(false);
    expect(element().textContent).toContain(
      "Can't be changed while contact numbers use this country",
    );
  });

  it('warns that saved numbers can become invalid when the length changes', async () => {
    await render('country-in');
    form().patchValue({ minDigits: '10', maxDigits: '11' });

    component['onSubmit']();

    expect(confirmationText()).toBe(
      "The new length (10-11 digits) will also apply to contact numbers already saved for India. Numbers that don't fit it will become invalid and must be corrected the next time their booking is edited. Do you want to save these changes?",
    );
    expect(countryService.update).toHaveBeenCalledWith(
      expect.objectContaining({ guid: 'country-in', contactNumberMaxDigits: 11 }),
    );
  });

  it('saves nothing when the confirmation is cancelled', async () => {
    confirmed = false;
    await render('country-in');
    form().patchValue({ maxDigits: '11' });

    component['onSubmit']();

    expect(countryService.update).not.toHaveBeenCalled();
  });

  it('asks the standard question when the length is unchanged', async () => {
    await render('country-in');
    form().patchValue({ name: 'Bharat' });

    component['onSubmit']();

    expect(confirmationText()).toBe('Are you sure you want to save these changes?');
  });

  it('puts the codes back when the country came into use meanwhile', async () => {
    countryService.getCountry.mockReturnValue(of({ ...india, isInUse: false }));
    countryService.update.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { errorCode: ErrorCodes.COUNTRY_CODES_LOCKED },
          }),
      ),
    );
    await render('country-in');
    form().patchValue({ dialCode: '92' });

    component['onSubmit']();
    await fixture.whenStable();

    expect(form().controls.dialCode.value).toBe('91');
    expect(field('dialCode').readOnly).toBe(true);
  });

  it('shows "Country not found" instead of the form for a malformed guid', async () => {
    countryService.getCountry.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { detail: [] } })),
    );
    await render('not-a-guid');

    expect(element().textContent).toContain('Country not found');
    expect(element().querySelector('form')).toBeNull();
  });
});
