import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CreateRoomType } from './create-room-type';

describe('CreateRoomType', () => {
  let component: CreateRoomType;
  let fixture: ComponentFixture<CreateRoomType>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateRoomType],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateRoomType);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows "Room type not found" instead of the form for a malformed guid', async () => {
    const malformedGuid = '0b6f7c3e-5d2a-4e8b-9f10-2a3b4c5d6e7f0';
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [CreateRoomType],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({ guid: malformedGuid }) },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CreateRoomType);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes(malformedGuid))
      .flush({ detail: [] }, { status: 422, statusText: 'Unprocessable Content' });
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Room type not found');
    expect(element.querySelector('form')).toBeNull();
  });
});
