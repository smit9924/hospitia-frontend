import { FormControl, FormGroup } from '@angular/forms';
import { maxDigitsValidator } from './max-digits';

describe('maxDigitsValidator', () => {
  const check = (minDigits: unknown, maxDigits: unknown, dialCode: unknown) => {
    const control = new FormGroup({
      minDigits: new FormControl(minDigits),
      dialCode: new FormControl(dialCode),
      maxDigits: new FormControl(maxDigits, maxDigitsValidator()),
    }).controls.maxDigits;
    control.updateValueAndValidity();
    return control.errors;
  };

  it.each([
    ['10', '10', '91', null],
    ['11', '10', '91', { belowMinimum: true }],
    [11, 10, 91, { belowMinimum: true }],
    ['7', '13', '91', null],
    ['7', '14', '91', { tooLongWithDialCode: true }],
  ])('min %s, max %s, dial code %s gives %o', (minDigits, maxDigits, dialCode, expected) => {
    expect(check(minDigits, maxDigits, dialCode)).toEqual(expected);
  });

  it.each(['', null, 'abc', '16'])('leaves the value %s to other validators', (maxDigits) => {
    expect(check('10', maxDigits, '91')).toBeNull();
  });

  it('ignores an empty or malformed minimum and dial code', () => {
    expect(check('', '15', '')).toBeNull();
    expect(check('abc', '15', '0')).toBeNull();
  });

  it('reads the controls by the given names', () => {
    const form = new FormGroup({
      shortest: new FormControl('8'),
      prefix: new FormControl('358'),
      longest: new FormControl('7', maxDigitsValidator('shortest', 'prefix')),
    });
    form.controls.longest.updateValueAndValidity();
    expect(form.controls.longest.errors).toEqual({ belowMinimum: true });

    form.controls.longest.setValue('13');
    expect(form.controls.longest.errors).toEqual({ tooLongWithDialCode: true });
  });

  it('passes when the control is alone', () => {
    expect(new FormControl('15', maxDigitsValidator()).errors).toBeNull();
  });
});
