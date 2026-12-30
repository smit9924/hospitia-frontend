import { Component, input } from '@angular/core';
import { ProgressLoaderState } from '../../../types/interfaces/progress-loader';
import { Spinner } from '../spinner/spinner';

/**
 * Full-screen loader card for a multi-step operation: a spinner, a heading
 * and the list of steps with their status (pending, in progress, done).
 */
@Component({
  selector: 'app-progress-loader',
  imports: [Spinner],
  templateUrl: './progress-loader.html',
  styleUrl: './progress-loader.scss',
})
export class ProgressLoader {
  readonly state = input.required<ProgressLoaderState>();
}
