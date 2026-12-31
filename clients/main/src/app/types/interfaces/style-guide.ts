/** One color token shown as a swatch in the style guide. */
export interface ColorTokenSwatch {
  name: string;
  token: string;
  usage: string;
}

/** Group of related color tokens, e.g. "Surfaces". */
export interface ColorTokenGroup {
  title: string;
  swatches: ColorTokenSwatch[];
}

/** Example row for the listing table preview. */
export interface ExampleRoomType {
  name: string;
  capacity: number;
  costPerNight: string;
  isBookable: boolean;
}
