import React from 'react';

type AdvancedAnalyticsTooltipTitleProps = {
  prefix: string;
  title: string;
};

/**
 * Renders the title line of an advanced analytics (trend or forecast) tooltip: a translated
 * `prefix` such as "Trend" followed by the bold series `title`, which is truncated with an ellipsis
 * when it does not fit.
 *
 * @param props - The `prefix` label and the series `title`.
 * @returns The title line.
 */
export default function AdvancedAnalyticsTooltipTitle(props: AdvancedAnalyticsTooltipTitleProps) {
  const { prefix, title } = props;
  return (
    <div
      style={{
        display: 'flex',
        marginBottom: '5px',
      }}
    >
      <div
        style={{
          flexShrink: 0,
        }}
      >
        {prefix}
      </div>
      <div
        style={{
          marginLeft: '5px',
          fontWeight: 600,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          wordWrap: 'normal',
          wordBreak: 'keep-all',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </div>
    </div>
  );
}
