import { BreakpointObserver } from '@angular/cdk/layout';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  LOCALE_ID,
  OnInit,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import type { Editor } from 'grapesjs';
import { firstValueFrom, forkJoin, map } from 'rxjs';
import { appRoutes } from '../../../data/app-routes';
import { WEBSITE_DEVICES } from '../../../data/website-blocks';
import { Dialog } from '../../../services/dialog';
import { Profile } from '../../../services/profile';
import { Snackbar } from '../../../services/snackbar';
import { Website } from '../../../services/website/website';
import { WebsitePreview } from '../../../services/website/website-preview';
import { UserType } from '../../../types/enums/auth';
import { GenericSnackbarDuration, GenericSnackbarType } from '../../../types/enums/common';
import { ErrorCodes } from '../../../types/enums/error-codes';
import {
  HasUnsavedChanges,
  WebsiteDraft,
  WebsiteLiveData,
  WebsiteOverview,
} from '../../../types/interfaces/website';
import { GenericSnackbarConfigData } from '../../../types/models/common/generic-snackbar/generic-snackbar-config-data';
import { GenericSnackbarConfig } from '../../../types/models/common/generic-snackbar/generic-snackbar-config';
import { apiErrorCode, websiteErrorMessage } from '../../../utils/website-errors';
import { createWebsiteEditor, loadEditorContent, readEditorContent } from './website-editor-setup';

/** Saving state shown in the top bar. */
type SaveState = 'saved' | 'unsaved' | 'saving' | 'failed';

/** Stylesheet bundle of the editor (angular.json `website-editor`), added only on this page. */
const EDITOR_STYLESHEET = 'website-editor.css';

/**
 * Full-screen website builder (GrapesJS) for the organization's draft:
 * save (button or Ctrl/Cmd+S), preview, and publish.
 */
