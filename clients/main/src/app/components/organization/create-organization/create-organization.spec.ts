import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CreateOrganization } from './create-organization';
import { OrganizationType } from '../../../services/organization/organization-type';
import { DomainName } from '../../../services/domain-name/domain-name';

describe('CreateOrganization postal code', () => {
  let fixture: ComponentFixture<CreateOrganization>;
  let element: HTMLElement;

  const input = () =>
    element.querySelector<HTMLInputElement>('input[formControlName="postalCode"]')!;

  const enterPostalCode = async (value: string) => {
    input().value = value;
    input().dispatchEvent(new Event('input'));
    input().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };

  const errorText = () => element.querySelector('mat-error')?.textContent?.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateOrganization],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: {}, queryParamMap: convertToParamMap({}) } },
        },
        {
          provide: OrganizationType,
          useValue: { list: () => of({ items: [] }) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateOrganization);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('limits the field to 7 characters and a numeric keypad', () => {
    expect(input().getAttribute('maxlength')).toBe('7');
    expect(input().getAttribute('inputmode')).toBe('numeric');
  });

  it.each(['1', '120', '1234567'])('accepts %s', async (value) => {
    await enterPostalCode(value);

    expect(errorText()).toBeUndefined();
    expect(input().getAttribute('aria-invalid')).toBe('false');
  });

  it.each(['abc', '12a', '12 34', '12-34', '١٢٣', '12345678', '0', '0123456'])(
    'rejects %s',
    async (value) => {
      await enterPostalCode(value);

      expect(errorText()).toBe(
        'Postal code must be a number of up to 7 digits and cannot start with 0',
      );
      expect(input().getAttribute('aria-invalid')).toBe('true');
    },
  );

  it('sends the postal code as a number', async () => {
    await enterPostalCode('1234567');

    expect(fixture.componentInstance['buildAddressInput']().postalCode).toBe(1234567);
  });

  it('still reports an empty value as required', async () => {
    await enterPostalCode('');

    expect(errorText()).toBe('Postal code is required');
  });
});

describe('CreateOrganization with a malformed guid', () => {
  it('shows "Organization not found" instead of the form', async () => {
    const malformedGuid = '0b6f7c3e-5d2a-4e8b-9f10-2a3b4c5d6e7f0';
    await TestBed.configureTestingModule({
      imports: [CreateOrganization],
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
        { provide: OrganizationType, useValue: { list: () => of({ items: [] }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CreateOrganization);
    fixture.detectChanges();

    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes(malformedGuid))
      .flush({ detail: [] }, { status: 422, statusText: 'Unprocessable Content' });
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Organization not found');
    expect(element.querySelector('form')).toBeNull();
  });
});

describe('CreateOrganization web address', () => {
  const domainNameService = { checkAvailability: vi.fn() };

  const render = async (query: Record<string, string> = {}) => {
    await TestBed.configureTestingModule({
      imports: [CreateOrganization],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: {}, queryParamMap: convertToParamMap(query) } },
        },
        { provide: OrganizationType, useValue: { list: () => of({ items: [] }) } },
        { provide: DomainName, useValue: domainNameService },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CreateOrganization);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };
  const type = async (
    fixture: ComponentFixture<CreateOrganization>,
    element: HTMLElement,
    name: string,
    value: string,
  ) => {
    const input = element.querySelector<HTMLInputElement>(`input[formControlName="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const subdomain = (fixture: ComponentFixture<CreateOrganization>) =>
    fixture.componentInstance['organizationForm'].controls.subdomain;

  beforeEach(() => {
    vi.clearAllMocks();
    domainNameService.checkAvailability.mockReturnValue(of(null));
  });

  it('suggests the address from the name until the user types their own', async () => {
    const { fixture, element } = await render();
    await type(fixture, element, 'name', 'Sunrise Guest House');
    expect(subdomain(fixture).value).toBe('sunrise-guest-house');

    await type(fixture, element, 'subdomain', 'Sunrise-Pune');
    expect(subdomain(fixture).value).toBe('sunrise-pune');

    await type(fixture, element, 'name', 'Sunrise Guest House Pune');
    expect(subdomain(fixture).value).toBe('sunrise-pune');
  });

  it('sends the address on create', async () => {
    const { fixture, element } = await render();
    await type(fixture, element, 'name', 'Sunrise Guest House');

    expect(fixture.componentInstance['buildOwnerPayload']().subdomain).toBe('sunrise-guest-house');
    expect(element.querySelector('#subdomain-suffix')?.textContent).toBe('.main-client.localhost');
  });

  it('shows the saved address read-only when editing', async () => {
    const { fixture } = await render({ guid: 'org-1' });
    TestBed.inject(HttpTestingController)
      .expectOne((request) => request.urlWithParams.includes('org-1'))
      .flush({
        guid: 'org-1',
        name: 'Sunrise',
        description: null,
        isActive: true,
        organizationType: { guid: 't', name: 'Guest House' },
        address: {
          guid: 'a',
          addressLine1: 'x',
          addressLine2: null,
          landmark: null,
          city: 'Pune',
          state: 'MH',
          country: 'India',
          postalCode: 411001,
        },
        owner: null,
        subdomain: 'sunrise',
        websiteUrl: 'http://sunrise.main-client.localhost',
        createdBy: null,
        updatedBy: null,
        createdAt: '',
        updatedAt: '',
      });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('input[formControlName="subdomain"]')).toBeNull();
    expect(element.textContent).toContain('sunrise.main-client.localhost');
    expect(element.querySelector('a[href="http://sunrise.main-client.localhost"]')).not.toBeNull();
    expect(fixture.componentInstance['buildOwnerPayload']().subdomain).toBeUndefined();
  });
});
