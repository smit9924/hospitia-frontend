import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { genderOptions, idProofTypeOptions } from '../../../data/booking-options';
import { Gender, IdProofType } from '../../../types/enums/booking';
import { BookingGuestInput } from '../../../types/interfaces/booking';
import { AddressInput } from '../../../types/interfaces/common';
import { formatAddress } from '../../../utils/address';
import { ageOn, parseIsoDate, toIsoDate } from '../../../utils/iso-date';

/** Limits shared with the backend (booking service `GuestDetail` model). */
const NAME_MAX_LENGTH = 100;
const PHONE_MIN_LENGTH = 7;
const PHONE_MAX_LENGTH = 20;
/** Digits, spaces, "+", "-", "(" and ")" (e.g. "+91 98450 12345"). */
const PHONE_PATTERN = /^[0-9+()\- ]+$/;
const EMAIL_MAX_LENGTH = 255;
const ID_PROOF_NUMBER_MAX_LENGTH = 50;
/** Letters, digits, spaces, "-" and "/" (e.g. "1234 5678 9012"). */
const ID_PROOF_NUMBER_PATTERN = /^[A-Za-z0-9 /-]+$/;
/** Address lines and landmark. */
const ADDRESS_TEXT_MAX_LENGTH = 255;
/** City, state and country. */
const ADDRESS_PLACE_MAX_LENGTH = 100;
const POSTAL_CODE_MAX_LENGTH = 7;
/** A whole number of up to 7 digits, without a leading zero. */
const POSTAL_CODE_PATTERN = /^[1-9][0-9]{0,6}$/;
const MAX_AGE_YEARS = 120;
/** Secondary guests younger than this on the check-in date may skip the ID proof. */
export const ID_PROOF_EXEMPT_UNDER_AGE_YEARS = 5;

/** Data passed to the guest dialog. */
export interface GuestDetailsDialogData {
  /** The guest to edit; absent when adding a guest. */
  guest?: BookingGuestInput;
  /**
   * The primary guest also needs a phone number and always an ID proof.
   * Secondary guests need an ID proof unless they are under 5 on the check-in date.
   */
  isPrimary: boolean;
  /** The booking's check-in date; the age for the ID proof rule is measured on it (today when null). */
  checkInDate?: Date | null;
  /**
   * The primary guest's address, offered to secondary guests through
   * "Address same as primary guest"; null when no primary guest is added yet.
   */
  primaryAddress?: AddressInput | null;
}

type AddressForm = FormGroup<{
  addressLine1: FormControl<string>;
  addressLine2: FormControl<string>;
  landmark: FormControl<string>;
  city: FormControl<string>;
  state: FormControl<string>;
  country: FormControl<string>;
  postalCode: FormControl<string>;
}>;

type GuestForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  gender: FormControl<Gender | null>;
  dateOfBirth: FormControl<Date | null>;
  phone: FormControl<string>;
  email: FormControl<string>;
  idProofType: FormControl<IdProofType | null>;
  idProofNumber: FormControl<string>;
  address: AddressForm;
  addressSameAsPrimary: FormControl<boolean>;
}>;

/** Requires the ID proof type and number together (or neither). */
function idProofPairValidator(group: AbstractControl): ValidationErrors | null {
  const form = group as GuestForm;
  const hasType = form.controls.idProofType.value !== null;
  const hasNumber = form.controls.idProofNumber.value.trim() !== '';
  return hasType === hasNumber ? null : { idProofPair: true };
}

/** Required text: whitespace alone counts as missing. */
function requiredText(maxLength: number): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(maxLength)],
  });
}

/** Trimmed text, or null when blank. */
function optionalText(value: string): string | null {
  return value.trim() || null;
}

/**
 * Popup form for one booking guest. Closes with the guest's details when
 * the user adds or saves, or with null when dismissed. The booking form
 * shows the result in its guest list; nothing is saved until the booking is.
 */
