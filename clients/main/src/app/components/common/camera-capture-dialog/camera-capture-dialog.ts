import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  CAMERA_CAPTURE_JPEG_QUALITY,
  CAMERA_CAPTURE_MAX_SIDE_PX,
} from '../../../data/media-options';
import {
  MediaDeviceError,
  MediaDeviceErrorReason,
  MediaDevices,
} from '../../../services/media-devices/media-devices';

/** Data passed to the camera dialog. */
export interface CameraCaptureDialogData {
  /** Dialog title, e.g. "Photo of Asha Rao". */
  title: string;
  /** File name of the captured photo, e.g. "guest-photo.jpg". */
  fileName: string;
  /** Camera to start with: 'user' (front) for portraits, 'environment' (back) for documents. */
  facingMode: 'user' | 'environment';
}

/** What the dialog shows. */
type CameraState = 'starting' | 'live' | 'captured' | 'error';

/**
 * Takes one photo with the device camera. Closes with the photo as a JPEG
 * `File` (scaled to at most 1600 px on the long side), or null when
 * cancelled. The camera is always released when the dialog closes.
 */
@Component({
  selector: 'app-camera-capture-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './camera-capture-dialog.html',
  styleUrl: './camera-capture-dialog.scss',
})
export class CameraCaptureDialog implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<CameraCaptureDialog, File | null>);
  private readonly mediaDevices = inject(MediaDevices);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<CameraCaptureDialogData>(MAT_DIALOG_DATA);

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  protected readonly state = signal<CameraState>('starting');
  protected readonly errorReason = signal<MediaDeviceErrorReason | null>(null);
  protected readonly stream = signal<MediaStream | null>(null);
  protected readonly cameras = signal<MediaDeviceInfo[]>([]);
  protected readonly capturedUrl = signal<string | null>(null);
  protected readonly canSwitchCamera = computed(() => this.cameras().length > 1);
  protected readonly errorMessage = computed(() => {
    switch (this.errorReason()) {
      case 'permissionDenied':
        return $localize`Allow camera access in your browser settings, or upload a file instead.`;
      case 'notFound':
        return $localize`No camera found. Upload a file instead.`;
      case 'notSupported':
        return $localize`This browser can't use the camera here. Upload a file instead.`;
      default:
        return $localize`The camera couldn't be started. Close other apps using it and try again, or upload a file instead.`;
    }
  });

  private capturedBlob: Blob | null = null;
  private cameraIndex = 0;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.mediaDevices.stop(this.stream());
      this.revokeCapture();
    });
    void this.start({ facingMode: this.data.facingMode });
  }

  /** Freezes the current frame as a JPEG. */
  protected async capture(): Promise<void> {
    const video = this.video()?.nativeElement;
    if (!video || !video.videoWidth) {
      return;
    }
    const scale = Math.min(
      1,
      CAMERA_CAPTURE_MAX_SIDE_PX / Math.max(video.videoWidth, video.videoHeight),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', CAMERA_CAPTURE_JPEG_QUALITY),
    );
    if (!blob) {
      return;
    }
    this.revokeCapture();
    this.capturedBlob = blob;
    this.capturedUrl.set(URL.createObjectURL(blob));
    this.state.set('captured');
  }

  /** Discards the captured frame and goes back to the live camera. */
  protected retake(): void {
    this.revokeCapture();
    this.state.set('live');
  }

  /** Moves to the next camera (e.g. front ↔ back on phones). */
  protected switchCamera(): void {
    const cameras = this.cameras();
    if (cameras.length < 2) {
      return;
    }
    this.cameraIndex = (this.cameraIndex + 1) % cameras.length;
    void this.start({ deviceId: cameras[this.cameraIndex].deviceId });
  }

  protected retry(): void {
    void this.start({ facingMode: this.data.facingMode });
  }

  protected usePhoto(): void {
    if (!this.capturedBlob) {
      return;
    }
    this.dialogRef.close(new File([this.capturedBlob], this.data.fileName, { type: 'image/jpeg' }));
  }

  protected close(): void {
    this.dialogRef.close(null);
  }

  private async start(options: {
    deviceId?: string;
    facingMode?: 'user' | 'environment';
  }): Promise<void> {
    this.mediaDevices.stop(this.stream());
    this.stream.set(null);
    this.state.set('starting');
    try {
      const stream = await this.mediaDevices.openCamera(options);
      this.stream.set(stream);
      this.cameras.set(await this.mediaDevices.listCameras());
      this.state.set('live');
    } catch (error) {
      this.errorReason.set(error instanceof MediaDeviceError ? error.reason : 'unavailable');
      this.state.set('error');
    }
  }

  private revokeCapture(): void {
    const url = this.capturedUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.capturedUrl.set(null);
    this.capturedBlob = null;
  }
}
