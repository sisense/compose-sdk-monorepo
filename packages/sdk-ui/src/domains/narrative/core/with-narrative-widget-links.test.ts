import { describe, expect, it, vi } from 'vitest';

import type { NarrativeWidgetLinks } from '@/domains/narrative/components/narrative/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { withNarrativeWidgetLinks } from './with-narrative-widget-links.js';

const links = (): NarrativeWidgetLinks => ({
  getWidgetTitle: vi.fn(),
  onWidgetLinkClick: vi.fn(),
});
const narrative = (id: string, widgetLinks?: NarrativeWidgetLinks): WidgetProps => ({
  widgetType: 'narrative',
  id,
  ...(widgetLinks ? { widgetLinks } : {}),
});
const text: WidgetProps = {
  widgetType: 'text',
  id: 't1',
  styleOptions: { html: '<p>x</p>', bgColor: '#fff', vAlign: 'valign-middle' },
};

describe('withNarrativeWidgetLinks', () => {
  it('sets the answers on every narrative widget and leaves the others alone', () => {
    const dashboardLinks = links();
    const widgets = [narrative('n1'), text, narrative('n2')];

    const result = withNarrativeWidgetLinks(dashboardLinks)(widgets);

    expect(result).toEqual([
      narrative('n1', dashboardLinks),
      text,
      narrative('n2', dashboardLinks),
    ]);
    expect(result[1]).toBe(text);
  });

  it('keeps the answers the widget already carries', () => {
    const own = links();

    const [result] = withNarrativeWidgetLinks(links())([narrative('n1', own)]);

    expect(result).toEqual(narrative('n1', own));
  });

  it('returns the input when there is no narrative widget', () => {
    const widgets = [text];

    expect(withNarrativeWidgetLinks(links())(widgets)).toBe(widgets);
  });
});
