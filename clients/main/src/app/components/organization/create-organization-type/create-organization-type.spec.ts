import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { CreateOrganizationType } from './create-organization-type';

describe('CreateOrganizationType', () => {
  let component: CreateOrganizationType;
  let fixture: ComponentFixture<CreateOrganizationType>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateOrganizationType],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateOrganizationType);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows "Organization type not found" instead of the form for a malformed guid', async () => {
    const malformedGuid = '0b6f7c3e-5d2a-4e8b-9f10-2a3b4c5d6e7f0';
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [CreateOrganizationType],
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
    fixture = TestBed.createComponent(CreateOrganizationType);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes(malformedGuid))
      .flush({ detail: [] }, { status: 422, statusText: 'Unprocessable Content' });
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Organization type not found');
    expect(element.querySelector('form')).toBeNull();
  });
});