@Component({
  selector: 'app-website-editor',
  imports: [MatButtonModule, MatButtonToggleModule, MatIconModule, MatTooltipModule],
  templateUrl: './website-editor.html',
  styleUrl: './website-editor.scss',
  host: {
    '(window:beforeunload)': 'onBeforeUnload($event)',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class WebsiteEditor implements OnInit, HasUnsavedChanges {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly profileService = inject(Profile);
  private readonly websiteService = inject(Website);
  private readonly websitePreview = inject(WebsitePreview);
  private readonly dialogService = inject(Dialog);
  private readonly snackbarService = inject(Snackbar);

  private readonly canvasHost = viewChild.required<ElementRef<HTMLElement>>('canvasHost');

  private readonly organizationGuid =
    this.profileService.userProfile()?.role === UserType.ADMIN
      ? this.route.snapshot.queryParamMap.get('organizationGuid')
      : null;

  private editor: Editor | null = null;
  private disposeEditor: (() => void) | null = null;
  private liveData: WebsiteLiveData | null = null;
  /** Draft revision the editor holds; sent with each save to detect others' saves. */
  private revision = 0;
  /** Editor changes counted when the current save started. */
  private changesAtSave = 0;

  protected readonly devices = WEBSITE_DEVICES;
  protected readonly device = signal(WEBSITE_DEVICES[0].id);
  protected readonly overview = signal<WebsiteOverview | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveState = signal<SaveState>('saved');
  protected readonly hasConflict = signal(false);
  protected readonly isPublishing = signal(false);
  protected readonly isSmallScreen = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 767.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly saveStateText = computed(() => {
    switch (this.saveState()) {
      case 'saving':
        return $localize`Saving…`;
      case 'unsaved':
        return $localize`Unsaved changes`;
      case 'failed':
        return $localize`Not saved`;
      default:
        return $localize`All changes saved`;
    }
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.destroyEditor());
  }

  async ngOnInit(): Promise<void> {
    const stylesheet = this.addEditorStylesheet();
    try {
      const [overview, draft, liveData] = await firstValueFrom(
        forkJoin([
          this.websiteService.getOverview(this.organizationGuid),
          this.websiteService.getDraft(this.organizationGuid),
          this.websiteService.getLiveData(this.organizationGuid),
          stylesheet,
        ]).pipe(map(([overview, draft, liveData]) => [overview, draft, liveData] as const)),
      );
      this.overview.set(overview);
      this.liveData = liveData;
      this.revision = draft.revision;
      this.isLoading.set(false);
      // GrapesJS measures its container, so start it once the container is shown.
      afterNextRender(() => this.startEditor(draft, liveData), { injector: this.injector });
    } catch (error: unknown) {
      this.loadError.set(websiteErrorMessage(error));
      this.isLoading.set(false);
    }
  }

  hasUnsavedChanges(): boolean {
    return this.saveState() === 'unsaved' || this.saveState() === 'failed';
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
    }
  }

  /** Ctrl/Cmd+S saves, also while typing in the editor's settings fields. */
  protected onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      void this.save();
    }
  }

  protected selectDevice(deviceId: string): void {
    this.device.set(deviceId);
    const device = this.devices.find((option) => option.id === deviceId);
    if (device) {
      this.editor?.setDevice(device.label);
    }
  }

  protected undo(): void {
    this.editor?.UndoManager.undo();
  }

  protected redo(): void {
    this.editor?.UndoManager.redo();
  }

  protected goBack(): void {
    void this.router.navigate([appRoutes.websiteOverview], {
      queryParams: this.organizationGuid ? { organizationGuid: this.organizationGuid } : {},
    });
  }

  /** Saves the draft; resolves to whether it was saved. */
  protected async save(): Promise<boolean> {
    const editor = this.editor;
    if (!editor || this.saveState() === 'saving' || this.hasConflict()) {
      return false;
    }
    this.changesAtSave = editor.getDirtyCount();
    this.saveState.set('saving');
    try {
      const saved = await firstValueFrom(
        this.websiteService.saveDraft(this.organizationGuid, {
          ...readEditorContent(editor),
          baseRevision: this.revision,
        }),
      );
      this.revision = saved.revision;
      this.markSaved(editor);
      return true;
    } catch (error: unknown) {
      this.saveState.set('failed');
      if (apiErrorCode(error) === ErrorCodes.WEBSITE_DRAFT_CONFLICT) {
        this.hasConflict.set(true);
      } else {
        this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
      }
      return false;
    }
  }

  /** Discards local changes and opens the draft as last saved (after a conflict). */
  protected async reloadDraft(): Promise<void> {
    const editor = this.editor;
    if (!editor) {
      return;
    }
    try {
      const draft = await firstValueFrom(this.websiteService.getDraft(this.organizationGuid));
      loadEditorContent(editor, draft);
      this.revision = draft.revision;
      this.hasConflict.set(false);
      this.saveState.set('saved');
    } catch (error: unknown) {
      this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
    }
  }

  protected preview(): void {
    const editor = this.editor;
    const overview = this.overview();
    if (!editor || !overview || !this.liveData) {
      return;
    }
    const content = readEditorContent(editor);
    this.websitePreview.open({
      heading: $localize`Preview`,
      siteName: overview.organization.name,
      page: { html: content.html, css: content.css, liveData: this.liveData },
    });
  }

  /** Saves pending changes, asks for confirmation, then publishes the draft. */
  protected async publish(): Promise<void> {
    const overview = this.overview();
    if (!overview || this.hasConflict()) {
      return;
    }
    if (this.hasUnsavedChanges() && !(await this.save())) {
      return;
    }
    const confirmed = await firstValueFrom(
      this.dialogService
        .openConfirmDialog(
          $localize`Publish website`,
          $localize`Visitors to ${overview.websiteUrl}:url: will see this page. The version they see now stays in the history.`,
        )
        .afterClosed(),
    );
    if (confirmed !== true) {
      return;
    }
    this.isPublishing.set(true);
    try {
      const published = await firstValueFrom(this.websiteService.publish(this.organizationGuid));
      this.overview.set(published);
      this.showSnackbar(
        $localize`Published version ${published.published?.versionNumber}:version:.`,
        GenericSnackbarType.SUCCESS,
      );
    } catch (error: unknown) {
      this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
    } finally {
      this.isPublishing.set(false);
    }
  }

  private startEditor(draft: WebsiteDraft, liveData: WebsiteLiveData): void {
    const { editor, dispose } = createWebsiteEditor({
      container: this.canvasHost().nativeElement,
      draft,
      liveData,
      locale: this.locale,
      uploadImage: (file) => this.uploadImage(file),
      onImageRefused: (message) => this.showSnackbar(message, GenericSnackbarType.ERROR),
      onSaveShortcut: () => void this.save(),
    });
    this.editor = editor;
    this.disposeEditor = dispose;
    editor.on('update', () => {
      if (this.saveState() !== 'saving' && editor.getDirtyCount() > 0) {
        this.saveState.set('unsaved');
      }
    });
  }

  private markSaved(editor: Editor): void {
    // Changes made while the save was running are still unsaved.
    const changedDuringSave = editor.getDirtyCount() > this.changesAtSave;
    editor.clearDirtyCount();
    this.saveState.set(changedDuringSave ? 'unsaved' : 'saved');
  }

  private uploadImage(file: File): Promise<string> {
    return firstValueFrom(this.websiteService.uploadAsset(this.organizationGuid, file))
      .then((asset) => asset.url)
      .catch((error: unknown) => {
        this.showSnackbar(websiteErrorMessage(error), GenericSnackbarType.ERROR);
        throw error;
      });
  }

  /** Adds the editor stylesheet; resolves when it has loaded (or failed, so the page still opens). */
  private addEditorStylesheet(): Promise<void> {
    const link = this.renderer.createElement('link') as HTMLLinkElement;
    link.rel = 'stylesheet';
    link.href = EDITOR_STYLESHEET;
    const loaded = new Promise<void>((resolve) => {
      link.onload = () => resolve();
      link.onerror = () => resolve();
    });
    this.renderer.appendChild(this.document.head, link);
    this.destroyRef.onDestroy(() => link.remove());
    return loaded;
  }

  private destroyEditor(): void {
    this.disposeEditor?.();
    this.disposeEditor = null;
    this.editor = null;
  }

  private showSnackbar(text: string, type: GenericSnackbarType): void {
    this.snackbarService.open(
      new GenericSnackbarConfig({
        data: new GenericSnackbarConfigData({ text, type }),
        duration: GenericSnackbarDuration.MEDIUM,
      }),
    );
  }
}
