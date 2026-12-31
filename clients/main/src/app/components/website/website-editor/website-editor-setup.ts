import grapesjs, { Component, Editor } from 'grapesjs';
import { LiveBlockType } from '../../../types/enums/website';
import {
  LiveBlockDefinition,
  StaticBlockDefinition,
  WebsiteContent,
  WebsiteEditorSetup,
  WebsiteLiveData,
} from '../../../types/interfaces/website';
import { escapeHtml, renderLiveBlock } from '../../../utils/website-page';
import { WEBSITE_BASE_CSS, WEBSITE_DEVICES } from '../../../data/website-options';
import { appConstants } from '../../../data/app-constants';

/** Images a website can use, as the booking service accepts them. */
const WEBSITE_ASSET_ALLOWED_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
const WEBSITE_ASSET_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/** Live blocks: placeholders the website fills with current organization data. */
const LIVE_BLOCK_DEFINITIONS: Readonly<Record<LiveBlockType, LiveBlockDefinition>> = {
  [LiveBlockType.ROOM_TYPES]: {
    type: LiveBlockType.ROOM_TYPES,
    label: $localize`Room types & prices`,
    tagName: 'section',
    options: [
      { attribute: 'data-show-price', label: $localize`Show prices`, defaultValue: true },
      { attribute: 'data-show-amenities', label: $localize`Show amenities`, defaultValue: true },
    ],
  },
  [LiveBlockType.PRICE_RANGE]: {
    type: LiveBlockType.PRICE_RANGE,
    label: $localize`Price range`,
    tagName: 'div',
    options: [],
  },
  [LiveBlockType.ADDRESS]: {
    type: LiveBlockType.ADDRESS,
    label: $localize`Address`,
    tagName: 'section',
    options: [],
  },
  [LiveBlockType.ORG_NAME]: {
    type: LiveBlockType.ORG_NAME,
    label: $localize`Organization name`,
    tagName: 'span',
    options: [],
  },
};

/** Basic blocks of the editor's blocks panel. */
const STATIC_BLOCKS: readonly StaticBlockDefinition[] = [
  {
    id: 'heading-text',
    label: $localize`Heading and text`,
    content: `<section class="hs-section"><h2>${$localize`A heading`}</h2><p>${$localize`Write something about your guest house.`}</p></section>`,
  },
  {
    id: 'two-columns',
    label: $localize`Two columns`,
    content: `<section class="hs-section hs-columns"><div><p>${$localize`Left column`}</p></div><div><p>${$localize`Right column`}</p></div></section>`,
  },
  {
    id: 'button',
    label: $localize`Button`,
    content: `<p class="hs-section"><a class="hs-button" href="#contact">${$localize`Contact us`}</a></p>`,
  },
  {
    id: 'spacer',
    label: $localize`Spacer`,
    content: '<div class="hs-spacer"></div>',
  },
];

/*
 * Everything GrapesJS-specific of the website builder lives here, so the
 * editor component deals only with page state and the API.
 */

const LIVE_COMPONENT_TYPE = 'hospitia-live';
const LIVE_BLOCKS_CATEGORY = $localize`Live data`;
const BASIC_BLOCKS_CATEGORY = $localize`Basic`;

/** Marks live blocks in the canvas only; it is never part of the saved page. */
const CANVAS_ONLY_CSS = `[${appConstants.website.liveBlockAttribute}]{outline:1px dashed rgba(31,110,100,.6);outline-offset:2px;min-height:24px}
[${appConstants.website.liveBlockAttribute}] *{pointer-events:none}`;

const BLOCK_ICON =
  '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 4h8v4h-8zm0-4h8v2h-8z"/></svg>';
const LIVE_BLOCK_ICON =
  '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-1.76-4.24L13 11h7V4l-2.35 2.35A7.96 7.96 0 0 0 12 4z"/></svg>';

/** Placeholder HTML of a new live block, with its options at their defaults. */
function livePlaceholder(definition: LiveBlockDefinition): string {
  const options = definition.options
    .map((option) => ` ${option.attribute}="${option.defaultValue}"`)
    .join('');
  return `<${definition.tagName} ${appConstants.website.liveBlockAttribute}="${definition.type}"${options}></${definition.tagName}>`;
}

function liveDefinition(component: Component): LiveBlockDefinition | undefined {
  const type = component.getAttributes()[appConstants.website.liveBlockAttribute] as
    | LiveBlockType
    | undefined;
  return type ? LIVE_BLOCK_DEFINITIONS[type] : undefined;
}

/**
 * Live blocks are placeholders: the canvas shows them filled with current
 * data, but only the placeholder and its options are saved, so published
 * pages always show today's rooms and prices.
 */
