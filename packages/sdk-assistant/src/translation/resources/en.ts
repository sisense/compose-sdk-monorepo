/**
 * Translation dictionary for English language: the source of every other locale.
 */
export const translation = {
  fusionUnavailable: {
    header: 'Assistant',
    title: "AI Assistant isn't available",
    body: 'This version of the AI Assistant needs Sisense {{minimum}} or later. Ask your Sisense administrator to upgrade Sisense.',
    current: 'Current Sisense version: {{current}}',
    close: 'Close',
  },
};

/** The keys and English values every locale translates. */
export type TranslationDictionary = typeof translation;
