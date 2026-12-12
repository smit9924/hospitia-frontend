import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { filter, finalize, Observable } from 'rxjs';
import { Dialog } from '../../../services/dialog';
import { Organization } from '../../../services/organization/organization';
import { Profile } from '../../../services/profile';
import { RoomAmenity } from '../../../services/room-amenity/room-amenity';
import { UserType } from '../../../types/enums/auth';
import { BANNER_TYPES } from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import { OrganizationReference, RoomAmenityListItem } from '../../../types/interfaces/room-amenity';
import { Banner } from '../../common/banner/banner';
import { OrganizationSelectionField } from '../../organization/organization-selection-field/organization-selection-field';

/** Whether an admin's new amenity is offered to everyone or to one organization. */
type AmenityAvailability = 'default' | 'organization';

type RoomAmenityFormGroup = FormGroup<{
  name: FormControl<string>;
  description: FormControl<string>;
  availability: FormControl<AmenityAvailability>;
  organization: FormControl<OrganizationReference | null>;
}>;

/**
 * Create/edit form for one room amenity, shared by the amenity page and the
 * "Add new amenity" dialog of the room type form.
 *
 * Who creates what:
 * - Admins choose between a default amenity (offered to every
 *   organization) and a custom amenity of one organization, unless
 *   `organizationForNewAmenity` fixes the organization.
 * - Owners and managers always create custom amenities of their active
 *   organization.
 *
 * Owners and managers cannot open default amenities: the backend refuses
 * them (e.g. a GUID typed into the URL), and the form then shows a
 * "managed by admins" message instead of the fields.
 */
@Component({
  selector: 'app-room-amenity-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatButtonModule,
    MatIconModule,
    Banner,
    OrganizationSelectionField,
    DecimalPipe,
  ],
  templateUrl: './room-amenity-form.html',
  styleUrl: './room-amenity-form.scss',
})
export class RoomAmenityForm implements OnInit {
  private readonly roomAmenityService = inject(RoomAmenity);
  private readonly dialogService = inject(Dialog);
  private readonly profileService = inject(Profile);
  private readonly organizationService = inject(Organization);

  private readonly banner = viewChild<Banner>('formBanner');

  /** GUID of the amenity to edit; null creates a new amenity. */
  readonly amenityGuid = input<string | null>(null);
  /** Fixes the organization of a new amenity (admin creating inline for a room type). */
  readonly organizationForNewAmenity = input<OrganizationReference | null>(null);
  /** Ask for confirmation before saving changes to an existing amenity. */
  readonly confirmBeforeUpdate = input(true);
  readonly showCancelButton = input(false);

  /** Emits the saved amenity after a successful create or update. */
  readonly saved = output<RoomAmenityListItem>();
  readonly cancelled = output<void>();

  protected readonly nameMaxLength = 100;
  protected readonly descriptionMaxLength = 500;

  protected readonly isAdmin = computed(
    () => this.profileService.userProfile()?.role === UserType.ADMIN,
  );
  /**
   * Organization a new amenity is created for when it is fixed: the given
   * organization, or a member's active organization. Null when an admin
   * chooses the scope.
   */
  protected readonly newAmenityOrganizationName = computed((): string | null => {
    const fixedOrganization = this.organizationForNewAmenity();
    if (fixedOrganization) {
      return fixedOrganization.name;
    }
    if (this.isAdmin()) {
      return null;
    }
    return this.organizationService.activeOrganization()?.name ?? null;
  });
  protected readonly isEditMode = computed(() => !!this.amenityGuid());
  protected readonly submitLabel = computed(() =>
    this.isEditMode() ? $localize`Save` : $localize`Create`,
  );

  protected readonly isLoadingAmenity = signal(false);
  protected readonly amenityNotFound = signal(false);
  protected readonly isSubmitting = signal(false);
  /** Amenity being edited, used to describe its scope. */
  protected readonly loadedAmenity = signal<RoomAmenityListItem | null>(null);
  /** Set when an owner or manager opens a default amenity, which only admins manage. */
  protected readonly amenityManagedByAdmins = signal(false);
  /** Admins pick the scope of a new amenity unless the organization is fixed. */
  protected readonly showAvailabilityChoice = computed(
    () => this.isAdmin() && !this.isEditMode() && !this.organizationForNewAmenity(),
  );
  protected readonly selectedAvailability = signal<AmenityAvailability>('default');

  protected bannerMessage = '';

