import React from 'react';

type AdvancedAnalyticsTooltipFooterProps = {
  x1Value?: string;
  x2Value?: string;
};

/**
 * Renders the footer of an advanced analytics (trend or forecast) tooltip: a separator line and the
 * x-axis value(s) of the hovered point, or nothing when neither value is set.
 *
 * @param props - The formatted x-axis values: `x1Value` for the bottom (or only) x-axis and
 *   `x2Value` for the top x-axis of a two-level category chart. When both are set they render as
 *   `x2Value, x1Value`.
 * @returns The footer content.
 */
export default function AdvancedAnalyticsTooltipFooter(props: AdvancedAnalyticsTooltipFooterProps) {
  const { x1Value, x2Value } = props;
  return (
    <>
      <div
        style={{
          fontSize: '10px',
          color: '#666',
          marginTop: '6px',
        }}
      >
        {x2Value || x1Value ? <hr className="csdk-border-t" style={{ margin: '7px 0px' }} /> : ''}
      </div>
      {x2Value ? x2Value : ''}
      {x2Value && x1Value ? ', ' : ''}
      {x1Value ? x1Value : ''}
    </>
  );
}
