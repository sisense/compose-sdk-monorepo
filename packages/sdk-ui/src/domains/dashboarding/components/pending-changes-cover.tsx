import { createContext, useContext } from 'react';

import styled from '@emotion/styled';

import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useThemeContext } from '@/infra/contexts/theme-provider';

/** Whether the widgets are blocked: filter changes wait to be applied. */
const WidgetsBlockedContext = createContext(false);

/** Provides whether the widgets below it are blocked while filter changes wait to be applied. */
export const WidgetsBlockedProvider = WidgetsBlockedContext.Provider;

const Cover = styled.div<{ backgroundColor: string }>`
  position: absolute;
  /* Above the widgets' own layers (the widget cells sit at 10), below the update ball, popovers and
     dialogs. */
  z-index: 100;
  inset: 0;
  background-color: ${({ backgroundColor }) => backgroundColor};
  opacity: 0.3;
`;

/** Props of {@link PendingChangesCover}. */
type PendingChangesCoverProps = {
  /** The widget the cell holds. */
  widget: WidgetProps;
};

/**
 * Covers the widget in its cell while filter changes wait to be applied, so it cannot be used
 * meanwhile. A filter widget is left alone: it is a filter, and the user keeps editing filters
 * until they apply the changes. Place it inside the widget's positioned cell.
 *
 * @param props - See {@link PendingChangesCoverProps}.
 * @returns The cover, or nothing when the widget is not blocked.
 */
export const PendingChangesCover = (props: PendingChangesCoverProps) => {
  const { widget } = props;
  const blocked = useContext(WidgetsBlockedContext);
  const { themeSettings } = useThemeContext();

  if (!blocked || isFilterWidgetProps(widget)) return null;

  return (
    <Cover
      backgroundColor={themeSettings.dashboard.backgroundColor}
      data-testid="widget-pending-changes-cover"
    />
  );
};
