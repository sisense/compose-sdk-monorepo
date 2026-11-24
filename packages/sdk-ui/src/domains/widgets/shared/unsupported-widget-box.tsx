import ErrorBoundaryBox from '@/infra/error-boundary/error-boundary-box';
import { TranslatableError } from '@/infra/translation/translatable-error';

/**
 * Props of {@link UnsupportedWidgetBox}.
 */
export interface UnsupportedWidgetBoxProps {
  /** The widget type the SDK cannot render, as the message names it. */
  readonly widgetType: string;
}

/**
 * The box shown in place of a widget body the SDK cannot render.
 *
 * Two callers reach it. A family host renders it when the registry holds no definition under its
 * key, inside that host's own chrome, so the widget keeps its header. `CommonWidget` renders it
 * when no family host handles the widget type, in place of the whole widget and without chrome, so
 * the cell carries a message instead of collapsing to nothing.
 *
 * A typed caller cannot reach the second case: `widgetType` is a closed union there. A Fusion
 * dashboard cannot either, since `getWidgetType` rejects an unknown Fusion type earlier, with its
 * own message. It serves untyped callers.
 *
 * @param props - The widget type the SDK cannot render.
 * @returns The unsupported widget box.
 */
export const UnsupportedWidgetBox = (props: UnsupportedWidgetBoxProps) => (
  <ErrorBoundaryBox
    error={
      new TranslatableError('errors.widgetModel.unsupportedWidgetType', {
        widgetType: props.widgetType,
      })
    }
  />
);
