import { basicI18nextInstance } from '@sisense/sdk-common';
import { ThemeProvider } from '@sisense/sdk-ui';
import type { AppSettings } from '@sisense/sdk-ui/sisense-internal';
import { act, render, screen } from '@testing-library/react';

import { FusionUnavailableState } from './fusion-unavailable-state';

/** App settings with only the field the translation reads. */
type TranslationSettings = {
  translationConfig: Pick<AppSettings['translationConfig'], 'language'>;
};

const { useAppSettingsMock } = vi.hoisted(() => ({
  useAppSettingsMock: vi.fn<() => TranslationSettings | undefined>(),
}));

vi.mock('@sisense/sdk-ui/sisense-internal', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sisense/sdk-ui/sisense-internal')>()),
  useAppSettings: () => useAppSettingsMock(),
}));

const renderState = (props: { onClose?: () => void } = {}) =>
  render(<FusionUnavailableState minimum="2026.4.2" current="L2026.3.1.100" {...props} />);

describe('FusionUnavailableState', () => {
  beforeEach(() => {
    useAppSettingsMock.mockReturnValue(undefined);
  });

  afterEach(async () => {
    await act(() => basicI18nextInstance.changeLanguage('en'));
  });

  it('tells the user what happened, what is needed and the current version', () => {
    renderState();

    expect(screen.getByRole('heading', { name: 'Assistant', level: 2 })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: "AI Assistant isn't available", level: 3 }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        'This version of the AI Assistant needs Sisense 2026.4.2 or later. Ask your Sisense administrator to upgrade Sisense.',
      ),
    ).not.toHaveLength(0);
    expect(screen.getByText('Current Sisense version: L2026.3.1.100')).toBeInTheDocument();
  });

  it('announces the title and the body once, as a status', () => {
    renderState();

    expect(screen.getByRole('status')).toHaveTextContent(
      "AI Assistant isn't available" +
        'This version of the AI Assistant needs Sisense 2026.4.2 or later.',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('labels the region with its title', () => {
    renderState();

    expect(
      screen.getByRole('region', { name: "AI Assistant isn't available" }),
    ).toBeInTheDocument();
  });

  it('shows no close button when the host passed no onClose', () => {
    renderState();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('focuses the close button and calls onClose from it', () => {
    const onClose = vi.fn();
    renderState({ onClose });

    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    close.click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('follows the language of Compose SDK, and keeps the versions as given', async () => {
    renderState({ onClose: () => {} });
    await act(() => basicI18nextInstance.changeLanguage('de-DE'));

    expect(
      screen.getByRole('heading', { name: 'KI-Assistent ist nicht verfügbar' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Aktuelle Sisense-Version: L2026.3.1.100')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveAttribute('lang', 'de-DE');
  });

  it('speaks the language of the app settings, which a built sdk-ui sets on its own i18next copy only', () => {
    // The facade's i18next instance stays in English, as it does next to a built sdk-ui.
    useAppSettingsMock.mockReturnValue({ translationConfig: { language: 'de-DE' } });
    renderState({ onClose: () => {} });

    expect(
      screen.getByRole('heading', { name: 'KI-Assistent ist nicht verfügbar' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Schließen' })).toBeInTheDocument();
    expect(screen.getByRole('region')).toHaveAttribute('lang', 'de-DE');
  });

  it('falls back to English for a language Compose SDK has no translations for', async () => {
    renderState();
    await act(() => basicI18nextInstance.changeLanguage('xx-XX'));

    expect(
      screen.getByRole('heading', { name: "AI Assistant isn't available" }),
    ).toBeInTheDocument();
  });

  it('keeps the start of a message taller than the panel reachable by scrolling', () => {
    renderState();

    // Centring with auto margins: an overflowing message keeps its top inside the scroll area,
    // where centring with align-items or justify-content would push it above the scroll start.
    const message = screen.getByRole('heading', { level: 3 }).parentElement;
    const body = message?.parentElement;
    expect(message).toHaveStyle({ margin: 'auto' });
    expect(body).toHaveStyle({ display: 'flex', overflowY: 'auto' });
    expect(body?.style.alignItems).toBe('');
    expect(body?.style.justifyContent).toBe('');
  });

  it('takes its colors and font from the Compose SDK theme', async () => {
    render(
      <ThemeProvider
        theme={{
          typography: {
            fontFamily: 'Theme Font',
            primaryTextColor: '#102030',
            secondaryTextColor: '#405060',
          },
          general: { backgroundColor: '#f0e0d0' },
        }}
      >
        <FusionUnavailableState minimum="2026.4.2" current="2026.3.1" />
      </ThemeProvider>,
    );

    // The theme provider renders its children once the theme is resolved.
    const region = await screen.findByRole('region');
    expect(region).toHaveStyle({
      backgroundColor: '#f0e0d0',
      color: '#102030',
      fontFamily: 'Theme Font',
    });
    expect(screen.getByText('Current Sisense version: 2026.3.1')).toHaveStyle({
      color: '#405060',
    });
  });
});
