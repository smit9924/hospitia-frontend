import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { Booking } from '../../../services/booking/booking';
import { Dialog } from '../../../services/dialog';
import { Loader } from '../../../services/loader';
import { Media } from '../../../services/media/media';
import { Profile } from '../../../services/profile';
import { Snackbar } from '../../../services/snackbar';
import { BookingAction } from '../../../types/enums/booking';
import { GuestMediaType, MediaCategory, MediaStatus } from '../../../types/enums/media';
import { BookingDetail } from '../../../types/interfaces/booking';
import { MediaUploadEvent, MediaUploadRequest } from '../../../types/interfaces/media';
import { CheckIn } from './check-in';

const guest = (guid: string, firstName: string, idProof: boolean) => ({
  guid,
  firstName,
  lastName: 'Rao',
  idProofType: idProof ? 'aadhaar' : null,
  idProofNumber: idProof ? '1234' : null,
});

const booking = (allowedActions: BookingAction[] = [BookingAction.CHECK_IN]) =>
  ({
    guid: 'b1',
    reference: 'BK-2026-000001',
    organization: { guid: 'org-1', name: 'Sunrise' },
    room: { roomNumber: '101', floor: 1, roomType: { name: 'Suite', capacity: 4 } },
    checkInDate: '2026-12-29',
    checkOutDate: '2026-12-31',
    guestCount: 2,
    allowedActions,
    primaryGuest: guest('adult', 'Asha', true),
    secondaryGuests: [guest('child', 'Tara', false)],
  }) as unknown as BookingDetail;

const jpeg = () =>
  new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'photo.jpg', { type: 'image/jpeg' });
const done = (guid: string): Observable<MediaUploadEvent> =>
  of({
    kind: 'done',
    result: {
      guid,
      originalFileName: 'f',
      fileExtension: 'jpg',
      contentType: 'image/jpeg',
      sizeBytes: 4,
      status: MediaStatus.PENDING,
    },
  });

