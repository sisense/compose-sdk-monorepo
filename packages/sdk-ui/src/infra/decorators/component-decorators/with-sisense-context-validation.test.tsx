import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import type { ChartType, LoadingIndicatorConfig } from '@/types';

import { withSisenseContextValidation } from './with-sisense-context-validation';

const Content = (_props: { chartType?: ChartType }) => <div>content</div>;

const renderWhileAppLoads = (
  element: JSX.Element,
  loadingIndicatorConfig?: LoadingIndicatorConfig,
) =>
  render(
    <SisenseContext.Provider
      value={{
        isInitialized: true,
        app: undefined,
        tracking: { enabled: false, packageName: 'sdk-ui' },
        errorBoundary: { showErrorBox: true },
        loadingIndicatorConfig,
      }}
    >
      {element}
    </SisenseContext.Provider>,
  );

describe('withSisenseContextValidation', () => {
  it('shows the loading overlay while the app loads', () => {
    const Component = withSisenseContextValidation({})(Content);
    renderWhileAppLoads(<Component />);

    const overlay = screen.getByTestId('csdk-loading-overlay');
    expect(overlay).not.toHaveAttribute('data-variant');
    expect(overlay).toHaveStyle({ animationDelay: '0ms' });
  });

  it('shows the loading overlay with the first-load settings of the provider', () => {
    const Component = withSisenseContextValidation({})(Content);
    renderWhileAppLoads(<Component />, { initial: { delay: 1000 } });

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveStyle({ animationDelay: '1000ms' });
  });

  it('shows no loading overlay when the provider disables it', () => {
    const Component = withSisenseContextValidation({})(Content);
    renderWhileAppLoads(<Component />, { enabled: false });

    expect(screen.queryByTestId('csdk-loading-overlay')).not.toBeInTheDocument();
  });

  it('shows the configured widget skeleton while the app loads', () => {
    const Component = withSisenseContextValidation({ loadingSkeleton: 'table' })(Content);
    renderWhileAppLoads(<Component />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'table');
  });

  it('picks the widget skeleton from the props', () => {
    const Component = withSisenseContextValidation({
      loadingSkeleton: ({ chartType }: { chartType?: string }) =>
        chartType === 'pie' ? 'pie' : 'generic',
    })(Content);
    renderWhileAppLoads(<Component chartType="pie" />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'pie');
  });
});
