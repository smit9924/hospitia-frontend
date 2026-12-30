import { Component, inject } from '@angular/core';
import { Spinner } from '../spinner/spinner';
import { AccountSetupLoader } from '../account-setup-loader/account-setup-loader';
import { ProgressLoader } from '../progress-loader/progress-loader';
import { Loader } from '../../../services/loader';

@Component({
  selector: 'app-loader-container',
  imports: [Spinner, AccountSetupLoader, ProgressLoader],
  templateUrl: './loader-container.html',
  styleUrl: './loader-container.scss',
})
export class LoaderContainer {
  protected readonly loaderService = inject(Loader);
}
