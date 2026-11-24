import { I18nextProvider } from 'react-i18next';

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ThemeContext } from '@/infra/contexts/theme-provider';
import { i18nextInstance } from '@/infra/translation/initialize-i18n.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import type { CompleteThemeSettingsInternal } from '@/types';

import ErrorBoundaryBox from './error-boundary-box';

describe('ErrorBoundaryBox', () => {
  it('should render error correctly', () => {
    const { container } = render(<ErrorBoundaryBox error="error" />);
    expect(container).toMatchSnapshot();
  });

  it('should render error with theme settings correctly', () => {
    const { container } = render(
      <ThemeContext.Provider
        value={{
          themeSettings: {
            general: {
              backgroundColor: 'red',
              brandColor: 'blue',
            },
            typography: {
              fontFamily: 'Roboto',
              primaryTextColor: 'green',
            },
          } as CompleteThemeSettingsInternal,
        }}
      >
        <ErrorBoundaryBox error="error" />
      </ThemeContext.Provider>,
    );

    fireEvent.mouseOver(container.firstChild as Element);

    expect(container).toMatchSnapshot();
  });

  it('should show interpolated values of a translatable error as typed, without HTML escaping', async () => {
    render(
      <I18nextProvider i18n={i18nextInstance}>
        <ErrorBoundaryBox
          error={
            new TranslatableError('errors.dataOptions.attributeNotFound', {
              attributeName: "Cost's <total> & more",
            })
          }
        />
      </I18nextProvider>,
    );

    await userEvent.hover(screen.getByLabelText('error-box'));

    expect(
      screen.getByText('Error: Attribute "Cost\'s <total> & more" not found in the data'),
    ).toBeInTheDocument();
  });
});
