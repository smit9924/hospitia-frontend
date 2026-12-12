import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ErrorCodes } from '../../../types/enums/error-codes';
import { RoomAmenityForm } from './room-amenity-form';

describe('RoomAmenityForm', () => {
  let component: RoomAmenityForm;
  let fixture: ComponentFixture<RoomAmenityForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoomAmenityForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RoomAmenityForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('tells a clash with a default amenity apart from any other name clash', () => {
    const banner = vi.spyOn(
      component as unknown as { showErrorBanner: (text: string) => void },
      'showErrorBanner',
    );
    const conflict = (errorCode: ErrorCodes) =>
      new HttpErrorResponse({
        status: 409,
        error: { errorCode, message: 'Server message that must not be shown' },
      });

    component['handleSubmitError'](conflict(ErrorCodes.ROOM_AMENITY_ALREADY_EXISTS));
    expect(banner).toHaveBeenLastCalledWith('A room amenity with this name already exists.');

    component['handleSubmitError'](conflict(ErrorCodes.ROOM_AMENITY_NAME_USED_BY_DEFAULT));
    expect(banner).toHaveBeenLastCalledWith(
      'A default room amenity with this name already exists. Default amenities are already available in the room type form.',
    );
  });

  it('shows "Room amenity not found" instead of the form for a malformed guid', async () => {
    const malformedGuid = '0b6f7c3e-5d2a-4e8b-9f10-2a3b4c5d6e7f0';
    fixture = TestBed.createComponent(RoomAmenityForm);
    fixture.componentRef.setInput('amenityGuid', malformedGuid);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes(malformedGuid))
      .flush({ detail: [] }, { status: 422, statusText: 'Unprocessable Content' });
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Room amenity not found');
    expect(element.querySelector('form')).toBeNull();
  });

  it('keeps the form and its banner when saving fails validation', () => {
    const banner = vi.spyOn(
      component as unknown as { showErrorBanner: (text: string) => void },
      'showErrorBanner',
    );

    component['handleSubmitError'](new HttpErrorResponse({ status: 422, error: { detail: [] } }));

    expect(banner).toHaveBeenLastCalledWith(
      'Please ensure all fields are filled out correctly before submitting the form.',
    );
    expect(component['amenityNotFound']()).toBe(false);
  });
});
