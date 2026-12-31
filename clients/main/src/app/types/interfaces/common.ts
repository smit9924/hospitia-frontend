import { GenericDialogButtonType } from '../enums/common';
import { ErrorCodes } from '../enums/error-codes';
import { CountryReference } from './country';

export interface ApiErrorResponse<T> {
  metadata: T;
  message: string;
  errorCode: ErrorCodes;
}

export interface GenericDialogButtonMetadata {
  label: string;
  closeOnClick: boolean;
  type: GenericDialogButtonType;
  iconName?: string;
  callback?: () => void;
}

/** Postal address fields as entered, shared by organizations and booking guests. */
export interface AddressInput {
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: number;
}

/** A saved address. */
export interface AddressDto extends AddressInput {
  guid: string;
}

/** A contact number: digits only, with the country that holds its dial code. */
export interface ContactNumber {
  /** Present once saved. */
  guid?: string;
  number: string;
  country: CountryReference;
}

/** A contact number as sent on save. */
export interface ContactNumberRequest {
  countryGuid: string;
  number: string;
}

/** A value with its display label (select options, chips). */
export interface LabeledOption<T> {
  value: T;
  label: string;
}

export interface SnackbarMeta {
  icon: string;
  ariaRole: 'alert' | 'status';
}
