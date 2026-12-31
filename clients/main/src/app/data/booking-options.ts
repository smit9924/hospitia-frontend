import { BookingStatus, Gender, IdProofType } from '../types/enums/booking';
import { BookingStatusOption } from '../types/interfaces/booking';
import { LabeledOption } from '../types/interfaces/common';

/** Booking statuses in lifecycle order (listing filter and chips). */
export const bookingStatusOptions: readonly BookingStatusOption[] = [
  {
    value: BookingStatus.CONFIRMED,
    label: $localize`Confirmed`,
    chipClass: 'status-chip--primary',
  },
  {
    value: BookingStatus.CHECKED_IN,
    label: $localize`Checked in`,
    chipClass: 'status-chip--active',
  },
  {
    value: BookingStatus.CHECKED_OUT,
    label: $localize`Checked out`,
    chipClass: 'status-chip--secondary',
  },
  {
    value: BookingStatus.CANCELLED,
    label: $localize`Cancelled`,
    chipClass: 'status-chip--inactive',
  },
];

/** Genders offered in the guest form. */
export const genderOptions: readonly LabeledOption<Gender>[] = [
  { value: Gender.FEMALE, label: $localize`Female` },
  { value: Gender.MALE, label: $localize`Male` },
  { value: Gender.OTHER, label: $localize`Other` },
];

/** Identity documents offered in the guest form. */
export const idProofTypeOptions: readonly LabeledOption<IdProofType>[] = [
  { value: IdProofType.AADHAAR, label: $localize`Aadhaar` },
  { value: IdProofType.PASSPORT, label: $localize`Passport` },
  { value: IdProofType.DRIVING_LICENCE, label: $localize`Driving licence` },
  { value: IdProofType.VOTER_ID, label: $localize`Voter ID` },
  { value: IdProofType.OTHER, label: $localize`Other` },
];
