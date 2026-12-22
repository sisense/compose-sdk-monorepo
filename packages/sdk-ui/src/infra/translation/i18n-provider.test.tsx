import { useTranslation } from 'react-i18next';

import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { I18nProvider } from './i18n-provider';
import { i18nextInstance } from './initialize-i18n';
import { PACKAGE_NAMESPACE } from './resources';
import { translation } from './resources/en';

describe('I18nProvider', () => {
  afterEach(async () => {
    i18nextInstance.addResourceBundle('en-US', PACKAGE_NAMESPACE, translation);
    await i18nextInstance.changeLanguage('en-US');
  });

  it('switches to the language of the user', async () => {
    render(<I18nProvider userLanguage="de-DE">content</I18nProvider>);

    await waitFor(() => expect(i18nextInstance.language).toBe('de-DE'));
  });

  it('registers dictionaries even when the page already uses their language', async () => {
    const customTranslations = [
      { language: 'it-IT', namespace: PACKAGE_NAMESPACE, resources: { customKey: 'Valore' } },
    ];

    // Another provider of the page has already switched to the language
    const { rerender } = render(<I18nProvider userLanguage="it-IT">first</I18nProvider>);
    await waitFor(() => expect(i18nextInstance.language).toBe('it-IT'));

    rerender(
      <>
        <I18nProvider userLanguage="it-IT">first</I18nProvider>
        <I18nProvider userLanguage="it-IT" customTranslations={customTranslations}>
          second
        </I18nProvider>
      </>,
    );

    await waitFor(() => expect(i18nextInstance.t('customKey')).toBe('Valore'));
  });

  it('keeps the later value of a key that two dictionaries define', async () => {
    // A new but equal list on every render
    const getTranslations = () => [
      { language: 'it-IT', namespace: PACKAGE_NAMESPACE, resources: { sharedKey: 'Primo' } },
      { language: 'it-IT', namespace: PACKAGE_NAMESPACE, resources: { sharedKey: 'Secondo' } },
    ];
    const { rerender } = render(
      <I18nProvider userLanguage="it-IT" customTranslations={getTranslations()}>
        content
      </I18nProvider>,
    );
    await waitFor(() => expect(i18nextInstance.t('sharedKey')).toBe('Secondo'));

    rerender(
      <I18nProvider userLanguage="it-IT" customTranslations={getTranslations()}>
        content
      </I18nProvider>,
    );

    expect(i18nextInstance.t('sharedKey')).toBe('Secondo');
  });

  it('re-renders translated content when dictionaries of its language arrive', async () => {
    const Label = () => {
      const { t } = useTranslation();
      return <span>{t('lateKey')}</span>;
    };
    const customTranslations = [
      { language: 'it-IT', namespace: PACKAGE_NAMESPACE, resources: { lateKey: 'Arrivato' } },
    ];
    const { rerender, findByText } = render(
      <>
        <I18nProvider userLanguage="it-IT">
          <Label />
        </I18nProvider>
      </>,
    );
    await waitFor(() => expect(i18nextInstance.language).toBe('it-IT'));
    await findByText('lateKey');

    rerender(
      <>
        <I18nProvider userLanguage="it-IT">
          <Label />
        </I18nProvider>
        <I18nProvider userLanguage="it-IT" customTranslations={customTranslations}>
          second
        </I18nProvider>
      </>,
    );

    expect(await findByText('Arrivato')).toBeTruthy();
  });

  it('changes only its language, keeping the other keys of the group', async () => {
    const customTranslations = [
      {
        language: 'en-US',
        namespace: PACKAGE_NAMESPACE,
        resources: { errors: { componentRenderError: 'Something broke' } },
      },
    ];

    render(
      <I18nProvider userLanguage="en-US" customTranslations={customTranslations}>
        content
      </I18nProvider>,
    );

    await waitFor(() =>
      expect(i18nextInstance.t('errors.componentRenderError')).toBe('Something broke'),
    );
    const bundle = i18nextInstance.getResourceBundle(
      'en-US',
      PACKAGE_NAMESPACE,
    ) as typeof translation;
    expect(bundle.errors.noSisenseContext).toBe('Sisense context is not initialized');
    // en and en-US are registered with one dictionary object
    expect(i18nextInstance.getFixedT('en')('errors.componentRenderError')).toBe(
      'Unable to render the component',
    );
    expect(translation.errors.componentRenderError).toBe('Unable to render the component');
  });
});
