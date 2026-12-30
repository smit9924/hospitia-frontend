import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { Profile } from '../../../services/profile';
import { Website } from '../../../services/website/website';
import { UserType } from '../../../types/enums/auth';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { UserProfileModel } from '../../../types/models/users/user-profile-model';
import { WebsiteEditor } from './website-editor';

describe('WebsiteEditor', () => {
  it("explains why the editor can't open and has nothing unsaved", async () => {
    const notFound = () =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { errorCode: ErrorCodes.WEBSITE_NOT_FOUND },
          }),
      );
    await TestBed.configureTestingModule({
      imports: [WebsiteEditor],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        {
          provide: Profile,
          useValue: { userProfile: signal(new UserProfileModel({ role: UserType.MANAGER })) },
        },
        {
          provide: Website,
          useValue: { getOverview: notFound, getDraft: notFound, getLiveData: notFound },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(WebsiteEditor);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'This organization has no website yet.',
    );
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });
});