describe('CheckIn', () => {
  let fixture: ComponentFixture<CheckIn>;
  let component: CheckIn;
  const bookingService = { getBooking: vi.fn(), checkIn: vi.fn() };
  const mediaService = { upload: vi.fn() };
  const snackbar = { open: vi.fn() };
  const uploadOrder: string[] = [];

  const render = async (detail: BookingDetail) => {
    bookingService.getBooking.mockReturnValue(of(detail));
    await TestBed.configureTestingModule({
      imports: [CheckIn],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ guid: 'b1' }) } },
        },
        { provide: Booking, useValue: bookingService },
        { provide: Media, useValue: mediaService },
        { provide: Snackbar, useValue: snackbar },
        { provide: Dialog, useValue: { openConfirmDialog: vi.fn() } },
        { provide: MatDialog, useValue: { open: vi.fn() } },
        { provide: Profile, useValue: { userProfile: signal(null) } },
      ],
    }).compileComponents();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CheckIn);
    component = fixture.componentInstance;
    await fixture.whenStable();
  };
  const slots = () => component['slots']();
  const slotOf = (guestGuid: string, mediaType: GuestMediaType) =>
    slots().find((slot) => slot.guestGuid === guestGuid && slot.mediaType === mediaType)!;
  const fillRequired = async () => {
    for (const slot of slots().filter((item) => item.required)) {
      await component['chooseFile'](slot, jpeg());
    }
  };

  beforeEach(() => {
    vi.clearAllMocks();
    uploadOrder.length = 0;
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() });
    mediaService.upload.mockImplementation((request: MediaUploadRequest) => {
      uploadOrder.push(request.category);
      return done(`m${uploadOrder.length}`);
    });
  });

  it('asks for a photo of every guest and ID images of guests with ID proof details', async () => {
    await render(booking());

    expect(slots().map((slot) => `${slot.guestGuid}:${slot.mediaType}:${slot.required}`)).toEqual([
      'adult:guest_photo:true',
      'adult:id_proof_front:true',
      'adult:id_proof_back:false',
      'child:guest_photo:true',
    ]);
    expect(component['canComplete']()).toBe(false);
  });

  it('refuses a file of the wrong type before uploading anything', async () => {
    await render(booking());
    const pdf = new File(['%PDF-1.4'], 'scan.pdf', { type: 'application/pdf' });

    await component['chooseFile'](slotOf('adult', GuestMediaType.GUEST_PHOTO), pdf);

    expect(slotOf('adult', GuestMediaType.GUEST_PHOTO).problem).toBe(
      'Use a JPEG, PNG or WebP image.',
    );
    expect(slotOf('adult', GuestMediaType.GUEST_PHOTO).file).toBeNull();
    expect(mediaService.upload).not.toHaveBeenCalled();
  });

  it('uploads photos first, then ID images, then checks in with the uploaded files', async () => {
    await render(booking());
    bookingService.checkIn.mockReturnValue(of({ guid: 'b1', reference: 'BK-2026-000001' }));
    await fillRequired();
    expect(mediaService.upload).not.toHaveBeenCalled();

    await component['complete']();

    expect(uploadOrder).toEqual([
      MediaCategory.GUEST_PHOTO,
      MediaCategory.GUEST_PHOTO,
      MediaCategory.ID_PROOF,
    ]);
    expect(bookingService.checkIn).toHaveBeenCalledWith({
      guid: 'b1',
      media: [
        { guestGuid: 'adult', mediaType: GuestMediaType.GUEST_PHOTO, mediaGuid: 'm1' },
        { guestGuid: 'adult', mediaType: GuestMediaType.ID_PROOF_FRONT, mediaGuid: 'm3' },
        { guestGuid: 'child', mediaType: GuestMediaType.GUEST_PHOTO, mediaGuid: 'm2' },
      ],
    });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith([appRoutes.bookingDetails], {
      queryParams: { guid: 'b1' },
    });
  });

  it('shows the check-in steps in the full-screen progress loader while completing', async () => {
    await render(booking());
    const checkInResponse = new Subject<{ guid: string; reference: string }>();
    bookingService.checkIn.mockReturnValue(checkInResponse);
    const loader = TestBed.inject(Loader);
    await fillRequired();
    TestBed.tick();
    expect(loader.progress()).toBeNull();

    await component['complete']();
    TestBed.tick();

    expect(loader.progress()).toEqual({
      title: 'Checking in guests',
      steps: [
        { label: 'Uploading guest photos (2/2)', status: 'done' },
        { label: 'Uploading ID proofs (1/1)', status: 'done' },
        { label: 'Checking in', status: 'active' },
      ],
    });
    expect(fixture.nativeElement.textContent).not.toContain('Progress');

    checkInResponse.next({ guid: 'b1', reference: 'BK-2026-000001' });
    checkInResponse.complete();
    TestBed.tick();
    expect(loader.progress()).toBeNull();
  });

  it('hides the progress loader when an upload fails', async () => {
    await render(booking());
    await fillRequired();
    mediaService.upload.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 503, error: { errorCode: 2063 } })),
    );

    await component['complete']();
    TestBed.tick();

    expect(TestBed.inject(Loader).progress()).toBeNull();
  });

  it('stops after a failed upload and retries only that file', async () => {
    await render(booking());
    bookingService.checkIn.mockReturnValue(of({ guid: 'b1', reference: 'BK-2026-000001' }));
    await fillRequired();
    let idAttempts = 0;
    mediaService.upload.mockImplementation((request: MediaUploadRequest) => {
      uploadOrder.push(request.category);
      if (request.category === MediaCategory.ID_PROOF && idAttempts++ === 0) {
        return throwError(() => new HttpErrorResponse({ status: 503, error: { errorCode: 2063 } }));
      }
      return done(`m${uploadOrder.length}`);
    });

    await component['complete']();
    expect(bookingService.checkIn).not.toHaveBeenCalled();
    expect(slotOf('adult', GuestMediaType.ID_PROOF_FRONT).uploadStatus).toBe('failed');
    expect(component['bannerMessage']()).toContain("Some files couldn't be uploaded");

    uploadOrder.length = 0;
    await component['complete']();
    expect(uploadOrder).toEqual([MediaCategory.ID_PROOF]);
    expect(bookingService.checkIn).toHaveBeenCalledTimes(1);
  });

  it("explains when the booking can't be checked in", async () => {
    await render(booking([BookingAction.EDIT, BookingAction.CANCEL]));

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      "Booking BK-2026-000001 can't be checked in now.",
    );
    expect(slots()).toEqual([]);
  });
});
