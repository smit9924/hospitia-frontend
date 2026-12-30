import { Injectable, signal } from '@angular/core';
import { ProgressLoaderState } from '../types/interfaces/progress-loader';

@Injectable({
  providedIn: 'root',
})
export class Loader {
  private readonly _loading = signal(false);

  readonly loading = this._loading.asReadonly();

  /**
   * Shown while a newly created account is still being set up in the other
   * services; takes precedence over the generic loader.
   */
  private readonly _accountSetupLoading = signal(false);

  readonly accountSetupLoading = this._accountSetupLoading.asReadonly();

  /**
   * Steps of a multi-step operation (e.g. check-in uploads), shown full screen
   * with each step's status; null when no such operation runs.
   */
  private readonly _progress = signal<ProgressLoaderState | null>(null);

  readonly progress = this._progress.asReadonly();

  showLoader() {
    this._loading.set(true);
  }

  hideLoader() {
    this._loading.set(false);
  }

  showAccountSetupLoader() {
    this._accountSetupLoading.set(true);
  }

  hideAccountSetupLoader() {
    this._accountSetupLoading.set(false);
  }

  /** Shows the progress loader, or updates the steps it shows. */
  showProgressLoader(state: ProgressLoaderState) {
    this._progress.set(state);
  }

  hideProgressLoader() {
    this._progress.set(null);
  }
}
