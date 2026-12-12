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
const ADDRESS_MAX_LENGTH = 500;
const NATIONALITY_MAX_LENGTH = 100;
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
  primaryAddress?: string | null;
}

type GuestForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  gender: FormControl<Gender | null>;
  dateOfBirth: FormControl<Date | null>;
  phone: FormControl<string>;
  email: FormControl<string>;
  idProofType: FormControl<IdProofType | null>;
  idProofNumber: FormControl<string>;
  address: FormControl<string>;
  addressSameAsPrimary: FormControl<boolean>;
  nationality: FormControl<string>;
}>;

/** Requires the ID proof type and number together (or neither). */
function idProofPairValidator(group: AbstractControl): ValidationErrors | null {
  const form = group as GuestForm;
  const hasType = form.controls.idProofType.value !== null;
  const hasNumber = form.controls.idProofNumber.value.trim() !== '';
  return hasType === hasNumber ? null : { idProofPair: true };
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
  /** Whether the address field shows the primary guest's address (read-only). */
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
  protected readonly addressMaxLength = ADDRESS_MAX_LENGTH;
  protected readonly nationalityMaxLength = NATIONALITY_MAX_LENGTH;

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
      address: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(ADDRESS_MAX_LENGTH),
        ],
      }),
      addressSameAsPrimary: new FormControl(false, { nonNullable: true }),
      nationality: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(NATIONALITY_MAX_LENGTH)],
      }),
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
    this.setUpAddressLink(guest);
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
        address: this.isAddressLinked() ? (this.primaryAddress ?? '') : (guest.address ?? ''),
        addressSameAsPrimary: this.isAddressLinked(),
        nationality: guest.nationality ?? '',
      });
    }
    this.guestForm.updateValueAndValidity();
  }

  /**
   * "Address same as primary guest": ticked by default for a new secondary
   * guest once the primary guest is added; disabled until then. Ticking
   * fills the address with the primary guest's; unticking clears it.
   */
  private setUpAddressLink(guest: BookingGuestInput | undefined): void {
    const { address, addressSameAsPrimary } = this.guestForm.controls;
    if (!this.canLinkAddress) {
      addressSameAsPrimary.disable();
      return;
    }
    const linked = guest ? guest.addressSameAsPrimary : true;
    this.isAddressLinked.set(linked);
    addressSameAsPrimary.setValue(linked);
    address.setValue(linked ? (this.primaryAddress ?? '') : '');
    addressSameAsPrimary.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((isLinked) => {
        this.isAddressLinked.set(isLinked);
        address.setValue(isLinked ? (this.primaryAddress ?? '') : '');
        address.markAsUntouched();
      });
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
      address: this.isAddressLinked() ? (this.primaryAddress ?? '') : value.address.trim(),
      addressSameAsPrimary: this.isAddressLinked(),
      nationality: optionalText(value.nationality),
    });
  }

  protected close(): void {
    this.dialogRef.close(null);
  }
}
