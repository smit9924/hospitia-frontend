import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { Website } from '../../../services/website/website';
import {
  WebsiteListItem,
  WebsiteListSortBy,
  WebsiteStatusOption,
} from '../../../types/interfaces/website';
import { PageHeader } from '../../common/page-header/page-header';
import { Searchbar } from '../../common/searchbar/searchbar';
import { WEBSITE_STATUS_OPTIONS } from '../../../data/website-options';

/** Admin listing of organizations with their web address and website state. */
@Component({
  selector: 'app-website-listing-admin',
  imports: [
    PageHeader,
    Searchbar,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './website-listing-admin.html',
  styleUrl: './website-listing-admin.scss',
})
export class WebsiteListingAdmin implements OnInit {
  private readonly websiteService = inject(Website);
  private readonly router = inject(Router);

  protected readonly titleText = $localize`Websites`;
  protected readonly displayedColumns = ['name', 'webAddress', 'websiteStatus', 'actions'];
  protected readonly pageSizeOptions = [5, 10, 25, 50];

  protected readonly websites = signal<WebsiteListItem[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly sortBy = signal<WebsiteListSortBy>('name');
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');
  protected readonly searchTerm = signal('');
  protected readonly isInitialLoad = signal(true);
  protected readonly hasWebsites = computed(() => this.totalCount() > 0);

  ngOnInit(): void {
    this.loadWebsites();
  }

  protected onSearch(term: string): void {
    this.searchTerm.set(term);
    this.pageIndex.set(0);
    this.loadWebsites();
  }

  protected onSortChange(sort: Sort): void {
    this.sortBy.set((sort.active as WebsiteListSortBy) || 'name');
    this.sortDirection.set(sort.direction === 'desc' ? 'desc' : 'asc');
    this.pageIndex.set(0);
    this.loadWebsites();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadWebsites();
  }

  protected statusOf(item: WebsiteListItem): WebsiteStatusOption {
    return WEBSITE_STATUS_OPTIONS[item.websiteStatus];
  }

  protected openWebsite(item: WebsiteListItem): void {
    void this.router.navigate([appRoutes.websiteOverview], {
      queryParams: { organizationGuid: item.guid },
    });
  }

  private loadWebsites(): void {
    this.websiteService
      .listForAdmin({
        searchTerm: this.searchTerm(),
        pageSize: this.pageSize(),
        sortBy: this.sortBy(),
        sortDirection: this.sortDirection(),
        pageNumber: this.pageIndex() + 1,
      })
      .pipe(finalize(() => this.isInitialLoad.set(false)))
      .subscribe((response) => {
        this.websites.set(response.items);
        this.totalCount.set(response.totalCount);
      });
  }
}
