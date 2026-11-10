import { createContext, type ReactNode, useContext } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import Tooltip from '@/modules/ai/common/tooltip';

import type { NarrativeWidgetLinks } from './types.js';

/** Link scheme the narrative service uses to tie a figure to its source widget. */
export const WIDGET_LINK_SCHEME = 'widget:';

const NarrativeWidgetLinksContext = createContext<NarrativeWidgetLinks | undefined>(undefined);

/**
 * Makes the host's widget lookup available to every linked figure below it.
 */
export const NarrativeWidgetLinksProvider = NarrativeWidgetLinksContext.Provider;

const MetricButton = styled.button`
  display: inline;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  line-height: inherit;
  color: inherit;
  text-align: inherit;
  cursor: pointer;

  &:hover strong,
  &:focus-visible strong {
    text-decoration-line: underline;
    text-decoration-style: dashed;
    text-underline-offset: 3px;
  }

  &:focus-visible {
    outline: 1px solid currentColor;
    outline-offset: 2px;
  }
`;

type NarrativeWidgetLinkProps = {
  /** The link's text after `widget:`. */
  target: string;
  /** The rendered figure. */
  children: ReactNode;
};

/**
 * Renders a figure linked to its source widget: interactive when the host supplies the widget lookup,
 * plain otherwise.
 * @param props - The link target and the rendered figure.
 * @returns The figure.
 */
export function NarrativeWidgetLink(props: NarrativeWidgetLinkProps) {
  const { target, children } = props;
  const widgetLinks = useContext(NarrativeWidgetLinksContext);
  const { t } = useTranslation();

  if (!widgetLinks) return <>{children}</>;

  const title = widgetLinks.getWidgetTitle(target);
  const unavailable = title === undefined;
  // The figure stays the button's name; the widget's title only describes it.
  return (
    <Tooltip title={title ?? t('narrativeWidget.widgetUnavailable')} describeChild>
      <MetricButton
        type="button"
        data-testid="csdk-narrative-widget-link"
        aria-disabled={unavailable || undefined}
        onClick={unavailable ? undefined : () => widgetLinks.onWidgetLinkClick(target)}
      >
        {children}
      </MetricButton>
    </Tooltip>
  );
}
