import { Component, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { DisplayAndAccessibility } from '../../../services/display-and-accessibility/display-and-accessibility';
import { Icon } from '../../../services/icon';
import {
  PUBLIC_SITE_SUBDOMAIN,
  PublicWebsite,
} from '../../../services/public-website/public-website';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { PublicSiteProblem } from '../../../types/interfaces/website';
import { buildSiteDocument } from '../../../utils/website-page';
import { apiErrorCode } from '../../../utils/website-errors';
import { SiteFrame } from '../site-frame/site-frame';
import { SiteNotFound } from '../site-not-found/site-not-found';

/**
 * Root of the public-site app, started on `<subdomain><site host suffix>`
 * instead of the main app: shows the organization's published website, or
 * a not-found page. It has no login, navigation or app shell.
 */
@Component({
  selector: 'app-root',
  imports: [SiteFrame, SiteNotFound],
  templateUrl: './public-site.html',
  styleUrl: './public-site.scss',
})
export class PublicSite implements OnInit {
  private readonly publicWebsiteService = inject(PublicWebsite);
  private readonly titleService = inject(Title);
  private readonly locale = inject(LOCALE_ID);
  // Registers the icons and applies the visitor's light/dark preference to the not-found page.
  private readonly _iconService = inject(Icon);
  private readonly _displayService = inject(DisplayAndAccessibility);

  private readonly subdomain = inject(PUBLIC_SITE_SUBDOMAIN);

  protected readonly isLoading = signal(true);
  protected readonly siteDocument = signal<string | null>(null);
  protected readonly siteName = signal('');
  protected readonly problem = signal<PublicSiteProblem | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (!this.subdomain) {
      this.showProblem('notFound');
      return;
    }
    this.isLoading.set(true);
    this.problem.set(null);
    this.publicWebsiteService.getSite(this.subdomain).subscribe({
      next: (site) => {
        const name = site.organization.name;
        this.siteName.set(name);
        this.titleService.setTitle(name);
        this.siteDocument.set(
          buildSiteDocument({ html: site.html, css: site.css, liveData: site }, name, this.locale),
        );
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        switch (apiErrorCode(error)) {
          case ErrorCodes.PUBLIC_SITE_NOT_FOUND:
            this.showProblem('notFound');
            break;
          case ErrorCodes.PUBLIC_SITE_NOT_PUBLISHED:
            this.showProblem('notPublished');
            break;
          default:
            this.showProblem('loadFailed');
        }
      },
    });
  }

  private showProblem(problem: PublicSiteProblem): void {
    this.titleService.setTitle(
      problem === 'loadFailed' ? $localize`Website unavailable` : $localize`Website not found`,
    );
    this.problem.set(problem);
    this.isLoading.set(false);
  }
}
