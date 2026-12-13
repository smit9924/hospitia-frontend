import { ContactNumber } from '../types/interfaces/common';
import {
  formatContactNumber,
  formatDigitRange,
  normalizeContactNumber,
  toContactNumberRequest,
} from './contact-number';

const contactNumber: ContactNumber = {
  guid: 'number-1',
  number: '9845012345',
  country: { guid: 'country-in', isoCode: 'IN', name: 'India', dialCode: '91' },
};

describe('contact number utils', () => {
  it('shows the dial code in front of the number', () => {
    expect(formatContactNumber(contactNumber)).toBe('+91 9845012345');
  });

  it.each([
    ['98450 12345', '9845012345'],
    ['(98450)-12345', '9845012345'],
    ['+91 98450 12345', '+919845012345'],
    ['  ', ''],
  ])('removes only separators from "%s"', (text, expected) => {
    expect(normalizeContactNumber(text)).toBe(expected);
  });

  it('shows one length, or a range', () => {
    expect(formatDigitRange(10, 10)).toBe('10');
    expect(formatDigitRange(7, 11)).toBe('7–11');
  });

  it('sends the country GUID and the number only', () => {
    expect(toContactNumberRequest(contactNumber)).toEqual({
      countryGuid: 'country-in',
      number: '9845012345',
    });
    expect(toContactNumberRequest(null)).toBeNull();
  });
});
