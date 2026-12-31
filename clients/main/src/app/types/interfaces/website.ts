import { WebsiteStatus, WebsiteVersionStatus } from '../enums/website';
import { PaginatedQuery, PaginatedResponse } from './pagination';

/**
 * A page as saved: the GrapesJS project (to reopen it in the editor) and the
 * exported HTML and CSS (to show it). Live blocks are placeholders in the
 * HTML, filled with current data whenever the page is shown.
 */
export interface WebsiteContent {
  projectData: Record<string, unknown>;
  html: string;
  css: string;
}

export type WebsiteCreateRequest = WebsiteContent;

export interface WebsiteDraftSaveRequest extends WebsiteContent {
  /** Draft revision the editor loaded; the save is refused if someone saved since. */
  baseRevision: number;
}

export interface WebsiteDraftSaveResponse {
  revision: number;
  updatedAt: string;
}

export interface WebsiteDraft extends WebsiteContent {
  guid: string;
  revision: number;
  updatedAt: string;
  updatedByDisplayName: string | null;
}

export interface WebsiteDraftSummary {
  guid: string;
  revision: number;
  updatedAt: string;
  updatedByDisplayName: string | null;
}

/** A published or archived version in the website's history. */
export interface WebsiteVersionSummary {
  guid: string;
  versionNumber: number;
  status: WebsiteVersionStatus;
  publishedAt: string;
  publishedByDisplayName: string | null;
}

export interface WebsiteOrganizationReference {
  guid: string;
  name: string;
}

/** The organization's website at a glance; `hasWebsite` is false until it is created. */
export interface WebsiteOverview {
  organization: WebsiteOrganizationReference;
  subdomain: string;
  websiteUrl: string;
  hasWebsite: boolean;
  hasUnpublishedChanges: boolean;
  draft: WebsiteDraftSummary | null;
  published: WebsiteVersionSummary | null;
  history: WebsiteVersionSummary[];
}

export interface WebsiteVersion extends WebsiteContent {
  guid: string;
  status: WebsiteVersionStatus;
  versionNumber: number | null;
}

export interface WebsiteAssetUploadResponse {
  guid: string;
  url: string;
}

export type WebsiteListSortBy = 'name' | 'createdAt';

export type WebsiteListQuery = PaginatedQuery<WebsiteListSortBy>;

/** An organization in the admin website listing (`guid` is the organization's). */
export interface WebsiteListItem {
  guid: string;
  name: string;
  isActive: boolean;
  subdomain: string | null;
  websiteUrl: string | null;
  websiteStatus: WebsiteStatus;
}

export type WebsiteListResponse = PaginatedResponse<WebsiteListItem>;

export interface WebsiteAddress {
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  country: string;
  postalCode: number;
}

export interface WebsiteOrganizationData {
  name: string;
  description: string | null;
  address: WebsiteAddress;
}

/** An active room type shown by the live blocks. */
export interface WebsiteRoomTypeData {
  guid: string;
  name: string;
  description: string | null;
  capacity: number;
  /** Decimal string, e.g. "1800.00". */
  costPerNight: string;
  currencyCode: string;
  amenities: string[];
  activeRoomCount: number;
}

/** Current organization data that fills a page's live blocks. */
export interface WebsiteLiveData {
  organization: WebsiteOrganizationData;
  roomTypes: WebsiteRoomTypeData[];
}

/** A published website as a visitor sees it. */
export interface PublicWebsite extends WebsiteLiveData {
  html: string;
  css: string;
}

/** A page ready to show: content plus the data for its live blocks. */
export interface WebsitePageToRender {
  html: string;
  css: string;
  liveData: WebsiteLiveData;
}

/** Options of a live block, read from its placeholder's `data-*` attributes. */
export type LiveBlockOptions = Readonly<Record<string, string>>;

/** Fills one kind of live block placeholder with current data. */
export interface LiveBlockRenderer {
  /** Inner HTML of the block for the given data and options. */
  render(data: WebsiteLiveData, options: LiveBlockOptions): string;
}

/** A boolean option of a live block, shown as a checkbox in the editor's settings. */
export interface LiveBlockOption {
  /** `data-*` attribute name, e.g. `data-show-price`. */
  attribute: string;
  label: string;
  defaultValue: boolean;
}

/** A live block offered in the editor's blocks panel. */
export interface LiveBlockDefinition {
  type: string;
  label: string;
  /** Tag of the placeholder element. */
  tagName: 'section' | 'div' | 'span';
  options: readonly LiveBlockOption[];
}

/** A basic (static) block offered in the editor's blocks panel. */
export interface StaticBlockDefinition {
  id: string;
  label: string;
  content: string;
}

/** A starter template offered when a website is created. */
export interface WebsiteTemplate {
  id: string;
  name: string;
  description: string;
  html: string;
  css: string;
}

/** A device width the editor and previews can switch to. */
export interface WebsiteDevice {
  id: string;
  label: string;
  icon: string;
  /** CSS width of the canvas; empty for the full width. */
  width: string;
}

/** Why the public site shows no page. */
export type PublicSiteProblem = 'notFound' | 'notPublished' | 'loadFailed';

/** A page that can hold changes the user hasn't saved (see `websiteUnsavedChangesGuard`). */
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

/** What the website preview dialog shows. */
export interface WebsitePreviewDialogData {
  /** Dialog heading, e.g. "Preview: draft". */
  heading: string;
  /** Organization name, used as the page title. */
  siteName: string;
  page: WebsitePageToRender;
}

/** Data of the starter-template dialog: current data, so each template shows real content. */
export interface WebsiteTemplateDialogData {
  siteName: string;
  liveData: WebsiteLiveData;
}

/** Settings of the GrapesJS website editor (see `createWebsiteEditor`). */
export interface WebsiteEditorSetup {
  container: HTMLElement;
  /** The draft to open. Its project is used when present, else its HTML and CSS. */
  draft: WebsiteContent;
  /** Current data shown inside the live blocks while editing. */
  liveData: WebsiteLiveData;
  locale: string;
  /** Uploads an image and resolves to its public link. */
  uploadImage: (file: File) => Promise<string>;
  /** Called when an image is refused before upload (wrong type or too large). */
  onImageRefused: (message: string) => void;
  /** Called on Ctrl/Cmd+S inside or outside the canvas. */
  onSaveShortcut: () => void;
}

/** Label and status-chip style of a website status. */
export interface WebsiteStatusOption {
  label: string;
  /** Global status chip modifier (see styles/_utils.scss). */
  chipClass: string;
}

/** Saving state shown in the top bar. */
export type WebsiteSaveState = 'saved' | 'unsaved' | 'saving' | 'failed';
