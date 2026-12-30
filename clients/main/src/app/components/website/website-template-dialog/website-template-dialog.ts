import { Component, computed, inject, LOCALE_ID, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatRadioModule } from '@angular/material/radio';
import { WEBSITE_TEMPLATES } from '../../../data/website-templates';
import { WebsiteTemplate, WebsiteTemplateDialogData } from '../../../types/interfaces/website';
import { buildSiteDocument } from '../../../utils/website-page';
import { SiteFrame } from '../site-frame/site-frame';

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
