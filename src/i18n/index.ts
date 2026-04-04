import en, { TranslationKeys } from './en';
import hi from './hi';
import bn from './bn.json';
import ta from './ta.json';
import kn from './kn.json';
import gu from './gu.json';
import mr from './mr.json';

export type Language = 'en' | 'hi' | 'bn' | 'ta' | 'kn' | 'gu' | 'mr';

const translations: Record<Language, Record<TranslationKeys, string>> = { 
  en, 
  hi,
  bn: bn as any, 
  ta: ta as any, 
  kn: kn as any, 
  gu: gu as any, 
  mr: mr as any 
};

/**
 * Translate a key to the given language.
 * Falls back to English if the key is missing in the target language.
 */
export function translate(key: TranslationKeys, lang: Language): string {
  return translations[lang]?.[key] ?? translations['en'][key] ?? key;
}

export type { TranslationKeys };
export default translations;
