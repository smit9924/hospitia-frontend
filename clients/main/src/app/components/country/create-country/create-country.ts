import { DecimalPipe } from '@angular/common';
import { appConstants } from '../../../data/app-constants';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { filter, finalize, merge, Observable } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { maxDigitsValidator } from '../../../directives/validators/max-digits/max-digits';
import { Country } from '../../../services/country/country';
import { Dialog } from '../../../services/dialog';
import { Snackbar } from '../../../services/snackbar';
import {
  BANNER_TYPES,
  GenericSnackbarDuration,
  GenericSnackbarType,
} from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import {
  CountryCreateRequest,
  CountryDetail,
  CountryListItem,
} from '../../../types/interfaces/country';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { formatDigitRange } from '../../../utils/contact-number';
import { Banner } from '../../common/banner/banner';
import { PageHeader } from '../../common/page-header/page-header';
import { CountryForm } from '../../../types/interfaces/country';

/** Limits shared with the backend (booking service `Country` model). */
const NAME_MAX_LENGTH = 100;
/** ISO 3166-1 alpha-2 code: two letters (stored uppercase). */
const ISO_CODE_PATTERN = /^[A-Za-z]{2}$/;

/**
 * Admin form to create a country, or edit one when the route has a
 * `guid` query parameter. Field rules mirror the backend's. While contact
 * numbers use the country, its ISO and dial codes are read-only.
 */
