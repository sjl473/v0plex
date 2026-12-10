import { SITE_LANGUAGE } from "../../config/min-site.config";
import {
  interpolateString,
  TRANSLATIONS,
} from "../../config/translations";

const translationCatalog = TRANSLATIONS[SITE_LANGUAGE];

export const frontpageStrings = translationCatalog.frontpage;
export const htmlLang = translationCatalog.htmlLang;
export { interpolateString };

export function translateFilterWithId(id: string): string {
  switch (id) {
    case "clear.all":
      return frontpageStrings.filters.clearSelectedItems;
    case "clear.selection":
      return frontpageStrings.filters.clearSelectedItem;
    case "open.menu":
      return frontpageStrings.filters.openMenu;
    case "close.menu":
      return frontpageStrings.filters.closeMenu;
    default:
      return id;
  }
}
