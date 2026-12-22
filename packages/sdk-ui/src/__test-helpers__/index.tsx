/**
 * Common test utilities
 */
import type { PropsWithChildren, ReactElement } from 'react';
import type { useTranslation } from 'react-i18next';

import type { Cell, Data } from '@sisense/sdk-data';
import { BearerAuthenticator, HttpClient } from '@sisense/sdk-rest-client';
import type { RenderResult } from '@testing-library/react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import isObject from 'lodash-es/isObject';
import type { DeepPartial } from 'ts-essentials';

import { DashboardModule } from '@/domains/dashboarding/dashboard-module';
import { WidgetDefinitionRegistryProvider } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { type Module, ModuleProvider } from '@/infra/modules';

import type { ClientApplication } from '../infra/app/types';
import type { SisenseContextPayload } from '../infra/contexts/sisense-context/sisense-context';
import { SisenseContext } from '../infra/contexts/sisense-context/sisense-context';
import { translation } from '../infra/translation/resources/en';

type UserSetupFn = (typeof userEvent)['setup'];
interface SetupResult extends RenderResult {
  user: ReturnType<UserSetupFn>;
}
/**
 * This helper method combines the userEvent.setup() and render() calls at the
 * start of a unit test using @testing-library/react.
 *
 * Based on recommendation by: https://testing-library.com/docs/user-event/intro/#writing-tests-with-userevent
 *
 * @param jsx - React component instance to test, passed directly to render()
 * @param useFakeTimers - true if Vitest fake timers are enabled
 * @returns
 */
export function setup(jsx: ReactElement, useFakeTimers = false): SetupResult {
  return {
    // Need to set "advanceTimers" if we're using Vitest's fake timers.
    // The solution in https://github.com/testing-library/user-event/issues/833#issuecomment-1171452841
    // is for Jest, but this seems to work for Vitest as well.
    user: userEvent.setup(
      useFakeTimers ? { advanceTimers: (ms) => vi.advanceTimersByTime(ms) } : undefined,
    ),
    ...render(jsx),
  };
}

export { MockedHighchartsReact } from './mocked-highcharts-react';

type MockedSisenseContextProviderProps = PropsWithChildren<
  DeepPartial<Omit<SisenseContextPayload, 'app'>> & {
    /** Extra modules to register, in addition to the built-in `DashboardModule`. */
    modules?: Module[];
  }
>;

const mockHttpClient = new HttpClient(
  'http://mock-url/sometenant?someparam=true',
  new BearerAuthenticator('http://mock-url', 'mock-token'),
  'mock-env',
);
export const MockedSisenseContextProvider = ({
  children,
  tracking = {
    enabled: true,
  },
  isInitialized = true,
  errorBoundary,
  modules,
}: MockedSisenseContextProviderProps) => {
  return (
    <SisenseContext.Provider
      value={{
        app: {
          httpClient: mockHttpClient,
          settings: {},
        } as ClientApplication,
        tracking: {
          enabled: tracking.enabled ?? true,
          packageName: tracking.packageName ?? 'sdk-ui',
        },
        isInitialized,
        errorBoundary: { showErrorBox: true, ...errorBoundary },
      }}
    >
      <ModuleProvider modules={[DashboardModule, ...(modules ?? [])]}>
        <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
          <MenuProvider>{children}</MenuProvider>
        </WidgetDefinitionRegistryProvider>
      </ModuleProvider>
    </SisenseContext.Provider>
  );
};

/**
 * Extends the provided data by blurring specified rows.
 *
 * @param {Data} data - The original data object.
 * @param {number[]} blurRowsIndexes - An array of row indexes to be blurred.
 * @returns {Data} The data object with blurred rows.
 */
export const withBlurredRows = (data: Data, blurRowsIndexes: number[]) => ({
  ...data,
  rows: data.rows.map((row, rowIndex) =>
    row.map((value) => {
      const cell: Cell = isObject(value) ? value : { data: value };

      if (blurRowsIndexes.includes(rowIndex)) {
        return { ...cell, blur: true };
      }
      return cell;
    }),
  ),
});

/**
 * Mocking the i18next translation functionality for tests.
 */
export const setupI18nMock = () => {
  vi.mock('react-i18next', async () => {
    const original: { useTranslation: typeof useTranslation } = await vi.importActual(
      'react-i18next',
    );

    // Helper function to get nested translations safely
    const getNestedTranslation = (key: string): string | undefined => {
      return key.split('.').reduce<unknown>((accumulator, currentKey: string) => {
        if (accumulator && typeof accumulator === 'object' && currentKey in accumulator) {
          return (accumulator as Record<string, unknown>)[currentKey];
        }
        return undefined;
      }, translation) as string | undefined;
    };

    return {
      ...original,
      useTranslation: () => ({
        ...original.useTranslation(),
        t: vi.fn((key, options?: Record<string, unknown>) => {
          // A `count` picks the `_one` / `_other` plural key, as i18next does for English.
          const pluralKey =
            typeof options?.count === 'number'
              ? `${key}_${new Intl.PluralRules('en').select(options.count)}`
              : undefined;
          const translatedValue =
            (pluralKey && getNestedTranslation(pluralKey)) ?? getNestedTranslation(key);
          if (translatedValue && options) {
            // Replace variables in the translated string
            return translatedValue.replace(/{{(.*?)}}/g, (_, varName) => {
              const trimmedVarName = varName.trim();
              // `String` matches the coercion `replace` applies to the callback's result.
              return String(options[trimmedVarName] || `{{${trimmedVarName}}}`); // Fallback if variable is not found
            });
          }
          return translatedValue ?? key; // Fallback to the key if translation is not found
        }),
      }),
    };
  });
};
