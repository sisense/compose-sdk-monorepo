import { useEffect } from 'react';

import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import {
  VisualizationLoadingIndicator,
  VisualizationLoadingOverlay,
} from './visualization-loading-indicator.js';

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

const withContext = (context: object) =>
  vi.mocked(useSisenseContext).mockReturnValue(context as ReturnType<typeof useSisenseContext>);

const withAppSettings = (loadingIndicatorConfig: object) =>
  withContext({ app: { settings: { loadingIndicatorConfig } } });

beforeEach(() => {
  vi.mocked(useSisenseContext).mockReturnValue({} as ReturnType<typeof useSisenseContext>);
});

describe('VisualizationLoadingIndicator', () => {
  it('is announced as a loading status under the loading overlay test id', () => {
    render(<VisualizationLoadingIndicator variant="pie" />);

    const skeleton = screen.getByRole('status');
    expect(skeleton).toHaveAttribute('aria-label', 'loadingOverlay.label');
    expect(skeleton).toHaveAttribute('data-testid', 'csdk-loading-overlay');
    expect(skeleton).toHaveAttribute('data-variant', 'pie');
  });

  it('shows at once on a first load by default', () => {
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '0ms' });
  });

  it('stays see-through on a first load, before the app brings its theme', () => {
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByRole('status').style.backgroundColor).toBe('');
  });

  it('waits the shared delay set in appConfig', () => {
    withContext({ loadingIndicatorConfig: { delay: 800 } });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '800ms' });
  });

  it('waits the shared delay of the app settings, which Angular and Vue apps rely on', () => {
    withAppSettings({ delay: 2000 });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '2000ms' });
  });

  it('waits the delay of its phase over the shared one', () => {
    withContext({ loadingIndicatorConfig: { delay: 800, initial: { delay: 200 } } });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByRole('status')).toHaveStyle({ animationDelay: '200ms' });
  });

  it('renders nothing when the loading indicator is disabled', () => {
    withAppSettings({ enabled: false });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the loading dots instead when the type of its phase is dots', () => {
    withAppSettings({ initial: { type: 'dots' } });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
  });

  it('follows appConfig over stale app settings', () => {
    withContext({
      app: { settings: { loadingIndicatorConfig: { initial: { type: 'skeleton' } } } },
      loadingIndicatorConfig: { initial: { type: 'dots' } },
    });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
  });

  it('keeps the app settings of a phase that appConfig sets only in part', () => {
    withContext({
      app: { settings: { loadingIndicatorConfig: { initial: { delay: 700 } } } },
      loadingIndicatorConfig: { initial: { type: 'skeleton' } },
    });
    render(<VisualizationLoadingIndicator variant="table" />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveStyle({ animationDelay: '700ms' });
  });
});

describe('VisualizationLoadingOverlay', () => {
  it('lays the skeleton over a widget on its first load', () => {
    render(
      <VisualizationLoadingOverlay variant="line" isVisible isRefresh={false}>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByRole('status')).toHaveAttribute('data-variant', 'line');
  });

  it('keeps the loading dots over the widget on a reload by default', () => {
    render(
      <VisualizationLoadingOverlay variant="line" isVisible isRefresh>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByText('chart')).toBeInTheDocument();
    expect(screen.getByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
  });

  it('covers the widget with the skeleton on a reload when the refresh type is skeleton', () => {
    withAppSettings({ refresh: { type: 'skeleton' } });
    render(
      <VisualizationLoadingOverlay variant="line" isVisible isRefresh>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByText('chart')).toBeInTheDocument();
    const skeleton = screen.getByRole('status');
    expect(skeleton).toHaveAttribute('data-variant', 'line');
    expect(skeleton).toHaveStyle({ animationDelay: '500ms' });
    expect(skeleton.style.backgroundColor).not.toBe('');
  });

  it('hides the loading dots when the loading indicator is disabled', () => {
    withAppSettings({ enabled: false });
    render(
      <VisualizationLoadingOverlay variant="line" isVisible isRefresh>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.queryByTestId('csdk-loading-overlay')).toBeNull();
  });

  it('leaves the widget uncovered on a reload when the loading indicator is disabled', () => {
    withAppSettings({ enabled: false, refresh: { type: 'skeleton' } });
    render(
      <VisualizationLoadingOverlay variant="line" isVisible isRefresh>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    // Only the widget sits in the wrapper: no empty cover over it to catch pointer input.
    expect(screen.getByText('chart').parentElement?.children).toHaveLength(1);
  });

  it('keeps the widget mounted when the loader appears over it', () => {
    const onMount = vi.fn();
    const Chart = () => {
      useEffect(onMount, []);
      return <div>chart</div>;
    };
    const { rerender } = render(
      <VisualizationLoadingOverlay variant="pivot" isVisible={false} isRefresh={false}>
        <Chart />
      </VisualizationLoadingOverlay>,
    );
    rerender(
      <VisualizationLoadingOverlay variant="pivot" isVisible isRefresh>
        <Chart />
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  it('keeps the widget mounted when a reload switches the loader type', () => {
    const onMount = vi.fn();
    const Chart = () => {
      useEffect(onMount, []);
      return <div>chart</div>;
    };
    const overlay = () => (
      <VisualizationLoadingOverlay variant="pivot" isVisible isRefresh>
        <Chart />
      </VisualizationLoadingOverlay>
    );
    withAppSettings({ refresh: { type: 'dots' } });
    const { rerender } = render(overlay());
    withAppSettings({ refresh: { type: 'skeleton' } });
    rerender(overlay());

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'pivot');
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  it('marks the sdk-ui boundary that scoped third-party CSS matches', () => {
    render(
      <VisualizationLoadingOverlay variant="areamap" isVisible={false} isRefresh={false}>
        <div>map</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByText('map').parentElement?.className).toMatch(/\bcsdk-/);
  });

  it('shows only the widget once it has loaded', () => {
    render(
      <VisualizationLoadingOverlay variant="line" isVisible={false} isRefresh={false}>
        <div>chart</div>
      </VisualizationLoadingOverlay>,
    );

    expect(screen.getByText('chart')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
