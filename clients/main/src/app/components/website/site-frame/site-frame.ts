import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Shows a website page in a sandboxed frame. Scripts never run (no
 * `allow-scripts`) and the page gets no access to the app (no
 * `allow-same-origin`); links may open new tabs or, when clicked, leave the
 * site. Used by the public site and by every preview.
 */
@Component({
  selector: 'app-site-frame',
  templateUrl: './site-frame.html',
  styleUrl: './site-frame.scss',
})
export class SiteFrame {
  private readonly sanitizer = inject(DomSanitizer);

  /** Complete HTML document, built with `buildSiteDocument`. */
  readonly siteDocument = input.required<string>();
  /** Accessible name of the frame. */
  readonly frameTitle = input.required<string>();

  // Trusted: the content passed the server's script/handler check and the
  // sandbox blocks scripts regardless; Angular's sanitizer would remove the
  // page's <style> elements.
  protected readonly trustedDocument = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.siteDocument()),
  );
}
