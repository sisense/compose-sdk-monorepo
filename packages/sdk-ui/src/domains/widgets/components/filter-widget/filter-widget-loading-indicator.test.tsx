import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { FilterWidgetLoadingIndicator } from './filter-widget-loading-indicator.js';

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({ t: (key: string) => key }),
  };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: vi.fn(() => ({})),
}));

// Read from the provider: the skeleton shows while the app, and its settings, do not exist yet.
const withLoadingIndicatorConfig = (loadingIndicatorConfig: object) =>
  vi
    .mocked(useSisenseContext)
    .mockReturnValue({ loadingIndicatorConfig } as ReturnType<typeof useSisenseContext>);

beforeEach(() => {
  vi.mocked(useSisenseContext).mockReturnValue({} as ReturnType<typeof useSisenseContext>);
});

describe('FilterWidgetLoadingIndicator', () => {
  it('is announced as a loading status', () => {
    render(<FilterWidgetLoadingIndicator />);

    const skeleton = screen.getByRole('status');
    expect(skeleton).toHaveAttribute('aria-busy', 'true');
    expect(skeleton).toHaveAttribute('aria-label', 'loadingOverlay.label');
  });

  it('takes the size and corner radius the control will have', () => {
    render(
      <FilterWidgetLoadingIndicator controlStyleOptions={{ size: 'xl', cornerRadius: 'none' }} />,
    );

    expect(screen.getByTestId('filter-widget-skeleton-field')).toHaveStyle({
      height: '40px',
      borderRadius: '0',
    });
  });

  it('shows at once by default', () => {
    render(<FilterWidgetLoadingIndicator />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '0ms' });
  });

  it('waits the delay set for a first load', () => {
    withLoadingIndicatorConfig({ delay: 2000, initial: { delay: 1000 } });
    render(<FilterWidgetLoadingIndicator />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '1000ms' });
  });

  it('shows the loading overlay dots when a first load is set to them', () => {
    withLoadingIndicatorConfig({ initial: { type: 'dots' } });
    render(<FilterWidgetLoadingIndicator />);

    expect(screen.getByTestId('csdk-loading-overlay')).toBeInTheDocument();
    expect(screen.queryByTestId('filter-widget-skeleton-field')).toBeNull();
  });

  it('keeps an empty field-sized space when the loading indicator is disabled', () => {
    withLoadingIndicatorConfig({ enabled: false });
    render(<FilterWidgetLoadingIndicator controlStyleOptions={{ size: 'xl' }} />);

    expect(screen.queryByRole('status')).toBeNull();
    expect(
      screen.getByTestId('filter-widget-skeleton').firstElementChild?.firstElementChild,
    ).toHaveStyle({
      height: '40px',
    });
  });
});
