import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { filter, last, switchMap } from 'rxjs';
import { guestMediaTypeOptions } from '../../../data/media-options';
import { Booking } from '../../../services/booking/booking';
import { FilePreview } from '../../../services/file-preview/file-preview';
import { Media } from '../../../services/media/media';
import { MediaDevices } from '../../../services/media-devices/media-devices';
import { Snackbar } from '../../../services/snackbar';
import { GenericSnackbarDuration, GenericSnackbarType } from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { GuestMediaType, MediaSource } from '../../../types/enums/media';
import { BookingDetail, BookingGuest, GuestMedia } from '../../../types/interfaces/booking';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import {
  checkMediaFile,
  mediaAcceptAttribute,
  mediaFileProblemMessage,
} from '../../../utils/media-file';
import { CameraCaptureDialog } from '../../common/camera-capture-dialog/camera-capture-dialog';
import { getGuestMediaTypeOption } from '../../../utils/guest-media';
import { CameraCaptureDialogData, GuestMediaTypeOption } from '../../../types/interfaces/media';

/**
 * A guest's photo and ID images on the booking details: "View photo" and
 * "View ID image" open the shared preview (files are fetched only then);
 * while the booking is checked in, "Replace" takes or uploads a new file.
 */
@Component({
  selector: 'app-guest-media-actions',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './guest-media-actions.html',
  styleUrl: './guest-media-actions.scss',
})
export class GuestMediaActions {
  private readonly mediaService = inject(Media);
  private readonly bookingService = inject(Booking);
  private readonly filePreview = inject(FilePreview);
  private readonly matDialog = inject(MatDialog);
  private readonly snackbarService = inject(Snackbar);
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  readonly booking = input.required<BookingDetail>();
  readonly guest = input.required<BookingGuest>();
  /** Whether files can be replaced (the booking is checked in). */
  readonly canReplace = input(false);
  /** Emits the updated booking after a file was replaced. */
  readonly bookingChange = output<BookingDetail>();

  protected readonly canUseCamera = inject(MediaDevices).isSupported();
  protected readonly isSaving = signal(false);
  protected readonly photo = computed(() => this.mediaOf(GuestMediaType.GUEST_PHOTO));
  protected readonly idImages = computed(() =>
    [GuestMediaType.ID_PROOF_FRONT, GuestMediaType.ID_PROOF_BACK]
      .map((type) => this.mediaOf(type))
      .filter((media): media is GuestMedia => !!media),
  );
  protected readonly hasIdProof = computed(() => !!this.guest().idProofType);
  /** Media slots this guest can have: a photo, plus ID front and back with ID proof details. */
  protected readonly replaceOptions = computed(() =>
    guestMediaTypeOptions.filter(
      (option) => option.value === GuestMediaType.GUEST_PHOTO || this.hasIdProof(),
    ),
  );
  protected readonly guestName = computed(
    () => `${this.guest().firstName} ${this.guest().lastName}`,
  );
  protected readonly viewPhotoLabel = computed(
    () => $localize`View photo of ${this.guestName()}:guestName:`,
  );
  protected readonly viewIdLabel = computed(
    () => $localize`View ID image of ${this.guestName()}:guestName:`,
  );
  protected readonly replaceLabel = computed(
    () => $localize`Replace photo or ID image of ${this.guestName()}:guestName:`,
  );
  protected readonly fileInputLabel = computed(
    () => $localize`Replacement file for ${this.guestName()}:guestName:`,
  );
  protected readonly accept = signal('');

  /** Slot the hidden file input is choosing a file for. */
  private uploadTarget: GuestMediaTypeOption | null = null;

  protected viewPhoto(): void {
    const photo = this.photo();
    if (photo) {
      this.filePreview.open(this.mediaService.toPreviewSource(photo));
    }
  }

  protected viewIdImages(): void {
    const sources = this.idImages().map((media) =>
      this.mediaService.toPreviewSource(media, getGuestMediaTypeOption(media.mediaType).label),
    );
    if (sources.length) {
      this.filePreview.open(sources);
    }
  }

