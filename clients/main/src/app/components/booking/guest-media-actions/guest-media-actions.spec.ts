import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { Booking } from '../../../services/booking/booking';
import { FilePreview } from '../../../services/file-preview/file-preview';
import { Media } from '../../../services/media/media';
import { Snackbar } from '../../../services/snackbar';
import { GuestMediaType, MediaStatus } from '../../../types/enums/media';
import { BookingDetail, BookingGuest, GuestMedia } from '../../../types/interfaces/booking';
import { GuestMediaActions } from './guest-media-actions';

const media = (mediaType: GuestMediaType, guid: string): GuestMedia => ({
  guid,
  mediaType,
  originalFileName: `${guid}.jpg`,
  contentType: 'image/jpeg',
  sizeBytes: 10,
  uploadedAt: '2026-12-29T10:00:00',
  uploadedBy: null,
});

const guest = (changes: Partial<BookingGuest> = {}) =>
  ({
    guid: 'g1',
    firstName: 'Asha',
    lastName: 'Rao',
    idProofType: 'aadhaar',
    idProofNumber: '1234',
    media: [
      media(GuestMediaType.GUEST_PHOTO, 'photo'),
      media(GuestMediaType.ID_PROOF_FRONT, 'front'),
      media(GuestMediaType.ID_PROOF_BACK, 'back'),
    ],
    ...changes,
  }) as unknown as BookingGuest;

describe('GuestMediaActions', () => {
  let fixture: ComponentFixture<GuestMediaActions>;
  const filePreview = { open: vi.fn() };
  const mediaService = {
    toPreviewSource: vi.fn((item: GuestMedia, label?: string) => ({ guid: item.guid, label })),
    upload: vi.fn(),
  };
  const bookingService = { replaceGuestMedia: vi.fn() };
  const element = () => fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    element().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

  const render = async (value: BookingGuest, canReplace = false) => {
    await TestBed.configureTestingModule({
      imports: [GuestMediaActions],
      providers: [
        { provide: FilePreview, useValue: filePreview },
        { provide: Media, useValue: mediaService },
        { provide: Booking, useValue: bookingService },
        { provide: Snackbar, useValue: { open: vi.fn() } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GuestMediaActions);
    fixture.componentRef.setInput('booking', {
      guid: 'b1',
      organization: { guid: 'org-1' },
    } as BookingDetail);
    fixture.componentRef.setInput('guest', value);
    fixture.componentRef.setInput('canReplace', canReplace);
    await fixture.whenStable();
  };

  beforeEach(() => vi.clearAllMocks());

  it('opens the photo, and the ID front and back together, only when asked', async () => {
    await render(guest());
    expect(mediaService.toPreviewSource).not.toHaveBeenCalled();

    button('View photo of Asha Rao')!.click();
    expect(filePreview.open).toHaveBeenLastCalledWith({ guid: 'photo', label: undefined });

    button('View ID image of Asha Rao')!.click();
    expect(filePreview.open).toHaveBeenLastCalledWith([
      { guid: 'front', label: 'ID front' },
      { guid: 'back', label: 'ID back' },
    ]);
  });

  it('says what is missing and hides ID controls for a guest without ID proof details', async () => {
    await render(guest({ idProofType: null, idProofNumber: null, media: [] }));

    expect(element().textContent).toContain('No photo');
    expect(element().textContent).not.toContain('ID image');
  });

  it('offers Replace only while the booking is checked in', async () => {
    await render(guest());
    expect(button('Replace photo or ID image of Asha Rao')).toBeNull();

    fixture.componentRef.setInput('canReplace', true);
    fixture.detectChanges();
    expect(button('Replace photo or ID image of Asha Rao')).not.toBeNull();
  });

  it('uploads a replacement, then makes it the current file', async () => {
    await render(guest(), true);
    const updated = { guid: 'b1' } as BookingDetail;
    mediaService.upload.mockReturnValue(
      of({
        kind: 'done',
        result: {
          guid: 'new',
          originalFileName: 'n.png',
          fileExtension: 'png',
          contentType: 'image/png',
          sizeBytes: 8,
          status: MediaStatus.PENDING,
        },
      }),
    );
    bookingService.replaceGuestMedia.mockReturnValue(of(updated));
    const emitted: BookingDetail[] = [];
    fixture.componentInstance.bookingChange.subscribe((value) => emitted.push(value));
    const component = fixture.componentInstance as unknown as {
      uploadTarget: unknown;
      onFileInput: (event: Event) => Promise<void>;
    };
    component.uploadTarget = {
      value: GuestMediaType.GUEST_PHOTO,
      category: 'guest_photo',
      label: 'Guest photo',
    };
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', {
      value: [
        new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'n.png', {
          type: 'image/png',
        }),
      ],
    });

    await component.onFileInput({ target: input } as unknown as Event);

    expect(bookingService.replaceGuestMedia).toHaveBeenCalledWith({
      guid: 'b1',
      guestGuid: 'g1',
      mediaType: GuestMediaType.GUEST_PHOTO,
      mediaGuid: 'new',
    });
    expect(emitted).toEqual([updated]);
  });
});
