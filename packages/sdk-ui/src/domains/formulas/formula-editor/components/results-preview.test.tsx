import { attributeFactory, createAttribute, measureFactory } from '@sisense/sdk-data';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValues } from '../__test-helpers__/style-rules';
import { tokens as T } from '../tokens';
import { ResultsPreview } from './results-preview';

// What the preview's query answers, as the tests set it.
const query = vi.hoisted(() => ({
  state: {
    value: null as number | null,
    isLoading: false,
    isError: false,
    error: undefined as Error | undefined,
  },
}));
const useFormulaResult = vi.hoisted(() => vi.fn(() => query.state));
vi.mock('../hooks/use-formula-result', () => ({ useFormulaResult }));

// A calculated dimension's values, as the tests set them.
const values = vi.hoisted(() => ({
  state: {
    values: [] as string[],
    total: undefined as number | undefined,
    complete: false,
    isLoading: false,
    isError: false,
    error: undefined as Error | undefined,
    loadMore: () => {},
  },
}));

/** A query the instance refused, as the query client rejects it: the server's own reason. */
const refused = new Error('COVAR is not supported');
const useFormulaValues = vi.hoisted(() => vi.fn(() => values.state));
vi.mock('../hooks/use-formula-values', () => ({ useFormulaValues }));

const PLACEHOLDER = 'Enter a formula to see its result';

const dataSource = 'Sample ECommerce';
const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: dataSource, live: false },
});
const measure = measureFactory.customFormula('Total', 'SUM([Cost])', { Cost: cost });

describe('ResultsPreview', () => {
  beforeEach(() => {
    query.state = { value: 42, isLoading: false, isError: false, error: undefined };
    useFormulaResult.mockClear();
  });

  it('dims a result with the veil token', () => {
    const { container } = render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
        dimmed
      />,
    );

    const veils = Array.from(container.querySelectorAll('div')).filter((el) =>
      ruleValues(el, 'background').includes(T.veil),
    );
    expect(veils).toHaveLength(1);
  });

  it('shows the placeholder for a broken formula and leaves its error to the formula card', () => {
    render(<ResultsPreview dataSource={dataSource} measure={measure} hasErrors isEmpty={false} />);

    expect(screen.getByText(PLACEHOLDER)).toBeInTheDocument();
    // Nothing runs, so it is not the loading state.
    expect(screen.queryByTestId('csdk-formula-editor-preview-loading')).toBeNull();
    expect(screen.queryByText(/can.t preview/i)).toBeNull();
    expect(useFormulaResult).not.toHaveBeenCalled();
  });

  it('queries nothing and shows the placeholder until the formula settles', () => {
    render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
        settled={false}
      />,
    );

    expect(screen.getByText(PLACEHOLDER)).toBeInTheDocument();
    expect(screen.queryByText('42')).toBeNull();
    expect(useFormulaResult).not.toHaveBeenCalled();
  });

  it('shows the placeholder while the query runs, with no loader, then the result', () => {
    query.state = { value: null, isLoading: true, isError: false, error: undefined };
    const preview = () => (
      <ResultsPreview dataSource={dataSource} measure={measure} hasErrors={false} isEmpty={false} />
    );
    const { rerender } = render(preview());

    expect(screen.getByText(PLACEHOLDER)).toHaveAttribute(
      'data-testid',
      'csdk-formula-editor-preview-loading',
    );
    expect(screen.queryByText(/recalculating/i)).toBeNull();

    query.state = { value: 42, isLoading: false, isError: false, error: undefined };
    rerender(preview());

    expect(screen.getByTestId('csdk-formula-editor-preview-value')).toHaveTextContent(/^42$/);
    expect(screen.queryByText(PLACEHOLDER)).toBeNull();
  });

  it('says so when the preview’s query fails', () => {
    query.state = { value: null, isLoading: false, isError: true, error: undefined };
    render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
      />,
    );

    expect(
      screen.getByText("Couldn't run the formula (check the data connection)"),
    ).toBeInTheDocument();
    expect(screen.queryByText(PLACEHOLDER)).toBeNull();
  });

  it('says why the query failed when the instance gives its reason', () => {
    query.state = { value: null, isLoading: false, isError: true, error: refused };
    render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
      />,
    );

    expect(screen.getByTestId('csdk-formula-editor-preview-error')).toHaveTextContent(
      /^Couldn't run the formula: COVAR is not supported$/,
    );
  });

  it('reads the reason an HTTP error carries beside its status', () => {
    // As the Sisense HTTP client rejects: its message names the status, the answer's sits beside it.
    const httpError = Object.assign(new Error('Request failed with status 400 Bad Request.'), {
      interpolationOptions: { status: '400', errorMessage: "Unexpected token ''" },
    });
    query.state = { value: null, isLoading: false, isError: true, error: httpError };
    render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
      />,
    );

    expect(screen.getByText("Couldn't run the formula: Unexpected token ''")).toBeInTheDocument();
  });

  it('keeps the general text for an HTTP error that names only its status', () => {
    // The client's own words, not the instance's: no reason to give.
    const statusOnly = Object.assign(new Error('Request failed with status 400 Bad Request.'), {
      interpolationOptions: { status: '400', errorMessage: '' },
    });
    query.state = { value: null, isLoading: false, isError: true, error: statusOnly };
    render(
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        hasErrors={false}
        isEmpty={false}
      />,
    );

    expect(
      screen.getByText("Couldn't run the formula (check the data connection)"),
    ).toBeInTheDocument();
  });
});

