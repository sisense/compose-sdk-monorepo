import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { LoadingOverlay } from './loading-overlay.js';

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: vi.fn(() => ({})),
}));

const withAppSettings = (loadingIndicatorConfig: object) =>
  vi
    .mocked(useSisenseContext)
    .mockReturnValue({ app: { settings: { loadingIndicatorConfig } } } as ReturnType<
      typeof useSisenseContext
    >);

describe('LoadingOverlay', () => {
  it('waits 500 ms by default, to avoid flickering between re-renders', () => {
    withAppSettings({ enabled: true });
    render(<LoadingOverlay />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveStyle({ animationDelay: '500ms' });
  });

  it('shows at once while the app is being created', () => {
    vi.mocked(useSisenseContext).mockReturnValue({} as ReturnType<typeof useSisenseContext>);
    render(<LoadingOverlay />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveStyle({ animationDelay: '0ms' });
  });

  it('waits the delay set in the app settings', () => {
    withAppSettings({ enabled: true, delay: 100 });
    render(<LoadingOverlay />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveStyle({ animationDelay: '100ms' });
  });
});
