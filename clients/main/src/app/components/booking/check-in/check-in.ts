import { DatePipe } from '@angular/common';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, finalize } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { getGuestMediaTypeOption } from '../../../data/media-options';
import { FloorLabelPipe } from '../../../pipes/floor-label/floor-label-pipe';
import { Booking } from '../../../services/booking/booking';
import { Dialog } from '../../../services/dialog';
import { Loader } from '../../../services/loader';
import { Media } from '../../../services/media/media';
import { MediaDevices } from '../../../services/media-devices/media-devices';
import { Profile } from '../../../services/profile';
import { Snackbar } from '../../../services/snackbar';
import { UserType } from '../../../types/enums/auth';
import { BookingAction } from '../../../types/enums/booking';
import {
  BANNER_TYPES,
  GenericSnackbarDuration,
  GenericSnackbarType,
} from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { GuestMediaType, MediaSource } from '../../../types/enums/media';
import { BookingDetail, BookingGuest } from '../../../types/interfaces/booking';
import { CheckInSlot, CheckInStage } from '../../../types/interfaces/check-in';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import {
  ProgressLoaderState,
  ProgressLoaderStepStatus,
} from '../../../types/interfaces/progress-loader';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { checkMediaFile, mediaFileProblemMessage } from '../../../utils/media-file';
import { Banner } from '../../common/banner/banner';
import {
  CameraCaptureDialog,
  CameraCaptureDialogData,
} from '../../common/camera-capture-dialog/camera-capture-dialog';
import { PageHeader } from '../../common/page-header/page-header';
import { CheckInMediaSlot } from '../check-in-media-slot/check-in-media-slot';

/** A guest card of the page with its capture slots. */
interface CheckInGuest {
  guest: BookingGuest;
  isPrimary: boolean;
  slots: CheckInSlot[];
}

/**
 * Guided check-in: staff capture a photo of every guest and an image of
 * every ID proof (camera or file). Files stay in the browser until
 * "Complete check-in", which uploads the photos, then the ID images (each
 * stage in parallel), then checks the booking in with the uploaded files.
 * A failed upload is retried alone; uploaded files are never sent twice.
 */
