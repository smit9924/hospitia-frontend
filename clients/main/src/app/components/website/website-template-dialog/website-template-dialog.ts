import { Component, computed, inject, LOCALE_ID, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { appConstants } from '../../../data/app-constants';
import { WebsiteTemplate, WebsiteTemplateDialogData } from '../../../types/interfaces/website';
import { buildSiteDocument } from '../../../utils/website-page';
import { SiteFrame } from '../site-frame/site-frame';

const liveBlock = (type: string, attributes = '', tag = 'section') =>
  `<${tag} ${appConstants.website.liveBlockAttribute}="${type}"${attributes}></${tag}>`;

/**
 * Starter templates offered when an organization creates its website.
 * Their CSS uses longhand properties with `var()`: the editor's CSS parser
 * drops shorthands such as `background: var(--x)`.
 */
export const WEBSITE_TEMPLATES: readonly WebsiteTemplate[] = [
  {
    id: 'classic',
    name: $localize`Classic`,
    description: $localize`A welcoming hero, your rooms with prices, and how to find you.`,
    html: `
<header class="tpl-hero">
  <div class="hs-section">
    <h1>${$localize`Welcome to`} ${liveBlock('org-name', '', 'span')}</h1>
    <p class="tpl-lead">${$localize`A calm, comfortable stay for pilgrims, families and travellers.`}</p>
    ${liveBlock('price-range', '', 'div')}
    <p><a class="hs-button tpl-hero-button" href="#rooms">${$localize`See our rooms`}</a></p>
  </div>
</header>
<section class="hs-section" id="about">
  <h2>${$localize`About us`}</h2>
  <p>${$localize`Tell visitors about your guest house: who you are, what makes your place special and what guests can expect.`}</p>
</section>
<section class="hs-section" id="rooms">
  <h2>${$localize`Rooms and prices`}</h2>
  ${liveBlock('room-types', ' data-show-price="true" data-show-amenities="true"')}
</section>
<section class="hs-section tpl-contact" id="contact">
  <h2>${$localize`How to find us`}</h2>
  ${liveBlock('address')}
</section>
<footer class="tpl-footer"><p>${liveBlock('org-name', '', 'span')}</p></footer>`,
    css: `.tpl-hero{background-color:var(--hs-accent);color:var(--hs-accent-contrast)}
.tpl-hero h1{margin:0 0 12px;font-size:clamp(2rem,5vw,3rem);line-height:1.15}
.tpl-hero .hs-section{padding-top:72px;padding-bottom:72px}
.tpl-lead{font-size:1.15rem;margin:0 0 16px;max-width:640px}
.tpl-hero .hs-price-range{color:var(--hs-accent-contrast)}
.tpl-hero-button{background-color:var(--hs-accent-contrast);color:var(--hs-accent)}
.tpl-contact{background-color:var(--hs-surface-alt);border-radius:24px;margin-bottom:32px}
.tpl-footer{text-align:center;padding:24px;color:var(--hs-muted);border-top-width:1px;border-top-style:solid;border-top-color:var(--hs-border)}`,
  },
  {
    id: 'minimal',
    name: $localize`Minimal`,
    description: $localize`A clean single column: your name, rooms and address.`,
    html: `
<section class="hs-section tpl-intro">
  <h1>${liveBlock('org-name', '', 'span')}</h1>
  ${liveBlock('price-range', '', 'div')}
</section>
<section class="hs-section">
  <h2>${$localize`Rooms`}</h2>
  ${liveBlock('room-types', ' data-show-price="true" data-show-amenities="false"')}
</section>
<section class="hs-section">
  <h2>${$localize`Address`}</h2>
  ${liveBlock('address')}
</section>`,
    css: `.tpl-intro{padding-top:64px;border-bottom-width:1px;border-bottom-style:solid;border-bottom-color:var(--hs-border)}
.tpl-intro h1{margin:0 0 8px;font-size:clamp(1.8rem,4vw,2.6rem)}`,
  },
];

/** Lets the user pick a starter template for a new website; closes with the chosen template. */
@Component({
  selector: 'app-website-template-dialog',
  imports: [MatDialogModule, MatButtonModule, MatRadioModule, SiteFrame],
  templateUrl: './website-template-dialog.html',
  styleUrl: './website-template-dialog.scss',
})
export class WebsiteTemplateDialog {
  protected readonly data = inject<WebsiteTemplateDialogData>(MAT_DIALOG_DATA);
  private readonly locale = inject(LOCALE_ID);

  protected readonly templates = WEBSITE_TEMPLATES;
  protected readonly selected = signal<WebsiteTemplate>(WEBSITE_TEMPLATES[0]);
  protected readonly previewDocument = computed(() =>
    buildSiteDocument(
      { html: this.selected().html, css: this.selected().css, liveData: this.data.liveData },
      this.data.siteName,
      this.locale,
    ),
  );

  protected select(templateId: string): void {
    this.selected.set(
      this.templates.find((template) => template.id === templateId) ?? this.templates[0],
    );
  }
}
