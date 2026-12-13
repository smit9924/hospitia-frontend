import { ContactNumber, ContactNumberRequest } from '../types/interfaces/common';

/** Spaces, hyphens and parentheses people type or paste between the digits. */
const SEPARATORS = /[\s()-]/g;

/** The number as shown to users, e.g. "+91 9845012345". */
export function formatContactNumber(contactNumber: ContactNumber): string {
  return `+${contactNumber.country.dialCode} ${contactNumber.number}`;
}

/** The typed number without separators, e.g. "(98450)-12345" becomes "9845012345". */
export function normalizeContactNumber(text: string): string {
  return text.replace(SEPARATORS, '');
}

/** The allowed number of digits, e.g. "10" or "7–11". */
export function formatDigitRange(minDigits: number, maxDigits: number): string {
  return minDigits === maxDigits ? `${minDigits}` : `${minDigits}-${maxDigits}`;
}

/** The contact number as the booking API expects it. */
export function toContactNumberRequest(
  contactNumber: ContactNumber | null,
): ContactNumberRequest | null {
  return contactNumber && { countryGuid: contactNumber.country.guid, number: contactNumber.number };
}
