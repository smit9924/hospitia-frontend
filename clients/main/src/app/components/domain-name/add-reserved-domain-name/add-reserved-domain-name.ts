import { Component, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import {
  DOMAIN_NAME_MAX_LENGTH,
  DOMAIN_NAME_MIN_LENGTH,
  DOMAIN_NAME_PATTERN,
} from '../../../data/domain-name-options';
import { DomainName } from '../../../services/domain-name/domain-name';
import { Snackbar } from '../../../services/snackbar';
import {
  BANNER_TYPES,
  GenericSnackbarDuration,
  GenericSnackbarType,
} from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { normalizeSubdomain } from '../../../utils/domain-name';
import {
  apiErrorCode,
  domainNameUnavailableMessages,
  websiteErrorMessage,
} from '../../../utils/website-errors';
import { Banner } from '../../common/banner/banner';
import { PageHeader } from '../../common/page-header/page-header';

/** Admin form that reserves a name, so no organization can use it as its web address. */
@Component({
  selector: 'app-add-reserved-domain-name',
  imports: [
    PageHeader,
    Banner,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './add-reserved-domain-name.html',
  styleUrl: './add-reserved-domain-name.scss',
})
export class AddReservedDomainName {
  private readonly domainNameService = inject(DomainName);
  private readonly router = inject(Router);
  private readonly snackbarService = inject(Snackbar);
  private readonly banner = viewChild<Banner>('formBanner');

  protected readonly titleText = $localize`Add reserved name`;
  protected readonly maxLength = DOMAIN_NAME_MAX_LENGTH;
  protected readonly invalidMessage = domainNameUnavailableMessages.invalid;
  protected readonly isSubmitting = signal(false);
  protected bannerMessage = '';

  protected readonly reservedNameForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(DOMAIN_NAME_MIN_LENGTH),
        Validators.maxLength(DOMAIN_NAME_MAX_LENGTH),
        Validators.pattern(DOMAIN_NAME_PATTERN),
      ],
    }),
  });
  protected readonly nameControl = this.reservedNameForm.controls.name;

  protected lowercaseName(): void {
    const lowercase = this.nameControl.value.toLowerCase();
    if (lowercase !== this.nameControl.value) {
      this.nameControl.setValue(lowercase);
    }
  }

  protected onSubmit(): void {
    if (!this.nameControl.valid) {
      this.nameControl.markAsTouched();
      return;
    }
    const name = normalizeSubdomain(this.nameControl.value);
    this.isSubmitting.set(true);
    this.domainNameService
      .addReserved({ name })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.snackbarService.open(
            new GenericSnackbarConfig({
              data: new GenericSnackbarConfigData({
                text: $localize`"${name}" is now reserved.`,
                type: GenericSnackbarType.SUCCESS,
              }),
              duration: GenericSnackbarDuration.MEDIUM,
            }),
          );
          void this.router.navigateByUrl(appRoutes.domainNameListing);
        },
        error: (error: unknown) => this.showBanner(this.errorMessage(error)),
      });
  }

  private errorMessage(error: unknown): string {
    switch (apiErrorCode(error)) {
      case ErrorCodes.DOMAIN_NAME_RESERVED:
        return $localize`This name is already reserved.`;
      case ErrorCodes.DOMAIN_NAME_TAKEN:
        return $localize`An organization already uses this name as its web address.`;
      default:
        return websiteErrorMessage(error);
    }
  }

  private showBanner(message: string): void {
    const banner = this.banner();
    if (!banner) {
      return;
    }
    this.bannerMessage = message;
    banner.type = BANNER_TYPES.ERROR;
    banner.show();
  }
}
