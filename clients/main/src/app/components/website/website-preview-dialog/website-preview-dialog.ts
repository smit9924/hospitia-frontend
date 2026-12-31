import { Component, computed, inject, LOCALE_ID, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { WebsiteDevice, WebsitePreviewDialogData } from '../../../types/interfaces/website';
import { buildSiteDocument } from '../../../utils/website-page';
import { SiteFrame } from '../site-frame/site-frame';
import { WEBSITE_DEVICES } from '../../../data/website-options';

/** Shows a website page (draft or any version) as visitors would see it, at a chosen width. */
@Component({
  selector: 'app-website-preview-dialog',
  imports: [MatDialogModule, MatButtonModule, MatButtonToggleModule, MatIconModule, SiteFrame],
  templateUrl: './website-preview-dialog.html',
  styleUrl: './website-preview-dialog.scss',
})
export class WebsitePreviewDialog {
  protected readonly data = inject<WebsitePreviewDialogData>(MAT_DIALOG_DATA);
  private readonly locale = inject(LOCALE_ID);

  protected readonly devices = WEBSITE_DEVICES;
  protected readonly device = signal<WebsiteDevice>(WEBSITE_DEVICES[0]);
  protected readonly frameWidth = computed(() => this.device().width || '100%');
  protected readonly siteDocument = buildSiteDocument(
    this.data.page,
    this.data.siteName,
    this.locale,
  );

  protected selectDevice(deviceId: string): void {
    this.device.set(this.devices.find((device) => device.id === deviceId) ?? this.devices[0]);
  }
}
