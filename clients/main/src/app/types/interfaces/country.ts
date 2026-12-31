import { PaginatedQuery, PaginatedResponse } from './pagination';
import { FormControl, FormGroup } from '@angular/forms';

export type CountrySortBy = 'name' | 'isoCode' | 'dialCode' | 'createdAt' | 'updatedAt';

/** The country of a contact number: what is needed to show the number. */
export interface CountryReference {
  guid: string;
  /** ISO 3166-1 alpha-2 code, e.g. "IN"; also names the flag image. */
  isoCode: string;
  name: string;
  /** Digits without "+", e.g. "91". Not unique: the US and Canada share "1". */
  dialCode: string;
}

/** Country used to fill country code drop-downs, with its contact number length. */
export interface CountryOption extends CountryReference {
  /** Allowed digits of a contact number, without the dial code. */
  contactNumberMinDigits: number;
  contactNumberMaxDigits: number;
}

/** A country as returned by the country management APIs. */
export interface CountryListItem extends CountryOption {
  createdAt: string;
  updatedAt: string;
}

/** A single country; while in use, its ISO and dial codes can't change. */
export interface CountryDetail extends CountryListItem {
  isInUse: boolean;
}

export type CountryCreateRequest = Omit<CountryOption, 'guid'>;

/** Updates the country identified by `guid` with the same fields as a create. */
export interface CountryUpdateRequest extends CountryCreateRequest {
  guid: string;
}

export type CountryListQuery = PaginatedQuery<CountrySortBy>;

export type CountryListResponse = PaginatedResponse<CountryListItem>;

export type CountryForm = FormGroup<{
  name: FormControl<string>;
  isoCode: FormControl<string>;
  dialCode: FormControl<string>;
  minDigits: FormControl<string>;
  maxDigits: FormControl<string>;
}>;
