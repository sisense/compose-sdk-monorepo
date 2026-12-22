import type { HeaderItem } from '@/domains/shared/header';
import { asBuiltInHeaderItem } from '@/domains/shared/header';
import { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';

import { NarrativeTriggerButton } from './narrative-trigger-button';

type NarrativeToggleItemOptions = {
  isVisible: boolean;
  onToggle: () => void;
};

/**
 * Builds the built-in narrative-toggle header item, which shows or hides the widget's generated
 * narrative on demand.
 *
 * @param options - The narrative's current visibility (`isVisible`, which selects the icon and
 *   tooltip) and the `onToggle` callback called when the button is clicked.
 * @returns The header item, marked as a built-in so it may claim its reserved id.
 */
export const createNarrativeToggleItem = (options: NarrativeToggleItemOptions): HeaderItem => {
  const { isVisible, onToggle } = options;
  return asBuiltInHeaderItem({
    id: WidgetHeaderTargets.NarrativeToggle,
    component: () => <NarrativeTriggerButton isVisible={isVisible} onClick={onToggle} />,
  });
};
