import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { getGuestMediaTypeOption } from '../../../data/media-options';
import { MediaCategory } from '../../../types/enums/media';
import { CheckInSlot } from '../../../types/interfaces/check-in';
import { mediaAcceptAttribute } from '../../../utils/media-file';

/**
 * One capture slot of the check-in page (a guest's photo, ID front or ID
 * back): shows the chosen file and its upload state, and asks the page to
 * take a photo, use a chosen file, remove the file or retry the upload.
 */
@Component({
  selector: 'app-check-in-media-slot',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './check-in-media-slot.html',
  styleUrl: './check-in-media-slot.scss',
})
export class CheckInMediaSlot {
  readonly slot = input.required<CheckInSlot>();
  /** True while check-in is completing: the file can't be changed. */
  readonly disabled = input(false);
  /** Whether "Take photo" is offered (a camera can be used in this browser). */
  readonly canUseCamera = input(true);

  readonly takePhoto = output<void>();
  readonly fileChosen = output<File>();
  readonly remove = output<void>();
  readonly retry = output<void>();

  protected readonly option = computed(() => getGuestMediaTypeOption(this.slot().mediaType));
  protected readonly accept = computed(() => mediaAcceptAttribute(this.option().category));
  protected readonly inputId = computed(() => `file-${this.slot().id}`);
  protected readonly isPdf = computed(() => this.slot().file?.type === 'application/pdf');
  protected readonly placeholderIcon = computed(() =>
    this.option().category === MediaCategory.GUEST_PHOTO ? 'photoCamera' : 'idCard',
  );
  protected readonly takeText = $localize`Take photo`;
  protected readonly retakeText = $localize`Retake`;
  protected readonly uploadText = $localize`Upload file`;
  /** "<what> of <guest>", appended to button texts so each button names its slot. */
  private readonly slotName = computed(
    () => $localize`${this.option().label}:mediaLabel: of ${this.slot().guestName}:guestName:`,
  );
  // Accessible names start with the visible text (WCAG 2.5.3, label in name).
  protected readonly takePhotoLabel = computed(
    () => `${this.slot().file ? this.retakeText : this.takeText}: ${this.slotName()}`,
  );
  protected readonly uploadLabel = computed(() => `${this.uploadText}: ${this.slotName()}`);
  protected readonly removeLabel = computed(() => $localize`Remove: ${this.slotName()}:slotName:`);

  protected onFileInput(event: Event): void {
    const fileInput = event.target as HTMLInputElement;
    const file = fileInput.files?.[0];
    // Clear the input so choosing the same file again still fires a change.
    fileInput.value = '';
    if (file) {
      this.fileChosen.emit(file);
    }
  }
}
