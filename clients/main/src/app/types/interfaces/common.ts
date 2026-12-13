import { GenericDialogButtonType } from '../enums/common';
import { ErrorCodes } from '../enums/error-codes';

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
