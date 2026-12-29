import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { Subscription } from 'rxjs';
import { FilePreviewSource } from '../../../types/interfaces/media';

/** Data passed to the preview dialog. */
export interface FilePreviewDialogData {
  /** Files to preview; with several, a switch (e.g. Front / Back) is shown. */
  sources: FilePreviewSource[];
  /** Index of the file shown first. */
  initialIndex?: number;
}

/** How a file is shown. */
type PreviewKind = 'image' | 'pdf' | 'unsupported';

const ZOOM_STEP = 0.25;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
/** pdf.js worker, copied to the app's assets at build time (see angular.json). */
const PDF_WORKER_SRC = 'assets/pdfjs/pdf.worker.min.mjs';

/**
 * Shows a file in a dialog: images with zoom, PDFs page by page (pdf.js,
 * loaded only when a PDF is opened), anything else with a download button.
 * It only knows the `FilePreviewSource`, so any feature can preview any file.
 */
@Component({
  selector: 'app-file-preview-dialog',
  imports: [MatDialogModule, MatButtonModule, MatButtonToggleModule, MatIconModule],
  templateUrl: './file-preview-dialog.html',
  styleUrl: './file-preview-dialog.scss',
})
export class FilePreviewDialog implements OnInit {
  protected readonly data = inject<FilePreviewDialogData>(MAT_DIALOG_DATA);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pdfCanvas = viewChild<ElementRef<HTMLCanvasElement>>('pdfCanvas');

  protected readonly index = signal(this.data.initialIndex ?? 0);
  protected readonly source = computed(() => this.data.sources[this.index()]);
  protected readonly kind = computed((): PreviewKind => kindOf(this.source().contentType));
  protected readonly isLoading = signal(true);
  protected readonly hasError = signal(false);
  protected readonly objectUrl = signal<string | null>(null);
  protected readonly zoom = signal(1);
  protected readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  protected readonly resetZoomLabel = computed(
    () => $localize`Reset zoom, now ${this.zoomPercent()}:percent:%`,
  );
  protected readonly pdfPageLabel = computed(
    () =>
      $localize`${this.source().fileName}:fileName:, page ${this.pageNumber()}:page: of ${this.pageCount()}:pageCount:`,
  );
  protected readonly pageNumber = signal(1);
  /** The open PDF; the render effect draws its current page whenever it changes. */
  private readonly pdf = signal<PDFDocumentProxy | null>(null);
  protected readonly pageCount = computed(() => this.pdf()?.numPages ?? 0);
  protected readonly canZoomIn = computed(() => this.zoom() < MAX_ZOOM);
  protected readonly canZoomOut = computed(() => this.zoom() > MIN_ZOOM);

  private renderTask: RenderTask | null = null;
  private loading: Subscription | null = null;

  constructor() {
    // Draw the PDF page once its canvas is in the page, and again on page or zoom changes.
    effect(() => {
      const canvas = this.pdfCanvas()?.nativeElement;
      const pdf = this.pdf();
      if (canvas && pdf) {
        void this.renderPdfPage(canvas, pdf, this.pageNumber(), this.zoom());
      }
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.reset());
    this.load();
  }

  protected select(index: number): void {
    if (index !== this.index()) {
      this.index.set(index);
      this.load();
    }
  }

  protected retry(): void {
    this.load();
  }

  protected zoomIn(): void {
    this.setZoom(this.zoom() + ZOOM_STEP);
  }

  protected zoomOut(): void {
    this.setZoom(this.zoom() - ZOOM_STEP);
  }

  protected resetZoom(): void {
    this.setZoom(1);
  }

  protected previousPage(): void {
    this.showPage(this.pageNumber() - 1);
  }

  protected nextPage(): void {
    this.showPage(this.pageNumber() + 1);
  }

  /** Saves the loaded file under its original name. */
  protected download(): void {
    const url = this.objectUrl();
    if (!url) {
      return;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = this.source().fileName;
    link.click();
  }

  private load(): void {
    this.reset();
    this.isLoading.set(true);
    this.hasError.set(false);
    this.loading = this.source()
      .load()
      .subscribe({
        next: (blob) => void this.show(blob),
        error: () => {
          this.isLoading.set(false);
          this.hasError.set(true);
        },
      });
  }

  private async show(blob: Blob): Promise<void> {
    this.objectUrl.set(URL.createObjectURL(blob));
    if (this.kind() === 'pdf') {
      try {
        await this.openPdf(blob);
      } catch {
        this.hasError.set(true);
      }
    }
    this.isLoading.set(false);
  }

  private async openPdf(blob: Blob): Promise<void> {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
    this.pdf.set(
      await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise,
    );
  }

  private showPage(pageNumber: number): void {
    if (pageNumber >= 1 && pageNumber <= this.pageCount()) {
      this.pageNumber.set(pageNumber);
    }
  }

  private async renderPdfPage(
    canvas: HTMLCanvasElement,
    pdf: PDFDocumentProxy,
    pageNumber: number,
    zoom: number,
  ): Promise<void> {
    this.renderTask?.cancel();
    const page = await pdf.getPage(pageNumber);
    // Draw at device resolution so text stays sharp, then size the canvas in CSS pixels.
    const outputScale = window.devicePixelRatio || 1;
    const viewport = page.getViewport({ scale: zoom * outputScale });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = `${Math.floor(viewport.width / outputScale)}px`;
    canvas.style.height = `${Math.floor(viewport.height / outputScale)}px`;
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }
    this.renderTask = page.render({ canvasContext: context, viewport });
    try {
      await this.renderTask.promise;
    } catch {
      // A newer render (page or zoom change) cancelled this one.
    }
  }

  private setZoom(zoom: number): void {
    this.zoom.set(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)));
  }

  /** Releases the current file: request, object URL and PDF document. */
  private reset(): void {
    this.loading?.unsubscribe();
    this.renderTask?.cancel();
    void this.pdf()?.destroy();
    this.pdf.set(null);
    const url = this.objectUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.objectUrl.set(null);
    this.zoom.set(1);
    this.pageNumber.set(1);
  }
}

function kindOf(contentType: string): PreviewKind {
  if (contentType.startsWith('image/')) {
    return 'image';
  }
  return contentType === 'application/pdf' ? 'pdf' : 'unsupported';
}
