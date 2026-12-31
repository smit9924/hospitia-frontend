/** Where a step of a multi-step operation is. */
export type ProgressLoaderStepStatus = 'pending' | 'active' | 'done';

/** One step listed in the progress loader, e.g. "Uploading guest photos (1/3)". */
export interface ProgressLoaderStep {
  /** Localized label, including any counts. */
  label: string;
  status: ProgressLoaderStepStatus;
}

/** What the full-screen progress loader shows while a multi-step operation runs. */
export interface ProgressLoaderState {
  /** Localized heading, e.g. "Checking in guests". */
  title: string;
  steps: ProgressLoaderStep[];
}
