import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
import { filter, finalize, switchMap } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { CustomMatTooltip } from '../../../directives/custom-mat-tooltip/custom-mat-tooltip';
import { Country } from '../../../services/country/country';
import { Dialog } from '../../../services/dialog';
import { Snackbar } from '../../../services/snackbar';
import { GenericSnackbarDuration, GenericSnackbarType } from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import { ApiErrorResponse } from '../../../types/interfaces/common';
import { CountryListItem, CountrySortBy } from '../../../types/interfaces/country';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { formatDigitRange } from '../../../utils/contact-number';
import { getFlagIconName } from '../../../utils/flag-icon';
import { Searchbar } from '../../common/searchbar/searchbar';
import { PageHeader } from '../../common/page-header/page-header';

const DEFAULT_SORT_BY: CountrySortBy = 'name';

/** Admin listing of active countries with search, sort, pagination, edit and delete. */
@Component({
  selector: 'app-country-listing',
  imports: [
    PageHeader,
    Searchbar,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatMenuModule,
    MatButtonModule,
    MatIconModule,
    CustomMatTooltip,
  ],
  templateUrl: './country-listing.html',
  styleUrl: './country-listing.scss',
})
export class CountryListing implements OnInit {
  private readonly countryService = inject(Country);
  private readonly router = inject(Router);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);

  protected readonly titleText = $localize`Countries`;
  protected readonly getFlagIconName = getFlagIconName;
  protected readonly displayedColumns = ['name', 'isoCode', 'dialCode', 'numberLength', 'actions'];
  protected readonly pageSizeOptions = [5, 10, 25, 50];

  protected readonly countries = signal<CountryListItem[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly sortBy = signal<CountrySortBy>(DEFAULT_SORT_BY);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');
  protected readonly searchTerm = signal('');
  protected readonly isInitialLoad = signal(true);
  protected readonly hasCountries = computed(() => this.totalCount() > 0);
  protected readonly isEmptySearch = computed(() => !this.hasCountries() && !!this.searchTerm());
  protected readonly showSearchbar = computed(() => this.hasCountries() || this.isEmptySearch());

  ngOnInit(): void {
    this.loadCountries();
  }

  protected onSearch(term: string): void {
    this.searchTerm.set(term);
    this.pageIndex.set(0);
    this.loadCountries();
  }

  protected onSortChange(sort: Sort): void {
    this.sortBy.set((sort.active as CountrySortBy) || DEFAULT_SORT_BY);
    this.sortDirection.set(sort.direction === 'desc' ? 'desc' : 'asc');
    this.pageIndex.set(0);
    this.loadCountries();
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadCountries();
  }

  protected createCountry(): void {
    void this.router.navigateByUrl(appRoutes.createCountry);
  }

  protected editCountry(country: CountryListItem): void {
    void this.router.navigate([appRoutes.createCountry], {
      queryParams: { guid: country.guid },
    });
  }

  /** Accessible name of a row's actions menu button, e.g. "Actions for India". */
  protected getActionsMenuLabel(country: CountryListItem): string {
    return $localize`Actions for ${country.name}`;
  }

  /** Allowed digits of a contact number, e.g. "10" or "7–11". */
  protected getNumberLength(country: CountryListItem): string {
    return formatDigitRange(country.contactNumberMinDigits, country.contactNumberMaxDigits);
  }

  protected deleteCountry(country: CountryListItem): void {
    this.dialogService
      .openConfirmDialog(
        $localize`Delete Country`,
        $localize`Are you sure you want to delete "${country.name}"?`,
      )
      .afterClosed()
      .pipe(
        filter((confirmed): confirmed is true => confirmed === true),
        switchMap(() => this.countryService.delete(country.guid)),
      )
      .subscribe({
        next: () => {
          this.showSnackbar($localize`Country deleted successfully.`, GenericSnackbarType.SUCCESS);
          this.loadCountries();
        },
        error: (error: HttpErrorResponse) => {
          this.showSnackbar(this.getDeleteErrorMessage(error), GenericSnackbarType.ERROR);
          // Refresh on error too: the row may already be gone, or state may
          // have changed from another session — keep the table consistent.
          this.loadCountries();
        },
      });
  }

  private getDeleteErrorMessage(error: HttpErrorResponse): string {
    const errorCode = (error.error as ApiErrorResponse<unknown> | null)?.errorCode;
    if (errorCode === ErrorCodes.COUNTRY_NOT_FOUND) {
      return $localize`This country was already deleted.`;
    }
    if (errorCode === ErrorCodes.COUNTRY_IN_USE) {
      return $localize`This country is used by saved contact numbers and cannot be deleted.`;
    }
    return $localize`Failed to delete country. Please try again.`;
  }

  private loadCountries(): void {
    this.countryService
      .list({
        searchTerm: this.searchTerm(),
        pageSize: this.pageSize(),
        sortBy: this.sortBy(),
        sortDirection: this.sortDirection(),
        pageNumber: this.pageIndex() + 1,
      })
      .pipe(finalize(() => this.isInitialLoad.set(false)))
      .subscribe((response) => {
        this.countries.set(response.items);
        this.totalCount.set(response.totalCount);
      });
  }

  private showSnackbar(text: string, type: GenericSnackbarType): void {
    const snackbarConfigData = new GenericSnackbarConfigData({ text, type });
    const snackbarConfig = new GenericSnackbarConfig({
      data: snackbarConfigData,
      duration: GenericSnackbarDuration.MEDIUM,
    });
    this.snackbarService.open(snackbarConfig);
  }
}
