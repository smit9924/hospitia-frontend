import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** E.164: dial code and number together have at most 15 digits. */
export const MAX_TOTAL_DIGITS = 15;
/** Country calling code without "+": one to three digits, no leading zero. */
export const DIAL_CODE_PATTERN = /^[1-9][0-9]{0,2}$/;
/** A contact number's digit count: a whole number from 1 to 15. */
export const DIGITS_PATTERN = /^([1-9]|1[0-5])$/;

/**
 * Checks a contact number's maximum digit count against the controls beside it
 * in the same form group. Works with text and number controls.
 *
 * Errors:
 * - `belowMinimum`: the maximum is less than the minimum.
 * - `tooLongWithDialCode`: the dial code and the maximum exceed 15 digits together.
 *
 * NOTE:
 * - Empty and malformed values are skipped. Use Validators.required and
 *   Validators.pattern(DIGITS_PATTERN) for those.
 * - Angular doesn't re-run this when the other controls change, so call
 *   updateValueAndValidity() on this control when they do.
 *
 * @param minDigitsControlName Control with the minimum digit count.
 * @param dialCodeControlName Control with the dial code. The total length isn't
 *   checked when the group has no such control.
 */
export function maxDigitsValidator(
  minDigitsControlName = 'minDigits',
  dialCodeControlName = 'dialCode',
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const textOf = (source?: AbstractControl | null) => String(source?.value ?? '').trim();

    const maximumText = textOf(control);
    if (!DIGITS_PATTERN.test(maximumText)) {
      return null;
    }
    const maximum = Number(maximumText);

    const minimumText = textOf(control.parent?.get(minDigitsControlName));
    if (DIGITS_PATTERN.test(minimumText) && Number(minimumText) > maximum) {
      return { belowMinimum: true };
    }

    const dialCode = textOf(control.parent?.get(dialCodeControlName));
    if (DIAL_CODE_PATTERN.test(dialCode) && dialCode.length + maximum > MAX_TOTAL_DIGITS) {
      return { tooLongWithDialCode: true };
    }

    return null;
  };
}
