import { PaginatedQuery, PaginatedResponse } from './pagination';
import { FormControl, FormGroup } from '@angular/forms';

export type CurrencyUnitSortBy =
  | 'currencyCode'
  | 'numericCode'
  | 'currencyName'
  | 'createdAt'
  | 'updatedAt';

/** A currency unit as returned by the currency unit management APIs. */
export interface CurrencyUnitListItem {
  guid: string;
  /** ISO 4217 alphabetic code, e.g. "INR". */
  currencyCode: string;
  /** ISO 4217 numeric code with leading zeros, e.g. "036". */
  numericCode: string;
  currencyName: string;
  /** Decimal places of the currency; null when ISO 4217 defines none. */
  minorUnit: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Compact currency unit used to fill currency drop-downs. */
export interface CurrencyUnitOption {
  guid: string;
  currencyCode: string;
  currencyName: string;
  minorUnit: number | null;
}

export interface CurrencyUnitCreateRequest {
  currencyCode: string;
  numericCode: string;
  currencyName: string;
  minorUnit: number | null;
}

/** Updates the currency unit identified by `guid` with the same fields as a create. */
export interface CurrencyUnitUpdateRequest extends CurrencyUnitCreateRequest {
  guid: string;
}

export type CurrencyUnitListQuery = PaginatedQuery<CurrencyUnitSortBy>;

export type CurrencyUnitListResponse = PaginatedResponse<CurrencyUnitListItem>;

export type CurrencyUnitForm = FormGroup<{
  currencyCode: FormControl<string>;
  numericCode: FormControl<string>;
  currencyName: FormControl<string>;
  minorUnit: FormControl<number | null>;
}>;
