import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../../environments/environment';
import { PublicSiteProblem } from '../../../types/interfaces/website';

/** What a visitor sees on an organization address that shows no website. */
@Component({
  selector: 'app-site-not-found',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './site-not-found.html',
  styleUrl: './site-not-found.scss',
})
export class SiteNotFound {
  readonly problem = input.required<PublicSiteProblem>();
  /** Asked to load the site again (after a failed request). */
  readonly retry = output<void>();

  protected readonly platformHomeUrl = environment.platformHomeUrl;

  protected readonly heading = computed(() => {
    switch (this.problem()) {
      case 'notFound':
        return $localize`This website doesn't exist`;
      case 'notPublished':
        return $localize`This website isn't available yet`;
      default:
        return $localize`The website couldn't be loaded`;
    }
  });

  protected readonly description = computed(() => {
    switch (this.problem()) {
      case 'notFound':
        return $localize`Check the address. There is no guest house website here.`;
      case 'notPublished':
        return $localize`The guest house is still preparing its website. Please check back later.`;
      default:
        return $localize`Check your connection and try again.`;
    }
  });
}