  protected takePhoto(option: GuestMediaTypeOption): void {
    this.matDialog
      .open<CameraCaptureDialog, CameraCaptureDialogData, File | null>(CameraCaptureDialog, {
        data: {
          title: $localize`${option.label}:mediaLabel: of ${this.guestName()}:guestName:`,
          fileName: option.captureFileName,
          facingMode: option.facingMode,
        },
        width: '720px',
        maxWidth: '95vw',
        panelClass: 'full-screen-dialog-mobile',
      })
      .afterClosed()
      .pipe(filter((file): file is File => !!file))
      .subscribe((file) => this.replace(option, file, MediaSource.CAMERA));
  }

  protected chooseFile(option: GuestMediaTypeOption): void {
    this.uploadTarget = option;
    this.accept.set(mediaAcceptAttribute(option.category));
    // Let the input pick up the new accept list before opening the picker.
    queueMicrotask(() => this.fileInput().nativeElement.click());
  }

  protected async onFileInput(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const option = this.uploadTarget;
    if (!file || !option) {
      return;
    }
    const problem = await checkMediaFile(file, option.category);
    if (problem) {
      this.showSnackbar(
        mediaFileProblemMessage(problem, option.category),
        GenericSnackbarType.ERROR,
      );
      return;
    }
    this.replace(option, file, MediaSource.UPLOAD);
  }

  /** Uploads the new file, then makes it the guest's current one. */
  private replace(option: GuestMediaTypeOption, file: File, source: MediaSource): void {
    const booking = this.booking();
    this.isSaving.set(true);
    this.mediaService
      .upload({
        file,
        category: option.category,
        source,
        organizationGuid: booking.organization.guid,
      })
      .pipe(
        last(),
        switchMap((event) =>
          this.bookingService.replaceGuestMedia({
            guid: booking.guid,
            guestGuid: this.guest().guid,
            mediaType: option.value,
            mediaGuid: event.kind === 'done' ? event.result.guid : '',
          }),
        ),
      )
      .subscribe({
        next: (updated) => {
          this.isSaving.set(false);
          this.showSnackbar(
            $localize`${option.label}:mediaLabel: of ${this.guestName()}:guestName: saved.`,
            GenericSnackbarType.SUCCESS,
          );
          this.bookingChange.emit(updated);
        },
        error: (error: HttpErrorResponse) => {
          this.isSaving.set(false);
          this.showSnackbar(this.errorMessage(error, option), GenericSnackbarType.ERROR);
        },
      });
  }

  private errorMessage(error: HttpErrorResponse, option: GuestMediaTypeOption): string {
    switch ((error.error as ApiErrorResponse<unknown> | null)?.errorCode) {
      case ErrorCodes.MEDIA_FILE_TOO_LARGE:
        return mediaFileProblemMessage('tooLarge', option.category);
      case ErrorCodes.MEDIA_FILE_TYPE_NOT_ALLOWED:
        return mediaFileProblemMessage('typeNotAllowed', option.category);
      case ErrorCodes.MEDIA_FILE_EMPTY:
        return mediaFileProblemMessage('empty', option.category);
      case ErrorCodes.GUEST_MEDIA_CHANGE_NOT_ALLOWED:
        return $localize`Photos and ID images can only be changed while the booking is checked in.`;
      case ErrorCodes.GUEST_MEDIA_NOT_USABLE:
      case ErrorCodes.BOOKING_GUEST_NOT_IN_BOOKING:
        return $localize`The file couldn't be saved for this guest. Reload the page and try again.`;
      default:
        return $localize`The file couldn't be saved. Please try again.`;
    }
  }

  private mediaOf(type: GuestMediaType): GuestMedia | undefined {
    return this.guest().media?.find((media) => media.mediaType === type);
  }

  private showSnackbar(text: string, type: GenericSnackbarType): void {
    this.snackbarService.open(
      new GenericSnackbarConfig({
        data: new GenericSnackbarConfigData({ text, type }),
        duration: GenericSnackbarDuration.MEDIUM,
      }),
    );
  }
}
