/** Color palette as returned by the `api/palettes` endpoint. */
export type PaletteDto = {
  _id: string;
  colors: string[];
  name: string;
  isDefault: boolean;
  sortOrder: number;
  isSystem: boolean;
  systemDefault: boolean;
};
