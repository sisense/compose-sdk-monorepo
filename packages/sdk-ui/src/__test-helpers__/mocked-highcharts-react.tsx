/**
 * Stand-in for the `highcharts-react-official` default export: renders the chart options as text.
 *
 * Kept in its own module, free of SDK imports, so a `vi.mock('highcharts-react-official')` factory
 * can load it with `vi.importActual`. The `__test-helpers__` barrel cannot serve that factory: it
 * mounts the widget definition registry, whose built-in definitions import the chart bodies and so
 * Highcharts itself, the module being mocked.
 *
 * @param props - The props Highcharts React receives.
 * @param props.options - Highcharts chart configuration object.
 * @returns The options, serialized.
 */
export const MockedHighchartsReact = ({ options }: { options: object }) => {
  return <div>{JSON.stringify(options)}</div>;
};
