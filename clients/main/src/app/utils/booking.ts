import { bookingStatusOptions, genderOptions, idProofTypeOptions } from '../data/booking-options';
import { BookingStatus, Gender, IdProofType } from '../types/enums/booking';
import { BookingStatusOption } from '../types/interfaces/booking';

/** Looks up the label and chip class of a booking status. */
export function getBookingStatusOption(status: BookingStatus): BookingStatusOption {
  return bookingStatusOptions.find((option) => option.value === status) ?? bookingStatusOptions[0];
}

/** Label of a gender, e.g. "Female". */
export function getGenderLabel(gender: Gender): string {
  return genderOptions.find((option) => option.value === gender)?.label ?? gender;
}

/** Label of an identity document type, e.g. "Passport". */
export function getIdProofTypeLabel(idProofType: IdProofType): string {
  return idProofTypeOptions.find((option) => option.value === idProofType)?.label ?? idProofType;
}
