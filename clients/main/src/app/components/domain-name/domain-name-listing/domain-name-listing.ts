import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleChange, MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
import { filter, finalize, switchMap } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { Dialog } from '../../../services/dialog';
import { DomainName } from '../../../services/domain-name/domain-name';
import { Snackbar } from '../../../services/snackbar';
import { GenericSnackbarDuration, GenericSnackbarType } from '../../../types/enums/common';
import { DomainNameListItem, DomainNameSortBy } from '../../../types/interfaces/domain-name';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { websiteErrorMessage } from '../../../utils/website-errors';
import { PageHeader } from '../../common/page-header/page-header';
import { Searchbar } from '../../common/searchbar/searchbar';

/** Which names the listing shows. */
type DomainNameFilter = 'all' | 'reserved' | 'assigned';

/** Admin listing of all domain names: organization subdomains and reserved names. */
@Component({
  selector: 'app-domain-name-listing',
  imports: [
    PageHeader,
    Searchbar,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
  ],
  templateUrl: './domain-name-listing.html',
  styleUrl: './domain-name-listing.scss',
})
export class DomainNameListing implements OnInit {
  private readonly domainNameService = inject(DomainName);
  private readonly router = inject(Router);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);

  protected readonly titleText = $localize`Domain names`;
  protected readonly displayedColumns = ['name', 'status', 'organization', 'actions'];
  protected readonly pageSizeOptions = [5, 10, 25, 50];

  protected readonly domainNames = signal<DomainNameListItem[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly sortBy = signal<DomainNameSortBy>('name');
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');
  protected readonly searchTerm = signal('');
  protected readonly nameFilter = signal<DomainNameFilter>('all');
  protected readonly isInitialLoad = signal(true);
  protected readonly hasDomainNames = computed(() => this.totalCount() > 0);
  protected readonly isFiltered = computed(
    () => !!this.searchTerm() || this.nameFilter() !== 'all',
  );

  ngOnInit(): void {
    this.loadDomainNames();
  }

  protected onSearch(term: string): void {
    this.searchTerm.set(term);
    this.pageIndex.set(0);
    this.loadDomainNames();
  }

  protected onFilterChange(change: MatButtonToggleChange): void {
    this.nameFilter.set(change.value as DomainNameFilter);
    this.pageIndex.set(0);
    this.loadDomainNames();
  }

  protected onSortChange(sort: Sort): void {
    this.sortBy.set((sort.active as DomainNameSortBy) || 'name');
    this.sortDirection.set(sort.direction === 'desc' ? 'desc' : 'asc');
    this.pageIndex.set(0);
    this.loadDomainNames();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadDomainNames();
  }

  protected addReservedName(): void {
    void this.router.navigateByUrl(appRoutes.addReservedDomainName);
  }

  protected removeLabel(domainName: DomainNameListItem): string {
    return $localize`Remove reservation of ${domainName.name}:name:`;
  }

  protected removeReservedName(domainName: DomainNameListItem): void {
    this.dialogService
      .openConfirmDialog(
        $localize`Remove reserved name`,
        $localize`Remove the reservation of "${domainName.name}"? Organizations will be able to use it as their web address.`,
      )
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => this.domainNameService.removeReserved(domainName.guid)),
      )
      .subscribe({
        next: () => {
          this.showSnackbar(
            $localize`"${domainName.name}" is no longer reserved.`,
            GenericSnackbarType.SUCCESS,
          );
          this.loadDomainNames();
        },
        error: (error: unknown) => {
          this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
          this.loadDomainNames();
        },
      });
  }

  private loadDomainNames(): void {
    const nameFilter = this.nameFilter();
    this.domainNameService
      .list({
        searchTerm: this.searchTerm(),
        pageSize: this.pageSize(),
        sortBy: this.sortBy(),
        sortDirection: this.sortDirection(),
        pageNumber: this.pageIndex() + 1,
        isReserved: nameFilter === 'all' ? undefined : nameFilter === 'reserved',
      })
      .pipe(finalize(() => this.isInitialLoad.set(false)))
      .subscribe((response) => {
        this.domainNames.set(response.items);
        this.totalCount.set(response.totalCount);
      });
  }

  private showSnackbar(text: string, type: GenericSnackbarType): void {
    const snackbarConfig = new GenericSnackbarConfig({
      data: new GenericSnackbarConfigData({ text, type }),
      duration: GenericSnackbarDuration.MEDIUM,
    });
    this.snackbarService.open(snackbarConfig);
  }
}