describe('ResultsPreview for a calculated dimension', () => {
  const buckets = attributeFactory.customFormula(
    'Buckets',
    "CASE WHEN [Cost] < 50 THEN 'Low' ELSE 'High' END",
    { Cost: cost },
  );
  const five = ['High', 'Low', 'Medium', 'Very high', 'Very low'];
  const preview = (props: { hasErrors?: boolean } = {}) => (
    <ResultsPreview
      dataSource={dataSource}
      measure={null}
      attribute={buckets}
      hasErrors={props.hasErrors ?? false}
      isEmpty={false}
    />
  );
  const shown = () =>
    [...screen.getByTestId('csdk-formula-editor-preview-values').children].map(
      (row) => row.textContent,
    );

  beforeEach(() => {
    values.state = {
      values: five,
      total: 5,
      complete: true,
      isLoading: false,
      isError: false,
      error: undefined,
      loadMore: vi.fn(),
    };
    useFormulaValues.mockClear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the values a page at a time, the header paging them', async () => {
    const user = userEvent.setup();
    render(preview());

    expect(shown()).toEqual(['High', 'Low', 'Medium']);
    expect(screen.getByText('1–3 of 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(shown()).toEqual(['Very high', 'Very low']);
    expect(screen.getByText('4–5 of 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('counts the values when they all fit, with no pager', () => {
    values.state = { ...values.state, values: ['High', 'Low'], total: 2 };
    render(preview());

    expect(screen.getByText('2 values')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  });

  it('says when the formula returns no values, and when its query fails', () => {
    values.state = { ...values.state, values: [], total: 0 };
    const { rerender } = render(preview());
    expect(screen.getByText('The formula returns no values')).toBeInTheDocument();

    values.state = {
      ...values.state,
      values: [],
      total: undefined,
      complete: false,
      isError: true,
    };
    rerender(preview());
    expect(
      screen.getByText("Couldn't run the formula (check the data connection)"),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

    values.state = { ...values.state, error: refused };
    rerender(preview());
    expect(screen.getByTestId('csdk-formula-editor-preview-error')).toHaveTextContent(
      /^Couldn't run the formula: COVAR is not supported$/,
    );
  });

  it('shows the placeholder while its first values load', () => {
    values.state = { ...values.state, values: [], total: undefined, complete: false };
    render(preview());

    expect(screen.getByText(PLACEHOLDER)).toHaveAttribute(
      'data-testid',
      'csdk-formula-editor-preview-loading',
    );
  });

  it('keeps the placeholder for a broken formula, and queries nothing', () => {
    render(preview({ hasErrors: true }));

    expect(screen.getByText(PLACEHOLDER)).toBeInTheDocument();
    expect(screen.queryByTestId('csdk-formula-editor-preview-loading')).toBeNull();
    expect(useFormulaValues).not.toHaveBeenCalled();
  });

  it('asks for the next values past the loaded ones, the page it left dimmed until they are in', async () => {
    const user = userEvent.setup();
    const loadMore = vi.fn();
    const fifty = Array.from({ length: 50 }, (_, index) => `Value ${index + 1}`);
    values.state = { ...values.state, values: fifty, total: 112, complete: false, loadMore };
    render(preview());

    // Pages of 3 inside the 50 loaded: no query.
    for (let page = 0; page < 15; page += 1) {
      await user.click(screen.getByRole('button', { name: 'Next page' }));
    }
    expect(screen.getByText('46–48 of 112')).toBeInTheDocument();
    expect(loadMore).not.toHaveBeenCalled();

    // 49–51 needs the next 50.
    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(loadMore).toHaveBeenCalled();
    expect(shown()).toEqual(['Value 46', 'Value 47', 'Value 48']);
    expect(screen.getByTestId('csdk-formula-editor-preview-values')).toHaveStyle({
      opacity: '0.4',
    });
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('shows the whole list from the first once the card grows to hold it', async () => {
    const user = userEvent.setup();
    let height = 3 * 28;
    let report = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          report = callback;
        }
        observe(element: HTMLElement) {
          Object.defineProperty(element, 'clientHeight', { get: () => height, configurable: true });
          report();
        }
        disconnect() {}
      },
    );
    render(preview());
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('4–5 of 5')).toBeInTheDocument();

    height = 5 * 28;
    act(() => report());

    expect(screen.getByText('5 values')).toBeInTheDocument();
    expect(shown()).toEqual(five);
  });

  it('pages with no total where the server has no row count', () => {
    values.state = { ...values.state, total: undefined, complete: false };
    render(preview());

    expect(screen.getByText('1–3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });
});
