import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { Dialog } from '../../../services/dialog';
import { Organization } from '../../../services/organization/organization';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { OrganizationListItem } from '../../../types/interfaces/organization';
import { OrganizationListingAdmin } from './organization-listing-admin';

describe('OrganizationListingAdmin', () => {
  let component: OrganizationListingAdmin;
  let fixture: ComponentFixture<OrganizationListingAdmin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrganizationListingAdmin],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(OrganizationListingAdmin);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('explains in its own words why an organization cannot be deleted', () => {
    const organization = { guid: 'org-1', name: 'Sunrise' } as OrganizationListItem;
    const snackbar = vi.spyOn(
      component as unknown as { showSnackbar: (text: string) => void },
      'showSnackbar',
    );
    vi.spyOn(
      component as unknown as { loadOrganizations: () => void },
      'loadOrganizations',
    ).mockImplementation(() => undefined);
    vi.spyOn(TestBed.inject(Dialog), 'openConfirmDialog').mockReturnValue({
      afterClosed: () => of(true),
    } as ReturnType<Dialog['openConfirmDialog']>);
    const deleteOrganization = vi.spyOn(TestBed.inject(Organization), 'deleteOrganization');
    const refuse = (errorCode: ErrorCodes) =>
      deleteOrganization.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: { errorCode, message: 'Server message that must not be shown' },
            }),
        ),
      );

    refuse(ErrorCodes.ORGANIZATION_HAS_ACTIVE_ROOMS);
    component['deleteOrganization'](organization);
    expect(snackbar.mock.lastCall?.[0]).toBe(
      '"Sunrise" still has active rooms. Delete its rooms first.',
    );

    refuse(ErrorCodes.ORGANIZATION_HAS_ACTIVE_ROOM_TYPES);
    component['deleteOrganization'](organization);
    expect(snackbar.mock.lastCall?.[0]).toBe(
      '"Sunrise" still has active room types. Delete its room types first.',
    );
  });
});