function registerLiveBlockType(editor: Editor, liveData: WebsiteLiveData, locale: string): void {
  editor.DomComponents.addType(LIVE_COMPONENT_TYPE, {
    isComponent: (element: HTMLElement) =>
      element.getAttribute?.(appConstants.website.liveBlockAttribute)
        ? { type: LIVE_COMPONENT_TYPE, components: [] }
        : undefined,
    model: {
      defaults: { droppable: false, editable: false, components: [] },
      init(this: Component) {
        const definition = liveDefinition(this);
        this.set('name', definition?.label);
        this.setTraits(
          (definition?.options ?? []).map((option) => ({
            type: 'checkbox',
            name: option.attribute,
            label: option.label,
            valueTrue: 'true',
            valueFalse: 'false',
          })),
        );
        this.on('change:attributes', () => this.view?.render());
      },
      toHTML(this: Component) {
        const tag = this.get('tagName') ?? 'div';
        const attributes = Object.entries(this.getAttributes())
          .map(([name, value]) => ` ${name}="${escapeHtml(String(value))}"`)
          .join('');
        return `<${tag}${attributes}></${tag}>`;
      },
    },
    view: {
      onRender(this: { el: HTMLElement; model: Component }) {
        const attributes = this.model.getAttributes() as Record<string, unknown>;
        const options = Object.fromEntries(
          Object.entries(attributes).map(([name, value]) => [name, String(value)]),
        );
        const type = options[appConstants.website.liveBlockAttribute] ?? '';
        this.el.innerHTML = renderLiveBlock(type, options, liveData, locale);
      },
    },
  });
}

function registerBlocks(editor: Editor): void {
  for (const definition of Object.values(LIVE_BLOCK_DEFINITIONS)) {
    editor.Blocks.add(`live-${definition.type}`, {
      label: definition.label,
      category: LIVE_BLOCKS_CATEGORY,
      media: LIVE_BLOCK_ICON,
      content: livePlaceholder(definition),
    });
  }
  for (const block of STATIC_BLOCKS) {
    editor.Blocks.add(block.id, {
      label: block.label,
      category: BASIC_BLOCKS_CATEGORY,
      media: BLOCK_ICON,
      content: block.content,
    });
  }
  editor.Blocks.add('image', {
    label: $localize`Image`,
    category: BASIC_BLOCKS_CATEGORY,
    media: BLOCK_ICON,
    // Opens the image library (upload or pick) when dropped.
    activate: true,
    content: { type: 'image', style: { 'max-width': '100%' }, attributes: { alt: '' } },
  });
}

/** Problem with an image chosen for upload, or null when it can be uploaded. */
function imageProblem(file: File): string | null {
  if (!WEBSITE_ASSET_ALLOWED_TYPES.includes(file.type)) {
    return $localize`"${file.name}:fileName:" isn't a JPEG, PNG or WebP image.`;
  }
  if (file.size > WEBSITE_ASSET_MAX_FILE_SIZE_BYTES) {
    return $localize`"${file.name}:fileName:" is larger than 5 MB.`;
  }
  if (file.size === 0) {
    return $localize`"${file.name}:fileName:" is empty.`;
  }
  return null;
}

