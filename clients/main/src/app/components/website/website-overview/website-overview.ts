import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { filter, forkJoin, Observable, switchMap } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { WEBSITE_STATUS_OPTIONS } from '../../../data/website-status-options';
import { Dialog } from '../../../services/dialog';
import { Profile } from '../../../services/profile';
import { Snackbar } from '../../../services/snackbar';
import { Website } from '../../../services/website/website';
import { WebsitePreview } from '../../../services/website/website-preview';
import { UserType } from '../../../types/enums/auth';
import { GenericSnackbarDuration, GenericSnackbarType } from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { WebsiteStatus, WebsiteVersionStatus } from '../../../types/enums/website';
import {
  WebsiteContent,
  WebsiteOverview as WebsiteOverviewData,
  WebsiteTemplate,
  WebsiteTemplateDialogData,
  WebsiteVersionSummary,
} from '../../../types/interfaces/website';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { apiErrorCode, websiteErrorMessage } from '../../../utils/website-errors';
import { PageHeader } from '../../common/page-header/page-header';
import { WebsiteTemplateDialog } from '../website-template-dialog/website-template-dialog';

/**
 * An organization's website: its address and state, create, edit, preview,
 * publish, and the published history with preview and restore.
 */
@Component({
  selector: 'app-website-overview',
  imports: [
    PageHeader,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatTableModule,
    DatePipe,
  ],
  templateUrl: './website-overview.html',
  styleUrl: './website-overview.scss',
})
export class WebsiteOverview implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly profileService = inject(Profile);
  private readonly websiteService = inject(Website);
  private readonly websitePreview = inject(WebsitePreview);
  private readonly matDialog = inject(MatDialog);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);

  protected readonly isAdmin = this.profileService.userProfile()?.role === UserType.ADMIN;
  /** Admins choose the organization; members always use their active organization. */
  private readonly organizationGuid = this.isAdmin
    ? this.route.snapshot.queryParamMap.get('organizationGuid')
    : null;

  protected readonly overview = signal<WebsiteOverviewData | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly isBusy = signal(false);
  protected readonly historyColumns = ['version', 'status', 'publishedAt', 'actions'];
  protected readonly versionStatus = WebsiteVersionStatus;

  protected readonly titleText = computed(() => {
    const overview = this.overview();
    return this.isAdmin && overview
      ? $localize`Website: ${overview.organization.name}:organization:`
      : $localize`Website`;
  });
  protected readonly status = computed(() => {
    const overview = this.overview();
    if (!overview?.hasWebsite) {
      return WEBSITE_STATUS_OPTIONS[WebsiteStatus.NONE];
    }
    if (!overview.published) {
      return WEBSITE_STATUS_OPTIONS[WebsiteStatus.DRAFT_ONLY];
    }
    return WEBSITE_STATUS_OPTIONS[
      overview.hasUnpublishedChanges
        ? WebsiteStatus.PUBLISHED_WITH_CHANGES
        : WebsiteStatus.PUBLISHED
    ];
  });
  protected readonly canPublish = computed(
    () => !!this.overview()?.hasWebsite && !!this.overview()?.hasUnpublishedChanges,
  );

  ngOnInit(): void {
    if (this.isAdmin && !this.organizationGuid) {
      void this.router.navigateByUrl(appRoutes.websiteListingAdmin);
      return;
    }
    this.loadOverview();
  }

  protected loadOverview(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.websiteService.getOverview(this.organizationGuid).subscribe({
      next: (overview) => {
        this.overview.set(overview);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(
          apiErrorCode(error) === ErrorCodes.ORGANIZATION_SUBDOMAIN_MISSING
            ? $localize`This organization has no web address yet, so it can't have a website. Web addresses are chosen when an organization is created.`
            : websiteErrorMessage(error),
        );
        this.isLoading.set(false);
      },
    });
  }

  protected createWebsite(): void {
    const overview = this.overview();
    if (!overview) {
      return;
    }
    this.websiteService
      .getLiveData(this.organizationGuid)
      .pipe(
        switchMap((liveData) =>
          this.matDialog
            .open<WebsiteTemplateDialog, WebsiteTemplateDialogData, WebsiteTemplate | null>(
              WebsiteTemplateDialog,
              {
                data: { siteName: overview.organization.name, liveData },
                width: '1080px',
                maxWidth: '95vw',
                panelClass: 'full-screen-dialog-mobile',
              },
            )
            .afterClosed(),
        ),
        filter((template): template is WebsiteTemplate => !!template),
        switchMap((template) =>
          // A template has no editor project yet: the editor builds one from its HTML and CSS.
          this.websiteService.create(this.organizationGuid, {
            projectData: {},
            html: template.html,
            css: template.css,
          }),
        ),
      )
      .subscribe({
        next: (created) => {
          this.overview.set(created);
          this.showSnackbar(
            $localize`Website created. Edit the draft, then publish it.`,
            GenericSnackbarType.SUCCESS,
          );
        },
        error: (error: unknown) => this.handleActionError(error),
      });
  }

  protected editWebsite(): void {
    void this.router.navigate([appRoutes.websiteEditor], {
      queryParams: this.organizationGuid ? { organizationGuid: this.organizationGuid } : {},
    });
  }

  protected previewDraft(): void {
    this.openPreview(
      $localize`Preview: draft`,
      this.websiteService.getDraft(this.organizationGuid),
    );
  }

  protected previewVersion(version: WebsiteVersionSummary): void {
    this.openPreview(
      $localize`Preview: version ${version.versionNumber}:version:`,
      this.websiteService.getVersion(this.organizationGuid, version.guid),
    );
  }

  protected actionsLabel(version: WebsiteVersionSummary): string {
    return $localize`Actions for version ${version.versionNumber}:version:`;
  }

  protected publish(): void {
    const overview = this.overview();
    if (!overview) {
      return;
    }
    this.dialogService
      .openConfirmDialog(
        $localize`Publish website`,
        $localize`Visitors to ${overview.websiteUrl}:url: will see the current draft. The version they see now stays in the history.`,
      )
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => {
          this.isBusy.set(true);
          return this.websiteService.publish(this.organizationGuid);
        }),
      )
      .subscribe({
        next: (published) => {
          this.isBusy.set(false);
          this.overview.set(published);
          this.showSnackbar(
            $localize`Published version ${published.published?.versionNumber}:version:.`,
            GenericSnackbarType.SUCCESS,
          );
        },
        error: (error: unknown) => {
          this.isBusy.set(false);
          this.handleActionError(error);
        },
      });
  }

  protected restoreVersion(version: WebsiteVersionSummary): void {
    this.dialogService
      .openConfirmDialog(
        $localize`Restore version ${version.versionNumber}:version:`,
        $localize`The draft will be replaced by version ${version.versionNumber}:version:. Visitors keep seeing the published version until you publish again.`,
      )
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => this.websiteService.restoreToDraft(this.organizationGuid, version.guid)),
      )
      .subscribe({
        next: () => {
          this.showSnackbar(
            $localize`Version ${version.versionNumber}:version: is now the draft.`,
            GenericSnackbarType.SUCCESS,
          );
          this.loadOverview();
        },
        error: (error: unknown) => this.handleActionError(error),
      });
  }

  private openPreview(heading: string, content$: Observable<WebsiteContent>): void {
    const overview = this.overview();
    if (!overview) {
      return;
    }
    forkJoin([content$, this.websiteService.getLiveData(this.organizationGuid)]).subscribe({
      next: ([content, liveData]) =>
        this.websitePreview.open({
          heading,
          siteName: overview.organization.name,
          page: { html: content.html, css: content.css, liveData },
        }),
      error: (error: unknown) => this.handleActionError(error),
    });
  }

  private handleActionError(error: unknown): void {
    this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
    // The website may have changed elsewhere (e.g. published by someone else).
    this.loadOverview();
  }

  private showSnackbar(text: string, type: GenericSnackbarType): void {
    this.snackbarService.open(
      new GenericSnackbarConfig({
        data: new GenericSnackbarConfigData({ text, type }),
        duration: GenericSnackbarDuration.MEDIUM,
      }),
    );
  }
}
