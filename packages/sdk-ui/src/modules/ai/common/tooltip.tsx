import MuiTooltip, { type TooltipProps as MuiTooltipProps } from '@mui/material/Tooltip';

import { useThemeContext } from '@/infra/contexts/theme-provider';

type TooltipProps = Pick<MuiTooltipProps, 'title' | 'placement' | 'describeChild' | 'children'>;

/**
 * MUI tooltip with an arrow, styled with the theme AI chat tooltip colors. Placed on top by
 * default.
 *
 * @param props - The tooltip title, placement, `describeChild` flag and the anchor element.
 * @returns The tooltip element wrapping its children.
 */
export default function Tooltip(props: TooltipProps) {
  const { title, placement = 'top', describeChild, children } = props;
  const { themeSettings } = useThemeContext();
  return (
    <MuiTooltip
      title={title}
      placement={placement}
      describeChild={describeChild}
      disableInteractive={true}
      componentsProps={{
        tooltip: {
          sx: {
            bgcolor: themeSettings.aiChat.tooltips.backgroundColor,
            color: themeSettings.aiChat.tooltips.textColor,
            paddingX: '16px',
            paddingY: '12px',
            fontSize: '13px',
            fontFamily: themeSettings.typography.fontFamily,
            fontWeight: 400,
            borderRadius: '4px',
            boxShadow: themeSettings.aiChat.tooltips.boxShadow,
          },
        },
        arrow: {
          sx: {
            color: themeSettings.aiChat.tooltips.backgroundColor,
          },
        },
      }}
      arrow
    >
      {children}
    </MuiTooltip>
  );
}
