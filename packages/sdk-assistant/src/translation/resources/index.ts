import { translation as deDe } from './de-de';
import type { TranslationDictionary } from './en';
import { translation as en } from './en';
import { translation as esAr } from './es-ar';
import { translation as esEs } from './es-es';
import { translation as frFr } from './fr-fr';
import { translation as itIt } from './it-it';
import { translation as jaJp } from './ja-jp';
import { translation as koKr } from './ko-kr';
import { translation as nlNl } from './nl-nl';
import { translation as ptBr } from './pt-br';
import { translation as ruRu } from './ru-ru';
import { translation as trTr } from './tr-tr';
import { translation as zhCn } from './zh-cn';

export type { TranslationDictionary };

/** The namespace of the facade's translations in the shared i18next instance. */
export const PACKAGE_NAMESPACE = 'sdkAssistant' as const;

/**
 * Every locale of `sdk-ui`, under the language codes `sdk-ui` uses, so the text follows the
 * language of Compose SDK. The dictionaries are small, so all of them are registered: unlike
 * `sdk-ui`'s, they need no `translationConfig.customTranslations`.
 */
export const resources: Record<string, TranslationDictionary> = {
  en,
  'en-US': en,
  'de-DE': deDe,
  'es-AR': esAr,
  'es-ES': esEs,
  'fr-FR': frFr,
  'it-IT': itIt,
  'ja-JP': jaJp,
  'ko-KR': koKr,
  'nl-NL': nlNl,
  'pt-BR': ptBr,
  'ru-RU': ruRu,
  'tr-TR': trTr,
  'zh-CN': zhCn,
};
