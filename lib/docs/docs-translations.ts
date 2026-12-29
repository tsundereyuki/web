import { th } from "@fumadocs/language/th";
import { uiTranslations } from "fumadocs-ui/i18n";
import { i18n } from "../i18n/i18n";

/** The docs UI in each language; the names label the language switcher. */
export const translations = i18n
  .translations()
  .extend(uiTranslations())
  .preset("th", th())
  .add({ en: { displayName: "English" } });
