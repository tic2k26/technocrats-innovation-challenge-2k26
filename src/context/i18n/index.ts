import en, { TranslationKeys } from './en';
import hi from './hi';

export type Language = 'en' | 'hi';

const translations: Record<Language, Record<TranslationKeys, string>> = { en, hi };

/**
 * Translate a key to the given language.
 * Falls back to English if the key is missing in the target language.
 */
export function translate(key: TranslationKeys, lang: Language): string {
  return translations[lang]?.[key] ?? translations['en'][key] ?? key;
}

export type { TranslationKeys };
export default translations;
