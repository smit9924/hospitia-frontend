import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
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
});
