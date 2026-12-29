import { Component, computed, input } from '@angular/core';
import { getGenderLabel, getIdProofTypeLabel } from '../../../data/booking-options';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { formatAddress } from '../../../utils/address';
import { formatContactNumber } from '../../../utils/contact-number';
import { ageOn, todayIsoDate } from '../../../utils/iso-date';

/**
 * One guest of a booking as a compact card: name, gender, age, contact,
 * address and ID proof (shown as given: masked in listings, full in the details).
 * Row actions (e.g. Edit, Remove) are projected with `[guestActions]`, and
 * photo / ID image controls (booking details) with `[guestMedia]`.
 */
@Component({
  selector: 'app-booking-guest-summary',
  templateUrl: './booking-guest-summary.html',
  styleUrl: './booking-guest-summary.scss',
})
export class BookingGuestSummary {
  readonly guest = input.required<BookingGuestInput>();
  readonly isPrimary = input(false);

  protected readonly fullName = computed(
    () => `${this.guest().firstName} ${this.guest().lastName}`,
  );
  /** Gender, age, phone and email, in that order, without the missing ones. */
  protected readonly details = computed(() => {
    const guest = this.guest();
    return [
      getGenderLabel(guest.gender),
      $localize`${ageOn(guest.dateOfBirth, todayIsoDate())} years`,
      guest.contactNumber && formatContactNumber(guest.contactNumber),
      guest.email,
    ].filter((detail): detail is string => !!detail);
  });
  protected readonly idProof = computed(() => {
    const { idProofType, idProofNumber } = this.guest();
    return idProofType && idProofNumber
      ? `${getIdProofTypeLabel(idProofType)} ${idProofNumber}`
      : null;
  });
  /** Home address, noting when it is the primary guest's. */
  protected readonly address = computed(() => {
    const guest = this.guest();
    return [
      formatAddress(guest.address),
      guest.addressSameAsPrimary ? $localize`Same as primary guest` : null,
    ]
      .filter((part): part is string => !!part)
      .join(' · ');
  });
}