@Component({
  selector: 'app-check-in',
  imports: [
    PageHeader,
    Banner,
    CheckInMediaSlot,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    DatePipe,
    FloorLabelPipe,
  ],
  templateUrl: './check-in.html',
  styleUrl: './check-in.scss',
})
export class CheckIn implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bookingService = inject(Booking);
  private readonly mediaService = inject(Media);
  private readonly matDialog = inject(MatDialog);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);
  private readonly profileService = inject(Profile);
  private readonly loaderService = inject(Loader);
  private readonly banner = viewChild<Banner>('checkInBanner');

  protected readonly bookingGuid = this.route.snapshot.queryParamMap.get('guid');
  protected readonly bookingDetailsRoute = appRoutes.bookingDetails;
  protected readonly bookingListingRoute = appRoutes.bookingListing;
  protected readonly canUseCamera = inject(MediaDevices).isSupported();

  protected readonly booking = signal<BookingDetail | null>(null);
  protected readonly isLoading = signal(true);
  /** Why the page can't check this booking in (not found, wrong status, ...). */
  protected readonly blockedMessage = signal<string | null>(null);
  protected readonly slots = signal<CheckInSlot[]>([]);
  protected readonly stage = signal<CheckInStage>('idle');
  protected readonly bannerMessage = signal('');

  protected readonly titleText = computed(() => {
    const reference = this.booking()?.reference;
    return reference ? $localize`Check in ${reference}:reference:` : $localize`Check in`;
  });
  protected readonly isCompleting = computed(() => this.stage() !== 'idle');
  protected readonly guests = computed((): CheckInGuest[] => {
    const booking = this.booking();
    if (!booking) {
      return [];
    }
    const slots = this.slots();
    return this.bookingGuests(booking).map(({ guest, isPrimary }) => ({
      guest,
      isPrimary,
      slots: slots.filter((slot) => slot.guestGuid === guest.guid),
    }));
  });
  protected readonly missingRequiredCount = computed(
    () => this.slots().filter((slot) => slot.required && !slot.file).length,
  );
  protected readonly canComplete = computed(
    () => !this.isCompleting() && this.missingRequiredCount() === 0,
  );
  /** What the full-screen progress loader shows while "Complete check-in" runs. */
  private readonly progressLoaderState = computed((): ProgressLoaderState | null => {
    const stage = this.stage();
    if (stage === 'idle') {
      return null;
    }
    const photos = this.progressOf(this.photoSlots());
    const idProofs = this.progressOf(this.idProofSlots());
    return {
      title: $localize`Checking in guests`,
      steps: [
        {
          label: $localize`Uploading guest photos (${photos.done}:done:/${photos.total}:total:)`,
          status: this.stepStatus(stage, 'photos'),
        },
        {
          label: $localize`Uploading ID proofs (${idProofs.done}:done:/${idProofs.total}:total:)`,
          status: this.stepStatus(stage, 'idProofs'),
        },
        { label: $localize`Checking in`, status: this.stepStatus(stage, 'checkingIn') },
      ],
    };
  });
  private readonly photoSlots = computed(() =>
    this.slots().filter((slot) => slot.file && slot.mediaType === GuestMediaType.GUEST_PHOTO),
  );
  private readonly idProofSlots = computed(() =>
    this.slots().filter((slot) => slot.file && slot.mediaType !== GuestMediaType.GUEST_PHOTO),
  );

  constructor() {
    // Show the check-in steps over the whole screen while they run.
    effect(() => {
      const state = this.progressLoaderState();
      if (state) {
        this.loaderService.showProgressLoader(state);
      } else {
        this.loaderService.hideProgressLoader();
      }
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.slots().forEach((slot) => this.revokePreview(slot));
      this.loaderService.hideProgressLoader();
    });
    if (!this.bookingGuid) {
      this.isLoading.set(false);
      this.blockedMessage.set($localize`The requested booking could not be found.`);
      return;
    }
    this.loadBooking(this.bookingGuid);
  }

  protected takePhoto(slot: CheckInSlot): void {
    const option = getGuestMediaTypeOption(slot.mediaType);
    this.matDialog
      .open<CameraCaptureDialog, CameraCaptureDialogData, File | null>(CameraCaptureDialog, {
        data: {
          title: $localize`${option.label}:mediaLabel: of ${slot.guestName}:guestName:`,
          fileName: option.captureFileName,
          facingMode: option.facingMode,
        },
        width: '720px',
        maxWidth: '95vw',
        panelClass: 'full-screen-dialog-mobile',
      })
      .afterClosed()
      .pipe(filter((file): file is File => !!file))
      .subscribe((file) => this.useFile(slot, file, MediaSource.CAMERA));
  }

  /** Checks a chosen file's size and type before keeping it. */
  protected async chooseFile(slot: CheckInSlot, file: File): Promise<void> {
    const option = getGuestMediaTypeOption(slot.mediaType);
    const problem = await checkMediaFile(file, option.category);
    if (problem) {
      this.updateSlot(slot.id, { problem: mediaFileProblemMessage(problem, option.category) });
      return;
    }
    this.useFile(slot, file, MediaSource.UPLOAD);
  }

  protected removeFile(slot: CheckInSlot): void {
    this.revokePreview(slot);
    this.updateSlot(slot.id, {
      file: null,
      previewUrl: null,
      problem: null,
      uploadStatus: 'idle',
      uploadPercent: 0,
      mediaGuid: null,
    });
  }

  /**
   * Uploads the guest photos, then the ID images (each stage in parallel,
   * skipping files already uploaded), then checks the booking in.
   */
  protected async complete(): Promise<void> {
    const booking = this.booking();
    if (!booking || !this.canComplete()) {
      return;
    }
    this.banner()?.hide();
    const uploaded =
      (await this.runUploadStage('photos', this.photoSlots())) &&
      (await this.runUploadStage('idProofs', this.idProofSlots()));
    if (!uploaded) {
      this.stage.set('idle');
      this.showErrorBanner($localize`Some files couldn't be uploaded. Retry the failed ones.`);
      return;
    }

    this.stage.set('checkingIn');
    this.bookingService
      .checkIn({
        guid: booking.guid,
        media: this.slots()
          .filter((slot) => slot.mediaGuid)
          .map((slot) => ({
            guestGuid: slot.guestGuid,
            mediaType: slot.mediaType,
            mediaGuid: slot.mediaGuid as string,
          })),
      })
      .pipe(finalize(() => this.stage.set('idle')))
      .subscribe({
        next: (checkedIn) => {
          this.showSnackbar($localize`Guests checked in for ${checkedIn.reference}:reference:.`);
          void this.router.navigate([appRoutes.bookingDetails], {
            queryParams: { guid: checkedIn.guid },
          });
        },
        error: (error: HttpErrorResponse) => this.handleCheckInError(error),
      });
  }

  /** Leaves without checking in, after confirming when captured files would be lost. */
  protected cancel(): void {
    const target = [appRoutes.bookingDetails];
    const queryParams = { guid: this.bookingGuid };
    if (!this.slots().some((slot) => slot.file && !slot.mediaGuid)) {
      void this.router.navigate(target, { queryParams });
      return;
    }
    this.dialogService
      .openConfirmDialog(
        $localize`Discard captured images?`,
        $localize`The photos and ID images taken on this page haven't been saved.`,
      )
      .afterClosed()
      .pipe(filter((confirmed): confirmed is true => confirmed === true))
      .subscribe(() => void this.router.navigate(target, { queryParams }));
  }

  private loadBooking(guid: string): void {
    this.isLoading.set(true);
    this.bookingService
      .getBooking(guid)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (booking) => {
          this.booking.set(booking);
          if (!booking.allowedActions.includes(BookingAction.CHECK_IN)) {
            this.blockedMessage.set(
              $localize`Booking ${booking.reference}:reference: can't be checked in now. Only a confirmed booking can be checked in, from its check-in date.`,
            );
            return;
          }
          this.slots.set(this.buildSlots(booking));
        },
        error: (error: HttpErrorResponse) => {
          const errorCode = (error.error as ApiErrorResponse<unknown> | null)?.errorCode;
          if (
            error.status === HttpStatusCode.NotFound ||
            error.status === HttpStatusCode.UnprocessableEntity ||
            errorCode === ErrorCodes.BOOKING_NOT_FOUND
          ) {
            this.blockedMessage.set($localize`The requested booking could not be found.`);
            return;
          }
          throw error;
        },
      });
  }

  /** A photo slot for every guest, plus ID front and back for guests with ID proof details. */
  private buildSlots(booking: BookingDetail): CheckInSlot[] {
    return this.bookingGuests(booking).flatMap(({ guest }) => {
      const hasIdProof = !!guest.idProofType;
      const types: [GuestMediaType, boolean][] = [[GuestMediaType.GUEST_PHOTO, true]];
      if (hasIdProof) {
        types.push([GuestMediaType.ID_PROOF_FRONT, true], [GuestMediaType.ID_PROOF_BACK, false]);
      }
      return types.map(([mediaType, required]) => ({
        id: `${guest.guid}:${mediaType}`,
        guestGuid: guest.guid,
        guestName: `${guest.firstName} ${guest.lastName}`,
        mediaType,
        required,
        file: null,
        source: MediaSource.UPLOAD,
        previewUrl: null,
        problem: null,
        uploadStatus: 'idle',
        uploadPercent: 0,
        mediaGuid: null,
      }));
    });
  }

  private bookingGuests(booking: BookingDetail): { guest: BookingGuest; isPrimary: boolean }[] {
    return [
      ...(booking.primaryGuest ? [{ guest: booking.primaryGuest, isPrimary: true }] : []),
      ...booking.secondaryGuests.map((guest) => ({ guest, isPrimary: false })),
    ];
  }

  private useFile(slot: CheckInSlot, file: File, source: MediaSource): void {
    this.revokePreview(slot);
    this.updateSlot(slot.id, {
      file,
      source,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      problem: null,
      uploadStatus: 'idle',
      uploadPercent: 0,
      mediaGuid: null,
    });
  }

  /** Uploads every slot of a stage that isn't uploaded yet, in parallel; true when all succeed. */
  private async runUploadStage(stage: CheckInStage, slots: CheckInSlot[]): Promise<boolean> {
    this.stage.set(stage);
    const results = await Promise.all(
      slots.filter((slot) => !slot.mediaGuid).map((slot) => this.upload(slot)),
    );
    return results.every(Boolean);
  }

  /** Uploads one slot's file, tracking its progress; resolves to whether it succeeded. */
  private upload(slot: CheckInSlot): Promise<boolean> {
    const file = slot.file;
    if (!file) {
      return Promise.resolve(false);
    }
    this.updateSlot(slot.id, { uploadStatus: 'uploading', uploadPercent: 0, problem: null });
    const isAdmin = this.profileService.userProfile()?.role === UserType.ADMIN;
    return new Promise((resolve) => {
      this.mediaService
        .upload({
          file,
          category: getGuestMediaTypeOption(slot.mediaType).category,
          source: slot.source,
          // Admins name the booking's organization; members upload to their active one.
          organizationGuid: isAdmin ? (this.booking()?.organization.guid ?? null) : null,
        })
        .subscribe({
          next: (event) => {
            if (event.kind === 'progress') {
              this.updateSlot(slot.id, { uploadPercent: event.percent });
            } else {
              this.updateSlot(slot.id, {
                uploadStatus: 'uploaded',
                uploadPercent: 100,
                mediaGuid: event.result.guid,
              });
            }
          },
          error: (error: unknown) => {
            this.updateSlot(slot.id, {
              uploadStatus: 'failed',
              problem: this.uploadErrorMessage(error, slot),
            });
            resolve(false);
          },
          complete: () => resolve(true),
        });
    });
  }

  private uploadErrorMessage(error: unknown, slot: CheckInSlot): string {
    const category = getGuestMediaTypeOption(slot.mediaType).category;
    const response = error instanceof HttpErrorResponse ? error : null;
    const errorCode = (response?.error as ApiErrorResponse<unknown> | null)?.errorCode;
    if (
      errorCode === ErrorCodes.MEDIA_FILE_TOO_LARGE ||
      response?.status === HttpStatusCode.PayloadTooLarge
    ) {
      return mediaFileProblemMessage('tooLarge', category);
    }
    if (errorCode === ErrorCodes.MEDIA_FILE_TYPE_NOT_ALLOWED) {
      return mediaFileProblemMessage('typeNotAllowed', category);
    }
    if (errorCode === ErrorCodes.MEDIA_FILE_EMPTY) {
      return mediaFileProblemMessage('empty', category);
    }
    return $localize`Upload failed. Check the connection and retry.`;
  }

  private handleCheckInError(error: HttpErrorResponse): void {
    switch ((error.error as ApiErrorResponse<unknown> | null)?.errorCode) {
      case ErrorCodes.BOOKING_CHECK_IN_MEDIA_MISSING:
        this.showErrorBanner($localize`Add every required photo and ID image, then try again.`);
        return;
      case ErrorCodes.GUEST_MEDIA_NOT_USABLE:
        // The uploaded files can't be reused; upload them again on the next try.
        this.slots.update((slots) =>
          slots.map((slot) => ({
            ...slot,
            mediaGuid: null,
            uploadStatus: 'idle',
            uploadPercent: 0,
          })),
        );
        this.showErrorBanner(
          $localize`Some files couldn't be used. Complete check-in again to upload them again.`,
        );
        return;
      case ErrorCodes.BOOKING_GUEST_NOT_IN_BOOKING:
        this.showErrorBanner(
          $localize`The booking's guests have changed. Reload the page to see them.`,
        );
        return;
      case ErrorCodes.BOOKING_INVALID_STATUS_TRANSITION:
        this.showErrorBanner(
          $localize`This booking can't be checked in. Only a confirmed booking can be checked in.`,
        );
        return;
      case ErrorCodes.BOOKING_CHECK_IN_TOO_EARLY:
        this.showErrorBanner($localize`Guests can check in from the check-in date.`);
        return;
      case ErrorCodes.BOOKING_NOT_FOUND:
        this.showErrorBanner($localize`This booking no longer exists.`);
        return;
      default:
        this.showErrorBanner($localize`Check-in failed. Please try again.`);
    }
  }

  /** A step is done once a later stage runs, active while its own stage runs, else pending. */
  private stepStatus(current: CheckInStage, step: CheckInStage): ProgressLoaderStepStatus {
    const order: CheckInStage[] = ['photos', 'idProofs', 'checkingIn'];
    const currentIndex = order.indexOf(current);
    const stepIndex = order.indexOf(step);
    if (currentIndex > stepIndex) {
      return 'done';
    }
    return currentIndex === stepIndex ? 'active' : 'pending';
  }

  private progressOf(slots: CheckInSlot[]): { done: number; total: number } {
    return { done: slots.filter((slot) => slot.mediaGuid).length, total: slots.length };
  }

  private updateSlot(id: string, changes: Partial<CheckInSlot>): void {
    this.slots.update((slots) =>
      slots.map((slot) => (slot.id === id ? { ...slot, ...changes } : slot)),
    );
  }

  private revokePreview(slot: CheckInSlot): void {
    const current = this.slots().find((item) => item.id === slot.id);
    if (current?.previewUrl) {
      URL.revokeObjectURL(current.previewUrl);
    }
  }

  private showErrorBanner(message: string): void {
    this.bannerMessage.set(message);
    const banner = this.banner();
    if (banner) {
      banner.type = BANNER_TYPES.ERROR;
      banner.show();
    }
  }

  private showSnackbar(text: string): void {
    this.snackbarService.open(
      new GenericSnackbarConfig({
        data: new GenericSnackbarConfigData({ text, type: GenericSnackbarType.SUCCESS }),
        duration: GenericSnackbarDuration.MEDIUM,
      }),
    );
  }
}