@Component({
  selector: 'app-create-country',
  imports: [
    PageHeader,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    Banner,
    DecimalPipe,
  ],
  templateUrl: './create-country.html',
  styleUrl: './create-country.scss',
})
export class CreateCountry implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly countryService = inject(Country);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);

  private readonly banner = viewChild<Banner>('formBanner');

  protected readonly nameMaxLength = NAME_MAX_LENGTH;

  protected readonly guid = signal<string | null>(null);
  protected readonly isEditMode = computed(() => !!this.guid());
  protected readonly titleText = computed(() =>
    this.isEditMode() ? $localize`Edit Country` : $localize`Create Country`,
  );
  protected readonly submitLabel = computed(() =>
    this.isEditMode() ? $localize`Save` : $localize`Create`,
  );
  protected readonly isLoadingCountry = signal(false);
  protected readonly countryNotFound = signal(false);
  protected readonly isSubmitting = signal(false);
  /** The saved country being edited, to tell what the admin changed. */
  private readonly savedCountry = signal<CountryDetail | null>(null);
  /** While contact numbers use the country, its ISO and dial codes can't change. */
  protected readonly areCodesLocked = computed(() => !!this.savedCountry()?.isInUse);
  protected readonly showForm = computed(() => !this.isLoadingCountry() && !this.countryNotFound());

  protected bannerMessage = '';

  protected readonly countryForm: CountryForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(NAME_MAX_LENGTH),
      ],
    }),
    isoCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(ISO_CODE_PATTERN)],
    }),
    dialCode: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(appConstants.contactNumber.dialCodePattern),
      ],
    }),
    minDigits: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(appConstants.contactNumber.digitsPattern),
      ],
    }),
    maxDigits: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(appConstants.contactNumber.digitsPattern),
        maxDigitsValidator(),
      ],
    }),
  });

  ngOnInit(): void {
    this.recheckMaxDigitsOnChange();
    const guid = this.route.snapshot.queryParamMap.get('guid');
    if (!guid) {
      return;
    }

    this.guid.set(guid);
    this.loadCountry(guid);
  }

  /** Keeps the ISO code uppercase while the user types. */
  protected uppercaseIsoCode(): void {
    const control = this.countryForm.controls.isoCode;
    const uppercaseValue = control.value.toUpperCase();
    if (uppercaseValue !== control.value) {
      control.setValue(uppercaseValue);
    }
  }

  protected onSubmit(): void {
    if (!this.countryForm.valid) {
      this.countryForm.markAllAsTouched();
      this.dialogService.openOkDialog(
        $localize`Validation Failed`,
        $localize`Please ensure all fields are filled out correctly before submitting the form.`,
      );
      return;
    }

    if (this.isEditMode()) {
      this.confirmAndUpdateCountry();
      return;
    }

    this.createCountry();
  }

  /** The maximum depends on the minimum and the dial code, so check it again when they change. */
  private recheckMaxDigitsOnChange(): void {
    const { minDigits, dialCode, maxDigits } = this.countryForm.controls;
    merge(minDigits.valueChanges, dialCode.valueChanges)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        maxDigits.updateValueAndValidity();
        if (maxDigits.value) {
          maxDigits.markAsTouched();
        }
      });
  }

  private loadCountry(guid: string): void {
    this.isLoadingCountry.set(true);
    this.countryNotFound.set(false);

    this.countryService
      .getCountry(guid)
      .pipe(finalize(() => this.isLoadingCountry.set(false)))
      .subscribe({
        next: (country) => {
          this.savedCountry.set(country);
          this.countryForm.setValue({
            name: country.name,
            isoCode: country.isoCode,
            dialCode: country.dialCode,
            minDigits: String(country.contactNumberMinDigits),
            maxDigits: String(country.contactNumberMaxDigits),
          });
        },
        error: (error: HttpErrorResponse) => {
          if (this.isNotFoundError(error) || error.status === HttpStatusCode.UnprocessableEntity) {
            this.countryNotFound.set(true);
            return;
          }
          throw error;
        },
      });
  }

  private createCountry(): void {
    this.submitCountry(
      this.countryService.create(this.buildCountryFields()),
      $localize`Country created successfully.`,
    );
  }

  private confirmAndUpdateCountry(): void {
    this.dialogService
      .openConfirmDialog($localize`Confirm Changes`, this.getConfirmationText())
      .afterClosed()
      .pipe(filter((confirmed): confirmed is true => confirmed === true))
      .subscribe(() => this.updateCountry());
  }

  /** When the number length changes, says that saved numbers must fit it too. */
  private getConfirmationText(): string {
    const saved = this.savedCountry();
    const { name, contactNumberMinDigits, contactNumberMaxDigits } = this.buildCountryFields();
    const isLengthChanged =
      contactNumberMinDigits !== saved?.contactNumberMinDigits ||
      contactNumberMaxDigits !== saved?.contactNumberMaxDigits;
    if (!isLengthChanged) {
      return $localize`Are you sure you want to save these changes?`;
    }
    const length = formatDigitRange(contactNumberMinDigits, contactNumberMaxDigits);
    return $localize`The new length (${length}:length: digits) will also apply to contact numbers already saved for ${name}:country:. Numbers that don't fit it will become invalid and must be corrected the next time their booking is edited. Do you want to save these changes?`;
  }

  private updateCountry(): void {
    const guid = this.guid();
    if (!guid) {
      return;
    }
    this.submitCountry(
      this.countryService.update({ guid, ...this.buildCountryFields() }),
      $localize`Country updated successfully.`,
    );
  }

  /** Runs a create or update request, then returns to the listing on success. */
  private submitCountry(saveRequest: Observable<CountryListItem>, successMessage: string): void {
    this.isSubmitting.set(true);
    saveRequest.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: () => {
        this.showSuccessSnackbar(successMessage);
        void this.router.navigateByUrl(appRoutes.countryListing);
      },
      error: (error: HttpErrorResponse) => this.handleSubmitError(error),
    });
  }

  /** Form values, trimmed and normalized, as sent on both create and update. */
  private buildCountryFields(): CountryCreateRequest {
    const formValue = this.countryForm.getRawValue();
    return {
      name: formValue.name.trim(),
      isoCode: formValue.isoCode.trim().toUpperCase(),
      dialCode: formValue.dialCode.trim(),
      contactNumberMinDigits: Number(formValue.minDigits),
      contactNumberMaxDigits: Number(formValue.maxDigits),
    };
  }

  private handleSubmitError(error: HttpErrorResponse): void {
    const errorResponse = error.error as ApiErrorResponse<unknown> | null;

    if (error.status === HttpStatusCode.UnprocessableEntity) {
      this.showBanner(
        $localize`Please ensure all fields are filled out correctly before submitting the form.`,
      );
      return;
    }

    if (errorResponse?.errorCode === ErrorCodes.COUNTRY_ALREADY_EXISTS) {
      const isoCode = this.countryForm.controls.isoCode.value.trim().toUpperCase();
      this.showBanner($localize`A country with the ISO code ${isoCode}:isoCode: already exists.`);
      return;
    }

    if (errorResponse?.errorCode === ErrorCodes.COUNTRY_CODES_LOCKED) {
      this.restoreLockedCodes();
      this.showBanner(
        $localize`The ISO code and dial code can't be changed while contact numbers use this country.`,
      );
      return;
    }

    if (this.isNotFoundError(error)) {
      this.countryNotFound.set(true);
      return;
    }

    throw error;
  }

  /** A contact number started using the country meanwhile: put its saved codes back, read-only. */
  private restoreLockedCodes(): void {
    const saved = this.savedCountry();
    if (!saved) {
      return;
    }
    this.savedCountry.set({ ...saved, isInUse: true });
    this.countryForm.patchValue({ isoCode: saved.isoCode, dialCode: saved.dialCode });
  }

  private isNotFoundError(error: HttpErrorResponse): boolean {
    return (
      error.status === HttpStatusCode.NotFound ||
      (error.error as ApiErrorResponse<unknown> | null)?.errorCode === ErrorCodes.COUNTRY_NOT_FOUND
    );
  }

  private showSuccessSnackbar(text: string): void {
    const snackbarConfigData = new GenericSnackbarConfigData({
      text,
      type: GenericSnackbarType.SUCCESS,
    });
    const snackbarConfig = new GenericSnackbarConfig({
      data: snackbarConfigData,
      duration: GenericSnackbarDuration.MEDIUM,
    });
    this.snackbarService.open(snackbarConfig);
  }

  private showBanner(message: string, type: BANNER_TYPES = BANNER_TYPES.ERROR): void {
    const banner = this.banner();
    if (!banner) {
      return;
    }
    this.bannerMessage = message;
    banner.type = type;
    banner.show();
  }
}
