import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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
});
