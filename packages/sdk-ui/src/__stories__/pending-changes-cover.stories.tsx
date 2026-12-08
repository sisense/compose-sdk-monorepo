import { measureFactory } from '@sisense/sdk-data';

import * as DM from '../__test-helpers__/sample-ecommerce.js';
import {
  PendingChangesCover,
  WidgetsBlockedProvider,
} from '../domains/dashboarding/components/pending-changes-cover.js';
import type { WidgetProps } from '../domains/widgets/components/widget/types.js';
import { templateForComponent } from './template.js';

const chartWidget: WidgetProps = {
  id: 'chart',
  widgetType: 'chart',
  chartType: 'pie',
  dataOptions: {
    category: [DM.Commerce.AgeRange],
    value: [measureFactory.sum(DM.Commerce.Revenue)],
  },
};
const filterWidget: WidgetProps = {
  id: 'filter',
  widgetType: 'filter',
  attribute: DM.Commerce.Gender,
  filterType: 'members',
};

/** A widget cell as the dashboard layouts draw it: positioned, with the cover inside. */
const Cell = ({ widget, blocked }: { widget: WidgetProps; blocked: boolean }) => (
  <WidgetsBlockedProvider value={blocked}>
    <div style={{ position: 'relative', width: 240, height: 120, border: '1px solid #ccc' }}>
      <button type="button" onClick={() => console.log('clicked', widget.id)}>
        {widget.widgetType} widget
      </button>
      <PendingChangesCover widget={widget} />
    </div>
  </WidgetsBlockedProvider>
);

const template = templateForComponent(Cell);

export default {
  title: 'dashboard/PendingChangesCover',
  component: Cell,
};

export const CoversADataWidget = template({ widget: chartWidget, blocked: true });

export const LeavesAFilterWidgetAlone = template({ widget: filterWidget, blocked: true });

export const NothingPending = template({ widget: chartWidget, blocked: false });
