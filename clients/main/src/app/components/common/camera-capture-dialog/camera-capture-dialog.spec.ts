import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MediaDeviceError, MediaDevices } from '../../../services/media-devices/media-devices';
import { CameraCaptureDialog } from './camera-capture-dialog';

describe('CameraCaptureDialog', () => {
  const dialogRef = { close: vi.fn() };
  const stream = { getTracks: () => [] } as unknown as MediaStream;
  const mediaDevices = {
    openCamera: vi.fn(),
    listCameras: vi.fn(),
    stop: vi.fn(),
  };

  const render = async () => {
    await TestBed.configureTestingModule({
      imports: [CameraCaptureDialog],
      providers: [
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MediaDevices, useValue: mediaDevices },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Guest photo of Asha Rao',
            fileName: 'guest-photo.jpg',
            facingMode: 'user',
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CameraCaptureDialog);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => vi.clearAllMocks());

  it('starts the requested camera and offers Switch camera when there are several', async () => {
    mediaDevices.openCamera.mockResolvedValue(stream);
    mediaDevices.listCameras.mockResolvedValue([{ deviceId: 'front' }, { deviceId: 'back' }]);
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;

    expect(mediaDevices.openCamera).toHaveBeenCalledWith({ facingMode: 'user' });
    expect(element.querySelector('h2')?.textContent).toContain('Guest photo of Asha Rao');
    expect(element.textContent).toContain('Switch camera');
    expect(
      element.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')?.disabled,
    ).toBe(false);
  });

  it('explains a denied permission and keeps Capture disabled', async () => {
    mediaDevices.openCamera.mockRejectedValue(new MediaDeviceError('permissionDenied'));
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Allow camera access in your browser settings',
    );
    expect(
      element.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')?.disabled,
    ).toBe(true);
  });

  it('closes with null and releases the camera', async () => {
    mediaDevices.openCamera.mockResolvedValue(stream);
    mediaDevices.listCameras.mockResolvedValue([]);
    const fixture = await render();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('mat-dialog-actions button')!
      .click();
    fixture.destroy();

    expect(dialogRef.close).toHaveBeenCalledWith(null);
    expect(mediaDevices.stop).toHaveBeenCalledWith(stream);
  });
});
