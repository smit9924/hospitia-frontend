import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { ErrorCodes } from '../../../types/enums/error-codes';
import { CreateCurrencyUnit } from './create-currency-unit';

describe('CreateCurrencyUnit', () => {
  let component: CreateCurrencyUnit;
  let fixture: ComponentFixture<CreateCurrencyUnit>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateCurrencyUnit],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateCurrencyUnit);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('names the clashing code in its own words, never the server message', () => {
    const banner = vi.spyOn(
      component as unknown as { showBanner: (text: string) => void },
      'showBanner',
    );
    const conflict = (errorCode: ErrorCodes) =>
      new HttpErrorResponse({
        status: 409,
        error: { errorCode, message: 'Server message that must not be shown' },
      });
    component['currencyUnitForm'].controls.currencyCode.setValue('inr');
    component['currencyUnitForm'].controls.numericCode.setValue('356');

    component['handleSubmitError'](conflict(ErrorCodes.CURRENCY_UNIT_ALREADY_EXISTS));
    expect(banner).toHaveBeenLastCalledWith(
      'A currency unit with the currency code INR already exists.',
    );

    component['handleSubmitError'](conflict(ErrorCodes.CURRENCY_UNIT_NUMERIC_CODE_ALREADY_EXISTS));
    expect(banner).toHaveBeenLastCalledWith(
      'A currency unit with the numeric code 356 already exists.',
    );
  });

  it('keeps the form and its banner when saving fails validation', () => {
    const banner = vi.spyOn(
      component as unknown as { showBanner: (text: string) => void },
      'showBanner',
    );

    component['handleSubmitError'](new HttpErrorResponse({ status: 422, error: { detail: [] } }));

    expect(banner).toHaveBeenLastCalledWith(
      'Please ensure all fields are filled out correctly before submitting the form.',
    );
    expect(component['currencyUnitNotFound']()).toBe(false);
  });

  it('shows "Currency unit not found" instead of the form for a malformed guid', async () => {
    const malformedGuid = '0b6f7c3e-5d2a-4e8b-9f10-2a3b4c5d6e7f0';
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [CreateCurrencyUnit],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({ guid: malformedGuid }) },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CreateCurrencyUnit);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes(malformedGuid))
      .flush({ detail: [] }, { status: 422, statusText: 'Unprocessable Content' });
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Currency unit not found');
    expect(element.querySelector('form')).toBeNull();
  });
});