/** Icon and accessible name of the GrapesJS panel buttons the editor keeps. */
const PANEL_BUTTONS: readonly { panel: string; id: string; title: string; iconPath: string }[] = [
  {
    panel: 'options',
    id: 'sw-visibility',
    title: $localize`Show outlines`,
    iconPath:
      'M3 5h2V3c-1.1 0-2 .9-2 2zm0 8h2v-2H3v2zm4 8h2v-2H7v2zM3 9h2V7H3v2zm10-6h-2v2h2V3zm6 0v2h2c0-1.1-.9-2-2-2zM5 21v-2H3c0 1.1.9 2 2 2zm-2-4h2v-2H3v2zM9 3H7v2h2V3zm2 18h2v-2h-2v2zm8-8h2v-2h-2v2zm0 8c1.1 0 2-.9 2-2h-2v2zm0-12h2V7h-2v2zm0 8h2v-2h-2v2zm-4 4h2v-2h-2v2zm0-16h2V3h-2v2z',
  },
  {
    panel: 'views',
    id: 'open-sm',
    title: $localize`Style`,
    iconPath:
      'M7 14c-1.66 0-3 1.34-3 3 0 1.31-1.16 2-2 2 .92 1.22 2.49 2 4 2 2.21 0 4-1.79 4-4 0-1.66-1.34-3-3-3zm13.71-9.37-1.34-1.34a.996.996 0 0 0-1.41 0L9 12.25 11.75 15l8.96-8.96a.996.996 0 0 0 0-1.41z',
  },
  {
    panel: 'views',
    id: 'open-tm',
    title: $localize`Settings`,
    iconPath:
      'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  },
  {
    panel: 'views',
    id: 'open-layers',
    title: $localize`Layers`,
    iconPath:
      'M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z',
  },
  {
    panel: 'views',
    id: 'open-blocks',
    title: $localize`Blocks`,
    iconPath:
      'M13 13v8h8v-8h-8zM3 21h8v-8H3v8zM3 3v8h8V3H3zm13.66-1.31L11 7.34 16.66 13l5.66-5.66-5.66-5.65z',
  },
];

/**
 * Keeps only the panel buttons the app doesn't replace (its toolbar has
 * preview, devices, undo and redo), with local SVG icons instead of
 * GrapesJS's default icon font from a CDN.
 */
function configurePanels(editor: Editor): void {
  for (const id of ['preview', 'export-template', 'fullscreen', 'gjs-open-import-webpage']) {
    editor.Panels.removeButton('options', id);
  }
  editor.Panels.removePanel('devices-c');
  for (const button of PANEL_BUTTONS) {
    editor.Panels.getButton(button.panel, button.id)?.set({
      className: 'website-editor-panel-button',
      label: `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${button.iconPath}"/></svg>`,
      // The visible title comes from the i18n messages (panels.buttons.titles).
      attributes: { 'aria-label': button.title, role: 'button' },
    });
  }
}

/** Creates the website editor in the container and opens the draft. */
export function createWebsiteEditor(setup: WebsiteEditorSetup): {
  editor: Editor;
  dispose: () => void;
} {
  const baseCssUrl = URL.createObjectURL(new Blob([WEBSITE_BASE_CSS], { type: 'text/css' }));
  const hasProject = Object.keys(setup.draft.projectData ?? {}).length > 0;

  const editor = grapesjs.init({
    container: setup.container,
    height: '100%',
    width: 'auto',
    storageManager: false,
    // No icon font from a CDN; the panel buttons get local SVG icons (configurePanels).
    cssIcons: '',
    // A template has no project yet: open its HTML and CSS instead.
    ...(hasProject
      ? { projectData: setup.draft.projectData }
      : { components: setup.draft.html, style: setup.draft.css }),
    canvas: { styles: [baseCssUrl] },
    // The editor's own texts, in the app's language rather than the browser's.
    i18n: {
      locale: 'en',
      detectLocale: false,
      messagesAdd: {
        en: {
          panels: {
            buttons: {
              titles: Object.fromEntries(PANEL_BUTTONS.map((button) => [button.id, button.title])),
            },
          },
          assetManager: {
            modalTitle: $localize`Images`,
            addButton: $localize`Add image link`,
            uploadTitle: $localize`Drop images here or click to upload (JPEG, PNG or WebP, up to 5 MB)`,
          },
        },
      },
    },
    canvasCss: CANVAS_ONLY_CSS,
    // Clicking a block adds it to the selected element (or the page), so
    // blocks can be added without dragging (keyboard and touch users).
    blockManager: { appendOnClick: true },
    deviceManager: {
      devices: WEBSITE_DEVICES.map((device) => ({
        id: device.id,
        name: device.label,
        width: device.width,
        widthMedia: device.width,
      })),
    },
    assetManager: {
      embedAsBase64: false,
      multiUpload: true,
      uploadFile: (event: DragEvent) => {
        const target = event.target as HTMLInputElement | null;
        const files = Array.from(event.dataTransfer?.files ?? target?.files ?? []);
        for (const file of files) {
          const problem = imageProblem(file);
          if (problem) {
            setup.onImageRefused(problem);
            continue;
          }
          void setup
            .uploadImage(file)
            .then((url) => editor.Assets.add({ src: url, name: file.name }))
            .catch(() => undefined); // The caller reports upload errors.
        }
        return undefined;
      },
    },
    plugins: [
      (instance: Editor) => {
        registerLiveBlockType(instance, setup.liveData, setup.locale);
        registerBlocks(instance);
      },
    ],
  });

  editor.on('load', () => {
    configurePanels(editor);
    // Start on the blocks panel, where new content comes from.
    editor.Panels.getButton('views', 'open-blocks')?.set('active', true);
    editor.UndoManager.clear();
    editor.clearDirtyCount();
  });
  // Inside the canvas; the editor page handles the shortcut everywhere else.
  editor.Keymaps.add('hospitia:save', '⌘+s, ctrl+s', () => setup.onSaveShortcut(), {
    prevent: true,
  });

  return {
    editor,
    dispose: () => {
      editor.destroy();
      URL.revokeObjectURL(baseCssUrl);
    },
  };
}

/** The editor's page as saved: GrapesJS project, HTML (live blocks as placeholders) and CSS. */
export function readEditorContent(editor: Editor): WebsiteContent {
  return {
    projectData: editor.getProjectData() as unknown as Record<string, unknown>,
    html: editor.getHtml(),
    css: editor.getCss() ?? '',
  };
}

/** Replaces the editor's page with a draft (after someone else saved it). */
export function loadEditorContent(editor: Editor, draft: WebsiteContent): void {
  if (Object.keys(draft.projectData ?? {}).length > 0) {
    editor.loadProjectData(draft.projectData as never);
  } else {
    editor.setComponents(draft.html);
    editor.setStyle(draft.css);
  }
  editor.UndoManager.clear();
  editor.clearDirtyCount();
}
