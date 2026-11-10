import { render } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { ChartWidget } from '../chart-widget';
import { NarrativeWidget } from '../narrative-widget';
import type { WidgetProps } from '../widget/types';
import { CommonWidget } from './common-widget';
import type { CommonWidgetProps } from './types';

// Mock child widgets:
vi.mock('@/domains/widgets/components/pivot-table-widget', () => ({
  PivotTableWidget: vi.fn(() => <div>Mocked PivotTableWidget</div>),
}));

vi.mock('@/domains/widgets/components/chart-widget', () => ({
  ChartWidget: vi.fn(() => <div>Mocked ChartWidget</div>),
}));

vi.mock('@/domains/widgets/components/text-widget', () => ({
  TextWidget: vi.fn(() => <div>Mocked TextWidget</div>),
}));

vi.mock('@/domains/widgets/components/custom-widget', () => ({
  CustomWidget: vi.fn(() => <div>Mocked CustomWidget</div>),
}));

vi.mock('@/domains/widgets/components/narrative-widget', () => ({
  NarrativeWidget: vi.fn(() => <div>Mocked NarrativeWidget</div>),
}));

describe('CommonWidget Component', () => {
  const customWidgetProps: WidgetProps = {
    id: 'widget-custom',
    widgetType: 'custom',
    customWidgetType: 'test-custom-widget',
    title: 'Test Custom Widget',
    dataOptions: {},
    dataSource: DM.DataSource,
  };

  const chartWidgetProps: WidgetProps = {
    id: 'widget-chart',
    widgetType: 'chart',
    chartType: 'line',
    title: 'Test Chart',
    dataOptions: {
      category: [DM.Commerce.Date.Years],
      value: [DM.Commerce.Revenue],
    },
    dataSource: DM.DataSource,
  };

  const pivotTableWidgetProps: WidgetProps = {
    id: 'widget-pivot',
    widgetType: 'pivot',
    title: 'Test Pivot Table',
    dataOptions: {
      rows: [DM.Commerce.Date.Years],
      columns: [DM.Commerce.Gender],
      values: [DM.Commerce.Revenue],
    },
    dataSource: DM.DataSource,
  };

  const textWidgetProps: WidgetProps = {
    id: 'widget-text',
    widgetType: 'text',
    styleOptions: {
      html: 'Test text content',
      vAlign: 'valign-middle' as const,
      bgColor: 'white',
    },
  };

  it('renders CustomWidget for custom widget props', () => {
    const { getByText } = render(<CommonWidget {...customWidgetProps} />);
    expect(getByText('Mocked CustomWidget')).toBeInTheDocument();
  });

  it('renders ChartWidget for chart widget props', () => {
    const { getByText } = render(<CommonWidget {...chartWidgetProps} />);
    expect(getByText('Mocked ChartWidget')).toBeInTheDocument();
  });

  it('renders PivotTableWidget for pivot table widget props', () => {
    const { getByText } = render(<CommonWidget {...pivotTableWidgetProps} />);
    expect(getByText('Mocked PivotTableWidget')).toBeInTheDocument();
  });

  it('renders TextWidget for text widget props', () => {
    const { getByText } = render(<CommonWidget {...textWidgetProps} />);
    expect(getByText('Mocked TextWidget')).toBeInTheDocument();
  });

  it('renders ChartWidget for chart widget props with highlightSelectionDisabled=true', () => {
    const { getByText } = render(<CommonWidget {...chartWidgetProps} />);
    expect(getByText('Mocked ChartWidget')).toBeInTheDocument();
    expect(ChartWidget).toHaveBeenCalledWith(
      expect.objectContaining({ highlightSelectionDisabled: true }),
      undefined,
    );
  });

  it("passes the dashboard's widget links through to NarrativeWidget", () => {
    const widgetLinks = { getWidgetTitle: vi.fn(), onWidgetLinkClick: vi.fn() };
    const { getByText } = render(<CommonWidget widgetType="narrative" widgetLinks={widgetLinks} />);
    expect(getByText('Mocked NarrativeWidget')).toBeInTheDocument();
    expect(NarrativeWidget).toHaveBeenCalledWith(
      expect.objectContaining({ widgetLinks }),
      undefined,
    );
  });

  it('renders nothing if no widget type matches', () => {
    const invalidProps = {
      widgetType: 'unknown-widget',
      unknownProp: 'unknown',
    } as unknown as CommonWidgetProps;
    const { container } = render(<CommonWidget {...invalidProps} />);
    expect(container.textContent).toBe('');
  });
});
