import styled from '@emotion/styled';
import omit from 'lodash-es/omit';

import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { Widget } from '@/domains/widgets/components/widget/widget';

import { getWidgetDisplayOverrides } from '../preview/get-widget-display-overrides';
import type { WidgetBrowserItemExtras, WidgetBrowserItemProps } from '../types';

const ITEM_EXTRAS_KEYS: readonly (keyof WidgetBrowserItemExtras)[] = [
  'dashboardOid',
  'dashboardTitle',
  'author',
  'lastModified',
];

type WidgetBrowserItemPreviewProps = {
  readonly item: WidgetBrowserItemProps;
};

/**
 * The preview of a card: the widget itself, drawn from its own props, so with its own filters and
 * no dashboard's. Its header, legend, axes and labels are left out, and so are its click handlers,
 * so a click on it picks the card instead of acting on the widget.
 *
 * @param props - The widget to preview.
 * @returns The preview.
 */
export const WidgetBrowserItemPreview = (props: WidgetBrowserItemPreviewProps) => {
  // `omit` types its result as partial; only the browser's own extras are removed, so what is left
  // is the widget's props as the host gave them.
  const widgetProps = omit(props.item, ITEM_EXTRAS_KEYS) as WidgetProps;
  return (
    <PreviewArea>
      <Widget {...getWidgetDisplayOverrides(widgetProps)} />
    </PreviewArea>
  );
};

// Takes the height left over by the details below it (basis 0) and never grows the card
// (min-height 0), so the widget is drawn in the space it is given.
const PreviewArea = styled.div`
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;