  protected readonly amenityForm: RoomAmenityFormGroup = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(this.nameMaxLength),
      ],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(this.descriptionMaxLength)],
    }),
    availability: new FormControl<AmenityAvailability>('default', { nonNullable: true }),
    organization: new FormControl<OrganizationReference | null>(null),
  });

  ngOnInit(): void {
    this.amenityForm.controls.availability.valueChanges.subscribe((availability) =>
      this.applyAvailability(availability),
    );

    const amenityGuid = this.amenityGuid();
    if (amenityGuid) {
      this.loadAmenity(amenityGuid);
    }
  }

  protected onSubmit(): void {
    if (!this.amenityForm.valid) {
      this.amenityForm.markAllAsTouched();
      return;
    }

    if (!this.isEditMode()) {
      this.createAmenity();
      return;
    }

    if (!this.confirmBeforeUpdate()) {
      this.updateAmenity();
      return;
    }
    this.dialogService
      .openConfirmDialog(
        $localize`Confirm Changes`,
        $localize`Are you sure you want to save these changes?`,
      )
      .afterClosed()
      .pipe(filter((confirmed): confirmed is true => confirmed === true))
      .subscribe(() => this.updateAmenity());
  }

  protected onCancel(): void {
    this.cancelled.emit();
  }

  /** Choosing an organization is required only for an admin's organization-specific amenity. */
  private applyAvailability(availability: AmenityAvailability): void {
    this.selectedAvailability.set(availability);
    const organizationControl = this.amenityForm.controls.organization;
    if (availability === 'organization') {
      organizationControl.setValidators(Validators.required);
    } else {
      organizationControl.clearValidators();
      organizationControl.setValue(null);
    }
    organizationControl.updateValueAndValidity();
  }

  private loadAmenity(guid: string): void {
    this.isLoadingAmenity.set(true);
    this.amenityNotFound.set(false);
    this.amenityManagedByAdmins.set(false);

    this.roomAmenityService
      .getRoomAmenity(guid)
      .pipe(finalize(() => this.isLoadingAmenity.set(false)))
      .subscribe({
        next: (amenity) => {
          this.loadedAmenity.set(amenity);
          this.amenityForm.patchValue({
            name: amenity.name,
            description: amenity.description ?? '',
          });
        },
        error: (error: HttpErrorResponse) => {
          if (this.isManagedByAdminsError(error)) {
            this.amenityManagedByAdmins.set(true);
            return;
          }
          if (this.isNotFoundError(error) || error.status === HttpStatusCode.UnprocessableEntity) {
            this.amenityNotFound.set(true);
            return;
          }
          throw error;
        },
      });
  }

  private createAmenity(): void {
    const formValue = this.amenityForm.getRawValue();
    this.submitAmenity(
      this.roomAmenityService.create({
        name: formValue.name.trim(),
        description: formValue.description.trim() || null,
        organizationGuid: this.resolveOrganizationGuidForNewAmenity(),
      }),
    );
  }

  private updateAmenity(): void {
    const amenityGuid = this.amenityGuid();
    if (!amenityGuid) {
      return;
    }
    const formValue = this.amenityForm.getRawValue();
    this.submitAmenity(
      this.roomAmenityService.update({
        guid: amenityGuid,
        name: formValue.name.trim(),
        description: formValue.description.trim() || null,
      }),
    );
  }

  /** Runs a create or update request and emits the saved amenity on success. */
  private submitAmenity(saveRequest: Observable<RoomAmenityListItem>): void {
    this.isSubmitting.set(true);
    saveRequest.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (amenity) => this.saved.emit(amenity),
      error: (error: HttpErrorResponse) => this.handleSubmitError(error),
    });
  }

  /** Organization of a new admin-created amenity; null means a default amenity. */
  private resolveOrganizationGuidForNewAmenity(): string | null {
    const fixedOrganization = this.organizationForNewAmenity();
    if (fixedOrganization) {
      return fixedOrganization.guid;
    }
    if (this.isAdmin() && this.selectedAvailability() === 'organization') {
      return this.amenityForm.controls.organization.value?.guid ?? null;
    }
    // Owners and managers: the backend uses the active organization.
    return null;
  }

  private handleSubmitError(error: HttpErrorResponse): void {
    const errorResponse = error.error as ApiErrorResponse<unknown> | null;

    if (error.status === HttpStatusCode.UnprocessableEntity) {
      this.showErrorBanner(
        $localize`Please ensure all fields are filled out correctly before submitting the form.`,
      );
      return;
    }
    if (errorResponse?.errorCode === ErrorCodes.ROOM_AMENITY_ALREADY_EXISTS) {
      this.showErrorBanner($localize`A room amenity with this name already exists.`);
      return;
    }
    if (errorResponse?.errorCode === ErrorCodes.ROOM_AMENITY_NAME_USED_BY_DEFAULT) {
      this.showErrorBanner(
        $localize`A default room amenity with this name already exists. Default amenities are already available in the room type form.`,
      );
      return;
    }
    if (this.isManagedByAdminsError(error)) {
      this.amenityManagedByAdmins.set(true);
      return;
    }
    if (errorResponse?.errorCode === ErrorCodes.ORGANIZATION_NOT_FOUND) {
      this.showErrorBanner(
        $localize`The selected organization is no longer available. Please choose another one.`,
      );
      return;
    }
    if (this.isNotFoundError(error)) {
      this.amenityNotFound.set(true);
      return;
    }

    throw error;
  }

  /** The backend refuses default amenities to owners and managers. */
  private isManagedByAdminsError(error: HttpErrorResponse): boolean {
    return (
      (error.error as ApiErrorResponse<unknown> | null)?.errorCode ===
      ErrorCodes.ROOM_AMENITY_MODIFICATION_FORBIDDEN
    );
  }

  private isNotFoundError(error: HttpErrorResponse): boolean {
    return (
      (error.error as ApiErrorResponse<unknown> | null)?.errorCode ===
        ErrorCodes.ROOM_AMENITY_NOT_FOUND ||
      (error.status === HttpStatusCode.NotFound && this.isEditMode())
    );
  }

  private showErrorBanner(message: string): void {
    const banner = this.banner();
    if (!banner) {
      return;
    }
    this.bannerMessage = message;
    banner.type = BANNER_TYPES.ERROR;
    banner.show();
  }
}
