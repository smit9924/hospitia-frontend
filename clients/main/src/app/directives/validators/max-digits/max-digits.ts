import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { appConstants } from '../../../data/app-constants';

/** E.164: dial code and number together have at most 15 digits. */
const MAX_TOTAL_DIGITS = 15;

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
 *   Validators.pattern(appConstants.contactNumber.digitsPattern) for those.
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
    if (!appConstants.contactNumber.digitsPattern.test(maximumText)) {
      return null;
    }
    const maximum = Number(maximumText);

    const minimumText = textOf(control.parent?.get(minDigitsControlName));
    if (
      appConstants.contactNumber.digitsPattern.test(minimumText) &&
      Number(minimumText) > maximum
    ) {
      return { belowMinimum: true };
    }

    const dialCode = textOf(control.parent?.get(dialCodeControlName));
    if (
      appConstants.contactNumber.dialCodePattern.test(dialCode) &&
      dialCode.length + maximum > MAX_TOTAL_DIGITS
    ) {
      return { tooLongWithDialCode: true };
    }

    return null;
  };
}
