import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  finalize,
  map,
  startWith,
  switchMap,
} from 'rxjs';
import { PageHeader } from '../../common/page-header/page-header';
import { Banner } from '../../common/banner/banner';
import { appRoutes } from '../../../data/app-routes';
import { Dialog } from '../../../services/dialog';
import { Snackbar } from '../../../services/snackbar';
import { User } from '../../../services/user/user';
import { Profile } from '../../../services/profile';
import { Organization } from '../../../services/organization/organization';
import { usernameAvailabilityValidator } from '../../../directives/validators/username-availability/username-availability';
import { usernameValidator } from '../../../directives/validators/username/username';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import {
  BANNER_TYPES,
  GenericSnackbarDuration,
  GenericSnackbarType,
} from '../../../types/enums/common';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { UserType } from '../../../types/enums/auth';
import { OrganizationListItem } from '../../../types/interfaces/organization';
import { ManagerCreateRequest, UserUpdateRequest } from '../../../types/interfaces/users';

/** Text typed into the organization search, or the organization picked from it. */
type OrganizationFieldValue = OrganizationListItem | string | null;

type ManagerForm = FormGroup<{
  firstName: FormControl<string>;
  lastName: FormControl<string>;
  username: FormControl<string>;
  email: FormControl<string>;
  organization: FormControl<OrganizationFieldValue>;
}>;

/** Valid only once an organization has been picked from the suggestions. */
function organizationSelectedValidator(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'object' && control.value !== null ? null : { required: true };
}

