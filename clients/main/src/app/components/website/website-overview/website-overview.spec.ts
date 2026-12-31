import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { Dialog } from '../../../services/dialog';
import { Profile } from '../../../services/profile';
import { Snackbar } from '../../../services/snackbar';
import { Website } from '../../../services/website/website';
import { WebsitePreview } from '../../../services/website/website-preview';
import { UserType } from '../../../types/enums/auth';
import { WebsiteVersionStatus } from '../../../types/enums/website';
import { WebsiteOverview as WebsiteOverviewData } from '../../../types/interfaces/website';
import { UserProfileModel } from '../../../types/models/users/user-profile-model';
import { WebsiteOverview } from './website-overview';
import { WEBSITE_TEMPLATES } from '../website-template-dialog/website-template-dialog';

const base: WebsiteOverviewData = {
  organization: { guid: 'o1', name: 'Sunrise Guest House' },
  subdomain: 'sunrise',
  websiteUrl: 'http://sunrise.main-client.localhost',
  hasWebsite: false,
  hasUnpublishedChanges: false,
  draft: null,
  published: null,
  history: [],
};
const published = {
  guid: 'v1',
  versionNumber: 1,
  status: WebsiteVersionStatus.PUBLISHED,
  publishedAt: '2026-12-30T10:00:00',
  publishedByDisplayName: 'Owen Owner',
};
const withWebsite: WebsiteOverviewData = {
  ...base,
  hasWebsite: true,
  draft: {
    guid: 'd',
    revision: 2,
    updatedAt: '2026-12-30T11:00:00',
    updatedByDisplayName: 'Owen Owner',
  },
  published,
  history: [published],
};

describe('WebsiteOverview', () => {
  const website = {
    getOverview: vi.fn(),
    getLiveData: vi.fn(() => of({ organization: base.organization, roomTypes: [] })),
    create: vi.fn(() => of(withWebsite)),
    publish: vi.fn(),
    restoreToDraft: vi.fn(() => of({})),
  };
  const matDialog = { open: vi.fn(() => ({ afterClosed: () => of(WEBSITE_TEMPLATES[1]) })) };
  const dialog = { openConfirmDialog: vi.fn(() => ({ afterClosed: () => of(true) })) };

  const render = async (role = UserType.OWNER, query: Record<string, string> = {}) => {
    await TestBed.configureTestingModule({
      imports: [WebsiteOverview],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
        { provide: Profile, useValue: { userProfile: signal(new UserProfileModel({ role })) } },
        { provide: Website, useValue: website },
        { provide: WebsitePreview, useValue: { open: vi.fn() } },
        { provide: MatDialog, useValue: matDialog },
        { provide: Dialog, useValue: dialog },
        { provide: Snackbar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(WebsiteOverview);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };
  const button = (element: HTMLElement, text: string) =>
    Array.from(element.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);

  beforeEach(() => vi.clearAllMocks());

  it('creates the website from the chosen template', async () => {
    website.getOverview.mockReturnValue(of(base));
    const { fixture, element } = await render();
    button(element, 'Create website')!.click();
    await fixture.whenStable();

    expect(website.create).toHaveBeenCalledWith(null, {
      projectData: {},
      html: WEBSITE_TEMPLATES[1].html,
      css: WEBSITE_TEMPLATES[1].css,
    });
    expect(element.textContent).toContain('Version 1');
  });

  it('shows the published version and allows publishing only with changes', async () => {
    website.getOverview.mockReturnValue(of(withWebsite));
    const { element } = await render();

    expect(element.querySelector('.status-chip')?.textContent?.trim()).toBe('Published');
    expect(button(element, 'Publish')?.disabled).toBe(true);
    expect(element.querySelector('tr[mat-row]')?.textContent).toContain('Live');
  });

  it('restores a version to the draft after confirmation', async () => {
    website.getOverview.mockReturnValue(of({ ...withWebsite, hasUnpublishedChanges: true }));
    const { fixture, element } = await render();
    expect(button(element, 'Publish')?.disabled).toBe(false);

    element.querySelector<HTMLButtonElement>('button[aria-label="Actions for version 1"]')!.click();
    await fixture.whenStable();
    Array.from(document.querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item'))
      .find((item) => item.textContent?.includes('Restore to draft'))!
      .click();

    expect(dialog.openConfirmDialog).toHaveBeenCalled();
    expect(website.restoreToDraft).toHaveBeenCalledWith(null, 'v1');
  });

  it("works on the admin's chosen organization, and sends admins without one to the listing", async () => {
    website.getOverview.mockReturnValue(of(withWebsite));
    await render(UserType.ADMIN, { organizationGuid: 'o1' });
    expect(website.getOverview).toHaveBeenCalledWith('o1');

    TestBed.resetTestingModule();
    vi.clearAllMocks();
    const { fixture } = await render(UserType.ADMIN);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    fixture.componentInstance.ngOnInit();

    expect(navigate).toHaveBeenCalledWith(appRoutes.websiteListingAdmin);
    expect(website.getOverview).not.toHaveBeenCalled();
  });
});
