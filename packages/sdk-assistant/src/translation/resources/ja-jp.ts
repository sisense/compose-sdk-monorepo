import type { TranslationDictionary } from './en';

/**
 * Translation dictionary for Japanese language.
 */
export const translation: TranslationDictionary = {
  fusionUnavailable: {
    header: 'アシスタント',
    title: 'AI アシスタントは利用できません',
    body: 'このバージョンの AI アシスタントには Sisense {{minimum}} 以降が必要です。Sisense 管理者に Sisense のアップグレードを依頼してください。',
    current: '現在の Sisense バージョン: {{current}}',
    close: '閉じる',
  },
};