@Component({
  selector: 'app-create-manager',
  imports: [
    PageHeader,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatAutocompleteModule,
    ReactiveFormsModule,
    Banner,
    DecimalPipe,
  ],
  templateUrl: './create-manager.html',
  styleUrl: './create-manager.scss',
})
export class CreateManager implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(User);
  private readonly profileService = inject(Profile);
  private readonly organizationService = inject(Organization);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('formBanner') banner!: Banner;

  protected readonly firstNameMaxLength = 50;
  protected readonly lastNameMaxLength = 50;
  protected readonly usernameMaxLength = 50;
  protected readonly usernameMustBeLabel = $localize`Username`;

  protected readonly guid = signal<string | null>(null);
  protected readonly isEditMode = computed(() => !!this.guid());
  protected readonly titleText = computed(() =>
    this.isEditMode() ? $localize`Edit Manager` : $localize`Create Manager`,
  );
  protected readonly submitLabel = computed(() =>
    this.isEditMode() ? $localize`Save` : $localize`Create`,
  );
  protected readonly isLoadingUser = signal(false);
  protected readonly userNotFound = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly showForm = computed(() => !this.isLoadingUser() && !this.userNotFound());

  // Admins choose the manager's organization; owners always use their active organization.
  protected readonly requiresOrganizationSelection = computed(
    () => this.profileService.userProfile()?.role === UserType.ADMIN && !this.isEditMode(),
  );
  protected readonly organizationOptions = signal<OrganizationListItem[]>([]);
  protected readonly organizationDisplayName = (organization: OrganizationFieldValue): string =>
    typeof organization === 'string' ? organization : (organization?.name ?? '');

  protected bannerMessage = '';

  protected readonly managerForm = this.createManagerForm();

  ngOnInit(): void {
    const guid = this.route.snapshot.queryParamMap.get('guid');
    if (guid) {
      this.guid.set(guid);
    }

    this.setUpOrganizationField();

    if (guid) {
      this.loadUser(guid);
    }
  }

  protected onSubmit(): void {
    if (!this.managerForm.valid) {
      this.dialogService.openOkDialog(
        $localize`Validation Failed`,
        $localize`Please ensure all fields are filled out correctly before submitting the form.`,
      );
      return;
    }

    if (this.isEditMode()) {
      this.confirmAndSave();
      return;
    }

    this.createUser();
  }

  private createManagerForm(): ManagerForm {
    return new FormGroup({
      firstName: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(this.firstNameMaxLength),
        ],
      }),
      lastName: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(this.lastNameMaxLength),
        ],
      }),
      username: new FormControl(
        '',
        {
          nonNullable: true,
          validators: [
            Validators.required,
            Validators.minLength(3),
            Validators.maxLength(this.usernameMaxLength),
            usernameValidator(),
          ],
        },
        [usernameAvailabilityValidator(this.profileService, this.userService).bind(this)],
      ) as FormControl<string>,
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      organization: new FormControl<OrganizationFieldValue>(null, {
        validators: [organizationSelectedValidator],
      }),
    });
  }

  private setUpOrganizationField(): void {
    const organizationControl = this.managerForm.controls.organization;

    if (!this.requiresOrganizationSelection()) {
      organizationControl.disable();
      return;
    }

    organizationControl.valueChanges
      .pipe(
        startWith(organizationControl.value),
        map((value) => this.organizationDisplayName(value).trim()),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((searchTerm) =>
          this.organizationService.listAdmin({
            searchTerm,
            pageSize: 20,
            sortBy: 'name',
            sortDirection: 'asc',
            pageNumber: 1,
          }),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => this.organizationOptions.set(response.items));
  }

  private selectedOrganizationGuid(): string {
    if (!this.requiresOrganizationSelection()) {
      return this.organizationService.activeOrganization()?.guid ?? '';
    }

    const organization = this.managerForm.controls.organization.value;
    return typeof organization === 'object' && organization !== null ? organization.guid : '';
  }

  private loadUser(guid: string): void {
    this.isLoadingUser.set(true);
    this.userNotFound.set(false);

    this.userService
      .getManager(guid)
      .pipe(finalize(() => this.isLoadingUser.set(false)))
      .subscribe({
        next: (user) => {
          this.managerForm.patchValue({
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            email: user.email,
            username: user.username,
          });
          this.managerForm.controls.email.disable();
        },
        error: (error: HttpErrorResponse) => {
          if (
            error.status === HttpStatusCode.NotFound ||
            (error.error as ApiErrorResponse<unknown>)?.errorCode === ErrorCodes.USER_NOT_FOUND ||
            error.status === HttpStatusCode.UnprocessableEntity
          ) {
            this.userNotFound.set(true);
            return;
          }
          throw error;
        },
      });
  }

  private createUser(): void {
    const raw = this.managerForm.getRawValue();
    const payload: ManagerCreateRequest = {
      firstName: raw.firstName,
      lastName: raw.lastName,
      email: raw.email,
      username: raw.username,
      organizationGuid: this.selectedOrganizationGuid(),
    };

    this.isSubmitting.set(true);
    this.userService
      .createManager(payload)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.showSuccessSnackbar(
            $localize`Manager created successfully. A welcome email has been sent.`,
          );
          void this.router.navigateByUrl(appRoutes.managerListing);
        },
        error: (error: HttpErrorResponse) => this.handleSubmitError(error),
      });
  }

  private confirmAndSave(): void {
    this.dialogService
      .openConfirmDialog(
        $localize`Confirm Changes`,
        $localize`Are you sure you want to save these changes?`,
      )
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => {
          const guid = this.guid();
          if (!guid) {
            throw new Error('Missing guid for edit');
          }

          const raw = this.managerForm.getRawValue();
          const payload: UserUpdateRequest = {
            guid,
            firstName: raw.firstName,
            lastName: raw.lastName,
            username: raw.username,
          };

          this.isSubmitting.set(true);
          return this.userService
            .updateManager(payload)
            .pipe(finalize(() => this.isSubmitting.set(false)));
        }),
      )
      .subscribe({
        next: () => {
          this.showSuccessSnackbar($localize`Manager updated successfully.`);
          void this.router.navigateByUrl(appRoutes.managerListing);
        },
        error: (error: HttpErrorResponse) => this.handleSubmitError(error),
      });
  }

  private handleSubmitError(error: HttpErrorResponse): void {
    const errorRes = error.error as ApiErrorResponse<unknown>;

    if (error.status === HttpStatusCode.UnprocessableEntity) {
      this.showBanner(
        $localize`Please ensure all fields are filled out correctly before submitting the form.`,
      );
      return;
    }

    if (errorRes?.errorCode === ErrorCodes.USER_WITH_USENAME_ALREADY_EXIST) {
      this.showBanner($localize`Username is already taken. Please choose a different username.`);
      return;
    }

    if (errorRes?.errorCode === ErrorCodes.USER_WITH_EMAIL_ALREADY_EXIST) {
      this.showBanner($localize`Email is already registered. Please use a different email.`);
      return;
    }

    if (errorRes?.errorCode === ErrorCodes.USER_NOT_FOUND) {
      this.userNotFound.set(true);
      return;
    }

    throw error;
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
    this.bannerMessage = message;
    this.banner.type = type;
    this.banner.show();
  }
}
