import type { WidgetBrowserItemProps } from '../types';
import { buildWidgetBrowserSelectionKey } from './widget-browser-selection-key';

const widget = (id: string, dashboardOid?: string): WidgetBrowserItemProps => ({
  id,
  widgetType: 'text',
  styleOptions: { html: '', bgColor: '#fff', vAlign: 'valign-middle' },
  dashboardOid,
});

describe('buildWidgetBrowserSelectionKey', () => {
  it('tells apart widgets with the same id on different dashboards', () => {
    expect(buildWidgetBrowserSelectionKey(widget('w', 'a'))).not.toBe(
      buildWidgetBrowserSelectionKey(widget('w', 'b')),
    );
  });

  it('gives the same widget the same key', () => {
    expect(buildWidgetBrowserSelectionKey(widget('w', 'a'))).toBe(
      buildWidgetBrowserSelectionKey(widget('w', 'a')),
    );
  });

  it('keeps ids that contain the separator apart', () => {
    expect(buildWidgetBrowserSelectionKey(widget('c', 'a::b'))).not.toBe(
      buildWidgetBrowserSelectionKey(widget('b::c', 'a')),
    );
  });

  it('keys a widget without a dashboard by its id alone', () => {
    expect(buildWidgetBrowserSelectionKey(widget('w'))).toBe('::w');
  });
});