@Component({
  selector: 'app-guest-details-dialog',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    ReactiveFormsModule,
  ],
  templateUrl: './guest-details-dialog.html',
  styleUrl: './guest-details-dialog.scss',
})
export class GuestDetailsDialog implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<GuestDetailsDialog, BookingGuestInput | null>);
  private readonly data = inject<GuestDetailsDialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isPrimary = this.data.isPrimary;
  private readonly primaryAddress = this.data.primaryAddress ?? null;
  /** A secondary guest can use the primary guest's address once the primary guest is added. */
  protected readonly canLinkAddress = !this.isPrimary && !!this.primaryAddress;
  /** The primary guest's address on one line, shown instead of the fields while linked. */
  protected readonly primaryAddressText = this.primaryAddress
    ? formatAddress(this.primaryAddress)
    : '';
  /** Whether this guest uses the primary guest's address, so the address fields are hidden. */
  protected readonly isAddressLinked = signal(false);
  /** Whether the ID proof may be left out: only for a secondary guest under 5 on the check-in date. */
  protected readonly isIdProofOptional = signal(false);
  protected readonly isEditing = !!this.data.guest;
  protected readonly titleText = this.isPrimary
    ? $localize`Primary guest`
    : this.isEditing
      ? $localize`Edit guest`
      : $localize`Add guest`;
  protected readonly submitLabel = this.isEditing ? $localize`Save` : $localize`Add`;

  protected readonly genderOptions = genderOptions;
  protected readonly idProofTypeOptions = idProofTypeOptions;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;
  protected readonly phoneMaxLength = PHONE_MAX_LENGTH;
  protected readonly idProofNumberMaxLength = ID_PROOF_NUMBER_MAX_LENGTH;
  protected readonly addressTextMaxLength = ADDRESS_TEXT_MAX_LENGTH;
  protected readonly addressPlaceMaxLength = ADDRESS_PLACE_MAX_LENGTH;
  protected readonly postalCodeMaxLength = POSTAL_CODE_MAX_LENGTH;

  /** Birth dates offered by the date picker: at most 120 years ago, not in the future. */
  protected readonly maxBirthDate = new Date();
  protected readonly minBirthDate = new Date(
    this.maxBirthDate.getFullYear() - MAX_AGE_YEARS,
    this.maxBirthDate.getMonth(),
    this.maxBirthDate.getDate(),
  );

  protected readonly guestForm: GuestForm = new FormGroup(
    {
      firstName: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(NAME_MAX_LENGTH),
        ],
      }),
      lastName: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(NAME_MAX_LENGTH),
        ],
      }),
      gender: new FormControl<Gender | null>(null, { validators: [Validators.required] }),
      dateOfBirth: new FormControl<Date | null>(null, { validators: [Validators.required] }),
      phone: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.minLength(PHONE_MIN_LENGTH),
          Validators.maxLength(PHONE_MAX_LENGTH),
          Validators.pattern(PHONE_PATTERN),
        ],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.email, Validators.maxLength(EMAIL_MAX_LENGTH)],
      }),
      idProofType: new FormControl<IdProofType | null>(null),
      idProofNumber: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.maxLength(ID_PROOF_NUMBER_MAX_LENGTH),
          Validators.pattern(ID_PROOF_NUMBER_PATTERN),
        ],
      }),
      address: new FormGroup({
        addressLine1: requiredText(ADDRESS_TEXT_MAX_LENGTH),
        addressLine2: new FormControl('', {
          nonNullable: true,
          validators: [Validators.maxLength(ADDRESS_TEXT_MAX_LENGTH)],
        }),
        landmark: new FormControl('', {
          nonNullable: true,
          validators: [Validators.maxLength(ADDRESS_TEXT_MAX_LENGTH)],
        }),
        city: requiredText(ADDRESS_PLACE_MAX_LENGTH),
        state: requiredText(ADDRESS_PLACE_MAX_LENGTH),
        country: requiredText(ADDRESS_PLACE_MAX_LENGTH),
        postalCode: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required, Validators.pattern(POSTAL_CODE_PATTERN)],
        }),
      }),
      addressSameAsPrimary: new FormControl(false, { nonNullable: true }),
    },
    { validators: [idProofPairValidator] },
  );

  ngOnInit(): void {
    if (this.isPrimary) {
      // The primary guest is the contact person: phone is required.
      this.guestForm.controls.phone.addValidators(Validators.required);
    }
    this.setUpIdProofRequirement();
    const guest = this.data.guest;
    if (guest) {
      this.guestForm.setValue({
        firstName: guest.firstName,
        lastName: guest.lastName,
        gender: guest.gender,
        dateOfBirth: parseIsoDate(guest.dateOfBirth),
        phone: guest.phone ?? '',
        email: guest.email ?? '',
        idProofType: guest.idProofType,
        idProofNumber: guest.idProofNumber ?? '',
        address: {
          addressLine1: guest.address.addressLine1,
          addressLine2: guest.address.addressLine2 ?? '',
          landmark: guest.address.landmark ?? '',
          city: guest.address.city,
          state: guest.address.state,
          country: guest.address.country,
          postalCode: String(guest.address.postalCode),
        },
        addressSameAsPrimary: guest.addressSameAsPrimary,
      });
    }
    // After the guest is filled in: changing the checkbox clears the address.
    this.setUpAddressLink(guest);
    this.guestForm.updateValueAndValidity();
  }

  /**
   * "Address same as primary guest": ticked by default for a new secondary
   * guest once the primary guest is added; disabled until then. Ticking
   * shows the primary guest's address instead of the fields; unticking
   * shows them empty.
   */
  private setUpAddressLink(guest: BookingGuestInput | undefined): void {
    const { address, addressSameAsPrimary } = this.guestForm.controls;
    if (!this.canLinkAddress) {
      addressSameAsPrimary.setValue(false);
      addressSameAsPrimary.disable();
      return;
    }
    const linked = guest ? guest.addressSameAsPrimary : true;
    addressSameAsPrimary.setValue(linked);
    this.applyAddressLink(linked);
    addressSameAsPrimary.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((isLinked) => {
        address.reset();
        this.applyAddressLink(isLinked);
      });
  }

  /** Hides and disables the address fields while linked, so they don't block saving. */
  private applyAddressLink(isLinked: boolean): void {
    const { address } = this.guestForm.controls;
    this.isAddressLinked.set(isLinked);
    if (isLinked) {
      address.disable();
    } else {
      address.enable();
    }
  }

  /**
   * ID proof is required for every guest except a secondary guest under 5 on
   * the check-in date; re-checked whenever the date of birth changes.
   */
  private setUpIdProofRequirement(): void {
    const { dateOfBirth, idProofType, idProofNumber } = this.guestForm.controls;
    const apply = (birthDate: Date | null): void => {
      const optional = !this.isPrimary && !!birthDate && this.isUnderIdProofAge(birthDate);
      this.isIdProofOptional.set(optional);
      for (const control of [idProofType, idProofNumber]) {
        if (optional) {
          control.removeValidators(Validators.required);
        } else {
          control.addValidators(Validators.required);
        }
        control.updateValueAndValidity({ emitEvent: false });
      }
    };
    apply(dateOfBirth.value);
    dateOfBirth.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(apply);
  }

  private isUnderIdProofAge(birthDate: Date): boolean {
    const onDate = this.data.checkInDate ?? new Date();
    return ageOn(toIsoDate(birthDate), toIsoDate(onDate)) < ID_PROOF_EXEMPT_UNDER_AGE_YEARS;
  }

  /** Whether the "type and number together" rule failed (shown under the ID number). */
  protected hasIdProofPairError(): boolean {
    const { idProofNumber, idProofType } = this.guestForm.controls;
    return this.guestForm.hasError('idProofPair') && (idProofNumber.touched || idProofType.touched);
  }

  protected submit(): void {
    if (this.guestForm.invalid) {
      this.guestForm.markAllAsTouched();
      return;
    }
    const value = this.guestForm.getRawValue();
    const ownAddress: AddressInput = {
      addressLine1: value.address.addressLine1.trim(),
      addressLine2: optionalText(value.address.addressLine2),
      landmark: optionalText(value.address.landmark),
      city: value.address.city.trim(),
      state: value.address.state.trim(),
      country: value.address.country.trim(),
      postalCode: Number(value.address.postalCode),
    };
    this.dialogRef.close({
      ...(this.data.guest?.guid ? { guid: this.data.guest.guid } : {}),
      firstName: value.firstName.trim(),
      lastName: value.lastName.trim(),
      gender: value.gender as Gender,
      dateOfBirth: toIsoDate(value.dateOfBirth as Date),
      phone: optionalText(value.phone),
      email: optionalText(value.email),
      idProofType: value.idProofType,
      idProofNumber: optionalText(value.idProofNumber),
      address: this.isAddressLinked() && this.primaryAddress ? this.primaryAddress : ownAddress,
      addressSameAsPrimary: this.isAddressLinked(),
    });
  }

  protected close(): void {
    this.dialogRef.close(null);
  }
}
